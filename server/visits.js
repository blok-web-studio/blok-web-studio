// Visit counts without cookies. A visitor is known only by an HMAC of address and browser, keyed
// with a random salt that is made each day and deleted after 48 hours. After that the numbers
// remain and nothing can link them to a person.
//
// day:<date>   hash of counters, kept
// seen:<date>  hash of visitor -> first source, country and device, and how far they got, expires after 48 hours
// salt:<date>  that day's random salt, expires after 48 hours

import crypto from 'node:crypto';
import { bump } from './changes.js';
import { hmac, readJson, sameOrigin } from './http.js';

const TWO_DAYS = 48 * 3600;
const MAX_HITS_PER_DAY = 300;
const BOT_RE = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node/i;
const EVENT_RE = /^(saw_brief|started_brief|used_builder|contact:(whatsapp|instagram|email|fiverr)|work:[a-z0-9-]{1,24})$/;
/** The parts of the home page below the first screen, in page order. The names are ids in site/render.ts. */
export const SECTIONS = ['craft', 'services', 'work', 'process', 'build', 'care', 'faq', 'brief'];
/** The questions of the brief form, in order. The names are data-q in site/render.ts. */
export const BRIEF_STEPS = ['projectType', 'budget', 'message', 'who'];
export const SCENE = ['shown', 'left_early', 'load_error', 'no_webgl', 'reduced_motion'];
/** Seconds until the scene appeared: the name of each group and where it ends. */
export const LOAD_TIMES = [['0-2', 2], ['2-4', 4], ['4-7', 7], ['7-12', 12], ['12+', Infinity]];
const MAX_LOAD_MS = 10 * 60e3;
const FUNNEL = ['saw_brief', 'started_brief', 'sent_brief'];

const formats = new Map(); // making a formatter is slow, using one is not

export function dayOf(ms, timeZone) {
  if (!formats.has(timeZone)) formats.set(timeZone, new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }));
  return formats.get(timeZone).format(ms);
}
dayOf(0, 'Europe/Istanbul'); // loads the date tables at start-up, outside any request's CPU limit

export const shiftDay = (day, by) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86400000).toISOString().slice(0, 10);

export function sourceOf({ referrer, utm }, ownHost) {
  const tag = String(utm || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 40);
  if (tag) return tag;
  let host;
  try {
    host = new URL(String(referrer)).hostname.toLowerCase();
  } catch {
    return 'direct';
  }
  if (!host || host === ownHost) return 'direct';
  if (/(^|\.)google\.[a-z.]{2,6}$/.test(host)) return 'google.com';
  return host.replace(/^(www|m|l|lm|out)\./, '').slice(0, 60);
}

