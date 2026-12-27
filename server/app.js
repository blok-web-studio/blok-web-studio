// Every /api route. Takes a web Request and returns a Response, so the same code runs on Vercel,
// Netlify and the local dev server. The host adapter passes `ip` and `country`.

import { createAuth } from './auth.js';
import { createBriefHandler, createWebhookNotifier } from './brief-form.js';
import { createBriefs } from './briefs.js';
import { REV_KEYS, createChanges } from './changes.js';
import { readConfig } from './config.js';
import { HttpError, errorResponse, ok, sha256, sameText } from './http.js';
import { createFcm } from './fcm.js';
import { createLinks } from './links.js';
import { createOffers } from './offers.js';
import { createPush } from './push.js';
import { createStats } from './stats.js';
import { createSocial } from './social.js';
import { createRestStore } from './store.js';
import { UNSEND_SECONDS, createUnsend, newToken } from './unsend.js';
import { createVisits } from './visits.js';

/** Answers that say what changed. The rest skip reading it. */
const WITH_CHANGES = ['/auth/session', '/changes'];

export function createApp({ env = process.env, fetchImpl = fetch, now = () => Date.now(), log = console } = {}) {
  const config = readConfig(env);
  const store = config.kv ? createRestStore({ ...config.kv, fetchImpl }) : null;
  const deps = { store, config, now, fetchImpl, log };
  const auth = createAuth(deps);
  const offers = createOffers(deps);
  const briefs = createBriefs({ ...deps, offers });
  const visits = createVisits(deps);
  const push = createPush(deps);
  const links = createLinks(deps);
  const fcm = createFcm(deps);
  const changes = createChanges(deps);
  const stats = createStats({ ...deps, briefs, visits, links });
  const social = createSocial(deps);
  const webhook = createWebhookNotifier(config.webhookUrl, fetchImpl);

  /** Tells every channel. One that fails does not stop the others. */
  async function tell(...sending) {
    const failed = (await Promise.allSettled(sending)).find((r) => r.status === 'rejected');
    if (failed) throw failed.reason;
  }
  const briefForm = createBriefHandler({
    store, now, log,
    ipSalt: config.secret,
    visitOf: visits.visitOf,
    offers,
    unsend: { seconds: UNSEND_SECONDS, newToken, hash: sha256 },
    notify: (brief) => tell(push.briefCreated(brief), fcm.briefCreated(brief), webhook && webhook(brief)),
  });
  const unsend = createUnsend({
    ...deps, offers,
    notify: (brief) => tell(push.briefWithdrawn(brief), fcm.briefWithdrawn(brief), webhook && webhook({ id: brief.id }, 'brief.withdrawn')),
  });

  /** Old briefs go by themselves. If it fails, the request it came with still gets its answer. */
  async function tidy() {
    try { await briefs.tidy(); } catch (err) { log.error('[tidy]', err.message); }
  }

  function setup() {
    const checks = [
      { name: 'Database', ok: true, detail: 'Connected.' },
      { name: 'Browser notifications', ok: Boolean(config.vapid), detail: config.vapid ? 'Keys are set.' : 'Set VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY.' },
      { name: 'Instant phone alerts', ok: Boolean(config.fcm), detail: config.fcm ? 'The app is told at once.' : 'Set FCM_SERVICE_ACCOUNT.' },
      { name: 'Instagram and TikTok', ok: social.ready, detail: social.ready ? 'Read from Zernio.' : 'Set ZERNIO_API_KEY.' },
      { name: 'YouTube numbers', ok: Boolean(config.social.youtubeKey), detail: config.social.youtubeKey ? 'Read from YouTube.' : 'Set YOUTUBE_API_KEY. Without it the schedule works but shows no YouTube views.' },
      { name: 'Brief webhook', ok: Boolean(webhook), detail: webhook ? 'Every new brief is forwarded.' : 'Optional. Set BRIEF_NOTIFY_WEBHOOK_URL to forward briefs to another service.' },
    ];
    return ok({ checks });
  }

  // [method, path pattern, handler(request, { params, query, session, info })]
  const routes = [
    ['GET', /^\/auth\/session$/, (_, c) => auth.show(c.session, changes(c.session.extra))],
    ['GET', /^\/changes$/, (_, c) => ok({ changes: changes(c.session.extra) })],
    ['POST', /^\/auth\/logout$/, (r, c) => auth.logout(r, c.session)],
    ['GET', /^\/auth\/sessions$/, (_, c) => auth.list(c.session)],
    ['DELETE', /^\/auth\/sessions\/([a-f0-9]{16})$/, (_, c) => auth.remove(c.params[0])],
    ['GET', /^\/briefs$/, async (_, c) => { await tidy(); return briefs.list(c.query); }],
    ['POST', /^\/briefs$/, (r) => briefs.add(r)],
    ['GET', /^\/briefs\/(\w+)$/, (_, c) => briefs.get(c.params[0])],
    ['PATCH', /^\/briefs\/(\w+)$/, (r, c) => briefs.patch(c.params[0], r)],
    ['DELETE', /^\/briefs\/(\w+)$/, (_, c) => briefs.remove(c.params[0])],
    ['POST', /^\/briefs\/(\w+)\/notes$/, (r, c) => briefs.addNote(c.params[0], r)],
    ['DELETE', /^\/briefs\/(\w+)\/notes\/(\w+)$/, (_, c) => briefs.removeNote(...c.params)],
    ['GET', /^\/offers\/settings$/, () => offers.settings()],
    ['PATCH', /^\/offers\/settings$/, (r) => offers.patch(r)],
    ['POST', /^\/offers\/(campaigns|codes)$/, (r, c) => offers.add(c.params[0], r)],
    ['PATCH', /^\/offers\/(campaigns|codes)\/(\w+)$/, (r, c) => offers.edit(...c.params, r)],
    ['DELETE', /^\/offers\/(campaigns|codes)\/(\w+)$/, (_, c) => offers.remove(...c.params)],
    ['GET', /^\/links$/, () => links.list()],
    ['POST', /^\/links$/, (r) => links.add(r)],
    ['PATCH', /^\/links\/(\w+)$/, (r, c) => links.rename(c.params[0], r)],
    ['DELETE', /^\/links\/(\w+)$/, (_, c) => links.remove(c.params[0])],
    ['GET', /^\/stats$/, (_, c) => stats(c.query)],
    ['GET', /^\/social$/, () => social.list()],
    ['POST', /^\/social\/refresh$/, () => social.refresh()],
    ['POST', /^\/social\/plans$/, (r) => social.add(r)],
    ['PATCH', /^\/social\/plans\/([\w-]+)$/, (r, c) => social.edit(c.params[0], r)],
    ['DELETE', /^\/social\/plans\/([\w-]+)$/, (_, c) => social.remove(c.params[0])],
    ['PATCH', /^\/social\/posts\/([a-f0-9]{24})$/, (r, c) => social.move(c.params[0], r)],
    ['DELETE', /^\/social\/posts\/([a-f0-9]{24})$/, (_, c) => social.cancel(c.params[0])],
    ['GET', /^\/push\/key$/, () => push.key()],
    ['GET', /^\/push\/devices$/, () => push.list()],
    ['POST', /^\/push\/devices$/, (r) => push.register(r)],
    ['DELETE', /^\/push\/devices\/([a-f0-9]{16})$/, (_, c) => push.remove(c.params[0])],
    ['POST', /^\/push\/test$/, () => push.test()],
    ['POST', /^\/push\/phone$/, (r) => fcm.register(r)],
    ['GET', /^\/setup$/, () => setup()],
  ];

  async function route(request, info) {
    const url = new URL(request.url);
    // Hosts differ on whether a rewritten request keeps its own path, so the rewrite passes it too.
    const inner = /^\/api(\/index(\.js)?)?\/?$/.test(url.pathname) ? `/${url.searchParams.get('__path') || ''}` : url.pathname.replace(/^\/api/, '');
    const path = inner.replace(/(.)\/+$/, '$1');

    if (path === '/brief') return briefForm(request, info);
    if (path === '/brief/unsend') return unsend(request, info);
    if (path === '/offers') {
      if (request.method !== 'GET') throw new HttpError(405, 'method_not_allowed', 'Use GET.', { headers: { Allow: 'GET' } });
      if (!store) throw new HttpError(503, 'unavailable', 'Offers cannot be read right now.');
      return offers.publicView();
    }
    if (path === '/visit') {
      if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Send a POST request.', { headers: { Allow: 'POST' } });
      if (store) {
        try {
          await visits.track(request, info);
        } catch (err) {
          if (!(err instanceof HttpError)) log.error('[visit]', err.message);
        }
        await tidy();
      }
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    }
    if (path === '/social/sync' || path === '/social/tick') {
      const method = path === '/social/sync' ? 'PUT' : 'GET';
      if (request.method !== method) throw new HttpError(405, 'method_not_allowed', `Use ${method}.`, { headers: { Allow: method } });
      if (!store) throw new HttpError(503, 'unavailable', 'The database is not connected.');
      return method === 'PUT' ? social.sync(request) : social.tick();
    }
    if (path === '/auth/login') {
      if (request.method !== 'POST') throw new HttpError(405, 'method_not_allowed', 'Send a POST request.', { headers: { Allow: 'POST' } });
      return auth.login(request, info);
    }

    // A key that can read the totals and nothing else, for the weekly review job.
    if (path === '/stats' && request.method === 'GET' && config.statsKey) {
      const given = request.headers.get('authorization') || '';
      if (sameText(given, `Bearer ${config.statsKey}`)) return stats(url.searchParams);
    }

    const matches = routes.filter(([, pattern]) => pattern.test(path));
    if (!matches.length) throw new HttpError(404, 'not_found', 'There is nothing at this address.');
    const session = await auth.require(request, WITH_CHANGES.includes(path) ? REV_KEYS : []);
    const match = matches.find(([method]) => method === request.method);
    if (!match) {
      const allow = matches.map(([m]) => m).join(', ');
      throw new HttpError(405, 'method_not_allowed', `Use ${allow}.`, { headers: { Allow: allow } });
    }
    const res = await match[2](request, { params: path.match(match[1]).slice(1), query: url.searchParams, session, info });
    if (session.setCookie && !res.headers.has('Set-Cookie')) res.headers.set('Set-Cookie', session.setCookie);
    return res;
  }

  return async function handle(request, info = {}) {
    try {
      return await route(request, { ip: 'unknown', country: null, ...info });
    } catch (err) {
      if (err instanceof HttpError) return errorResponse(err);
      log.error('[api]', request.method, new URL(request.url).pathname, err.message);
      return errorResponse(new HttpError(503, 'unavailable', 'The server could not finish this. Try again in a minute.'));
    }
  };
}
