import { api, readSteady } from './api.js'
import { dailyChart, funnel } from './charts.js'
import { BUDGET, STATUS, TYPE, ago, dueText, duration, h, money, num, plural } from './dom.js'

/** "12 more than the 30 days before", or nothing to compare with. */
export function compare(now, before, days, say = num) {
  if (before === null || now === null || (!before && !now)) return ''
  const d = Math.round((now - before) * 100) / 100
  return d === 0 ? `Same as the ${days} days before` : `${say(Math.abs(d))} ${d > 0 ? 'more' : 'less'} than the ${days} days before`
}
export const figure = (name, value, note) => h('div', { class: 'figure' }, h('dt', {}, name), h('dd', {}, h('span', { class: 'figure-value' }, value), note && h('span', { class: 'figure-note' }, note)))

const SHOWN = 10
/** One block per brief, stacked by status. */
function stacks(counts) {
  return h('section', { class: 'panel stacks-panel' }, h('h2', {}, 'Where briefs stand'),
    h('ul', { class: 'stacks' }, Object.entries(STATUS).map(([key, name]) => {
      const high = Math.min(SHOWN, counts[key])
      return h('li', {}, h('a', { href: `#/briefs?status=${key}`, 'data-status': key },
        // Counted from the ground up, so a new block lands on top.
        h('span', { class: 'stack', 'aria-hidden': 'true' }, Array.from({ length: high }, (_, i) => h('span', { class: 'slab', 'data-key': high - i }))),
        h('span', { class: 'stack-count' }, num(counts[key])), h('span', { class: 'stack-name' }, name)))
    })))
}

const READ = {
  fresh: () => api('GET', '/briefs?unread=1&limit=3'), stats: () => api('GET', '/stats?days=30'),
  latest: () => api('GET', '/briefs?limit=1'), ordered: () => api('GET', '/briefs?status=ordered&limit=100'),
}
async function read(names) {
  const parts = await Promise.all(names.map((n) => READ[n]()))
  return Object.fromEntries(names.map((n, i) => [n, parts[i]]))
}

export async function overviewPage({ session, setUnread }) {
  let data = await read(Object.keys(READ))
  session.unread = data.fresh.unread
  return {
    ...draw(data),
    redraw: () => draw(data),
    async refresh(kinds) {
      // A visit changes only the statistics.
      const got = await readSteady(() => read(kinds.has('briefs') ? Object.keys(READ) : ['stats']))
      if (!got) return false
      data = { ...data, ...got }
      setUnread(data.fresh.unread)
      return draw(data)
    },
  }
}

function draw({ fresh, stats, latest, ordered }) {
  const { totals: t, previous: p, days } = stats
  const more = fresh.unread - fresh.briefs.length
  const tracked = stats.trackingSince !== null
  const earlier = tracked && p.visitors > 0 ? p.visitors : null

  const band = [
    h('h1', {}, fresh.unread ? plural(fresh.unread, 'unread brief') : 'No unread briefs'),
    fresh.unread
      ? h('ul', { class: 'arrivals' }, fresh.briefs.map((b) => h('li', { 'data-key': b.id }, h('a', { href: `#/briefs/${b.id}` },
        h('strong', {}, b.name), h('span', {}, [TYPE[b.projectType], BUDGET[b.budget]].join(', ')), h('span', { class: 'arrival-text' }, b.message), h('time', { datetime: b.createdAt }, ago(b.createdAt))))))
      : h('p', { class: 'band-text' }, latest.briefs.length ? `The last one, from ${latest.briefs[0].name}, came ${ago(latest.briefs[0].createdAt)}.` : 'Briefs sent through the site appear here.'),
    more > 0 && h('a', { class: 'btn', href: '#/briefs' }, `See ${num(more)} more`),
  ]

  const due = ordered.briefs.filter((b) => b.order?.due).sort((a, b) => a.order.due.localeCompare(b.order.due)).slice(0, 5)
  const body = [
    h('section', {}, h('h2', { class: 'sr' }, `Last ${days} days`), h('dl', { class: 'figures' },
      figure('Visitors, 30 days', tracked ? num(t.visitors) : 'None yet', tracked && compare(t.visitors, earlier, days)),
      figure('Briefs, 30 days', num(t.briefs), compare(t.briefs, p.briefs, days)),
      figure('Ordered, 30 days', money(t.orderedValue), compare(t.orderedValue, p.orderedValue, days, money)),
      figure('Usual time to reply', t.medianReplyMinutes === null ? 'No replies yet' : duration(t.medianReplyMinutes), 'The site promises 1 to 4 hours'))),
    h('div', { class: 'split' }, stacks(fresh.counts),
      h('section', { class: 'panel' }, h('h2', {}, 'Due next'), due.length
        ? h('ul', { class: 'due' }, due.map((b) => h('li', { 'data-key': b.id }, h('a', { href: `#/briefs/${b.id}` }, h('strong', {}, b.company || b.name), h('span', { class: b.order.due < new Date().toLocaleDateString('en-CA') ? 'late' : '' }, dueText(b.order.due))))))
        : h('p', { class: 'none' }, 'No open order has a due date.'))),
    tracked ? h('div', { class: 'split' }, h('section', { class: 'panel' }, dailyChart(stats.series)), funnel(stats.funnel))
      : h('section', { class: 'panel' }, h('h2', {}, 'Visits'), h('p', { class: 'none' }, 'No visits recorded yet. Counting starts when the public site loads /visits.js.')),
  ]
  return { band, body }
}
