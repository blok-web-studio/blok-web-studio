// Instant alerts for the BLOK phone app over Firebase Cloud Messaging (HTTP v1). The message only says
// that something changed: the app then asks this server itself, so no brief passes through Google.

import { bump } from './changes.js';
import { HttpError, invalid, ok, readJson, sha256 } from './http.js';

const PHONES = 'push:phones';
const SCOPE = 'https://www.googleapis.com/auth/firebase.messaging';
const b64 = (value) => Buffer.from(value).toString('base64url');

export function createFcm({ store, config, now, fetchImpl, log }) {
  let cached = null;

  async function accessToken() {
    if (cached && cached.until > now()) return cached.token;
    const { client_email: email, private_key: pem, token_uri: url } = config.fcm;
    // Web Crypto, so this also runs where node:crypto cannot sign.
    const { subtle } = globalThis.crypto;
    const der = Buffer.from(pem.replace(/-----[^-]+-----|\s/g, ''), 'base64');
    const alg = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    const key = await subtle.importKey('pkcs8', der, alg, false, ['sign']);
    const iat = Math.floor(now() / 1000);
    const claim = `${b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64(JSON.stringify({ iss: email, scope: SCOPE, aud: url, iat, exp: iat + 3600 }))}`;
    const assertion = `${claim}.${b64(await subtle.sign(alg.name, key, Buffer.from(claim)))}`;
    const res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }).toString(),
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) throw new Error(`Google sign-in answered ${res.status}`);
    const answer = await res.json();
    cached = { token: answer.access_token, until: now() + (answer.expires_in - 300) * 1000 };
    return cached.token;
  }

  async function send(data) {
    if (!config.fcm) return { sent: 0, failed: 0 };
    const flat = await store.cmd('HGETALL', PHONES);
    const list = Array.from({ length: flat.length / 2 }, (_, i) => ({ id: flat[i * 2], ...JSON.parse(flat[i * 2 + 1]) }));
    if (!list.length) return { sent: 0, failed: 0 };
    let sent = 0;
    try {
      const auth = `Bearer ${await accessToken()}`;
      const url = `https://fcm.googleapis.com/v1/projects/${config.fcm.project_id}/messages:send`;
      await Promise.all(list.map(async ({ id, token }) => {
        try {
          const res = await fetchImpl(url, {
            method: 'POST',
            headers: { Authorization: auth, 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: { token, data, android: { priority: 'HIGH', ttl: '86400s' } } }),
            signal: AbortSignal.timeout(3500),
          });
          if (res.status === 404) await store.cmd('HDEL', PHONES, id); // the app was removed
          if (!res.ok) throw new Error(`FCM answered ${res.status}`);
          sent += 1;
        } catch (err) {
          log.error('[fcm]', id, err.message);
        }
      }));
    } catch (err) {
      log.error('[fcm]', err.message);
    }
    return { sent, failed: list.length - sent };
  }

  return {
    async register(request) {
      if (!config.fcm) throw new HttpError(503, 'push_not_configured', 'Instant alerts need FCM_SERVICE_ACCOUNT on the server.');
      const body = await readJson(request);
      const token = String(body.token || '');
      if (!/^[\w:.-]{20,4096}$/.test(token)) throw invalid({ token: 'Send the token Firebase gave the app.' });
      const name = String(body.name || 'Phone').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 80);
      const id = sha256(token).slice(0, 16);
      await store.pipe([['HSET', PHONES, id, JSON.stringify({ name, token })], bump('devices')]);
      return ok({ id });
    },
    briefCreated: (b) => send({ type: 'brief.created', id: b.id }),
    briefWithdrawn: (b) => send({ type: 'brief.withdrawn', id: b.id }),
  };
}
