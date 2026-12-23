import { api, readSteady } from './api.js'
import { dailyChart, funnel, ranked, share } from './charts.js'
import { ACTION, BUDGET, DEVICE, OUTCOME, QUESTION, SECTION, TYPE, WAIT, cameFrom, country, h, num, pageName, plural, shortDay, toast } from './dom.js'
import { linksPanel } from './links.js'
import { compare, figure } from './overview.js'
import { update } from './update.js'

const RANGES = { 7: '7 days', 30: '30 days', 90: '90 days', 365: 'A year' }
let days = 30

export async function visitsPage() {
  const band = h('div', { class: 'band-in' }), body = h('div', { class: 'stackable' })
  let request = 0, latest = null

  function draw(s) {
    latest = s
    const { totals: t, previous: p } = s
    const pick = h('div', { class: 'chips', role: 'group', 'aria-label': 'Time range' }, Object.entries(RANGES).map(([d, name]) =>
      h('button', { class: 'chip', type: 'button', 'aria-pressed': String(Number(d) === days), onclick: () => load(Number(d)) }, name)))
    if (!s.trackingSince) {
      update(band, h('h1', {}, 'No visits yet'), h('p', { class: 'band-text' }, 'Counting starts when the public site loads /visits.js. Browsers signed in here are never counted.'))
      update(body, linksPanel(s.links, () => load(days)))
      return
    }
    const rate = t.visitors ? (s.funnel.at(-1).visitors / t.visitors) * 100 : null
    // An earlier period that began before counting did would make growth look bigger than it was.
    const whole = s.trackingSince <= new Date(Date.parse(s.series[0].date) - days * 86400000).toISOString().slice(0, 10)
    update(band, h('div', { class: 'band-head' }, h('h1', {}, 'Visits'), pick),
      h('dl', { class: 'figures' }, figure('Visitors', num(t.visitors), whole ? compare(t.visitors, p.visitors, days) : `Counting since ${shortDay(s.trackingSince)}`),
        figure('Page views', num(t.views), whole && compare(t.views, p.views, days)), figure('Visitors who sent a brief', rate === null ? 'None yet' : `${rate.toFixed(1)}%`)),
      dailyChart(s.series))
    const { outcomes, loadTimes, halfWithin } = s.scene, present = s.sections[0].visitors
    const some = (rows) => (rows.some((r) => r.visitors) ? rows : [])
    const since = s.detailSince > s.series[0].date && `Counting since ${shortDay(s.detailSince)}`
    update(body, linksPanel(s.links, () => load(days)), h('div', { class: 'flow' },
      funnel(s.funnel),
      ranked('How far they scrolled', some(s.sections), 'visitors', (n) => SECTION[n] || n, { extra: (r) => r.name !== 'hero' && share(r.visitors, present), note: since }),
      ranked('Where they stopped in the brief', some(s.briefStops), 'visitors', (n) => QUESTION[n] || n, { none: 'Nobody left a brief unfinished in this range.' }),
      ranked('How the 3D scene loaded', some(outcomes), 'visitors', (n) => OUTCOME[n] || n, { extra: (r) => share(r.visitors, present), note: since }),
      ranked('Wait for the 3D scene', some(loadTimes), 'visitors', (n) => WAIT[n] || n, { note: halfWithin && `Half saw it within ${halfWithin} seconds` }),
      ranked('Where they came from', s.sources.map((r) => ({ ...r, name: r.link || cameFrom(r.name) })), 'visitors', (n) => n, { extra: (r) => r.briefs && plural(r.briefs, 'brief') }),
      ranked('What they did', s.actions, 'visitors', (n) => ACTION[n] || n),
      ranked('Pages opened', s.pages, 'views', pageName),
      ranked('Countries', s.countries, 'visitors', country),
      ranked('Devices', s.devices, 'visitors', (n) => DEVICE[n] || n),
      ranked('Projects asked for', s.briefTypes, 'briefs', (n) => TYPE[n] || n, { none: 'No briefs in this range.' }),
      ranked('Budgets', s.briefBudgets, 'briefs', (n) => BUDGET[n] || n, { none: 'No briefs in this range.' })),
    h('details', { class: 'panel' }, h('summary', {}, 'Numbers for each day'), h('div', { class: 'table-wrap' }, h('table', { class: 'plain' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Day'), ['Visitors', 'Page views', 'Briefs'].map((x) => h('th', { scope: 'col', class: 'n' }, x)))),
      h('tbody', {}, [...s.series].reverse().map((d) => h('tr', { 'data-key': d.date }, h('th', { scope: 'row' }, shortDay(d.date, { weekday: 'short' })), [d.visitors, d.views, d.briefs].map((n) => h('td', { class: 'n' }, num(n))))))))))
  }
  async function load(d) {
    const mine = ++request
    try {
      const s = await api('GET', `/stats?days=${d}`)
      if (mine !== request) return
      days = d
      draw(s)
    } catch (err) { toast(err.message) }
  }
  draw(await api('GET', `/stats?days=${days}`))
  return {
    band, body, redraw: () => draw(latest),
    async refresh() {
      const mine = ++request, got = await readSteady(() => api('GET', `/stats?days=${days}`))
      if (!got || mine !== request) return false
      draw(got)
    },
  }
}
