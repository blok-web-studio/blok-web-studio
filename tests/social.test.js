import assert from 'node:assert/strict';
import test from 'node:test';
import { fakeId, fakeSocial } from '../scripts/fake-social.mjs';
import { memoryRedis } from '../scripts/memory-redis.mjs';
import { createApp } from '../server/app.js';
import { wallTime } from '../server/social.js';

const START = Date.parse('2026-12-22T09:00:00Z');
const MIN = 60e3, DAY = 864e5;

async function setup({ env = {}, fail = {} } = {}) {
  const clock = { at: START }, now = () => clock.at;
  const redis = memoryRedis({ now });
  const social = fakeSocial({
    now, fail,
    realFetch: async (url, init) => {
      const out = redis.rest(new URL(url).pathname.replace(/^\/$/, ''), JSON.parse(init.body));
      return new Response(JSON.stringify(out.body), { status: out.status });
    },
  });
  const app = createApp({
    now, fetchImpl: social, log: { error() {} },
    env: { KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 'x', BRIEF_IP_SALT: 'a-long-enough-salt', ADMIN_USERNAME: 'musa', ADMIN_PASSWORD: 'a long password', ZERNIO_API_KEY: 'z', YOUTUBE_API_KEY: 'y', SOCIAL_SYNC_TOKEN: 'sync-token', ...env },
  });
  let token = null;
  async function call(method, path, body, headers = {}) {
    const res = await app(new Request(`https://blok.test/api${path}`, {
      method, headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }), ...headers }, body: body && JSON.stringify(body),
    }), { ip: '1.2.3.4' });
    return { status: res.status, ...(res.status === 204 ? {} : await res.json()) };
  }
  token = (await call('POST', '/auth/login', { username: 'musa', password: 'a long password', client: 'app' })).token;
  const sync = (body, key = 'sync-token') => call('PUT', '/social/sync', body, { Authorization: `Bearer ${key}` });
  return { clock, call, sync, social, redis, fail, rev: () => Number(redis.db.get('rev:social') || 0) };
}
const find = (r, id) => r.posts.find((p) => p.id === id);

test('posts from Zernio come with their state and numbers', async () => {
  const s = await setup(), r = await s.call('GET', '/social');
  assert.equal(r.status, 200);
  assert.equal(r.posts.length, 12);
  const posted = find(r, fakeId(0)), waiting = find(r, fakeId(7));
  assert.equal(posted.status, 'posted');
  assert.deepEqual(posted.numbers, { views: 4210, likes: 311, comments: 22, shares: 48, saves: 120, reach: 3900, watch: 9.4 });
  assert.equal(posted.url, `https://example.com/${fakeId(0)}`);
  assert.equal(posted.canMove, false);
  assert.equal(waiting.status, 'scheduled');
  assert.equal(waiting.numbers, null);
  assert.equal(waiting.canMove, true);
  assert.equal(r.totals.views, 4210 + 1890 + 640 + 1120 + 2980 + 1422 + 312);
  assert.deepEqual(r.accounts.map((a) => [a.platform, a.followers]), [['instagram', 214], ['tiktok', 388]]);
  assert.deepEqual(r.posts.map((p) => p.at), r.posts.map((p) => p.at).toSorted());
});

test('the platforms are read once in ten minutes, and the number moves only when something changed', async () => {
  const s = await setup();
  await s.call('GET', '/social');
  const calls = s.social.calls.length, rev = s.rev();
  await s.call('GET', '/social');
  assert.equal(s.social.calls.length, calls);
  s.clock.at += 11 * MIN;
  await s.call('GET', '/social');
  assert.ok(s.social.calls.length > calls);
  assert.equal(s.rev(), rev);
  s.social.posts[0].n[0] = 5000;
  s.clock.at += 11 * MIN;
  assert.equal(find(await s.call('GET', '/social'), fakeId(0)).numbers.views, 5000);
  assert.equal(s.rev(), rev + 1);
});

test('when Zernio fails the last answer stays, and the page says so', async () => {
  const s = await setup();
  await s.call('GET', '/social');
  s.fail.zernio = 500;
  s.clock.at += 11 * MIN;
  const r = await s.call('GET', '/social');
  assert.equal(r.status, 200);
  assert.equal(r.posts.length, 12);
  assert.match(r.problems[0], /Zernio did not answer/);
  s.fail.zernio = 401;
  s.clock.at += 11 * MIN;
  assert.match((await s.call('GET', '/social')).problems[0], /refused the key/);
});

test('a plan can be added, changed and deleted', async () => {
  const s = await setup();
  const bad = await s.call('POST', '/social/plans', { title: ' ', platform: 'myspace', at: 'soon' });
  assert.deepEqual(Object.keys(bad.fields).sort(), ['at', 'platform', 'title']);
  const { id, posts } = await s.call('POST', '/social/plans', { title: 'Tool drop', platform: 'tiktok', kind: 'reel', at: '2026-12-24T10:00:00Z' });
  assert.equal(posts.find((p) => p.id === id).status, 'planned');
  const edited = await s.call('PATCH', `/social/plans/${id}`, { at: '', caption: 'New' });
  assert.equal(find(edited, id).at, null);
  assert.equal(find(edited, id).title, 'Tool drop');
  assert.equal((await s.call('PATCH', `/social/plans/${id}`, { title: '' })).status, 400);
  assert.equal(find(await s.call('DELETE', `/social/plans/${id}`), id), undefined);
  assert.equal((await s.call('DELETE', `/social/plans/${id}`)).status, 404);
});

