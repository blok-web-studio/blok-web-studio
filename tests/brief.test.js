// Tests for POST /api/brief validation, storage, rate limiting and notifications.
// Run with: npm test   (node --test, no dependencies)

import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  createBriefHandler,
  createWebhookNotifier,
  hashIp,
  validateBrief,
  LIMITS,
  INDEX_KEY,
} from '../api/_brief-core.js';
import { createRestStore } from '../api/_brief-store.js';

const SALT = 'test-salt-not-a-secret';

// In-memory stand-in for the REST store. `failing` makes every call throw.
function memoryStore({ failing = false } = {}) {
  const data = new Map();
  const zsets = new Map();
  const guard = () => {
    if (failing) throw new Error('store unavailable');
  };
  return {
    data,
    zsets,
    async incr(key) {
      guard();
      const next = (Number(data.get(key)) || 0) + 1;
      data.set(key, next);
      return next;
    },
    async expire() {
      guard();
      return 1;
    },
    async set(key, value) {
      guard();
      data.set(key, value);
      return 'OK';
    },
    async zadd(key, score, member) {
      guard();
      const set = zsets.get(key) || new Map();
      set.set(member, score);
      zsets.set(key, set);
      return 1;
    },
  };
}

const silentLog = { error() {} };

function makeHandler(overrides = {}) {
  return createBriefHandler({
    store: memoryStore(),
    ipSalt: SALT,
    log: silentLog,
    newId: () => 'brief_test_id',
    now: () => Date.UTC(2026, 11, 22, 12, 0, 0),
    ...overrides,
  });
}

const VALID = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  company: 'Analytical Engines',
  phone: '+90 506 781 46 86',
  projectType: 'business',
  budget: '1k-2k',
  timeline: '1-month',
  message: 'We need a booking site with three service pages and a gallery.',
  website: '',
};

function request({ method = 'POST', body, raw, headers = {} } = {}) {
  const init = {
    method,
    headers: {
      'content-type': 'application/json',
      'x-forwarded-for': '203.0.113.7',
      ...headers,
    },
  };
  if (method !== 'GET' && method !== 'OPTIONS') {
    init.body = raw !== undefined ? raw : JSON.stringify(body);
  }
  return new Request('https://blok.test/api/brief', init);
}

async function call(handler, opts) {
  const res = await handler(request(opts));
  const text = await res.text();
  return { status: res.status, headers: res.headers, body: text ? JSON.parse(text) : null };
}

// ── Validation ───────────────────────────────────────────────

test('a complete brief passes and is trimmed', () => {
  const result = validateBrief({ ...VALID, name: '  Ada Lovelace  ', timeline: '' });
  assert.equal(result.ok, true);
  assert.equal(result.value.name, 'Ada Lovelace');
  assert.equal(result.value.timeline, null);
});

test('optional fields may be left out', () => {
  const { company, phone, timeline, ...required } = VALID;
  const result = validateBrief(required);
  assert.equal(result.ok, true);
  assert.equal(result.value.company, '');
  assert.equal(result.value.phone, '');
});

test('every required field reports its own error', () => {
  const result = validateBrief({});
  assert.equal(result.ok, false);
  assert.deepEqual(Object.keys(result.errors).sort(), [
    'budget',
    'email',
    'message',
    'name',
    'projectType',
  ]);
});

test('name length is bounded', () => {
  assert.equal(validateBrief({ ...VALID, name: 'A' }).ok, false);
  assert.equal(validateBrief({ ...VALID, name: 'AB' }).ok, true);
  assert.equal(validateBrief({ ...VALID, name: 'x'.repeat(LIMITS.nameMax) }).ok, true);
  assert.equal(validateBrief({ ...VALID, name: 'x'.repeat(LIMITS.nameMax + 1) }).errors.name !== undefined, true);
});

test('name rejects control characters', () => {
  assert.equal(validateBrief({ ...VALID, name: 'Ada\u0000Lovelace' }).errors.name !== undefined, true);
});

test('email must look like an address and fit the length limit', () => {
  for (const email of ['ada', 'ada@', 'ada@example', 'a b@example.com']) {
    assert.ok(validateBrief({ ...VALID, email }).errors.email, `expected ${email} to fail`);
  }
  const longEmail = `${'a'.repeat(250)}@example.com`;
  assert.ok(validateBrief({ ...VALID, email: longEmail }).errors.email);
});

