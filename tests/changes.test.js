// Tests for GET /api/changes: what moves which number, and what asking costs.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { memoryRedis } from '../scripts/memory-redis.mjs';
import { createApp } from '../server/app.js';

const ORIGIN = 'https://blok.test';
const LOGIN = { username: 'tester', password: 'only-for-tests-1234' };
const FORM = { name: 'Ada Lovelace', email: 'ada@example.com', projectType: 'business', budget: '1k-2k', message: 'We need a booking site with a gallery.', website: '' };

async function setup() {
  const clock = { at: Date.UTC(2026, 11, 22, 12) }, spent = [];
  const redis = memoryRedis({ now: () => clock.at });
  const handle = createApp({
    env: { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', BRIEF_IP_SALT: 'salt-salt-salt-salt', ADMIN_USERNAME: LOGIN.username, ADMIN_PASSWORD: LOGIN.password },
    now: () => clock.at, log: { error(...e) { throw new Error(e.join(' ')); } },
    fetchImpl: async (url, init) => {
      const path = url.slice('https://redis.test'.length), body = JSON.parse(init.body);
      spent.push(...(path ? body : [body]));
      const out = redis.rest(path, body);
      return Response.json(out.body, { status: out.status });
    },
  });
  let token;
  async function call(method, path, body) {
    const res = await handle(new Request(`${ORIGIN}/api${path}`, {
      method, headers: { origin: ORIGIN, 'user-agent': 'Mozilla/5.0 Chrome/140', ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body),
    }), { ip: '203.0.113.7', country: 'TR' });
    const text = await res.text();
    return { status: res.status, ...(text && JSON.parse(text)) };
  }
  token = (await call('POST', '/auth/login', { ...LOGIN, client: 'app' })).token;
  /** The kinds whose number moved while `work` ran. */
  async function moved(work) {
    const before = (await call('GET', '/changes')).changes;
    const out = await work();
    assert.ok(out.status < 300, JSON.stringify(out));
    const after = (await call('GET', '/changes')).changes;
    return Object.keys(after).filter((k) => after[k] !== before[k]);
  }
  return { clock, spent, call, moved, signOut: () => { token = null; } };
}

test('asking costs one Redis command, and the session answer carries the same numbers', async () => {
  const s = await setup();
  const from = s.spent.length;
  const { changes } = await s.call('GET', '/changes');
  assert.equal(s.spent.length - from, 1);
  assert.deepEqual(changes, { briefs: 0, offers: 0, links: 0, visits: 0, devices: 1, social: 0, day: '2026-12-22' });
  assert.deepEqual((await s.call('GET', '/auth/session')).changes, changes);
  s.clock.at += 24 * 3600e3;
  assert.equal((await s.call('GET', '/changes')).changes.day, '2026-12-23');
});

test('every write moves its own number, and reading moves none', async () => {
  const s = await setup();
  let sent;
  assert.deepEqual(await s.moved(async () => (sent = await s.call('POST', '/brief', FORM))), ['briefs']);
  const path = `/briefs/${sent.id}`;
  assert.deepEqual(await s.moved(() => s.call('PATCH', path, { read: true })), ['briefs']);
  assert.deepEqual(await s.moved(() => s.call('POST', `${path}/notes`, { text: 'Call them' })), ['briefs']);
  assert.deepEqual(await s.moved(() => s.call('PATCH', path, { status: 'ordered' })), ['briefs', 'offers']);
  assert.deepEqual(await s.moved(() => s.call('DELETE', path)), ['briefs']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/briefs', { name: 'By hand', source: 'email', message: 'Hello' })), ['briefs']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/offers/codes', { code: 'TEN', percent: 10, on: true })), ['offers']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/brief', { ...FORM, code: 'TEN' })), ['briefs', 'offers']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/links', { name: 'Bio' })), ['links']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/visit', { type: 'view', path: '/' })), ['visits']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/visit', { type: 'event', name: 'saw_brief' })), ['visits']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/visit', { type: 'event', name: 'saw_brief' })), []);
  assert.deepEqual(await s.moved(() => s.call('POST', '/auth/login', { ...LOGIN, client: 'web' })), ['devices']);
  assert.deepEqual(await s.moved(() => s.call('POST', '/social/plans', { title: 'Tool drop', platform: 'tiktok' })), ['social']);
  for (const read of ['/briefs', '/stats?days=30', '/offers/settings', '/links', '/auth/sessions']) assert.deepEqual(await s.moved(() => s.call('GET', read)), []);
});

test('unsending a brief moves the briefs number', async () => {
  const s = await setup();
  const { id, unsend } = await s.call('POST', '/brief', FORM);
  assert.deepEqual(await s.moved(() => s.call('POST', '/brief/unsend', { id, token: unsend.token })), ['briefs']);
});

test('only someone signed in can ask', async () => {
  const s = await setup();
  s.signOut();
  assert.equal((await s.call('GET', '/changes')).status, 401);
});
