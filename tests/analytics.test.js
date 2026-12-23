// Tests for scroll depth, brief stops, 3D loading and tracked links, and for what they cost in Redis commands.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import { memoryRedis } from '../scripts/memory-redis.mjs';
import { createApp } from '../server/app.js';
import { tagFrom } from '../server/links.js';
import { BRIEF_STEPS, SECTIONS } from '../server/visits.js';

const ORIGIN = 'https://blok.test';
const LOGIN = { username: 'tester', password: 'only-for-tests-1234' };
const CHROME = 'Mozilla/5.0 (X11; Linux x86_64) Chrome/140 Safari/537.36';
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
  async function call(method, path, body, { ip = '203.0.113.7', token } = {}) {
    const res = await handle(new Request(ORIGIN + path, {
      method, headers: { origin: ORIGIN, 'user-agent': CHROME, ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, body: body && JSON.stringify(body),
    }), { ip, country: 'TR' });
    const text = await res.text();
    return { status: res.status, body: text && JSON.parse(text) };
  }
  const { token } = (await call('POST', '/api/auth/login', { ...LOGIN, client: 'app' })).body;
  return {
    clock, redis, call,
    visit: (body, ip) => call('POST', '/api/visit', body, { ip }),
    admin: (method, path, body) => call(method, `/api${path}`, body, { token }),
    stats: async () => (await call('GET', '/api/stats?days=7', undefined, { token })).body,
    async cost(work) { const from = spent.length; await work(); return spent.length - from; },
  };
}
const counts = (rows) => Object.fromEntries(rows.filter((r) => r.visitors).map((r) => [r.name, r.visitors]));

test('sections, brief stops and loading are counted once per visitor, however often a page reports', async () => {
  const s = await setup();
  await s.visit({ type: 'view', path: '/' });
  await s.visit({ type: 'leave', seen: ['craft'], scene: 'left_early' });
  await s.visit({ type: 'leave', seen: ['craft', 'services', 'nope'], step: 'budget', scene: 'shown', ms: 3120 });
  await s.visit({ type: 'leave', seen: ['craft', 'services'], step: 'budget', scene: 'shown', ms: 3120 });
  await s.visit({ type: 'leave', seen: ['faq'], step: 'projectType', scene: 'load_error' }); // a second page the same day
  await s.visit({ type: 'leave', scene: 'no_webgl' }, '198.51.100.1');
  await s.visit({ type: 'leave', scene: 'shown', ms: -4, seen: 'craft', step: 7 }, '198.51.100.2');
  const out = await s.stats();
  assert.deepEqual(counts(out.sections), { hero: 3, craft: 1, services: 1, faq: 1 });
  assert.deepEqual(out.sections.map((x) => x.name), ['hero', ...SECTIONS]);
  assert.deepEqual(counts(out.briefStops), { budget: 1 });
  assert.deepEqual(counts(out.scene.outcomes), { shown: 2, no_webgl: 1 });
  assert.deepEqual(counts(out.scene.loadTimes), { '2-4': 1 });
  assert.equal(out.scene.halfWithin, 4);
  assert.equal(out.detailSince, '2026-12-22');
});

test('sending the brief takes a visitor off the stops, and a later report does not put them back', async () => {
  const s = await setup();
  await s.visit({ type: 'view', path: '/' });
  await s.visit({ type: 'leave', step: 'message', scene: 'shown', ms: 1000 });
  assert.deepEqual(counts((await s.stats()).briefStops), { message: 1 });
  assert.equal((await s.call('POST', '/api/brief', FORM)).status, 201);
  assert.equal((await s.call('POST', '/api/brief', FORM)).status, 201);
  await s.visit({ type: 'leave', step: 'who', scene: 'shown', ms: 1000 });
  const out = await s.stats();
  assert.deepEqual(out.briefStops.map((x) => x.visitors), [0, 0, 0, 0]);
  assert.equal(out.funnel.at(-1).visitors, 1);
});

test('without any reports the new numbers are zeros and nulls', async () => {
  const out = await (await setup()).stats();
  assert.deepEqual([out.detailSince, out.scene.halfWithin, out.links, out.sections.length, out.briefStops.length], [null, null, [], 9, 4]);
});

test('what a visitor did is gone after 48 hours, even if only a report arrived', async () => {
  for (const body of [{ type: 'leave', seen: ['craft'], scene: 'shown', ms: 900 }, { type: 'event', name: 'saw_brief' }]) {
    const s = await setup();
    await s.visit(body);
    assert.ok(s.redis.run(['HGETALL', 'seen:2026-12-22']).length);
    s.clock.at += 49 * 3600e3;
    assert.deepEqual(s.redis.run(['HGETALL', 'seen:2026-12-22']), []);
  }
});