test('project type and budget must come from the lists', () => {
  const result = validateBrief({ ...VALID, projectType: 'rocket-ship', budget: 'a lot' });
  assert.ok(result.errors.projectType);
  assert.ok(result.errors.budget);
});

test('timeline is optional but must come from the list when given', () => {
  assert.equal(validateBrief({ ...VALID, timeline: 'whenever' }).errors.timeline !== undefined, true);
  assert.equal(validateBrief({ ...VALID, timeline: 'asap' }).ok, true);
});

test('phone accepts digits and separators only', () => {
  assert.equal(validateBrief({ ...VALID, phone: '+1 (555) 010-9999' }).ok, true);
  assert.ok(validateBrief({ ...VALID, phone: '<script>' }).errors.phone);
  assert.ok(validateBrief({ ...VALID, phone: '12345' }).errors.phone);
});

test('message length boundaries', () => {
  const min = 'x'.repeat(LIMITS.messageMin);
  const max = 'x'.repeat(LIMITS.messageMax);
  assert.equal(validateBrief({ ...VALID, message: 'x'.repeat(LIMITS.messageMin - 1) }).ok, false);
  assert.equal(validateBrief({ ...VALID, message: min }).ok, true);
  assert.equal(validateBrief({ ...VALID, message: max }).ok, true);
  assert.equal(validateBrief({ ...VALID, message: max + 'x' }).ok, false);
});

test('message keeps line breaks but rejects other control characters', () => {
  assert.equal(validateBrief({ ...VALID, message: 'Line one\nLine two\tok' }).ok, true);
  assert.equal(validateBrief({ ...VALID, message: 'Bad\u0007 bell here' }).ok, false);
});

// ── Endpoint ─────────────────────────────────────────────────

test('a valid brief is stored under its own key with a timestamp and id', async () => {
  const store = memoryStore();
  const handler = makeHandler({ store });
  const res = await call(handler, { body: VALID });

  assert.equal(res.status, 201);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.id, 'brief_test_id');
  assert.equal(res.body.createdAt, '2026-12-22T12:00:00.000Z');

  const stored = JSON.parse(store.data.get('brief:brief_test_id'));
  assert.equal(stored.id, 'brief_test_id');
  assert.equal(stored.createdAt, '2026-12-22T12:00:00.000Z');
  assert.equal(stored.status, 'new');
  assert.equal(stored.email, 'ada@example.com');
  assert.equal(stored.projectType, 'business');
  assert.equal(stored.honeypot, undefined);
  assert.equal(store.zsets.get(INDEX_KEY).get('brief_test_id'), Date.UTC(2026, 11, 22, 12, 0, 0));
});

test('the stored record holds a salted hash of the IP, never the address', async () => {
  const store = memoryStore();
  const handler = makeHandler({ store });
  await call(handler, { body: VALID, headers: { 'x-forwarded-for': '198.51.100.23, 10.0.0.1' } });

  const raw = store.data.get('brief:brief_test_id');
  assert.equal(raw.includes('198.51.100.23'), false);
  assert.equal(raw.includes('203.0.113.7'), false);
  const stored = JSON.parse(raw);
  assert.equal(stored.ipHash, hashIp('198.51.100.23', SALT));
  assert.match(stored.ipHash, /^[0-9a-f]{64}$/);
});

test('IP hashes depend on the salt', () => {
  assert.equal(hashIp('203.0.113.7', 'one'), hashIp('203.0.113.7', 'one'));
  assert.notEqual(hashIp('203.0.113.7', 'one'), hashIp('203.0.113.7', 'two'));
});

test('invalid briefs return field errors and store nothing', async () => {
  const store = memoryStore();
  const handler = makeHandler({ store });
  const res = await call(handler, { body: { ...VALID, email: 'nope', message: 'short' } });

  assert.equal(res.status, 400);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.error, 'validation_failed');
  assert.ok(res.body.fields.email);
  assert.ok(res.body.fields.message);
  assert.equal([...store.data.keys()].some((k) => k.startsWith('brief:brief_')), false);
  assert.equal(store.zsets.size, 0);
});

test('a filled honeypot reports success and stores nothing', async () => {
  const store = memoryStore();
  const handler = makeHandler({ store });
  const res = await call(handler, { body: { ...VALID, website: 'https://spam.example' } });

  assert.equal(res.status, 201);
  assert.equal(res.body.ok, true);
  assert.equal(res.body.id, null);
  assert.equal(store.data.size, 0);
});

