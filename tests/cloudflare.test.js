// The Cloudflare entry, with a stand-in for its file store, and the header lists that must agree.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

import worker, { CONCEPTS, PAGES, SITE_HEADERS } from '../cloudflare/worker.js';

const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8');
const files = { '/404': 'no page', '/500': 'server error', '/admin/': 'dashboard', '/privacy': 'privacy' };
const env = { ASSETS: { fetch: async (input) => new Response(files[new URL(input.url || input).pathname], { headers: { 'content-type': 'text/html' } }) } };
const get = (path, init) => worker.fetch(new Request(`https://blok.test${path}`, init), env);

test('missing pages, dashboard addresses and short links get the right answer', async () => {
  for (const [path, status, body] of [['/nope', 404, 'no page'], ['/admin/nope', 200, 'dashboard'], ['/admin/js/gone.js', 404, 'no page'], ['/privacy.html', 200, 'privacy']]) {
    const res = await get(path);
    assert.equal(res.status, status, path);
    assert.equal(await res.text(), body, path);
  }
  for (const [path, to] of [['/sosun', '/trial/sosundatavuk/'], ['/sosun/', '/trial/sosundatavuk/'], ['/trial', '/trial/'], ['/admin/login.html', '/admin/']]) {
    const res = await get(path);
    assert.equal(res.status, 307, path);
    assert.equal(res.headers.get('location'), to);
  }
});

test('the API answers with the site headers and never needs settings to fail cleanly', async () => {
  const res = await get('/api/briefs');
  assert.equal(res.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(res.headers.get('x-frame-options'), 'SAMEORIGIN');
  assert.equal((await res.json()).ok, false);
});

test('trials are fetched without visitor details, stay on this address and are noindex', async (t) => {
  const calls = [];
  const answers = [
    new Response('trial', { headers: { 'content-type': 'text/html' } }),
    new Response(null, { status: 301, headers: { location: 'https://blok-web-studio.github.io/blok-trials/shop/?a=1' } }),
    new Response('github 404', { status: 404 }),
  ];
  t.mock.method(globalThis, 'fetch', async (url, init) => { calls.push({ url: String(url), init }); return answers.shift(); });
  const page = await get('/trial/shop/', { headers: { cookie: 'a=b', 'cf-connecting-ip': '1.2.3.4', accept: 'text/html' } });
  assert.equal(await page.text(), 'trial');
  assert.equal(page.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(calls[0].url, 'https://blok-web-studio.github.io/blok-trials/shop/');
  assert.deepEqual([...calls[0].init.headers.keys()], ['accept']);
  const moved = await get('/trial/shop?a=1');
  assert.equal(moved.status, 307);
  assert.equal(moved.headers.get('location'), '/trial/shop/?a=1');
  const gone = await get('/trial/gone/');
  assert.equal(gone.status, 404);
  assert.equal(await gone.text(), 'no page');
});

test('a trial that cannot be reached shows the error page', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('down'); });
  t.mock.method(console, 'error', () => {});
  const res = await get('/trial/shop/');
  assert.equal(res.status, 502);
  assert.equal(await res.text(), 'server error');
});

test('the Worker, public/_headers and vercel.json send the same headers', async () => {
  const { headers } = JSON.parse(await read('vercel.json'));
  const vercel = (source) => Object.fromEntries(headers.find((r) => r.source === source).headers.map((h) => [h.key, h.value]));
  const blocks = Object.fromEntries((await read('public/_headers')).split(/\n(?=\S)/).filter((b) => !b.startsWith('#')).map((b) => {
    const [path, ...lines] = b.trim().split('\n');
    return [path, Object.fromEntries(lines.map((l) => l.trim()).filter((l) => !l.startsWith('!')).map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 2)]))];
  }));
  assert.deepEqual(SITE_HEADERS, vercel('/(.*)'));
  assert.deepEqual(blocks['/*'], vercel('/(.*)'));
  assert.deepEqual(blocks['/admin/*'], vercel('/admin(.*)'));
  assert.deepEqual(blocks['/assets/*'], vercel('/assets/(.*)'));
});

test('demos on their own Vercel projects stay under this address', async (t) => {
  const calls = [];
  const answers = [
    new Response('demo'),
    new Response(null, { status: 308, headers: { location: '/assets' } }),
  ];
  t.mock.method(globalThis, 'fetch', async (url) => { calls.push(String(url)); return answers.shift(); });
  assert.equal(await (await get('/trial/juste/menu/?a=1')).text(), 'demo');
  const moved = await get('/trial/juste/assets/');
  assert.equal(moved.status, 308);
  assert.equal(moved.headers.get('location'), '/trial/juste/assets');
  assert.deepEqual(calls, ['https://juste-concept.vercel.app/menu/?a=1', 'https://juste-concept.vercel.app/assets/']);
  for (const [path, to] of [['/smash', '/trial/smashdeburger/'], ['/last', '/trial/lastgame/'], ['/trial/juste', '/trial/juste/']]) {
    assert.equal((await get(path)).headers.get('location'), to, path);
  }
});

test('every short link and demo in vercel.json is known to the Worker', async () => {
  const { redirects, rewrites } = JSON.parse(await read('vercel.json'));
  for (const { source, destination } of redirects) assert.equal((await get(source)).headers.get('location'), destination, source);
  for (const { destination } of rewrites.filter((r) => r.destination.includes('-concept.vercel.app'))) {
    assert.ok(Object.values(CONCEPTS).includes(new URL(destination.replace('/:path*', '')).origin), destination);
  }
});

test('every .html address reaches the Worker, so Cloudflare does not redirect it', async () => {
  const config = await read('wrangler.jsonc');
  for (const page of PAGES) assert.ok(config.includes(`"${page}"`), page);
});