const cleanPath = (v) => {
  const path = String(v || '/').split(/[?#]/)[0].replace(/index\.html$/, '');
  return /^\/[\w./-]{0,60}$/.test(path) ? path : 'other';
};

export const deviceOf = (ua) => (/ipad|tablet|android(?!.*mobile)/i.test(ua) ? 'tablet' : /mobi|iphone|android/i.test(ua) ? 'mobile' : 'desktop');

/** The counter for how loading went. A scene that appeared is counted by its time, when there is one. */
function sceneField({ scene, ms }) {
  if (!SCENE.includes(scene)) return null;
  if (scene === 'shown' && Number.isFinite(ms) && ms > 0 && ms < MAX_LOAD_MS) return `l:${LOAD_TIMES.find(([, end]) => ms < end * 1000)[0]}`;
  return `w:${scene}`;
}
const LEFT_EARLY = 'w:left_early';

export function createVisits({ store, config, now }) {
  let salt = { day: '', value: '' };
  let since = null;
  let started = false; // visits:since is known to be set
  const finished = new Map(); // counters of past days, which no longer change

  async function saltFor(day) {
    if (salt.day === day) return salt.value;
    const [, value] = await store.pipe([
      ['SET', `salt:${day}`, crypto.randomBytes(24).toString('hex'), 'NX', 'EX', TWO_DAYS],
      ['GET', `salt:${day}`],
    ]);
    salt = { day, value };
    return value;
  }

  async function identify(request, { ip }) {
    const day = dayOf(now(), config.timeZone);
    const agent = request.headers.get('user-agent') || '';
    return { day, agent, who: hmac(await saltFor(day), `${ip}\n${agent}`).slice(0, 24) };
  }

  // Upstash bills every command, so the expiry is set with a visitor's first request and each view, not every time.
  const expire = (day) => ['EXPIRE', `seen:${day}`, TWO_DAYS];

  /** Counts a step once per visitor per day. True when this was the first time. */
  async function step(day, who, field, fresh) {
    const [first] = await store.pipe([['HSETNX', `seen:${day}`, `${who}|${field}`, '1'], ...(fresh ? [expire(day)] : [])]);
    if (first) await store.pipe([['HINCRBY', `day:${day}`, field, 1], bump('visits')]);
    return Boolean(first);
  }

  /** What a visitor saw by the time they left. A page can report more than once, so only the difference is counted. */
  async function leave(day, who, body, fresh) {
    const seen = `seen:${day}`;
    const [raw, sent] = await store.cmd('HMGET', seen, `${who}|left`, `${who}|f:sent_brief`);
    const was = { seen: [], step: null, scene: null, ...(raw && JSON.parse(raw)) };
    const reported = Array.isArray(body.seen) ? body.seen : [];
    const added = SECTIONS.filter((s) => reported.includes(s) && !was.seen.includes(s));
    const next = { seen: [...was.seen, ...added], step: was.step, scene: was.scene };
    if (!sent && BRIEF_STEPS.indexOf(body.step) > BRIEF_STEPS.indexOf(was.step)) next.step = body.step;
    // Someone who left early may come back and see the scene. Any other outcome stays for the day.
    if (!was.scene || was.scene === LEFT_EARLY) next.scene = sceneField(body) || was.scene;

    const commands = added.map((s) => ['HINCRBY', `day:${day}`, `r:${s}`, 1]);
    for (const [prefix, key] of [['q:', 'step'], ['', 'scene']]) {
      if (next[key] === was[key]) continue;
      if (was[key]) commands.push(['HINCRBY', `day:${day}`, prefix + was[key], -1]);
      commands.push(['HINCRBY', `day:${day}`, prefix + next[key], 1]);
    }
    if (commands.length) await store.pipe([['HSET', seen, `${who}|left`, JSON.stringify(next)], ...(fresh ? [expire(day)] : []), ...commands, bump('visits')]);
  }

  async function track(request, info) {
    const agent = request.headers.get('user-agent') || '';
    if (!sameOrigin(request) || !agent || BOT_RE.test(agent)) return;
    const body = await readJson(request, 2048);
    const { day, who } = await identify(request, info);
    const seen = `seen:${day}`;
    const hits = await store.cmd('HINCRBY', seen, `${who}|hits`, 1);
    if (hits > MAX_HITS_PER_DAY) return;

    if (body.type === 'event') {
      if (EVENT_RE.test(body.name)) await step(day, who, FUNNEL.includes(body.name) ? `f:${body.name}` : `x:${body.name}`, hits === 1);
      return;
    }
    if (body.type === 'leave') return leave(day, who, body, hits === 1);
    if (body.type !== 'view') return;

    const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host).replace(/:\d+$/, '');
    const visit = {
      source: sourceOf(body, host),
      country: /^[A-Z]{2}$/.test(info.country || '') ? info.country : null,
      device: deviceOf(agent),
    };
    const [first] = await store.pipe([['HSETNX', seen, who, JSON.stringify(visit)], expire(day)]);
    const add = (field) => ['HINCRBY', `day:${day}`, field, 1];
    const commands = [add('views'), add(`p:${cleanPath(body.path)}`)];
    if (first) {
      commands.push(add('visitors'), add(`s:${visit.source}`), add(`d:${visit.device}`), add(`c:${visit.country || 'unknown'}`));
      if (!started) commands.push(['SET', 'visits:since', day, 'NX']);
    }
    commands.push(bump('visits'));
    await store.pipe(commands);
    if (first) started = true;
  }

  /** For the brief form: counts it in the funnel and returns where the visitor came from. */
  async function visitOf(request, info) {
    const { day, who } = await identify(request, info);
    const [found, left] = await store.cmd('HMGET', `seen:${day}`, who, `${who}|left`);
    if (!found) return null;
    const first = await step(day, who, 'f:sent_brief');
    const stopped = left && JSON.parse(left).step;
    if (first && stopped) await store.cmd('HINCRBY', `day:${day}`, `q:${stopped}`, -1);
    return JSON.parse(found);
  }

  async function days(list) {
    since ??= await store.cmd('GET', 'visits:since');
    const settled = shiftDay(dayOf(now(), config.timeZone), -1);
    const rows = new Map(finished);
    const wanted = since ? list.filter((d) => d >= since && !rows.has(d)) : [];
    (await store.pipe(wanted.map((d) => ['HGETALL', `day:${d}`]))).forEach((flat, n) => {
      const out = {};
      for (let i = 0; i < flat.length; i += 2) out[flat[i]] = Number(flat[i + 1]);
      rows.set(wanted[n], out);
      if (wanted[n] < settled) finished.set(wanted[n], out);
    });
    return { since, rows: list.map((d) => rows.get(d) || {}) };
  }

  return { track, visitOf, days };
}
