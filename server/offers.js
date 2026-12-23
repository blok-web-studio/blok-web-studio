// Discounts: the settings behind them, what the public site may know, and which one a brief gets.
// One discount per brief, the highest. The site is told about small business, referral and the one
// banner offer that is running. Codes and the early client offer never leave the private API.

import { REV, bump } from './changes.js';
import { HttpError, invalid, ok, readJson } from './http.js';
import { dayOf, shiftDay } from './visits.js';

export const OFFERS_KEY = 'offers';
export const USES_KEY = 'offers:uses';
export const SOCIAL_MAX = 200;
const CODE_RE = /^[A-Z0-9-]{3,24}$/;
const NAME_MAX = 30;
const LIST_MAX = 100;
const PERCENT_MAX = 60;
/** Seasonal offers belong to the start of summer and of winter. */
const SEASON_MONTHS = ['06', '12'];

export const DEFAULTS = Object.freeze({
  smallBusiness: { on: true, percent: 20, followers: 10000 },
  earlyClient: { on: true, percent: 25, upTo: 10, clients: 2 },
  referral: { on: true, percent: 30 },
  campaigns: [{ id: 'c_christmas2026', kind: 'event', name: { en: 'Christmas offer', tr: 'Yılbaşı indirimi' }, percent: 15, starts: '2026-12-24', ends: '2026-12-31', on: false }],
  codes: [],
});

