// Browser notifications over Web Push: message encryption (RFC 8291) and VAPID (RFC 8292),
// written with node:crypto so the server needs no package for it.

import crypto from 'node:crypto';
import { bump } from './changes.js';
import { HttpError, invalid, ok, readJson, sha256 } from './http.js';

const DEVICES = 'push:devices';
const TYPES = { 'one-page': 'One-page site', business: 'Business site', interactive: 'Interactive 3D', custom: 'Custom build', redesign: 'Redesign', other: 'Something else' };
const BUDGETS = { 'under-500': 'under $500', '500-1k': '$500 to $1,000', '1k-2k': '$1,000 to $2,000', '2k-5k': '$2,000 to $5,000', '5k+': 'over $5,000', 'not-sure': 'budget not sure' };

const b64 = (buf) => Buffer.from(buf).toString('base64url');
const raw = (text) => Buffer.from(text, 'base64url');
const hkdf = (salt, ikm, info, size) => Buffer.from(crypto.hkdfSync('sha256', ikm, salt, info, size));

export function encrypt(payload, keys, { salt = crypto.randomBytes(16), privateKey = null } = {}) {
  const ecdh = crypto.createECDH('prime256v1');
  if (privateKey) ecdh.setPrivateKey(privateKey);
  else ecdh.generateKeys();
  const theirs = raw(keys.p256dh);
  const ours = ecdh.getPublicKey();
  const ikm = hkdf(raw(keys.auth), ecdh.computeSecret(theirs), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, ours]), 32);
  const cipher = crypto.createCipheriv('aes-128-gcm', hkdf(salt, ikm, Buffer.from('Content-Encoding: aes128gcm\0'), 16), hkdf(salt, ikm, Buffer.from('Content-Encoding: nonce\0'), 12));
  // 0x02 marks the last record.
  const body = Buffer.concat([cipher.update(payload), cipher.update(Buffer.from([2])), cipher.final(), cipher.getAuthTag()]);
  const head = Buffer.alloc(21);
  salt.copy(head);
  head.writeUInt32BE(4096, 16);
  head[20] = ours.length;
  return Buffer.concat([head, ours, body]);
}

export async function vapidHeader(endpoint, vapid, nowMs) {
  const pub = raw(vapid.publicKey);
  // Web Crypto here, because Cloudflare's node:crypto cannot sign in the format push services expect.
  const { subtle } = globalThis.crypto;
  const jwk = { kty: 'EC', crv: 'P-256', x: b64(pub.subarray(1, 33)), y: b64(pub.subarray(33, 65)), d: vapid.privateKey };
  const key = await subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const part = (o) => b64(JSON.stringify(o));
  const claim = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(nowMs / 1000) + 12 * 3600, sub: vapid.subject })}`;
  return `vapid t=${claim}.${b64(await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, Buffer.from(claim)))}, k=${vapid.publicKey}`;
}

function checkSubscription(sub) {
  try {
    const url = new URL(sub.endpoint);
    const p = raw(sub.keys.p256dh);
    // A push service is always a public https host, never a bare address.
    if (url.protocol !== 'https:' || url.port || !/\.[a-z]{2,}$/i.test(url.hostname) || url.href.length > 1000) throw new Error();
    if (p.length !== 65 || p[0] !== 4 || raw(sub.keys.auth).length !== 16) throw new Error();
    return { endpoint: url.href, keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth } };
  } catch {
    throw invalid({ subscription: 'Send the subscription the browser returned.' });
  }
}

export function createPush({ store, config, now, fetchImpl, log }) {
  const needKeys = () => {
    if (!config.vapid) throw new HttpError(503, 'push_not_configured', 'Notifications need VAPID keys on the server.');
  };

  async function devices() {
    const flat = await store.cmd('HGETALL', DEVICES);
    return Array.from({ length: flat.length / 2 }, (_, i) => ({ id: flat[i * 2], ...JSON.parse(flat[i * 2 + 1]) }));
  }

  async function send(message) {
    if (!config.vapid) return { sent: 0, failed: 0 };
    const payload = Buffer.from(JSON.stringify(message));
    let sent = 0;
    const list = await devices();
    await Promise.all(list.map(async ({ id, subscription }) => {
      try {
        const res = await fetchImpl(subscription.endpoint, {
          method: 'POST',
          redirect: 'manual', // a redirect counts as a failure
          headers: {
            Authorization: await vapidHeader(subscription.endpoint, config.vapid, now()),
            'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high',
          },
          body: encrypt(payload, subscription.keys),
          signal: AbortSignal.timeout(3500),
        });
        if (res.status === 404 || res.status === 410) await store.cmd('HDEL', DEVICES, id);
        if (!res.ok) throw new Error(`push service answered ${res.status}`);
        sent += 1;
      } catch (err) {
        log.error('[push]', id, err.message);
      }
    }));
    return { sent, failed: list.length - sent };
  }

  return {
    key() {
      needKeys();
      return ok({ publicKey: config.vapid.publicKey });
    },
    async register(request) {
      needKeys();
      const body = await readJson(request);
      const subscription = checkSubscription(body.subscription);
      const id = sha256(subscription.endpoint).slice(0, 16);
      const name = String(body.name || 'Browser').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
      await store.pipe([['HSET', DEVICES, id, JSON.stringify({ name, createdAt: new Date(now()).toISOString(), subscription })], bump('devices')]);
      return ok({ id });
    },
    async list() {
      return ok({ devices: (await devices()).map(({ id, name, createdAt }) => ({ id, name, createdAt })) });
    },
    async remove(id) {
      const [gone] = await store.pipe([['HDEL', DEVICES, id], bump('devices')]);
      if (!gone) throw new HttpError(404, 'not_found', 'That device is not registered.');
      return ok();
    },
    async test() {
      needKeys();
      return ok(await send({ type: 'test', title: 'BLOK notifications work', body: 'You will get one like this for each new brief.' }));
    },
    briefCreated: (b) => send({
      type: 'brief.created', id: b.id, title: `New brief from ${b.name}`, body: `${TYPES[b.projectType]}, ${BUDGETS[b.budget]}`,
    }),
    // Same id as the first message, so the browser puts this one in its place.
    briefWithdrawn: (b) => send({
      type: 'brief.withdrawn', id: b.id, title: `${b.name} took their brief back`, body: 'If they send it again, it arrives as a new one.',
    }),
  };
}
