/* The daily chart, the ranked bars and the funnel. */
import { h, num, plural, shortDay, STEP } from './dom.js'

const HEIGHT = 230, AXIS = 26, LEFT = 36, TOP = 14

/** Whole-number steps that give two to four gridlines. */
function ticks(max) {
  const size = 10 ** Math.floor(Math.log10(Math.max(1, max)))
  const step = Math.max(1, [0.25, 0.5, 1, 2].map((m) => m * size).find((s) => max / s <= 4 && Number.isInteger(s)) ?? size * 2)
  return Array.from({ length: Math.ceil(max / step) }, (_, i) => (i + 1) * step)
}

function weekly(series) {
  const out = []
  for (let i = series.length; i > 0; i -= 7) {
    const part = series.slice(Math.max(0, i - 7), i)
    out.unshift({ date: part[0].date, end: part.at(-1).date, visitors: 0, views: 0, briefs: 0 })
    for (const d of part) for (const k of ['visitors', 'views', 'briefs']) out[0][k] += d[k]
  }
  return out
}

export function dailyChart(series) {
  const byWeek = series.length > 90
  const data = byWeek ? weekly(series) : series
  const label = (d) => (d.end && d.end !== d.date ? `${shortDay(d.date)} to ${shortDay(d.end)}` : shortDay(d.date, { weekday: 'short' }))
  const box = h('div', { class: 'chart' })
  const tip = h('div', { class: 'tip', hidden: true })

  function draw() {
    const width = box.clientWidth
    if (!width) return
    const marks = ticks(Math.max(4, ...data.map((d) => d.visitors))), top = marks.at(-1)
    const base = HEIGHT - AXIS, slot = (width - LEFT) / data.length, bar = Math.min(28, Math.max(1.5, slot - (slot > 8 ? 4 : 2)))
    const y = (v) => base - (v / top) * (base - TOP), x = (i) => LEFT + slot * i + slot / 2
    const every = Math.ceil(data.length / Math.max(2, Math.floor(width / 110)))
    const svg = h('svg', { viewBox: `0 0 ${width} ${HEIGHT}`, height: HEIGHT, role: 'img', tabindex: 0, 'aria-label': `Visitors ${byWeek ? 'per week' : 'per day'}. The arrow keys read each one.` })
    for (const m of [0, ...marks]) {
      svg.append(h('line', { class: 'axis', x1: LEFT, x2: width, y1: y(m), y2: y(m) }), h('text', { class: 'tick', x: LEFT - 8, y: y(m) + 4, 'text-anchor': 'end' }, num(m)))
    }
    const columns = data.map((d, i) => {
      const height = base - y(d.visitors), r = Math.min(4, bar / 2, height), l = x(i) - bar / 2
      const col = h('path', { class: 'col', d: height ? `M${l} ${base}V${base - height + r}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${base}Z` : '' })
      svg.append(col)
      if (d.briefs) svg.append(h('circle', { class: 'brief-dot', cx: x(i), cy: Math.min(y(d.visitors), base) - 9, r: 4.5 }))
      if ((data.length - 1 - i) % every === 0) svg.append(h('text', { class: 'tick', x: Math.min(x(i), width - 25), y: HEIGHT - 6, 'text-anchor': 'middle' }, shortDay(d.date)))
      return col
    })

    let at = -1
    function show(i) {
      columns[at]?.classList.remove('on')
      at = i
      if (i < 0) { tip.hidden = true; return }
      const d = data[i]
      columns[i].classList.add('on')
      tip.hidden = false
      tip.replaceChildren(h('strong', {}, label(d)), h('span', {}, plural(d.visitors, 'visitor')), h('span', {}, plural(d.views, 'page view')), d.briefs ? h('span', {}, plural(d.briefs, 'brief')) : '')
      const half = tip.offsetWidth / 2
      tip.style.setProperty('--x', `${Math.min(width - half, Math.max(half, x(i)))}px`)
    }
    svg.addEventListener('pointermove', (e) => show(Math.min(data.length - 1, Math.max(0, Math.floor((e.clientX - svg.getBoundingClientRect().left - LEFT) / slot)))))
    svg.addEventListener('pointerleave', () => show(-1))
    svg.addEventListener('blur', () => show(-1))
    svg.addEventListener('keydown', (e) => {
      const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (!move) return
      e.preventDefault()
      show(Math.min(data.length - 1, Math.max(0, (at < 0 ? data.length : at) + move)))
    })
    box.replaceChildren(svg, tip)
  }
  new ResizeObserver(draw).observe(box)
  return h('figure', { class: 'chart-wrap' },
    h('figcaption', {}, h('h2', {}, byWeek ? 'Visitors per week' : 'Visitors per day'), data.some((d) => d.briefs) && h('span', { class: 'key' }, h('span', { class: 'key-dot' }), 'Brief received')), box)
}

export function ranked(title, rows, key, name, { extra, note, none = 'Nothing in this range yet.' } = {}) {
  const max = Math.max(1, ...rows.map((r) => r[key]))
  return h('section', { class: 'panel' }, h('h2', {}, title), note && h('p', { class: 'panel-note' }, note),
    rows.length ? h('ol', { class: 'ranked' }, rows.map((r) => h('li', {},
      h('span', { class: 'ranked-name' }, name(r.name)),
      h('span', { class: 'ranked-value' }, extra && extra(r) ? h('span', { class: 'ranked-extra' }, extra(r)) : '', num(r[key])),
      h('span', { class: 'bar', vars: { '--size': r[key] / max } })))) : h('p', { class: 'none' }, none))
}

/** "8%", or "0.8%" when small. Nothing without a whole to compare with. */
export const share = (n, whole) => { const s = whole ? (n / whole) * 100 : 0; return s && `${s < 10 ? s.toFixed(1) : Math.round(s)}%` }

export function funnel(steps, title = 'From visit to brief') {
  const first = steps[0].visitors
  return h('section', { class: 'panel' }, h('h2', {}, title),
    first ? h('ol', { class: 'funnel' }, steps.map((s, i) => {
      return h('li', {},
        h('span', { class: 'ranked-name' }, STEP[s.step]),
        h('span', { class: 'ranked-value' }, i ? h('span', { class: 'ranked-extra' }, share(s.visitors, first) || '0%') : '', num(s.visitors)),
        h('span', { class: 'bar', vars: { '--size': Math.min(1, s.visitors / first) } }))
    })) : h('p', { class: 'none' }, 'No visits in this range yet.'))
}
