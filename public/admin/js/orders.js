import { api, readSteady } from './api.js'
import { STATUS, TYPE, dueText, daysUntil, h, money, plural, shortDay } from './dom.js'
import { figure } from './overview.js'

async function allOrders(setUnread) {
  const out = []
  let cursor = ''
  do {
    const page = await api('GET', `/briefs?status=ordered,live&limit=100${cursor && `&cursor=${encodeURIComponent(cursor)}`}`)
    out.push(...page.briefs)
    cursor = page.nextCursor
    setUnread(page.unread)
  } while (cursor)
  return out
}

export async function ordersPage({ session, setUnread }) {
  let orders = await allOrders((n) => { session.unread = n })
  return {
    ...draw(orders),
    redraw: () => draw(orders),
    async refresh() {
      const got = await readSteady(() => allOrders(setUnread))
      if (!got) return false
      orders = got
      return draw(orders)
    },
  }
}

function draw(orders) {
  const open = orders.filter((b) => b.status === 'ordered')
  const left = (b) => Math.max(0, (b.order?.price || 0) - (b.order?.paid || 0))
  const sum = (pick) => orders.reduce((n, b) => n + pick(b), 0)
  const unpriced = orders.filter((b) => b.order?.price == null).length
  const rows = [...orders].sort((a, b) => (a.status === b.status ? (a.order?.due || '9999').localeCompare(b.order?.due || '9999') : a.status === 'ordered' ? -1 : 1))

  const band = [h('h1', {}, open.length ? `${plural(open.length, 'order')} in progress` : 'No orders in progress'),
    orders.length > 0 && h('dl', { class: 'figures' },
      figure('Agreed in total', money(sum((b) => b.order?.price || 0)), unpriced > 0 && `${plural(unpriced, 'order')} without a price`),
      figure('Received', money(sum((b) => b.order?.paid || 0))), figure('Left to receive', money(sum(left))))]
  const cell = (name, value, cls = '') => h('td', { 'data-name': name, class: cls }, value)
  const body = orders.length
    ? h('div', { class: 'panel table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, ['Client', 'Project', 'Status', 'Due'].map((t) => h('th', { scope: 'col' }, t)), ['Price', 'Paid', 'Left'].map((t) => h('th', { scope: 'col', class: 'n' }, t)))),
      h('tbody', {}, rows.map((b) => {
        const due = b.order?.due
        return h('tr', { 'data-key': b.id, 'data-rev': JSON.stringify([b.status, b.order]) }, h('th', { scope: 'row' }, h('a', { href: `#/briefs/${b.id}` }, b.company || b.name)), cell('Project', TYPE[b.projectType]),
          cell('Status', h('span', { class: 'status', 'data-status': b.status }, STATUS[b.status])),
          cell('Due', !due ? 'Not set' : b.status === 'live' ? shortDay(due) : dueText(due), due && b.status === 'ordered' && daysUntil(due) < 0 ? 'late' : ''),
          cell('Price', b.order?.price == null ? 'Not set' : money(b.order.price), 'n'), cell('Paid', money(b.order?.paid || 0), 'n'), cell('Left', b.order?.price == null ? 'Not set' : money(left(b)), 'n'))
      }))))
    : h('div', { class: 'empty' }, h('p', {}, 'A brief becomes an order when you set its status to Ordered.'), h('a', { class: 'btn', href: '#/briefs' }, 'Open briefs'))
  return { band, body }
}
