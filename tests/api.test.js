// Tests for the private API, visits, stats and notifications, through the same entry the hosts use.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import { memoryRedis } from '../scripts/memory-redis.mjs';
import { createApp } from '../server/app.js';
import { encrypt } from '../server/push.js';
import { deviceOf, sourceOf } from '../server/visits.js';

const USER = 'tester';
const PASS = 'only-for-tests-1234';
const ORIGIN = 'https://blok.test';
const CHROME = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36';
const START = Date.UTC(2026, 11, 22, 12, 0, 0);

const ec = crypto.createECDH('prime256v1');
ec.generateKeys();
const VAPID = { VAPID_PUBLIC_KEY: ec.getPublicKey('base64url'), VAPID_PRIVATE_KEY: ec.getPrivateKey('base64url') };

function setup(env = {}) {
  const clock = { at: START };
  const redis = memoryRedis({ now: () => clock.at });
  const pushed = [];
  const state = { pushStatus: 201 };
  const fetchImpl = async (url, init) => {
    if (url.startsWith('https://redis.test')) {
      const out = redis.rest(url.slice('https://redis.test'.length), JSON.parse(init.body));
      return Response.json(out.body, { status: out.status });
    }
    pushed.push({ url, init });
    return new Response(null, { status: state.pushStatus });
  };
  const handle = createApp({
    env: { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', BRIEF_IP_SALT: 'salt-salt-salt-salt', ADMIN_USERNAME: USER, ADMIN_PASSWORD: PASS, ...env },
    fetchImpl, now: () => clock.at, log: { error() {} },
  });
  async function call(method, path, { body, token, headers = {}, ip = '203.0.113.7', country = 'TR' } = {}) {
    const res = await handle(new Request(ORIGIN + path, {
      method,
      headers: { 'user-agent': CHROME, ...(body ? { 'content-type': 'application/json' } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    }), { ip, country });
    const text = await res.text();
    return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
  }
  const login = async (client = 'app') => call('POST', '/api/auth/login', { body: { username: USER, password: PASS, client, device: 'Phone' } });
  const signedIn = async () => (await login()).body.token;
  return { clock, redis, pushed, state, call, login, signedIn };
}

const FORM = { name: 'Ada Lovelace', email: 'ada@example.com', projectType: 'business', budget: '1k-2k', message: 'We need a booking site with a gallery.', website: '' };
const same = { origin: ORIGIN };

// Sign-in

test('sign-in fails closed when any setting is missing, short or a placeholder', async () => {
  const cases = [{ ADMIN_USERNAME: '' }, { ADMIN_USERNAME: 'admin' }, { ADMIN_PASSWORD: '' }, { ADMIN_PASSWORD: 'admin' }, { ADMIN_PASSWORD: 'your-password' }, { BRIEF_IP_SALT: '' }, { KV_REST_API_URL: '' }];
  for (const env of cases) {
    const { call } = setup(env);
    for (const [username, password] of [['admin', 'admin'], ['', ''], [env.ADMIN_USERNAME ?? USER, env.ADMIN_PASSWORD ?? PASS]]) {
      const res = await call('POST', '/api/auth/login', { body: { username, password } });
      assert.equal(res.status, 503, JSON.stringify(env));
      assert.equal(res.body.error, 'not_configured');
    }
    assert.equal((await call('GET', '/api/briefs')).status, 503);
  }
});

test('every private route refuses a request without a session', async () => {
  const { call } = setup();
  for (const [m, p] of [['GET', '/briefs'], ['POST', '/briefs'], ['GET', '/briefs/brief_abcd'], ['PATCH', '/briefs/brief_abcd'], ['DELETE', '/briefs/brief_abcd'], ['GET', '/stats'], ['GET', '/links'], ['POST', '/links'], ['DELETE', '/links/l_abc'], ['GET', '/auth/session'], ['GET', '/auth/sessions'], ['GET', '/social'], ['POST', '/social/refresh'], ['POST', '/social/plans'], ['PATCH', '/social/plans/s_abc'], ['PATCH', '/social/posts/6b2ea33d96e860329deaebe2'], ['DELETE', '/social/posts/6b2ea33d96e860329deaebe2'], ['GET', '/push/devices'], ['POST', '/push/devices'], ['POST', '/push/test'], ['GET', '/setup']]) {
    const res = await call(m, `/api${p}`, { body: m === 'GET' ? undefined : {} });
    assert.equal(res.status, 401, `${m} ${p}`);
    assert.equal(res.body.error, 'unauthorized');
  }
});

test('the app gets a bearer token, the dashboard an HttpOnly cookie', async () => {
  const { call, login } = setup();
  const app = await login('app');
  assert.equal(app.headers.get('set-cookie'), null);
  assert.equal((Date.parse(app.body.expiresAt) - START) / 86400000, 180);
  assert.equal((await call('GET', '/api/auth/session', { token: app.body.token })).body.user, USER);

  const web = await login('web');
  assert.equal(web.body.token, undefined);
  const cookie = web.headers.get('set-cookie');
  for (const part of ['HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/api']) assert.ok(cookie.includes(part), part);
  const headers = { cookie: cookie.split(';')[0] };
  assert.equal((await call('GET', '/api/briefs', { headers })).status, 200);
  assert.equal((await call('POST', '/api/push/test', { headers: { ...headers, origin: 'https://evil.test' } })).status, 403);
  assert.equal((await call('POST', '/api/auth/logout', { headers: { ...headers, ...same } })).status, 200);
  assert.equal((await call('GET', '/api/briefs', { headers })).status, 401);
});

test('wrong details are refused and the eleventh try is limited, per network', async () => {
  const { call, login } = setup();
  const bad = (ip) => call('POST', '/api/auth/login', { ip, body: { username: USER, password: 'wrong-wrong-wrong' } });
  for (let i = 0; i < 10; i++) assert.equal((await bad()).status, 401);
  const res = await bad();
  assert.equal(res.status, 429);
  assert.ok(Number(res.headers.get('retry-after')) > 0);
  assert.equal((await login()).status, 429);
  assert.equal((await bad('198.51.100.1')).status, 401);
});

test('a session renews on use, expires when unused, and ends when the password changes', async () => {
  const s = setup();
  const token = await s.signedIn();
  s.clock.at += 170 * 86400000;
  assert.equal((await s.call('GET', '/api/briefs', { token })).status, 200);
  s.clock.at += 170 * 86400000;
  assert.equal((await s.call('GET', '/api/briefs', { token })).status, 200);
  s.clock.at += 181 * 86400000;
  assert.equal((await s.call('GET', '/api/briefs', { token })).status, 401);

  const a = setup();
  const old = await a.signedIn();
  const handle = createApp({
    env: { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', BRIEF_IP_SALT: 'salt-salt-salt-salt', ADMIN_USERNAME: USER, ADMIN_PASSWORD: 'another-long-password' },
    fetchImpl: async (url, init) => Response.json(a.redis.rest(url.slice(18), JSON.parse(init.body)).body), now: () => START, log: { error() {} },
  });
  assert.equal((await handle(new Request(`${ORIGIN}/api/briefs`, { headers: { authorization: `Bearer ${old}` } }))).status, 401);
});

test('sign-ins can be listed and removed, and the database holds no usable token', async () => {
  const { call, signedIn, redis } = setup();
  const one = await signedIn();
  const two = await signedIn();
  assert.equal([...redis.db].some(([k, v]) => k.includes(one) || String(v).includes(one)), false);
  const { sessions } = (await call('GET', '/api/auth/sessions', { token: one })).body;
  assert.equal(sessions.length, 2);
  const other = sessions.find((x) => !x.current);
  assert.equal((await call('DELETE', `/api/auth/sessions/${other.id}`, { token: one })).status, 200);
  assert.equal((await call('GET', '/api/briefs', { token: two })).status, 401);
});

// Briefs

test('a brief sent by the form shows up, without its IP hash', async () => {
  const { call, signedIn } = setup();
  const sent = await call('POST', '/api/brief', { body: FORM });
  assert.equal(sent.status, 201);
  const token = await signedIn();
  const { body } = await call('GET', '/api/briefs', { token });
  assert.equal(body.briefs[0].id, sent.body.id);
  assert.equal(body.unread, 1);
  assert.equal(body.counts.new, 1);
  assert.equal(JSON.stringify(body).includes('ipHash'), false);
});

async function many(s, n) {
  const ids = [];
  for (let i = 0; i < n; i++) {
    s.clock.at += 60000;
    ids.push((await s.call('POST', '/api/brief', { ip: `10.0.0.${i}`, body: { ...FORM, name: `Person ${i}` } })).body.id);
  }
  return ids;
}

test('paging walks every brief once, even when a new one arrives in between', async () => {
  const s = setup();
  const ids = await many(s, 7);
  const token = await s.signedIn();
  const seen = [];
  let cursor = '';
  do {
    const { body } = await s.call('GET', `/api/briefs?limit=3${cursor && `&cursor=${encodeURIComponent(cursor)}`}`, { token });
    seen.push(...body.briefs.map((b) => b.id));
    if (!cursor) await many(s, 1);
    cursor = body.nextCursor;
  } while (cursor);
  assert.deepEqual(seen, ids.reverse());
});

test('since, status, unread and q filter the list, and bad values are refused', async () => {
  const s = setup();
  const ids = await many(s, 3);
  const token = await s.signedIn();
  const get = async (q) => (await s.call('GET', `/api/briefs?${q}`, { token })).body;
  const first = (await get('')).briefs.at(-1);
  assert.equal((await get(`since=${encodeURIComponent(first.createdAt)}`)).briefs.length, 2);
  await s.call('PATCH', `/api/briefs/${ids[0]}`, { token, body: { status: 'ordered' } });
  assert.deepEqual((await get('status=ordered,live')).briefs.map((b) => b.id), [ids[0]]);
  assert.equal((await get('unread=1')).briefs.length, 2);
  assert.equal((await get('q=person%201')).briefs.length, 1);
  for (const q of ['status=nope', 'limit=0', 'limit=1000', 'since=yesterday', 'cursor=x']) assert.equal((await get(q)).error, 'validation_failed', q);
});

test('status, read, order and notes can be changed and leave a history', async () => {
  const s = setup();
  const [id] = await many(s, 1);
  const token = await s.signedIn();
  const patch = (body) => s.call('PATCH', `/api/briefs/${id}`, { token, body });
  let b = (await patch({ status: 'ordered', order: { price: 1000, due: '2027-01-20' } })).body.brief;
  assert.deepEqual([b.status, b.order, b.history.length], ['ordered', { price: 1000, paid: null, due: '2027-01-20' }, 1]);
  assert.ok(b.readAt);
  b = (await patch({ order: { paid: 500.555 } })).body.brief;
  assert.deepEqual(b.order, { price: 1000, paid: 500.56, due: '2027-01-20' });
  b = (await patch({ read: false })).body.brief;
  assert.equal(b.readAt, null);
  b = (await s.call('POST', `/api/briefs/${id}/notes`, { token, body: { text: 'Called, wants a menu page.' } })).body.brief;
  assert.equal(b.notes.length, 1);
  b = (await s.call('DELETE', `/api/briefs/${id}/notes/${b.notes[0].id}`, { token })).body.brief;
  assert.equal(b.notes.length, 0);
  for (const bad of [{ status: 'won' }, { order: { price: -1 } }, { order: { price: '10' } }, { order: { due: '2027-02-31' } }, { read: 'yes' }, {}]) {
    assert.equal((await patch(bad)).status, 400, JSON.stringify(bad));
  }
});

test('two changes at once are both kept', async () => {
  const s = setup();
  const [id] = await many(s, 1);
  const token = await s.signedIn();
  await Promise.all([1, 2, 3].map((n) => s.call('POST', `/api/briefs/${id}/notes`, { token, body: { text: `Note ${n}` } })));
  assert.equal((await s.call('GET', `/api/briefs/${id}`, { token })).body.brief.notes.length, 3);
});

test('a brief can be added by hand and deleted for good', async () => {
  const { call, signedIn, redis } = setup();
  const token = await signedIn();
  assert.deepEqual(Object.keys((await call('POST', '/api/briefs', { token, body: { source: 'web' } })).body.fields).sort(), ['message', 'name', 'source']);
  const { brief } = (await call('POST', '/api/briefs', { token, body: { name: 'Bakery', source: 'whatsapp', message: 'Menu site' } })).body;
  assert.equal(brief.source, 'whatsapp');
  assert.equal((await call('DELETE', `/api/briefs/${brief.id}`, { token })).status, 200);
  assert.equal(redis.db.has(`brief:${brief.id}`), false);
  assert.equal((await call('GET', `/api/briefs/${brief.id}`, { token })).status, 404);
  assert.equal((await call('PATCH', `/api/briefs/${brief.id}`, { token, body: { read: true } })).status, 404);
});

// Visits and stats

test('visitors count once a day, views each time, and a brief carries its source', async () => {
  const s = setup();
  const visit = (body, extra = {}) => s.call('POST', '/api/visit', { body, headers: same, ...extra });
  await visit({ type: 'view', path: '/', referrer: 'https://www.google.com.tr/search' });
  await visit({ type: 'view', path: '/tr/' });
  await visit({ type: 'event', name: 'saw_brief' });
  await visit({ type: 'event', name: 'saw_brief' });
  await visit({ type: 'event', name: 'not_a_thing' });
  await visit({ type: 'view', path: '/', utm: 'Instagram' }, { ip: '198.51.100.1', country: 'DE' });
  await visit({ type: 'view', path: '/' }, { headers: { origin: 'https://evil.test' } });
  await visit({ type: 'view', path: '/' }, { headers: { ...same, 'user-agent': 'Googlebot/2.1' } });
  const { id } = (await s.call('POST', '/api/brief', { body: FORM })).body;

  const token = await s.signedIn();
  const { body } = await s.call('GET', '/api/stats?days=7', { token });
  assert.deepEqual([body.totals.visitors, body.totals.views, body.totals.briefs], [2, 3, 1]);
  assert.deepEqual(body.sources, [{ name: 'google.com', visitors: 1, briefs: 1, link: null }, { name: 'instagram', visitors: 1, briefs: 0, link: null }]);
  assert.deepEqual(body.funnel.map((f) => f.visitors), [2, 1, 0, 1]);
  assert.equal(body.actions.length, 0);
  assert.equal(body.trackingSince, '2026-12-22');
  assert.equal(body.series.length, 7);
  assert.deepEqual((await s.call('GET', `/api/briefs/${id}`, { token })).body.brief.visit, { source: 'google.com', country: 'TR', device: 'desktop' });
});

test('nothing that identifies a visitor outlives 48 hours', async () => {
  const s = setup();
  await s.call('POST', '/api/visit', { body: { type: 'view', path: '/' }, headers: same });
  assert.equal([...s.redis.db.values()].some((v) => JSON.stringify(v instanceof Map ? [...v] : v).includes('203.0.113.7')), false);
  s.clock.at += 49 * 3600000;
  assert.equal(s.redis.run(['GET', 'salt:2026-12-22']), null);
  assert.deepEqual(s.redis.run(['HGETALL', 'seen:2026-12-22']), []);
  assert.ok(s.redis.run(['HGETALL', 'day:2026-12-22']).length > 0);
});

test('orders and reply time come from the history', async () => {
  const s = setup();
  const ids = await many(s, 2);
  const token = await s.signedIn();
  s.clock.at += 59 * 60000;
  await s.call('PATCH', `/api/briefs/${ids[1]}`, { token, body: { status: 'replied' } });
  await s.call('PATCH', `/api/briefs/${ids[1]}`, { token, body: { status: 'ordered', order: { price: 1000 } } });
  const { totals, trackingSince } = (await s.call('GET', '/api/stats', { token })).body;
  assert.deepEqual([totals.orders, totals.orderedValue, totals.medianReplyMinutes], [1, 1000, 59]);
  assert.equal(trackingSince, null);
  assert.equal((await s.call('GET', '/api/stats?days=8', { token })).status, 400);
});

test('sources and devices are named from the referrer and browser', () => {
  assert.equal(sourceOf({ referrer: 'https://l.instagram.com/x' }, 'blok.test'), 'instagram.com');
  assert.equal(sourceOf({ referrer: 'https://blok.test/tr/' }, 'blok.test'), 'direct');
  assert.equal(sourceOf({ referrer: 'https://google.com.evil.test/' }, 'blok.test'), 'google.com.evil.test');
  assert.equal(sourceOf({ referrer: 'javascript:1', utm: '<b>' }, 'x'), 'b');
  assert.equal(deviceOf('Mozilla/5.0 (Linux; Android 16; A059P) Mobile Safari'), 'mobile');
  assert.equal(deviceOf('Mozilla/5.0 (iPad; CPU OS 18)'), 'tablet');
});

// Notifications

test('encryption matches the worked example in RFC 8291', () => {
  const out = encrypt(Buffer.from('When I grow up, I want to be a watermelon'), {
    p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg',
  }, { salt: Buffer.from('DGv6ra1nlYgDCS1FRnbzlw', 'base64url'), privateKey: Buffer.from('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', 'base64url') });
  assert.equal(out.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

const SUB = { endpoint: 'https://push.example.com/abc', keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' } };

test('a new brief notifies registered browsers and drops the ones that are gone', async () => {
  const s = setup(VAPID);
  const token = await s.signedIn();
  assert.equal((await s.call('POST', '/api/push/devices', { token, body: { name: 'Laptop', subscription: SUB } })).status, 200);
  assert.equal((await s.call('POST', '/api/brief', { body: FORM })).status, 201);
  assert.equal(s.pushed.length, 1);
  const [, jwt] = s.pushed[0].init.headers.Authorization.match(/^vapid t=([^,]+), k=/);
  const [h, p, sig] = jwt.split('.');
  const pub = ec.getPublicKey();
  const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
  assert.ok(crypto.verify('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://push.example.com');

  s.state.pushStatus = 410;
  assert.equal((await s.call('POST', '/api/brief', { ip: '1.1.1.1', body: FORM })).status, 201);
  assert.equal((await s.call('GET', '/api/push/devices', { token })).body.devices.length, 0);
});

test('push refuses unsafe endpoints and says when it has no keys', async () => {
  const s = setup(VAPID);
  const token = await s.signedIn();
  for (const endpoint of ['http://push.example.com/a', 'https://127.0.0.1/a', 'https://localhost/a', 'https://push.example.com:8443/a', 'nope']) {
    assert.equal((await s.call('POST', '/api/push/devices', { token, body: { subscription: { ...SUB, endpoint } } })).status, 400, endpoint);
  }
  const off = setup();
  assert.equal((await off.call('GET', '/api/push/key', { token: await off.signedIn() })).body.error, 'push_not_configured');
});

// Hosts

test('both host entries answer, and a rewritten path still finds its route', async () => {
  const vercel = (await import('../api/index.js')).default;
  assert.equal((await vercel.fetch(new Request('https://x.test/api/brief'))).status, 405);
  assert.equal((await vercel.fetch(new Request('https://x.test/api/index?__path=brief'))).status, 405);
  assert.equal((await vercel.fetch(new Request('https://x.test/api/auth/login', { method: 'POST' }))).status, 503);
  const netlify = await import('../netlify/functions/api.mjs');
  assert.equal((await netlify.default(new Request('https://x.test/api/brief'), { ip: '1.1.1.1' })).status, 405);
  assert.equal(netlify.config.path, '/api/*');
  assert.equal((await vercel.fetch(new Request('https://x.test/api/portfolio'))).status, 404);
});

test('unknown API addresses and methods get a short JSON error that search engines skip', async () => {
  const { call } = setup();
  for (const [method, path, status] of [['GET', '/api', 404], ['GET', '/api/', 404], ['GET', '/api/nope', 404], ['POST', '/api/nope/%E0%A4%A', 404], ['GET', '/api/auth/login', 405], ['GET', '/api/brief', 405], ['GET', '/api/briefs/', 401]]) {
    const { status: got, headers, body } = await call(method, path);
    assert.equal(got, status, path);
    assert.match(headers.get('content-type'), /json/);
    assert.equal(headers.get('x-robots-tag'), 'noindex, nofollow', path);
    assert.equal(body.ok, false);
    assert.ok(body.error && body.message, path);
  }
});

test('the admin pages are noindex on both hosts, with and without a trailing path', async () => {
  const { readFile } = await import('node:fs/promises');
  const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
  const { headers, rewrites } = JSON.parse(await read('vercel.json'));
  const matching = (list, path) => list.filter((r) => new RegExp(`^${r.source}$`).test(path));
  for (const path of ['/admin', '/admin/', '/admin/index.html', '/admin/js/main.js', '/api', '/api/briefs']) {
    assert.ok(matching(headers, path).some((r) => r.headers.some((x) => x.key === 'X-Robots-Tag' && x.value.includes('noindex'))), path);
  }
  const page = rewrites.filter((r) => r.destination === '/admin/index.html');
  assert.equal(matching(page, '/admin/nope/deeper').length, 1);
  assert.equal(matching(page, '/admin/js/gone.js').length, 0);
  assert.match(await read('netlify.toml'), /for = "\/admin\/\*"\s+\[headers\.values\]\s+X-Robots-Tag = "noindex, nofollow"/);
  assert.match(await read('public/admin/index.html'), /<meta name="robots" content="noindex, nofollow">/);
});

test('a database failure is a 503, not a crash', async () => {
  const handle = createApp({
    env: { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', BRIEF_IP_SALT: 'salt-salt-salt-salt', ADMIN_USERNAME: USER, ADMIN_PASSWORD: PASS },
    fetchImpl: async () => { throw new Error('down'); }, log: { error() {} },
  });
  const res = await handle(new Request(`${ORIGIN}/api/briefs`, { headers: { authorization: `Bearer ${'a'.repeat(43)}` } }));
  assert.equal(res.status, 503);
});

test('the stats key reads the totals and nothing else', async () => {
  const key = 'k'.repeat(40);
  const s = setup({ STATS_KEY: key });
  assert.equal((await s.call('GET', '/api/stats', { token: key })).status, 200);
  assert.equal((await s.call('GET', '/api/stats', { token: `${key}x` })).status, 401);
  for (const path of ['/api/briefs', '/api/links', '/api/setup']) assert.equal((await s.call('GET', path, { token: key })).status, 401);
  assert.equal((await s.call('POST', '/api/stats', { token: key })).status, 401);
  assert.equal((await setup({ STATS_KEY: 'short' }).call('GET', '/api/stats', { token: 'short' })).status, 401);
});
