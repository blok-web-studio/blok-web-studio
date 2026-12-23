// Visit counts without cookies. A visitor is known only by an HMAC of address and browser, keyed
// with a random salt that is made each day and deleted after 48 hours. After that the numbers
// remain and nothing can link them to a person.
//
// day:<date>   hash of counters, kept
// seen:<date>  hash of visitor -> first source, country and device, expires after 48 hours
// salt:<date>  that day's random salt, expires after 48 hours

import crypto from 'node:crypto';
import { hmac, readJson, sameOrigin } from './http.js';

const TWO_DAYS = 48 * 3600;
const MAX_HITS_PER_DAY = 300;
const BOT_RE = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|axios|node/i;
const EVENT_RE = /^(saw_brief|started_brief|used_builder|contact:(whatsapp|instagram|email|fiverr)|work:[a-z0-9-]{1,24})$/;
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

export function createVisits({ store, config, now }) {
  let salt = { day: '', value: '' };
  let since = null;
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

  /** Counts a step once per visitor per day. */
  async function step(day, who, field) {
    const [first] = await store.pipe([['HSETNX', `seen:${day}`, `${who}|${field}`, '1'], ['EXPIRE', `seen:${day}`, TWO_DAYS]]);
    if (first) await store.cmd('HINCRBY', `day:${day}`, field, 1);
  }

  async function track(request, info) {
    const agent = request.headers.get('user-agent') || '';
    if (!sameOrigin(request) || !agent || BOT_RE.test(agent)) return;
    const body = await readJson(request, 2048);
    const { day, who } = await identify(request, info);
    const seen = `seen:${day}`;
    if ((await store.cmd('HINCRBY', seen, `${who}|hits`, 1)) > MAX_HITS_PER_DAY) return;

    if (body.type === 'event') {
      if (EVENT_RE.test(body.name)) await step(day, who, FUNNEL.includes(body.name) ? `f:${body.name}` : `x:${body.name}`);
      return;
    }
    if (body.type !== 'view') return;

    const host = (request.headers.get('x-forwarded-host') || request.headers.get('host') || new URL(request.url).host).replace(/:\d+$/, '');
    const visit = {
      source: sourceOf(body, host),
      country: /^[A-Z]{2}$/.test(info.country || '') ? info.country : null,
      device: deviceOf(agent),
    };
    const [first] = await store.pipe([['HSETNX', seen, who, JSON.stringify(visit)], ['EXPIRE', seen, TWO_DAYS]]);
    const add = (field) => ['HINCRBY', `day:${day}`, field, 1];
    const commands = [add('views'), add(`p:${cleanPath(body.path)}`)];
    if (first) {
      commands.push(add('visitors'), add(`s:${visit.source}`), add(`d:${visit.device}`), add(`c:${visit.country || 'unknown'}`), ['SET', 'visits:since', day, 'NX']);
    }
    await store.pipe(commands);
  }

  /** For the brief form: counts it in the funnel and returns where the visitor came from. */
  async function visitOf(request, info) {
    const { day, who } = await identify(request, info);
    const found = await store.cmd('HGET', `seen:${day}`, who);
    if (!found) return null;
    await step(day, who, 'f:sent_brief');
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
