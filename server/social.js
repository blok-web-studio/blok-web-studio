// Social media: what is planned, scheduled and posted on Instagram, TikTok and YouTube, with its numbers.
//
// Instagram and TikTok are read from Zernio, which also posts to them. YouTube videos are uploaded from
// BLOK's own computer, so they live here as plans that carry a video id. A plan can also carry the id of a
// Zernio post: it then adds the reel, idea and sound Zernio knows nothing about.

import { REV, bump } from './changes.js';
import { HttpError, invalid, ok, readJson, sameText } from './http.js';
import { dayOf } from './visits.js';

export const PLANS_KEY = 'social:plans';
export const FEED_KEY = 'social:feed';
export const DAYS_KEY = 'social:days';
const LOCK_KEY = 'social:lock';

const ZERNIO = 'https://api.zernio.com';
const YOUTUBE = 'https://www.googleapis.com/youtube/v3';
const FRESH_MS = 10 * 60e3; // how old the copy may get before opening the page reads again
const ASKED_MS = 30e3; // the same when someone presses the button
const LOCK_SECONDS = 40;
const TIMEOUT_MS = 12e3;
const LIST_MAX = 400;
const SYNC_BYTES = 256 * 1024;
const DAYS_SHOWN = 90;

export const PLATFORMS = ['instagram', 'tiktok', 'youtube'];
const KINDS = ['reel', 'carousel', 'picture', 'story', 'poll', 'note'];
const AUDIENCES = ['devs', 'owners', 'both'];
const LIMITS = { title: 100, caption: 2200, sound: 120, concept: 60, reel: 60, note: 500 };
const NUMBERS = ['views', 'likes', 'comments', 'shares', 'saves', 'reach'];

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const count = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const instant = (v) => (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) && Number.isFinite(Date.parse(v)) ? new Date(v).toISOString() : null);

/** "2026-12-26T12:30:00Z" as the clock on the wall reads in `timeZone`: "2026-12-26T15:30:00". */
export const wallTime = (iso, timeZone) =>
  new Date(iso).toLocaleString('sv-SE', { timeZone, hour12: false }).replace(' ', 'T');

/** Checks the fields that were sent. `whole` also asks for the ones a new plan cannot go without. */
function readPlan(body, whole) {
  const out = {}, errors = {};
  for (const [name, max] of Object.entries(LIMITS)) {
    if (body[name] === undefined) continue;
    out[name] = text(body[name]);
    if (out[name].length > max) errors[name] = `Keep it under ${max} characters.`;
  }
  const choice = (name, allowed, message) => {
    if (body[name] === undefined || body[name] === '') return;
    if (allowed.includes(body[name])) out[name] = body[name];
    else errors[name] = message;
  };
  choice('platform', PLATFORMS, 'Choose Instagram, TikTok or YouTube.');
  choice('kind', KINDS, 'Choose one from the list.');
  choice('audience', AUDIENCES, 'Choose one from the list.');
  if (body.at !== undefined) {
    out.at = body.at ? instant(body.at) : null;
    if (body.at && !out.at) errors.at = 'Choose a day and a time.';
  }
  if ((whole || out.title !== undefined) && !out.title) errors.title ??= 'Write a title.';
  if (whole && !out.platform) errors.platform ??= 'Choose Instagram, TikTok or YouTube.';
  if (Object.keys(errors).length) throw invalid(errors);
  return out;
}

const STATUS = { draft: 'planned', scheduled: 'scheduled', publishing: 'scheduled', published: 'posted', failed: 'failed', partial: 'failed' };

/** One Zernio post is one entry for each account it goes to. */
function fromZernio(post, numbers) {
  return (post.platforms || []).filter((p) => PLATFORMS.includes(p.platform)).map((p) => {
    const m = numbers.get(`${post.id} ${p.platform}`);
    const status = p.status === 'published' ? 'posted' : p.status === 'failed' ? 'failed' : STATUS[post.status] || 'planned';
    return {
      id: post.id, platform: p.platform, status,
      at: instant(m?.publishedAt || p.publishedAt || p.scheduledFor || post.scheduledFor),
      caption: post.content || '',
      url: (p.platformPostUrl || m?.platformPostUrl || '').split('?')[0] || null,
      error: status === 'failed' ? text(p.errorMessage || p.error) || 'Zernio did not say why.' : null,
      numbers: m?.syncStatus === 'synced' ? { ...Object.fromEntries(NUMBERS.map((k) => [k, count(m.metrics[k])])), watch: Math.round(count(m.metrics.averageWatchTime) / 100) / 10 || null } : null,
    };
  });
}