test('moving a scheduled post tells Zernio the local time and shows what Zernio then says', async () => {
  const s = await setup();
  await s.call('GET', '/social');
  const id = fakeId(7), at = '2026-12-25T15:30:00.000Z';
  assert.equal((await s.call('PATCH', `/social/posts/${id}`, { at: new Date(START + MIN).toISOString() })).status, 400);
  const r = await s.call('PATCH', `/social/posts/${id}`, { at });
  assert.equal(r.status, 200);
  assert.deepEqual(s.social.calls.find(([m]) => m === 'PATCH'), ['PATCH', `/v2/posts/${id}`, { scheduledFor: '2026-12-25T18:30:00', timezone: 'Europe/Istanbul' }]);
  assert.equal(find(r, id).at, at);
  assert.equal((await s.call('PATCH', `/social/posts/${fakeId(0)}`, { at })).error, 'already_posted');
  assert.equal(find(await s.call('DELETE', `/social/posts/${id}`), id), undefined);
  assert.equal((await s.call('DELETE', `/social/posts/${id}`)).status, 404);
  assert.equal(wallTime('2026-12-25T21:05:00Z', 'Europe/Istanbul'), '2026-12-26T00:05:00');
});

test('a change Zernio refuses is not shown as done', async () => {
  const s = await setup();
  await s.call('GET', '/social');
  s.fail.zernio = 422;
  const r = await s.call('PATCH', `/social/posts/${fakeId(7)}`, { at: '2026-12-25T15:30:00Z' });
  assert.equal(r.status, 502);
  assert.match(r.message, /did not save this: No\./);
});

test('the computer sends plans with its own token, and they join the posts they belong to', async () => {
  const s = await setup();
  assert.equal((await s.sync({ plans: [] }, 'wrong')).status, 401);
  const plans = [
    { id: 'shop-ig', platform: 'instagram', title: 'The 3D shop', reel: 'The 3D shop', audience: 'devs', zernioId: fakeId(1) },
    { id: 'shop-yt', platform: 'youtube', title: 'The 3D shop', at: '2026-12-21T19:00:00Z', videoId: 'test0000001' },
    { id: 'dare-yt', platform: 'youtube', title: 'The dare', at: '2026-12-22T15:00:00Z', videoId: 'later000001' },
  ];
  assert.equal((await s.sync({ plans })).plans, 3);
  assert.equal((await s.sync({ plans })).plans, 3);
  const r = await s.call('GET', '/social');
  assert.equal(r.posts.length, 14);
  assert.equal(find(r, fakeId(1)).title, 'The 3D shop');
  const yt = find(r, 'shop-yt');
  assert.deepEqual([yt.status, yt.numbers.views, yt.url], ['posted', 890, 'https://youtube.com/shorts/test0000001']);
  assert.deepEqual([find(r, 'dare-yt').status, find(r, 'dare-yt').late], ['scheduled', false]);
  assert.deepEqual(r.accounts.at(-1), { platform: 'youtube', name: 'blok.webdev', followers: 57, connected: true });
  assert.equal((await s.call('PATCH', '/social/plans/shop-yt', { title: 'X' })).status, 409);
  s.clock.at += DAY;
  const later = find(await s.call('GET', '/social'), 'dare-yt');
  assert.deepEqual([later.status, later.late], ['scheduled', true]);
  assert.equal((await s.sync({ plans: [], remove: ['dare-yt'] })).plans, 2);
});

test('each day keeps its total, and shows what it added', async () => {
  const s = await setup();
  assert.equal((await s.call('GET', '/social/tick')).status, 204);
  s.social.posts[0].n[0] += 100;
  s.clock.at += 2 * DAY;
  await s.call('GET', '/social/tick');
  assert.deepEqual((await s.call('GET', '/social')).days, [
    { date: '2026-12-22', views: 0, followers: 602 }, { date: '2026-12-23', views: 0, followers: 602 }, { date: '2026-12-24', views: 100, followers: 602 }]);
});

test('without any keys the plan still works', async () => {
  const s = await setup({ env: { ZERNIO_API_KEY: '', YOUTUBE_API_KEY: '', SOCIAL_SYNC_TOKEN: '' } });
  const { id } = await s.call('POST', '/social/plans', { title: 'Tool drop', platform: 'tiktok' });
  const r = await s.call('GET', '/social');
  assert.equal(r.posts.length, 1);
  assert.deepEqual(r.connected, { zernio: false, youtubeNumbers: false });
  assert.equal((await s.sync({ plans: [] })).status, 503);
  assert.equal((await s.call('PATCH', `/social/posts/${fakeId(7)}`, { at: '2026-12-25T15:30:00Z' })).error, 'not_configured');
  assert.equal(s.social.calls.length, 0);
  assert.ok(id);
});
