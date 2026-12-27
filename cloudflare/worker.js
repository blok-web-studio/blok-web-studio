// Cloudflare entry, for requests that match no file in dist: the API, client trials, short links,
// unknown dashboard addresses and the 404 page, plus the daily job. The API routes are in server/app.js.

import { createApp } from '../server/app.js';

const TRIALS = 'https://blok-web-studio.github.io/blok-trials';
// Trials that stay as their own Vercel projects, by the folder they show under.
export const CONCEPTS = {
  smashdeburger: 'https://smashdeburger-concept.vercel.app',
  juste: 'https://juste-concept.vercel.app',
  lastgame: 'https://last-game-concept.vercel.app',
  yesilbahce: 'https://yesil-bahce-concept.vercel.app',
  kitchen_slice: 'https://kitchen-slice-concept.vercel.app',
};
const SHORT = { smash: 'smashdeburger', juste: 'juste', last: 'lastgame', yesil: 'yesilbahce', slice: 'kitchen_slice', sosun: 'sosundatavuk' };
const REDIRECTS = {
  '/trial': '/trial/',
  ...Object.fromEntries(Object.entries(SHORT).flatMap(([short, name]) => [[`/${short}`, `/trial/${name}/`], [`/${short}/`, `/trial/${name}/`]])),
  ...Object.fromEntries([...Object.keys(CONCEPTS), 'sosundatavuk'].map((name) => [`/trial/${name}`, `/trial/${name}/`])),
  '/trial/kitchen_slice/admin': '/trial/kitchen_slice/admin/',
  '/admin/login.html': '/admin/',
  '/admin/dashboard.html': '/admin/',
};

// Cloudflare applies public/_headers to files only, so the Worker adds the same ones to its own responses.
export const SITE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'X-Frame-Options': 'SAMEORIGIN',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Content-Security-Policy-Report-Only': "default-src 'self'; script-src 'self' 'unsafe-inline' https://unpkg.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: https:; connect-src 'self' https:; frame-ancestors 'self'; base-uri 'self'; form-action 'self'",
};
const NOINDEX = { 'X-Robots-Tag': 'noindex, nofollow' };

// Pages whose address ends in .html, in the sitemap and the offline worker. Listed in wrangler.jsonc too.
export const PAGES = ['/privacy.html', '/terms.html', '/tr/gizlilik.html', '/tr/kosullar.html', '/offline.html'];

let handleApi;

function withHeaders(res, extra = {}, status = res.status) {
  const out = new Response(res.body, { status, headers: res.headers });
  for (const [name, value] of Object.entries({ ...SITE_HEADERS, ...extra })) out.headers.set(name, value);
  return out;
}

/** A file from dist. `path` is the address Cloudflare serves it at, without .html. */
const file = (env, url, path) => env.ASSETS.fetch(new URL(path, url));
const notFound = async (env, url) => withHeaders(await file(env, url, '/404'), NOINDEX, 404);

function api(request, env) {
  handleApi ??= createApp({ env, fetchImpl: (...args) => fetch(...args) }); // Workers' fetch cannot be called as a method
  const country = request.cf?.country;
  return handleApi(request, {
    ip: request.headers.get('cf-connecting-ip') || 'unknown',
    country: /^[A-Z]{2}$/.test(country || '') && country !== 'XX' ? country : null, // XX is unknown, T1 is Tor
  });
}

/** Client trials live on GitHub Pages or their own Vercel project, and are shown under this site's address. */
async function trial(request, env, url) {
  const headers = new Headers();
  for (const name of ['accept', 'if-none-match', 'if-modified-since', 'range']) {
    if (request.headers.has(name)) headers.set(name, request.headers.get(name));
  }
  const rest = url.pathname.slice('/trial'.length);
  const name = rest.split('/')[1];
  const own = Object.hasOwn(CONCEPTS, name) ? CONCEPTS[name] : null;
  const source = own ?? TRIALS;
  const prefix = own ? `/trial/${name}` : '/trial';
  const res = await fetch(source + url.pathname.slice(prefix.length) + url.search, { method: request.method, headers, redirect: 'manual' });
  if (res.status === 404) return notFound(env, url);
  // The source redirects to its own address, such as to add a missing final slash. Keep visitors on this one.
  const to = res.headers.get('location');
  const out = withHeaders(res, NOINDEX, to && !own ? 307 : res.status);
  if (to) {
    const base = new URL(source);
    const target = new URL(to, source + url.pathname.slice(prefix.length));
    const root = base.pathname.replace(/\/$/, '');
    if (target.host === base.host && target.pathname.startsWith(`${root}/`)) {
      out.headers.set('Location', `${prefix}${target.pathname.slice(root.length)}${target.search}`);
    }
  }
  return out;
}

async function route(request, env, url) {
  const path = url.pathname;
  if (path === '/api' || path.startsWith('/api/')) return withHeaders(await api(request, env), NOINDEX);
  if (Object.hasOwn(REDIRECTS, path)) return withHeaders(new Response(null, { status: 307, headers: { Location: REDIRECTS[path] } }));
  if (request.method !== 'GET' && request.method !== 'HEAD') return notFound(env, url);
  if (path.startsWith('/trial/')) return trial(request, env, url);
  if (PAGES.includes(path)) return env.ASSETS.fetch(new Request(new URL(path.slice(0, -'.html'.length), url), request));
  // The dashboard shows its own page for an address it does not know.
  if (path.startsWith('/admin/') && !path.includes('.')) return file(env, url, '/admin/');
  return notFound(env, url);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    try {
      return await route(request, env, url);
    } catch (err) {
      console.error('[worker]', request.method, url.pathname, err.message);
      return withHeaders(await file(env, url, '/500'), NOINDEX, 502);
    }
  },
  // Once a day, set in wrangler.jsonc: the dashboard's social numbers.
  async scheduled(_event, env) {
    const res = await api(new Request('https://blok.muvex.dev/api/social/tick'), env);
    if (!res.ok) throw new Error(`social tick answered ${res.status}`);
  },
};