export function createSocial({ store, config, now, fetchImpl, log }) {
  const { zernioKey, youtubeKey, syncToken } = config.social;
  const loadPlans = async () => JSON.parse((await store.cmd('GET', PLANS_KEY)) || '[]');
  const loadFeed = async () => JSON.parse((await store.cmd('GET', FEED_KEY)) || 'null');
  const gone = () => new HttpError(404, 'not_found', 'That post no longer exists.');

  async function change(edit) {
    for (let attempt = 0; attempt < 5; attempt++) {
      let raw = await store.cmd('GET', PLANS_KEY);
      if (!raw) {
        await store.cmd('SET', PLANS_KEY, '[]', 'NX');
        raw = await store.cmd('GET', PLANS_KEY);
      }
      const next = edit(JSON.parse(raw));
      if (next.length > LIST_MAX) throw invalid({ title: `Keep up to ${LIST_MAX} plans. Delete old ones first.` });
      if (await store.swap(PLANS_KEY, REV.social, raw, JSON.stringify(next))) return next;
    }
    throw new HttpError(409, 'conflict', 'The plan is being changed somewhere else. Try again.');
  }

  // ---- reading the platforms

  async function zernio(method, path, body) {
    const res = await fetchImpl(ZERNIO + path, {
      method, signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Authorization: `Bearer ${zernioKey}`, ...(body && { 'Content-Type': 'application/json' }) },
      body: body && JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok) return data;
    const err = new Error(`Zernio answered ${res.status}`);
    err.status = res.status;
    err.said = text(data.message || data.error?.message || data.detail);
    throw err;
  }
  async function every(path) {
    const out = [];
    let cursor = '';
    for (let page = 0; page < 10; page++) {
      const { data = [], pagination } = await zernio('GET', `${path}${cursor && `&cursor=${encodeURIComponent(cursor)}`}`);
      out.push(...data);
      cursor = pagination?.hasMore ? pagination.nextCursor : '';
      if (!cursor) break;
    }
    return out;
  }

  async function readZernio() {
    const accounts = (await every('/v2/accounts?limit=50')).filter((a) => PLATFORMS.includes(a.platform));
    if (!accounts.length) return { posts: [], accounts: [] };
    const ids = accounts.map((a) => a.id).join(',');
    const [posts, postNumbers, accountNumbers] = await Promise.all([
      every('/v2/posts?limit=100'), every(`/v2/metrics/posts?limit=100&accountId=${ids}`), every(`/v2/metrics/accounts?accountId=${ids}`),
    ]);
    const numbers = new Map(postNumbers.map((m) => [`${m.postId} ${m.platform}`, m]));
    return {
      posts: posts.flatMap((p) => fromZernio(p, numbers)),
      accounts: accounts.map((a) => {
        const m = accountNumbers.find((x) => x.accountId === a.id)?.metrics;
        return { platform: a.platform, name: a.username || a.displayName || '', followers: m ? count(m.followers) : a.followersCount ?? null, connected: a.isActive !== false && !a.needsReconnection };
      }),
    };
  }

  /** Whether each video is public, and its numbers when there is a key to read them with. */
  async function readYouTube(plans) {
    const ids = [...new Set(plans.filter((p) => p.videoId && p.at && Date.parse(p.at) <= now()).map((p) => p.videoId))];
    const videos = {};
    let account = null;
    const get = async (path) => {
      const res = await fetchImpl(`${YOUTUBE}${path}&key=${youtubeKey}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`YouTube answered ${res.status}`);
      return (await res.json()).items || [];
    };
    if (youtubeKey) {
      let channel = null;
      for (let i = 0; i < ids.length; i += 50) {
        for (const v of await get(`/videos?part=snippet,statistics&id=${ids.slice(i, i + 50).join(',')}`)) {
          channel ??= v.snippet?.channelId;
          const s = v.statistics || {};
          videos[v.id] = { public: true, numbers: { views: count(s.viewCount), likes: count(s.likeCount), comments: count(s.commentCount) } };
        }
      }
      if (channel) {
        const [c] = await get(`/channels?part=snippet,statistics&id=${channel}`);
        if (c) account = { platform: 'youtube', name: (c.snippet?.customUrl || '').replace(/^@/, ''), followers: c.statistics?.hiddenSubscriberCount ? null : count(c.statistics?.subscriberCount), connected: true };
      }
    } else {
      // Without a key YouTube still says whether a video can be watched.
      await Promise.all(ids.slice(-12).map(async (id) => {
        const res = await fetchImpl(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
        if (res.ok) videos[id] = { public: true, numbers: null };
      }));
    }
    return { videos, account };
  }

  /** Reads everything again when the copy is older than `maxAge`. A source that fails keeps its last answer. */
  async function refresh(maxAge) {
    const before = await loadFeed();
    if (before && now() - before.at < maxAge) return before;
    if (!(await store.cmd('SET', LOCK_KEY, '1', 'NX', 'EX', LOCK_SECONDS))) return before;
    try {
      const plans = await loadPlans();
      const [z, y] = await Promise.allSettled([zernioKey ? readZernio() : null, readYouTube(plans)]);
      const problems = [];
      if (z.status === 'rejected') {
        log.error('[social] zernio', z.reason.message);
        problems.push(z.reason.status === 401 || z.reason.status === 403 ? 'Zernio refused the key, so Instagram and TikTok are not updating. Set a new ZERNIO_API_KEY.' : 'Zernio did not answer, so Instagram and TikTok show the last numbers it gave.');
      }
      if (y.status === 'rejected') {
        log.error('[social] youtube', y.reason.message);
        problems.push('YouTube did not answer, so its numbers are the last ones it gave.');
      }
      const old = before || { posts: [], accounts: [], videos: {}, youtube: null };
      const feed = {
        at: now(), problems,
        ...(z.value ? z.value : { posts: old.posts, accounts: old.accounts }),
        // A video that was public stays so when one check of it fails.
        videos: y.value ? { ...old.videos, ...y.value.videos } : old.videos,
        youtube: y.value?.account || old.youtube,
      };
      const same = before && JSON.stringify({ ...before, at: 0 }) === JSON.stringify({ ...feed, at: 0 });
      const total = totals(present(plans, feed)), day = dayOf(now(), config.timeZone);
      await store.pipe([
        ['SET', FEED_KEY, JSON.stringify(feed)],
        ['HSET', DAYS_KEY, day, JSON.stringify({ views: total.views, followers: followers(feed) })],
        ...(same ? [] : [bump('social')]),
      ]);
      return feed;
    } finally {
      await store.cmd('DEL', LOCK_KEY);
    }
  }

  // ---- what the pages show

  const accountsOf = (feed) => [...(feed?.accounts || []), ...(feed?.youtube ? [feed.youtube] : [])];
  const followers = (feed) => accountsOf(feed).reduce((sum, a) => sum + (a.followers || 0), 0);
  const totals = (posts) => Object.fromEntries(NUMBERS.map((k) => [k, posts.reduce((sum, p) => sum + (p.numbers?.[k] || 0), 0)]));

  function present(plans, feed) {
    const about = (p) => ({ title: p.title, kind: p.kind || 'reel', audience: p.audience || null, concept: p.concept || '', reel: p.reel || '', sound: p.sound || '', note: p.note || '' });
    const linked = new Map(plans.filter((p) => p.zernioId).map((p) => [p.zernioId, p]));
    const sent = (feed?.posts || []).map((post) => {
      const plan = linked.get(post.id);
      const open = post.status !== 'posted';
      return { ...post, source: 'zernio', ...about(plan || { title: post.caption.split('\n')[0].slice(0, LIMITS.title) || 'No caption' }), canMove: open && Boolean(zernioKey), canDelete: open && Boolean(zernioKey), canEdit: false };
    });
    const known = new Set(sent.map((p) => p.id));
    const own = plans.filter((p) => !known.has(p.zernioId)).map((p) => {
      const video = p.videoId && feed?.videos?.[p.videoId], due = p.at && Date.parse(p.at) <= now();
      // A video past its time that YouTube does not show yet is still waiting, whatever the plan says.
      const status = p.videoId ? (video?.public ? 'posted' : 'scheduled') : p.zernioId ? 'scheduled' : 'planned';
      const free = !p.videoId && !p.zernioId;
      return {
        id: p.id, source: 'plan', platform: p.platform, status, at: p.at || null, late: status !== 'posted' && Boolean(due), caption: p.caption || '',
        url: p.videoId && video?.public ? `https://youtube.com/shorts/${p.videoId}` : null, error: null, numbers: video?.numbers || null,
        ...about(p), canMove: free, canDelete: free, canEdit: free,
      };
    });
    return [...sent, ...own].map((p) => ({ late: false, ...p }))
      .sort((a, b) => (a.at || '9').localeCompare(b.at || '9') || a.platform.localeCompare(b.platform));
  }

  /** Views gained each day: the difference between one day's total and the last one before it. The first day has nothing to compare with. */
  function daily(hash) {
    const seen = new Map();
    for (let i = 0; i < hash.length; i += 2) seen.set(hash[i], JSON.parse(hash[i + 1]));
    const first = [...seen.keys()].sort()[0];
    if (!first) return [];
    const out = [];
    let last = null;
    for (let at = Math.max(Date.parse(first), Date.parse(dayOf(now(), config.timeZone)) - (DAYS_SHOWN - 1) * 864e5), end = Date.parse(dayOf(now(), config.timeZone)); at <= end; at += 864e5) {
      const date = new Date(at).toISOString().slice(0, 10), here = seen.get(date);
      out.push({ date, views: here && last ? Math.max(0, here.views - last.views) : 0, followers: (here || last)?.followers ?? 0 });
      last = here || last;
    }
    return out;
  }

  async function answer(feed, status = 200, extra = {}) {
    const [rawPlans, days] = await store.pipe([['GET', PLANS_KEY], ['HGETALL', DAYS_KEY]]);
    const posts = present(JSON.parse(rawPlans || '[]'), feed);
    return ok({
      posts, totals: { ...totals(posts), followers: followers(feed) }, accounts: accountsOf(feed), days: daily(days || []),
      checkedAt: feed ? new Date(feed.at).toISOString() : null, problems: feed?.problems || [],
      connected: { zernio: Boolean(zernioKey), youtubeNumbers: Boolean(youtubeKey) }, timeZone: config.timeZone, ...extra,
    }, status);
  }

  /** Runs one change on Zernio, then reads it back so the page shows what is really there. */
  async function atZernio(id, method, body) {
    if (!zernioKey) throw new HttpError(503, 'not_configured', 'Set ZERNIO_API_KEY to change scheduled posts here.');
    const post = (await loadFeed())?.posts.find((p) => p.id === id);
    if (!post) throw gone();
    if (post.status === 'posted') throw new HttpError(409, 'already_posted', 'This is already posted. Change it in the app it was posted to.');
    try {
      await zernio(method, `/v2/posts/${id}`, body);
    } catch (err) {
      log.error('[social] zernio', method, err.message, err.said);
      if (err.status === 404) throw gone();
      throw new HttpError(502, 'zernio_failed', `Zernio did not save this${err.said ? `: ${err.said}` : '. Try again in a minute.'}`);
    }
    return answer(await refresh(0));
  }

  return {
    ready: Boolean(zernioKey),

    list: async () => answer(await refresh(FRESH_MS)),
    refresh: async () => answer(await refresh(ASKED_MS)),

    /** Once a day by the host, so days nobody opens the dashboard are counted too. Says nothing, and costs nothing when the copy is fresh. */
    async tick() {
      await refresh(FRESH_MS);
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    },

    async add(request) {
      const plan = readPlan(await readJson(request), true);
      const id = `s_${now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
      await change((list) => [...list, { id, ...plan }]);
      return answer(await loadFeed(), 201, { id });
    },

    async edit(id, request) {
      const plan = readPlan(await readJson(request), false);
      await change((list) => {
        const old = list.find((p) => p.id === id);
        if (!old) throw gone();
        if (old.videoId || old.zernioId) throw new HttpError(409, 'already_scheduled', 'This is already uploaded, so the plan for it is fixed.');
        return list.map((p) => (p === old ? { ...p, ...plan } : p));
      });
      return answer(await loadFeed());
    },

    async remove(id) {
      await change((list) => {
        const old = list.find((p) => p.id === id);
        if (!old) throw gone();
        if (old.videoId || old.zernioId) throw new HttpError(409, 'already_scheduled', 'This is already uploaded. Remove it where it was uploaded.');
        return list.filter((p) => p !== old);
      });
      return answer(await loadFeed());
    },

    async move(id, request) {
      const at = instant((await readJson(request)).at);
      if (!at) throw invalid({ at: 'Choose a day and a time.' });
      if (Date.parse(at) < now() + 5 * 60e3) throw invalid({ at: 'Choose a time at least 5 minutes from now.' });
      return atZernio(id, 'PATCH', { scheduledFor: wallTime(at, config.timeZone), timezone: config.timeZone });
    },
    cancel: (id) => atZernio(id, 'DELETE'),

    /** From BLOK's own computer: adds plans, or changes the ones with the same id. Leaves every other plan alone. */
    async sync(request) {
      const sent = (request.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!syncToken) throw new HttpError(503, 'not_configured', 'Set SOCIAL_SYNC_TOKEN first.');
      if (!sameText(sent, syncToken)) throw new HttpError(401, 'unauthorized', 'The token is wrong.');
      const { plans, remove = [] } = await readJson(request, SYNC_BYTES);
      if (!Array.isArray(plans) || !Array.isArray(remove)) throw invalid({ plans: 'Send a list.' });
      const ready = plans.map((p) => {
        if (!/^[a-z0-9_-]{2,60}$/i.test(p?.id || '')) throw invalid({ plans: 'Every plan needs an id.' });
        const ids = {};
        if (/^[\w-]{11}$/.test(p.videoId || '')) ids.videoId = p.videoId;
        if (/^[a-f0-9]{24}$/.test(p.zernioId || '')) ids.zernioId = p.zernioId;
        return { id: p.id, ...readPlan(p, true), ...ids };
      });
      const byId = new Map(ready.map((p) => [p.id, p])), drop = new Set(remove);
      const list = await change((before) => [...before.filter((p) => !byId.has(p.id) && !drop.has(p.id)), ...byId.values()]);
      return ok({ plans: list.length });
    },
  };
}
