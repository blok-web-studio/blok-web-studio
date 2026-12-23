// GET /api/stats: visit counters and briefs, put together for one range and the one before it.

import { invalid, ok } from './http.js';
import { BRIEF_STEPS, LOAD_TIMES, SCENE, SECTIONS, dayOf, shiftDay } from './visits.js';

export const RANGES = [7, 30, 90, 365];
const TOP = 8;

const median = (list) => {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return Math.round(s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2);
};

const tally = (items, pick) => {
  const out = new Map();
  for (const item of items) {
    const k = pick(item);
    if (k) out.set(k, (out.get(k) || 0) + 1);
  }
  return out;
};

const ranked = (map, key) => [...map].map(([name, n]) => ({ name, [key]: n })).sort((a, b) => b[key] - a[key] || (a.name < b.name ? -1 : 1));

const orderedAt = (b) => b.history.find((h) => h.to === 'ordered' || h.to === 'live')?.at;

export function createStats({ briefs, visits, links, config, now }) {
  return async function stats(params) {
    const days = params.has('days') ? Number(params.get('days')) : 30;
    if (!RANGES.includes(days)) throw invalid({ days: `Use ${RANGES.join(', ')}.` });

    const today = dayOf(now(), config.timeZone);
    const dates = Array.from({ length: days * 2 }, (_, i) => shiftDay(today, i - days * 2 + 1));
    const [{ since, rows }, everything, tracked] = await Promise.all([visits.days(dates), briefs.all(), links.load()]);
    const day = (iso) => dayOf(Date.parse(iso), config.timeZone);

    function summary(from, to) {
      const inside = (iso) => iso && day(iso) >= dates[from] && day(iso) <= dates[to - 1];
      const counters = rows.slice(from, to);
      const sum = (field) => counters.reduce((n, row) => n + (row[field] || 0), 0);
      const received = everything.filter((b) => inside(b.createdAt));
      const orders = everything.filter((b) => ['ordered', 'live'].includes(b.status) && inside(orderedAt(b)));
      const replies = received.filter((b) => b.source === 'web').flatMap((b) => {
        const first = b.history.find((h) => h.from === 'new' && h.to !== 'closed');
        return first ? [(Date.parse(first.at) - Date.parse(b.createdAt)) / 60000] : [];
      });
      return {
        counters, sum, received,
        totals: {
          visitors: sum('visitors'), views: sum('views'), briefs: received.length, orders: orders.length,
          orderedValue: Math.round(orders.reduce((n, b) => n + (b.order?.price || 0), 0) * 100) / 100,
          medianReplyMinutes: median(replies),
        },
      };
    }

    const current = summary(days, days * 2);
    const group = (prefix) => {
      const out = new Map();
      for (const row of current.counters) {
        for (const [field, n] of Object.entries(row)) {
          if (field.startsWith(prefix)) out.set(field.slice(prefix.length), (out.get(field.slice(prefix.length)) || 0) + n);
        }
      }
      return out;
    };
    const briefsBySource = tally(current.received, (b) => b.visit?.source);
    const sources = group('s:');
    for (const name of briefsBySource.keys()) if (!sources.has(name)) sources.set(name, 0);
    const briefsByDay = tally(current.received, (b) => day(b.createdAt));

    const { sum, counters } = current;
    const linkNames = new Map(tracked.map((l) => [l.tag, l.name]));
    const loadTimes = LOAD_TIMES.map(([name]) => ({ name, visitors: sum(`l:${name}`) }));
    const timed = loadTimes.reduce((n, t) => n + t.visitors, 0);
    let reached = 0;
    const half = LOAD_TIMES[loadTimes.findIndex((t) => (reached += t.visitors) * 2 >= timed)][1];
    const outcomes = SCENE.map((name) => ({ name, visitors: sum(`w:${name}`) + (name === 'shown' ? timed : 0) }));
    // Each visitor has one outcome, so together they are everyone who had the page in front of them.
    const present = outcomes.reduce((n, o) => n + o.visitors, 0);
    const firstDetail = counters.findIndex((row) => Object.keys(row).some((field) => /^[rqwl]:/.test(field)));

    return ok({
      days,
      trackingSince: since || null,
      totals: current.totals,
      previous: summary(0, days).totals,
      series: current.counters.map((row, i) => ({
        date: dates[days + i], visitors: row.visitors || 0, views: row.views || 0, briefs: briefsByDay.get(dates[days + i]) || 0,
      })),
      sources: ranked(sources, 'visitors').map((s) => ({ ...s, briefs: briefsBySource.get(s.name) || 0 })).sort((a, b) => b.visitors - a.visitors || b.briefs - a.briefs).slice(0, TOP).map((s) => ({ ...s, link: linkNames.get(s.name) || null })),
      pages: ranked(group('p:'), 'views').slice(0, TOP),
      countries: ranked(group('c:'), 'visitors').slice(0, TOP),
      devices: ranked(group('d:'), 'visitors'),
      actions: ranked(group('x:'), 'visitors').slice(0, 12),
      briefTypes: ranked(tally(current.received, (b) => b.projectType), 'briefs'),
      briefBudgets: ranked(tally(current.received, (b) => b.budget), 'briefs'),
      funnel: [
        { step: 'visited', visitors: current.totals.visitors },
        ...['saw_brief', 'started_brief', 'sent_brief'].map((s) => ({ step: s, visitors: current.sum(`f:${s}`) })),
      ],
      detailSince: firstDetail < 0 ? null : dates[days + firstDetail],
      sections: [{ name: 'hero', visitors: present }, ...SECTIONS.map((name) => ({ name, visitors: sum(`r:${name}`) }))],
      briefStops: BRIEF_STEPS.map((name) => ({ name, visitors: sum(`q:${name}`) })),
      scene: { outcomes, loadTimes, halfWithin: timed && half !== Infinity ? half : null },
      links: tracked.map((l) => ({ ...links.present(l), visitors: sum(`s:${l.tag}`), briefs: briefsBySource.get(l.tag) || 0 })).sort((a, b) => b.visitors - a.visitors || b.briefs - a.briefs),
    });
  };
}
