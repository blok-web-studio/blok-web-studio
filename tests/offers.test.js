// Discounts: what the public may see, which one a brief gets, codes, client count and referrals.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { memoryRedis } from '../scripts/memory-redis.mjs';
import { createApp } from '../server/app.js';
import { best, cleanCode } from '../server/offers.js';

const START = Date.UTC(2026, 11, 26, 12, 0, 0);
const FORM = { name: 'Ada Lovelace', email: 'ada@example.com', projectType: 'business', budget: '1k-2k', message: 'We need a booking site with a gallery.' };

async function setup() {
  const clock = { at: START };
  const redis = memoryRedis({ now: () => clock.at });
  const handle = createApp({
    env: { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 't', BRIEF_IP_SALT: 'salt-salt-salt-salt', ADMIN_USERNAME: 'tester', ADMIN_PASSWORD: 'only-for-tests-1234' },
    fetchImpl: async (url, init) => { const out = redis.rest(url.slice('https://redis.test'.length), JSON.parse(init.body)); return Response.json(out.body, { status: out.status }); },
    now: () => clock.at, log: { error() {} },
  });
  let token = '', visitor = 0;
  async function call(method, path, body, auth = true) {
    const res = await handle(new Request(`https://blok.test/api${path}`, {
      method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(auth && token ? { authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body),
    }), { ip: `10.0.0.${visitor++}`, country: 'TR' });
    return { status: res.status, headers: res.headers, body: await res.json() };
  }
  token = (await call('POST', '/auth/login', { username: 'tester', password: 'only-for-tests-1234', client: 'app', device: 'Phone' })).body.token;
  const send = async (more = {}) => (await call('POST', '/brief', { ...FORM, ...more }, false));
  const brief = async (more) => (await call('GET', `/briefs/${(await send(more)).body.id}`)).body.brief;
  const settings = async () => (await call('GET', '/offers/settings')).body;
  const patch = async (id, body) => call('PATCH', `/briefs/${id}`, body);
  return { clock, redis, call, send, brief, settings, patch, view: () => call('GET', '/offers', undefined, false) };
}
const EARLY_OFF = { earlyClient: { on: false } };

test('Christmas starts as a draft and nothing private is in the public answer', async () => {
  const s = await setup();
  await s.call('POST', '/offers/codes', { code: 'SECRET10', percent: 10, on: true });
  const { body, headers } = await s.view();
  assert.deepEqual(body, { ok: true, banner: null, smallBusiness: { percent: 20, followers: 10000 }, referral: { percent: 30 } });
  assert.match(headers.get('cache-control'), /max-age=60/);
  assert.equal((await s.settings()).campaigns[0].state, 'off');
  assert.equal((await s.call('GET', '/offers/settings', undefined, false)).status, 401);
  assert.equal((await s.call('POST', '/offers', {}, false)).status, 405);
});

test('a banner comes and goes with its dates, in Istanbul time', async () => {
  const s = await setup();
  const id = (await s.settings()).campaigns[0].id;
  await s.call('PATCH', `/offers/campaigns/${id}`, { on: true });
  const { banner } = (await s.view()).body;
  assert.deepEqual(banner, { name: { en: 'Christmas offer', tr: 'Yılbaşı indirimi' }, percent: 15, ends: '2026-12-31', endsAt: '2026-12-31T21:00:00.000Z' });
  s.clock.at = Date.parse('2026-12-31T20:59:00Z');
  assert.ok((await s.view()).body.banner);
  s.clock.at = Date.parse('2026-12-31T21:00:00Z');
  assert.equal((await s.view()).body.banner, null);
  assert.equal((await s.settings()).campaigns[0].state, 'ended');
  s.clock.at = Date.parse('2026-12-23T20:59:00Z');
  assert.equal((await s.view()).body.banner, null);
  assert.equal((await s.settings()).campaigns[0].state, 'waiting');
});

test('only the best of two running offers is shown', async () => {
  const s = await setup();
  const add = (percent) => s.call('POST', '/offers/campaigns', { kind: 'event', name: { en: `Sale ${percent}`, tr: `İndirim ${percent}` }, percent, starts: '2026-12-01', ends: '2026-12-30', on: true });
  await add(10); await add(18); await add(12);
  assert.equal((await s.view()).body.banner.percent, 18);
});

test('offers with wrong values are refused, field by field', async () => {
  const s = await setup();
  const good = { kind: 'season', name: { en: 'Winter', tr: 'Kış' }, percent: 15, starts: '2026-12-01', ends: '2026-12-20', on: true };
  const fields = async (body) => Object.keys((await s.call('POST', '/offers/campaigns', { ...good, ...body })).body.fields);
  assert.deepEqual(await fields({ starts: '2026-10-01' }), ['starts']);
  assert.deepEqual(await fields({ ends: '2026-11-01' }), ['ends']);
  assert.deepEqual(await fields({ percent: 0 }), ['percent']);
  assert.deepEqual(await fields({ percent: '15' }), ['percent']);
  assert.deepEqual(await fields({ name: { en: 'Winter' } }), ['nameTr']);
  assert.equal((await s.call('POST', '/offers/campaigns', good)).status, 200);
  assert.deepEqual(Object.keys((await s.call('PATCH', '/offers/settings', { earlyClient: { upTo: -1 } })).body.fields), ['earlyClient.upTo']);
  assert.equal((await s.call('PATCH', '/offers/settings', {})).status, 400);
  assert.equal((await s.call('PATCH', '/offers/campaigns/c_nope', { on: true })).status, 404);
  assert.equal((await s.call('POST', '/offers/codes', { code: 'a b', percent: 10 })).status, 400);
  assert.equal((await s.call('POST', '/offers/codes', { code: 'insta10', percent: 10 })).status, 200);
  assert.deepEqual(Object.keys((await s.call('POST', '/offers/codes', { code: 'INSTA10', percent: 10 })).body.fields), ['code']);
});

test('a code is checked on the server, ignoring case and spaces, and counted', async () => {
  const s = await setup();
  await s.call('PATCH', '/offers/settings', EARLY_OFF);
  const { codes } = (await s.call('POST', '/offers/codes', { code: 'INSTA12', percent: 12, ends: '2026-12-27', on: true })).body;
  const bad = await s.send({ code: 'NOPE' });
  assert.deepEqual([bad.status, Object.keys(bad.body.fields)], [400, ['code']]);
  const sent = await s.send({ code: ' ınsta 12 ' });
  assert.equal(sent.status, 201);
  assert.deepEqual(Object.keys(sent.body).sort(), ['createdAt', 'id', 'message', 'ok', 'unsend']);
  const { brief } = (await s.call('GET', `/briefs/${sent.body.id}`)).body;
  assert.deepEqual([brief.code, brief.offer], ['INSTA12', { key: 'code:INSTA12', name: 'Code INSTA12', percent: 12 }]);
  assert.equal((await s.settings()).codes[0].uses, 1);
  await s.call('PATCH', `/offers/codes/${codes[0].id}`, { on: false });
  assert.equal((await s.send({ code: 'INSTA12' })).status, 400);
  await s.call('PATCH', `/offers/codes/${codes[0].id}`, { on: true });
  s.clock.at = Date.parse('2026-12-28T12:00:00Z');
  assert.equal((await s.send({ code: 'INSTA12' })).status, 400);
  assert.equal(cleanCode(' İzmir '), 'IZMIR');
});

test('one discount applies, the best one, and the others stay on record', async () => {
  const s = await setup();
  await s.call('POST', '/offers/codes', { code: 'INSTA10', percent: 10, on: true });
  await s.call('PATCH', '/offers/campaigns/c_christmas2026', { on: true });
  const all = await s.brief({ code: 'INSTA10', social: 'instagram.com/ada' });
  assert.equal(all.offer.key, 'early');
  assert.deepEqual(all.eligible.map((o) => o.percent), [25, 20, 15, 10]);
  await s.call('PATCH', '/offers/settings', EARLY_OFF);
  assert.equal((await s.brief({ code: 'INSTA10', social: 'instagram.com/ada' })).offer.key, 'small');
  assert.equal((await s.brief({ code: 'INSTA10' })).offer.key, 'campaign:c_christmas2026');
  await s.call('PATCH', '/offers/campaigns/c_christmas2026', { on: false });
  const plain = await s.brief();
  assert.deepEqual([plain.offer, plain.eligible], [null, []]);
  assert.equal(best([{ percent: 10, a: 1 }, { percent: 10, a: 2 }]).a, 1);

  const hand = (await s.patch(all.id, { offer: 'small' })).body.brief;
  assert.equal(hand.offer.percent, 20);
  assert.equal((await s.patch(all.id, { offer: null })).body.brief.offer, null);
  assert.equal((await s.patch(plain.id, { offer: 'early' })).status, 400);
  assert.equal((await s.patch(plain.id, { offer: 'referral' })).status, 400);
});

test('early client ends at the limit, and orders are counted in and out once', async () => {
  const s = await setup();
  await s.call('PATCH', '/offers/settings', { earlyClient: { clients: 9 } });
  const b = await s.brief();
  assert.equal(b.offer.key, 'early');
  const clients = async () => { const { earlyClient: e } = await s.settings(); return [e.clients, e.left]; };
  await s.patch(b.id, { status: 'ordered' });
  assert.deepEqual(await clients(), [10, 0]);
  assert.equal((await s.brief()).offer, null);
  await s.patch(b.id, { status: 'live' });
  assert.deepEqual(await clients(), [10, 0]);
  await s.patch(b.id, { status: 'closed' });
  assert.deepEqual(await clients(), [9, 1]);
  await s.patch(b.id, { status: 'new' });
  assert.deepEqual(await clients(), [9, 1]);
});

test('an order from before the count is never taken off it', async () => {
  const s = await setup();
  const b = await s.brief();
  const key = `brief:${b.id}`, old = JSON.parse(s.redis.run(['GET', key]));
  s.redis.run(['SET', key, JSON.stringify({ ...old, status: 'live' })]);
  await s.patch(b.id, { status: 'closed' });
  assert.equal((await s.settings()).earlyClient.clients, 2);
});

test('a referral is one discount for the new client, and paid sites cannot take 30%', async () => {
  const s = await setup();
  const old = await s.brief(), fresh = await s.brief();
  assert.equal((await s.patch(fresh.id, { referral: { by: old.id } })).status, 400, 'not a client yet');
  await s.patch(old.id, { status: 'ordered', order: { price: 400, paid: 400 } });
  assert.equal((await s.patch(old.id, { referral: { by: old.id } })).status, 400);
  let b = (await s.patch(fresh.id, { referral: { by: old.id } })).body.brief;
  assert.deepEqual([b.referral.name, b.referral.reward, b.offer.key], ['Ada Lovelace', null, 'early']);
  b = (await s.patch(fresh.id, { referral: { reward: 'discount' } })).body.brief;
  assert.deepEqual(b.offer, { key: 'referral', name: 'Referral', percent: 30 });
  b = (await s.patch(fresh.id, { referral: { reward: 'care' } })).body.brief;
  assert.deepEqual([b.offer.key, b.offer.percent], ['referral', 0]);
  assert.deepEqual(Object.keys((await s.patch(fresh.id, { referral: { referrerReward: 'discount' } })).body.fields), ['referrerReward']);
  assert.equal((await s.patch(fresh.id, { referral: { referrerReward: 'care' } })).status, 200);
  const { brought } = (await s.call('GET', `/briefs/${old.id}`)).body;
  assert.deepEqual(brought, [{ id: fresh.id, name: 'Ada Lovelace', reward: 'care', percent: 30 }]);
  b = (await s.patch(fresh.id, { offer: 'early' })).body.brief;
  assert.deepEqual([b.offer.key, b.referral.reward], ['early', null]);
  await s.patch(fresh.id, { referral: { reward: 'discount' } });
  b = (await s.patch(fresh.id, { referral: null })).body.brief;
  assert.deepEqual([b.referral, b.offer.key], [null, 'early']);
});