test('a tracked link gets a tag, and visits and briefs are counted under it', async () => {
  const s = await setup();
  const made = await s.admin('POST', '/links', { name: 'Instagram bio' });
  assert.equal(made.status, 201);
  assert.deepEqual([made.body.link.tag, made.body.link.url], ['instagram-bio', 'https://blok.muvex.dev/?from=instagram-bio']);
  const second = (await s.admin('POST', '/links', { name: 'Instagram bio', page: 'tr' })).body;
  assert.equal(second.link.url, 'https://blok.muvex.dev/tr/?from=instagram-bio-2');
  assert.equal(second.links.length, 2);

  await s.visit({ type: 'view', path: '/', utm: 'instagram-bio', referrer: 'https://l.instagram.com/' });
  await s.call('POST', '/api/brief', FORM);
  let out = await s.stats();
  assert.deepEqual(out.links.map((l) => [l.tag, l.visitors, l.briefs]), [['instagram-bio', 1, 1], ['instagram-bio-2', 0, 0]]);
  assert.deepEqual(out.sources, [{ name: 'instagram-bio', visitors: 1, briefs: 1, link: 'Instagram bio' }]);

  const { id } = made.body.link;
  assert.equal((await s.admin('PATCH', `/links/${id}`, { name: 'Bio' })).body.link.tag, 'instagram-bio');
  assert.equal((await s.stats()).sources[0].link, 'Bio');
  assert.equal((await s.admin('DELETE', `/links/${id}`)).body.links.length, 1);
  assert.equal((await s.admin('DELETE', `/links/${id}`)).status, 404);
  out = await s.stats();
  assert.deepEqual(out.sources, [{ name: 'instagram-bio', visitors: 1, briefs: 1, link: null }]);
});

test('bad links are refused, and any name gets a usable tag', async () => {
  const s = await setup();
  await s.admin('POST', '/links', { name: 'One', tag: 'one-1' });
  for (const [body, key] of [[{}, 'name'], [{ name: 'x'.repeat(41) }, 'name'], [{ name: 'A', page: 'de' }, 'page'], [{ name: 'A', page: 'toString' }, 'page'], [{ name: 'A', tag: 'one-1' }, 'tag'], [{ name: 'A', tag: 'direct' }, 'tag'], [{ name: 'A', tag: 'a b' }, 'tag'], [{ name: 'A', tag: '-a' }, 'tag']]) {
    assert.ok((await s.admin('POST', '/links', body)).body.fields[key], JSON.stringify(body));
  }
  assert.equal(tagFrom('Fırın İŞ e-postası'), 'firin-is-e-postasi');
  const tags = [];
  for (const name of ['Direct', '???', '???', 'A', 'x'.repeat(40), 'x'.repeat(40)]) tags.push((await s.admin('POST', '/links', { name })).body.link.tag);
  assert.deepEqual(tags, ['link-direct', 'link', 'link-2', 'link-a', 'x'.repeat(30), `${'x'.repeat(28)}-2`]);
});

test('Redis commands per visit stay within budget', async () => {
  const s = await setup();
  await s.visit({ type: 'view', path: '/' }, '10.0.0.1'); // the day's salt and visits:since
  const quick = await s.cost(async () => {
    await s.visit({ type: 'view', path: '/' });
    await s.visit({ type: 'leave', seen: ['craft', 'services'], scene: 'shown', ms: 3000 });
  });
  const full = await s.cost(async () => {
    await s.visit({ type: 'view', path: '/' }, '10.0.0.2');
    await s.visit({ type: 'event', name: 'saw_brief' }, '10.0.0.2');
    await s.visit({ type: 'event', name: 'started_brief' }, '10.0.0.2');
    await s.visit({ type: 'leave', seen: SECTIONS, step: 'who', scene: 'shown', ms: 3000 }, '10.0.0.2');
  });
  const again = await s.cost(() => s.visit({ type: 'leave', seen: ['craft'], scene: 'shown', ms: 3000 }));
  assert.deepEqual({ quick, full, again }, { quick: 15, full: 28, again: 2 });
});

test('the names the tracker reports match the page', async () => {
  const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
  const [page, tracker] = [await read('site/render.ts'), await read('public/visits.js')];
  const main = page.slice(page.indexOf('<main'));
  const at = (id) => Math.max(main.indexOf(`id="${id}"`), main.indexOf(`stop('${id}'`), main.indexOf(`steps(c, '${id}'`));
  const places = SECTIONS.map(at);
  assert.ok(places.every((p) => p >= 0), String(places));
  assert.deepEqual([...places].sort((a, b) => a - b), places);
  assert.deepEqual([...main.matchAll(/data-q="(\w+)"/g)].map((m) => m[1]), BRIEF_STEPS);
  assert.ok(tracker.includes(`var SECTIONS = [${SECTIONS.map((x) => `'${x}'`).join(', ')}];`));
});