const text = (v) => (typeof v === 'string' ? v.trim() : '');
const realDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const whole = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
const newId = (prefix, ms) => `${prefix}_${ms.toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Codes are typed on phones and with Turkish keyboards, so case, spaces and the dotted I do not matter. */
export const cleanCode = (v) => text(v).replace(/\s/g, '').toUpperCase().replace(/İ/g, 'I');

/** The highest discount. The first one wins a tie. */
export const best = (list) => list.reduce((a, b) => (!a || b.percent > a.percent ? b : a), null);

export function createOffers({ store, config, now }) {
  const today = () => dayOf(now(), config.timeZone);
  const stateOf = (c) => (!c.on ? 'off' : c.starts && c.starts > today() ? 'waiting' : c.ends && c.ends < today() ? 'ended' : 'on');
  const spotsLeft = (s) => Math.max(0, s.earlyClient.upTo - s.earlyClient.clients);
  const banner = (s) => [...s.campaigns].filter((c) => stateOf(c) === 'on').sort((a, b) => b.percent - a.percent || (a.ends < b.ends ? -1 : 1))[0] || null;

  /** The moment the last day of an offer is over in the studio's time zone. */
  function endOf(day) {
    const next = shiftDay(day, 1);
    let at = Date.parse(`${next}T00:00:00Z`) - 15 * 3600e3;
    while (dayOf(at, config.timeZone) < next) at += 15 * 60e3;
    return new Date(at).toISOString();
  }

  const parse = (raw) => ({ ...DEFAULTS, ...(raw ? JSON.parse(raw) : {}) });
  const load = async () => parse(await store.cmd('GET', OFFERS_KEY));

  async function change(edit) {
    for (let attempt = 0; attempt < 5; attempt++) {
      let raw = await store.cmd('GET', OFFERS_KEY);
      if (!raw) {
        await store.cmd('SET', OFFERS_KEY, JSON.stringify(DEFAULTS), 'NX');
        raw = await store.cmd('GET', OFFERS_KEY);
      }
      const settings = parse(raw);
      const next = { ...settings, ...edit(settings) };
      if (await store.swap(OFFERS_KEY, REV.offers, raw, JSON.stringify(next))) return next;
    }
    throw new HttpError(409, 'conflict', 'The offers are being changed somewhere else. Try again.');
  }

  async function view(settings) {
    const flat = await store.cmd('HGETALL', USES_KEY);
    const uses = Object.fromEntries(Array.from({ length: flat.length / 2 }, (_, i) => [flat[i * 2], Number(flat[i * 2 + 1])]));
    return ok({
      smallBusiness: settings.smallBusiness,
      earlyClient: { ...settings.earlyClient, left: spotsLeft(settings) },
      referral: settings.referral,
      campaigns: settings.campaigns.map((c) => ({ ...c, state: stateOf(c) })),
      codes: settings.codes.map((c) => ({ ...c, state: stateOf(c), uses: uses[c.code] || 0 })),
      banner: banner(settings)?.id || null,
    });
  }

  // Each checker returns the stored shape or throws with one message per field.
  function checkCampaign(v) {
    const name = { en: text(v.name?.en), tr: text(v.name?.tr) };
    const errors = {};
    if (!['event', 'season'].includes(v.kind)) errors.kind = 'Choose event or season.';
    if (!name.en || name.en.length > NAME_MAX) errors.nameEn = `Write a name of up to ${NAME_MAX} characters.`;
    if (!name.tr || name.tr.length > NAME_MAX) errors.nameTr = `Write a Turkish name of up to ${NAME_MAX} characters.`;
    if (!whole(v.percent, 1, PERCENT_MAX)) errors.percent = `Enter a whole number from 1 to ${PERCENT_MAX}.`;
    if (!realDate(String(v.starts))) errors.starts = 'Choose the first day.';
    else if (v.kind === 'season' && !SEASON_MONTHS.includes(v.starts.slice(5, 7))) errors.starts = 'A seasonal offer starts in June or December.';
    if (!realDate(String(v.ends))) errors.ends = 'Choose the last day.';
    else if (!errors.starts && v.ends < v.starts) errors.ends = 'The last day is before the first day.';
    if (typeof v.on !== 'boolean') errors.on = 'Use true or false.';
    if (Object.keys(errors).length) throw invalid(errors);
    return { id: v.id, kind: v.kind, name, percent: v.percent, starts: v.starts, ends: v.ends, on: v.on };
  }
  function checkCode(v, others) {
    const code = cleanCode(v.code), ends = v.ends || null;
    const errors = {};
    if (!CODE_RE.test(code)) errors.code = 'Use 3 to 24 letters, digits or hyphens.';
    else if (others.some((c) => c.code === code)) errors.code = 'This code exists already.';
    if (!whole(v.percent, 1, PERCENT_MAX)) errors.percent = `Enter a whole number from 1 to ${PERCENT_MAX}.`;
    if (ends && !realDate(String(ends))) errors.ends = 'Choose a date, or leave it empty.';
    if (typeof v.on !== 'boolean') errors.on = 'Use true or false.';
    if (Object.keys(errors).length) throw invalid(errors);
    return { id: v.id, code, percent: v.percent, ends, on: v.on };
  }
  const CHECK = { campaigns: checkCampaign, codes: checkCode };
  const gone = () => new HttpError(404, 'not_found', 'That offer no longer exists.');

  function general(settings, body) {
    const out = {}, errors = {};
    const rules = {
      smallBusiness: { on: 'bool', percent: [1, PERCENT_MAX], followers: [1, 10_000_000] },
      earlyClient: { on: 'bool', percent: [1, PERCENT_MAX], upTo: [0, 10_000], clients: [0, 10_000] },
      referral: { on: 'bool', percent: [1, PERCENT_MAX] },
    };
    for (const [part, fields] of Object.entries(rules)) {
      if (!(part in body)) continue;
      const sent = body[part];
      if (!sent || typeof sent !== 'object' || Array.isArray(sent)) { errors[part] = 'Send an object.'; continue; }
      out[part] = { ...settings[part] };
      for (const [field, rule] of Object.entries(fields)) {
        if (!(field in sent)) continue;
        if (rule === 'bool' ? typeof sent[field] !== 'boolean' : !whole(sent[field], ...rule)) {
          errors[`${part}.${field}`] = rule === 'bool' ? 'Use true or false.' : `Enter a whole number from ${rule[0]} to ${rule[1].toLocaleString('en-US')}.`;
        } else out[part][field] = sent[field];
      }
    }
    if (Object.keys(errors).length) throw invalid(errors);
    if (!Object.keys(out).length) throw invalid({ offers: 'Send smallBusiness, earlyClient or referral.' });
    return out;
  }

  // What a brief can get

  const small = (s) => ({ key: 'small', name: 'Small business', percent: s.smallBusiness.percent });
  const early = (s) => ({ key: 'early', name: 'Early client', percent: s.earlyClient.percent });
  const campaign = (c) => ({ key: `campaign:${c.id}`, name: c.name.en, percent: c.percent });
  const coupon = (c) => ({ key: `code:${c.code}`, name: `Code ${c.code}`, percent: c.percent });

  /** Everything on offer today, for choosing one by hand. */
  const available = (s) => [
    s.earlyClient.on && spotsLeft(s) > 0 && early(s),
    s.smallBusiness.on && small(s),
    ...s.campaigns.filter((c) => stateOf(c) === 'on').map(campaign),
    ...s.codes.filter((c) => stateOf(c) === 'on').map(coupon),
  ].filter(Boolean);

  return {
    load,
    available,

    /** For a new brief. A social link is a claim to the small business offer that a person still checks. */
    async forBrief({ code, social }) {
      const s = await load();
      const wanted = cleanCode(code);
      const found = wanted ? s.codes.find((c) => c.code === wanted && stateOf(c) === 'on') : null;
      if (wanted && !found) return { error: 'This code does not exist or has ended.' };
      const running = banner(s);
      const eligible = [
        s.earlyClient.on && spotsLeft(s) > 0 && early(s),
        s.smallBusiness.on && social && small(s),
        running && campaign(running),
        found && coupon(found),
      ].filter(Boolean);
      return { code: found ? found.code : '', eligible, offer: best(eligible) };
    },
    used: (code, by = 1) => store.pipe([['HINCRBY', USES_KEY, code, by], bump('offers')]),

    /** Counts a client in or out when a brief becomes an order or stops being one. */
    countClient: (by) => change((s) => ({ earlyClient: { ...s.earlyClient, clients: Math.max(0, s.earlyClient.clients + by) } })),

    // Routes

    async publicView() {
      const s = await load();
      const c = banner(s);
      return ok({
        banner: c && { name: c.name, percent: c.percent, ends: c.ends, endsAt: endOf(c.ends) },
        smallBusiness: s.smallBusiness.on ? { percent: s.smallBusiness.percent, followers: s.smallBusiness.followers } : null,
        referral: s.referral.on ? { percent: s.referral.percent } : null,
      }, 200, { 'Cache-Control': 'public, max-age=60' });
    },
    settings: async () => view(await load()),
    async patch(request) {
      const body = await readJson(request);
      return view(await change((s) => general(s, body)));
    },
    async add(list, request) {
      const body = await readJson(request);
      return view(await change((s) => {
        if (s[list].length >= LIST_MAX) throw invalid({ list: `Keep up to ${LIST_MAX}. Delete one first.` });
        return { [list]: [CHECK[list]({ on: false, ...body, id: newId(list === 'codes' ? 'k' : 'c', now()) }, s[list]), ...s[list]] };
      }));
    },
    async edit(list, id, request) {
      const body = await readJson(request);
      return view(await change((s) => {
        const before = s[list].find((x) => x.id === id);
        if (!before) throw gone();
        const after = CHECK[list]({ ...before, ...body, id }, s[list].filter((x) => x.id !== id));
        return { [list]: s[list].map((x) => (x.id === id ? after : x)) };
      }));
    },
    async remove(list, id) {
      return view(await change((s) => {
        if (!s[list].some((x) => x.id === id)) throw gone();
        return { [list]: s[list].filter((x) => x.id !== id) };
      }));
    },
  };
}
