// Tests for taking a brief back, through the same entry the hosts use.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import { memoryRedis } from '../scripts/memory-redis.mjs';
import { createApp } from '../server/app.js';

const MINUTE = 60e3;
const FORM = { name: 'Ada Lovelace', email: 'ada@example.com', projectType: 'business', budget: '1k-2k', message: 'We need a booking site with a gallery.' };
const ec = crypto.createECDH('prime256v1');
ec.generateKeys();

async function setup({ onRedis = () => {} } = {}) {
  const clock = { at: Date.UTC(2026, 11, 22, 12, 0, 0) };
  const redis = memoryRedis({ now: () => clock.at });
  const outside = [];
  const handle = createApp({
    env: {
      KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', BRIEF_IP_SALT: 'salt-salt-salt-salt', ADMIN_USERNAME: 'tester', ADMIN_PASSWORD: 'only-for-tests-1234',
      VAPID_PUBLIC_KEY: ec.getPublicKey('base64url'), VAPID_PRIVATE_KEY: ec.getPrivateKey('base64url'), BRIEF_NOTIFY_WEBHOOK_URL: 'https://hook.test/in',
    },
    fetchImpl: async (url, init) => {
      if (!url.startsWith('https://redis.test')) { outside.push({ url, body: init.body }); return new Response(null, { status: 201 }); }
      const command = JSON.parse(init.body);
      onRedis(command, redis);
      const out = redis.rest(url.slice('https://redis.test'.length), command);
      return Response.json(out.body, { status: out.status });
    },
    now: () => clock.at, log: { error() {} },
  });
  async function call(method, path, body, { token, ip = '203.0.113.7' } = {}) {
    const res = await handle(new Request(`https://blok.test/api${path}`, {
      method, headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body),
    }), { ip });
    return { status: res.status, headers: res.headers, body: res.status === 204 ? null : await res.json() };
  }
  const { token } = (await call('POST', '/auth/login', { username: 'tester', password: 'only-for-tests-1234', client: 'app', device: 'Phone' })).body;
  const admin = (method, path, body) => call(method, path, body, { token });
  const send = async (extra) => { const { body } = await call('POST', '/brief', { ...FORM, ...extra }); return { id: body.id, token: body.unsend.token, seconds: body.unsend.seconds }; };
  const unsend = ({ id, token: key }, options) => call('POST', '/brief/unsend', { id, token: key }, options);
  return { clock, redis, outside, call, admin, send, unsend };
}

test('the sender can take a brief back, and sending it again leaves one brief', async () => {
  const { clock, redis, admin, send, unsend } = await setup();
  const first = await send();
  assert.equal(first.seconds, 3600);
  clock.at += 5 * MINUTE;
  assert.equal((await unsend(first)).status, 200);
  assert.equal((await unsend(first)).status, 200, 'a repeat is not an error');

  let list = (await admin('GET', '/briefs')).body;
  assert.deepEqual([list.briefs.length, list.unread, list.counts.new], [0, 0, 0]);
  assert.deepEqual([...redis.db.keys()].filter((k) => k.includes(first.id)), [`withdrawn:${first.id}`]);
  assert.match(redis.run(['GET', `withdrawn:${first.id}`]), /^[a-f0-9]{64}$/, 'nothing about the sender stays');

  const again = await send({ message: 'We need a booking site, and a shop.' });
  list = (await admin('GET', '/briefs')).body;
  assert.deepEqual(list.briefs.map((b) => b.id), [again.id]);
  assert.notEqual(again.id, first.id);
});

test('only the token takes it back, and the token is never stored or shown', async () => {
  const { redis, outside, admin, send, unsend } = await setup();
  const one = await send(), two = await send();
  for (const token of ['', 'x', two.token, null, 5, ['a']]) assert.equal((await unsend({ id: one.id, token })).status, 404);
  for (const id of ['brief_none_1234', '../offers', null]) assert.equal((await unsend({ id, token: one.token })).status, 404);
  assert.equal((await admin('GET', '/briefs')).body.briefs.length, 2);

  const hash = crypto.createHash('sha256').update(one.token).digest('hex');
  assert.ok(!JSON.stringify([...redis.db.values()].filter((v) => typeof v === 'string')).includes(one.token));
  const seen = JSON.stringify([(await admin('GET', '/briefs')).body, (await admin('GET', `/briefs/${one.id}`)).body, (await admin('PATCH', `/briefs/${one.id}`, { read: true })).body, outside]);
  assert.ok(!seen.includes(one.token) && !seen.includes(hash) && !seen.includes('unsendHash'));
  assert.equal((await unsend(one)).status, 200, 'reading a brief does not stop its sender');
});

test('it ends after an hour', async () => {
  const { clock, admin, send, unsend } = await setup();
  const early = await send(), late = await send();
  clock.at += 60 * MINUTE - 1;
  assert.equal((await unsend(early)).status, 200);
  clock.at += 1;
  const res = await unsend(late);
  assert.deepEqual([res.status, res.body.error], [410, 'too_late']);
  assert.equal((await admin('GET', '/briefs')).body.briefs.length, 1);
});