test('an empty honeypot is ignored', async () => {
  const res = await call(makeHandler(), { body: { ...VALID, website: '   ' } });
  assert.equal(res.status, 201);
});

test('invalid JSON is rejected', async () => {
  const res = await call(makeHandler(), { raw: '{"name": ' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error, 'invalid_json');
});

test('a JSON array or scalar is rejected', async () => {
  for (const raw of ['[]', '"hello"', 'null', '42']) {
    const res = await call(makeHandler(), { raw });
    assert.equal(res.status, 400, `expected 400 for ${raw}`);
    assert.equal(res.body.error, 'invalid_json');
  }
});

test('a non-JSON content type is rejected', async () => {
  const res = await call(makeHandler(), {
    body: VALID,
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
  });
  assert.equal(res.status, 415);
  assert.equal(res.body.error, 'unsupported_media_type');
});

test('an oversized body is rejected before validation', async () => {
  const big = { ...VALID, message: 'x'.repeat(LIMITS.bodyMaxBytes + 10) };
  const res = await call(makeHandler(), { body: big });
  assert.equal(res.status, 413);
  assert.equal(res.body.error, 'payload_too_large');
});

test('only POST is accepted, OPTIONS answers preflight', async () => {
  const handler = makeHandler();
  const get = await call(handler, { method: 'GET' });
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST, OPTIONS');
  assert.equal(get.body.error, 'method_not_allowed');

  const options = await call(handler, { method: 'OPTIONS' });
  assert.equal(options.status, 204);
  assert.equal(options.headers.get('access-control-allow-origin'), '*');
});

// ── Rate limit ───────────────────────────────────────────────

test('the sixth brief in a window from one IP is rate limited', async () => {
  const store = memoryStore();
  let n = 0;
  const handler = makeHandler({ store, newId: () => `brief_${++n}` });

  for (let i = 0; i < LIMITS.rateMax; i++) {
    const res = await call(handler, { body: VALID });
    assert.equal(res.status, 201, `request ${i + 1} should pass`);
  }

  const blocked = await call(handler, { body: VALID });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.body.error, 'rate_limited');
  assert.ok(blocked.body.retry_after_seconds > 0);
  assert.equal(blocked.headers.get('retry-after'), String(blocked.body.retry_after_seconds));
  assert.equal(store.zsets.get(INDEX_KEY).size, LIMITS.rateMax);
});

test('rate limits are per IP', async () => {
  const handler = makeHandler();
  for (let i = 0; i < LIMITS.rateMax; i++) {
    await call(handler, { body: VALID });
  }
  assert.equal((await call(handler, { body: VALID })).status, 429);
  const other = await call(handler, { body: VALID, headers: { 'x-forwarded-for': '198.51.100.99' } });
  assert.equal(other.status, 201);
});

test('the rate limit resets when the window rolls over', async () => {
  let clock = Date.UTC(2026, 11, 22, 12, 0, 0);
  const handler = makeHandler({ now: () => clock });
  for (let i = 0; i < LIMITS.rateMax; i++) {
    await call(handler, { body: VALID });
  }
  assert.equal((await call(handler, { body: VALID })).status, 429);

  clock += (LIMITS.rateWindowSeconds + 1) * 1000;
  assert.equal((await call(handler, { body: VALID })).status, 201);
});

test('an IP given by x-real-ip is limited when no forwarded header is present', async () => {
  const handler = makeHandler();
  const headers = { 'x-forwarded-for': '', 'x-real-ip': '192.0.2.44' };
  for (let i = 0; i < LIMITS.rateMax; i++) {
    await call(handler, { body: VALID, headers });
  }
  assert.equal((await call(handler, { body: VALID, headers })).status, 429);
});

// ── Configuration and storage failures ───────────────────────

test('without a salt the endpoint refuses briefs and stores nothing', async () => {
  const store = memoryStore();
  const handler = makeHandler({ store, ipSalt: '' });
  const res = await call(handler, { body: VALID });
  assert.equal(res.status, 503);
  assert.equal(res.body.error, 'unavailable');
  assert.equal(store.data.size, 0);
});

test('without a store the endpoint refuses briefs', async () => {
  const res = await call(makeHandler({ store: null }), { body: VALID });
  assert.equal(res.status, 503);
});

test('a failing store returns 503 and never reports success', async () => {
  const res = await call(makeHandler({ store: memoryStore({ failing: true }) }), { body: VALID });
  assert.equal(res.status, 503);
  assert.equal(res.body.ok, false);
  assert.equal(res.body.id, undefined);
});