test('a brief someone has worked on stays', async () => {
  const { admin, send, unsend } = await setup();
  const moved = await send(), noted = await send();
  await admin('PATCH', `/briefs/${moved.id}`, { status: 'replied' });
  await admin('POST', `/briefs/${noted.id}/notes`, { text: 'Called them.' });
  for (const b of [moved, noted]) assert.deepEqual([(await unsend(b)).body.error, (await admin('GET', `/briefs/${b.id}`)).status], ['in_progress', 200]);
});

test('a reply made at the same moment wins over the delete', async () => {
  let id = null;
  const { admin, send, unsend } = await setup({
    onRedis(command, redis) {
      if (!id || command[0] !== 'EVAL') return;
      const key = `brief:${id}`;
      id = null;
      redis.run(['SET', key, JSON.stringify({ ...JSON.parse(redis.run(['GET', key])), status: 'replied' })]);
    },
  });
  const brief = await send();
  id = brief.id;
  assert.equal((await unsend(brief)).body.error, 'in_progress');
  assert.equal((await admin('GET', `/briefs/${brief.id}`)).body.brief.status, 'replied');
});

test('an old link says the brief was taken back, for a week', async () => {
  const { clock, admin, send, unsend } = await setup();
  const brief = await send();
  await unsend(brief);
  for (const [method, body] of [['GET'], ['PATCH', { read: true }], ['DELETE']]) {
    const res = await admin(method, `/briefs/${brief.id}`, body);
    assert.deepEqual([res.status, res.body.error, res.body.withdrawn], [404, 'not_found', true]);
    assert.match(res.body.message, /took this brief back/);
  }
  clock.at += 8 * 24 * 60 * MINUTE;
  const token = (await admin('GET', `/briefs/${brief.id}`)).body;
  assert.equal(token.withdrawn, false);
});

test('devices and the webhook hear about it, without the answers', async () => {
  const { outside, admin, send, unsend } = await setup();
  const device = crypto.createECDH('prime256v1');
  device.generateKeys();
  await admin('POST', '/push/devices', { name: 'Laptop', subscription: { endpoint: 'https://push.example.com/a', keys: { p256dh: device.getPublicKey('base64url'), auth: crypto.randomBytes(16).toString('base64url') } } });
  const brief = await send();
  outside.length = 0;
  await unsend(brief);
  assert.deepEqual(outside.map((o) => o.url).sort(), ['https://hook.test/in', 'https://push.example.com/a']);
  assert.deepEqual(JSON.parse(outside.find((o) => o.url.includes('hook')).body), { event: 'brief.withdrawn', brief: { id: brief.id } });
  outside.length = 0;
  await unsend(brief);
  assert.equal(outside.length, 0, 'a repeat is not announced again');
});

test('the use of a code is taken off again', async () => {
  const { admin, send, unsend } = await setup();
  await admin('POST', '/offers/codes', { code: 'INSTA10', percent: 10, on: true });
  const uses = async () => (await admin('GET', '/offers/settings')).body.codes[0].uses;
  const brief = await send({ code: 'insta10' });
  assert.equal(await uses(), 1);
  await unsend(brief);
  await unsend(brief);
  assert.equal(await uses(), 0);
});

test('tries are limited per network, and only POST is taken', async () => {
  const { call, send, unsend } = await setup();
  const brief = await send();
  assert.equal((await call('GET', '/brief/unsend')).status, 405);
  for (let i = 0; i < 10; i++) assert.equal((await unsend({ id: brief.id, token: 'guess' })).status, 404);
  const res = await unsend(brief);
  assert.equal(res.status, 429);
  assert.ok(Number(res.headers.get('retry-after')) > 0);
  assert.equal((await unsend(brief, { ip: '198.51.100.1' })).status, 200);
});

test('a brief is deleted a year after the last work on it, unless its sender became a client', async () => {
  const { clock, redis, call, admin, send } = await setup();
  const DAY = 24 * 3600e3;
  const quiet = await send(), client = await send({ email: 'b@example.com' }), paid = await send({ email: 'c@example.com' }), worked = await send({ email: 'd@example.com' });
  await admin('PATCH', `/briefs/${client.id}`, { status: 'live' });
  await admin('PATCH', `/briefs/${paid.id}`, { order: { price: 400, paid: 400 }, status: 'closed' });
  clock.at += 200 * DAY;
  const { body } = await call('POST', '/auth/login', { username: 'tester', password: 'only-for-tests-1234', client: 'app', device: 'Phone' });
  await call('POST', `/briefs/${worked.id}/notes`, { text: 'Called them.' }, { token: body.token });
  clock.at += 164 * DAY;
  await call('POST', '/visit', { path: '/' });
  assert.ok(redis.run(['GET', `brief:${quiet.id}`]), 'still there after 364 days');
  clock.at += 2 * DAY;
  await call('POST', '/visit', { path: '/' });
  assert.equal(redis.run(['GET', `brief:${quiet.id}`]), null);
  const again = (await call('POST', '/auth/login', { username: 'tester', password: 'only-for-tests-1234', client: 'app', device: 'Phone' })).body.token;
  const left = (await call('GET', '/briefs', undefined, { token: again })).body.briefs.map((b) => b.id).sort();
  assert.deepEqual(left, [client.id, paid.id, worked.id].sort());
});