test('a failing index write still returns 201, since the brief is saved', async () => {
  const store = memoryStore();
  store.zadd = async () => {
    throw new Error('zadd down');
  };
  const res = await call(makeHandler({ store }), { body: VALID });
  assert.equal(res.status, 201);
  assert.equal(store.data.has('brief:brief_test_id'), true);
});

// ── Notifications ────────────────────────────────────────────

test('no notifier is called when none is configured', async () => {
  const res = await call(makeHandler({ notify: null }), { body: VALID });
  assert.equal(res.status, 201);
});

test('a notifier receives the brief without the IP hash', async () => {
  const seen = [];
  const handler = makeHandler({
    notify: async (record) => {
      seen.push(record);
    },
  });
  const res = await call(handler, { body: VALID });
  assert.equal(res.status, 201);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].id, 'brief_test_id');
  assert.equal(seen[0].email, 'ada@example.com');
  assert.equal('ipHash' in seen[0], false);
});

test('a notifier failure does not fail the submission', async () => {
  const handler = makeHandler({
    notify: async () => {
      throw new Error('relay down');
    },
  });
  const res = await call(handler, { body: VALID });
  assert.equal(res.status, 201);
});

test('a notifier that hangs is cut off and the submission still succeeds', async () => {
  const handler = makeHandler({
    limits: { ...LIMITS, notifyTimeoutMs: 20 },
    notify: () => new Promise(() => {}),
  });
  const res = await call(handler, { body: VALID });
  assert.equal(res.status, 201);
});

test('the webhook notifier is off unless the URL is https', () => {
  assert.equal(createWebhookNotifier(undefined), null);
  assert.equal(createWebhookNotifier(''), null);
  assert.equal(createWebhookNotifier('http://relay.example.com/hook'), null);
  assert.equal(typeof createWebhookNotifier('https://relay.example.com/hook'), 'function');
});

test('the webhook notifier posts JSON and throws on a non-2xx reply', async () => {
  const calls = [];
  const ok = createWebhookNotifier('https://relay.example.com/hook', async (url, init) => {
    calls.push({ url, init });
    return { ok: true, status: 200 };
  });
  await ok({ id: 'brief_1' });
  assert.equal(calls[0].url, 'https://relay.example.com/hook');
  assert.equal(JSON.parse(calls[0].init.body).brief.id, 'brief_1');

  const bad = createWebhookNotifier('https://relay.example.com/hook', async () => ({ ok: false, status: 500 }));
  await assert.rejects(bad({ id: 'brief_2' }), /500/);
});

// ── REST store client ────────────────────────────────────────

test('the REST store sends each command as a JSON array with the bearer token', async () => {
  const sent = [];
  const store = createRestStore({
    url: 'https://example-redis.test',
    token: 'token-123',
    fetchImpl: async (url, init) => {
      sent.push({ url, init });
      return { ok: true, status: 200, json: async () => ({ result: 1 }) };
    },
  });
  await store.incr('k');
  await store.expire('k', 60);
  await store.set('brief:x', '{}');
  await store.zadd('briefs:index', 5, 'x');

  assert.deepEqual(
    sent.map((s) => JSON.parse(s.init.body)),
    [['INCR', 'k'], ['EXPIRE', 'k', 60], ['SET', 'brief:x', '{}'], ['ZADD', 'briefs:index', 5, 'x']],
  );
  assert.equal(sent[0].url, 'https://example-redis.test');
  assert.equal(sent[0].init.headers.Authorization, 'Bearer token-123');
});

test('the REST store throws when Redis returns an error', async () => {
  const store = createRestStore({
    url: 'https://example-redis.test',
    token: 'token-123',
    fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ error: 'WRONGTYPE' }) }),
  });
  await assert.rejects(store.incr('k'), /INCR failed: WRONGTYPE/);
});

test('the route exports one handler per method, which is what Vercel calls with a web Request', async () => {
  const route = await import('../api/brief.js');
  assert.equal(route.default, undefined);
  const res = await route.GET(new Request('http://localhost/api/brief'));
  assert.equal(res.status, 405);
  assert.equal(typeof route.POST, 'function');
  assert.equal(typeof route.OPTIONS, 'function');
});

test('the reply language is stored and falls back to English', () => {
  assert.equal(validateBrief({ ...VALID, lang: 'tr' }).value.lang, 'tr');
  assert.equal(validateBrief({ ...VALID, lang: 'xx' }).value.lang, 'en');
});
