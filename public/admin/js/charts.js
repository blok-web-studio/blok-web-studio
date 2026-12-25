/* The daily chart, the ranked bars and the funnel. */
import { h, num, plural, shortDay, STEP } from './dom.js'
import { still, update } from './update.js'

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
    out.unshift({ ...part.at(-1), date: part[0].date, end: part.at(-1).date, visitors: 0, views: 0, briefs: 0 })
    for (const d of part) for (const k of ['visitors', 'views', 'briefs']) out[0][k] += d[k] || 0
  }
  return out
}

const day = (d) => (d.end && d.end !== d.date ? `${shortDay(d.date)} to ${shortDay(d.end)}` : shortDay(d.date, { weekday: 'short' }))
const VISITORS = { key: 'visitors', title: 'Visitors', one: 'visitor', extra: (d) => plural(d.views, 'page view') }
const caption = (byWeek, data, title) => h('figcaption', {}, h('h2', {}, `${title} per ${byWeek ? 'week' : 'day'}`), data.some((d) => d.briefs) && h('span', { class: 'key' }, h('span', { class: 'key-dot' }), 'Brief received'))

/** Draws `key` of each day, and says it with `one` and `extra` for the day pointed at. The figure keeps its place on the page. `refresh` takes the series of a newer one, and the columns grow or shrink to it. */
export function dailyChart(series, { key, title, one, extra } = VISITORS) {
  let byWeek = false, data = [], columns = [], heights = new Map(), at = -1, slot = 1, width = 0, frame = 0, drawn = false
  const svg = h('svg', { height: HEIGHT, role: 'img', tabindex: 0 }), tip = h('div', { class: 'tip', hidden: true }), box = h('div', { class: 'chart' }, svg, tip)
  const x = (i) => LEFT + slot * i + slot / 2, base = HEIGHT - AXIS

  function take(next) {
    byWeek = next.length > 90
    data = byWeek ? weekly(next) : next
    svg.setAttribute('aria-label', `${title} ${byWeek ? 'per week' : 'per day'}. The arrow keys read each one.`)
  }

  function draw(moving) {
    if (!box.clientWidth) return
    width = box.clientWidth
    cancelAnimationFrame(frame)
    slot = (width - LEFT) / data.length
    const marks = ticks(Math.max(4, ...data.map((d) => d[key]))), top = marks.at(-1), bar = Math.min(28, Math.max(1.5, slot - (slot > 8 ? 4 : 2)))
    const tall = (v) => (v / top) * (base - TOP), every = Math.ceil(data.length / Math.max(2, Math.floor(width / 110)))
    svg.setAttribute('viewBox', `0 0 ${width} ${HEIGHT}`)
    svg.replaceChildren(...[0, ...marks].flatMap((m) => [
      h('line', { class: 'axis', x1: LEFT, x2: width, y1: base - tall(m), y2: base - tall(m) }), h('text', { class: 'tick', x: LEFT - 8, y: base - tall(m) + 4, 'text-anchor': 'end' }, m < 1000 ? num(m) : `${num(m / 1000)}k`)]))
    columns = data.map((d, i) => {
      const col = h('path', { class: 'col' }), dot = d.briefs ? h('circle', { class: 'brief-dot', cx: x(i), r: 4.5 }) : null
      svg.append(col, dot || '')
      if ((data.length - 1 - i) % every === 0) svg.append(h('text', { class: 'tick', x: Math.min(x(i), width - 25), y: HEIGHT - 6, 'text-anchor': 'middle' }, shortDay(d.date)))
      return { col, dot, from: moving ? heights.get(d.date) ?? 0 : tall(d[key]), to: tall(d[key]), left: x(i) - bar / 2 }
    })
    const place = (t) => columns.forEach((c, i) => {
      const height = c.from + (c.to - c.from) * t, r = Math.min(4, bar / 2, height)
      c.col.setAttribute('d', height > 0 ? `M${c.left} ${base}V${base - height + r}q0 ${-r} ${r} ${-r}h${bar - 2 * r}q${r} 0 ${r} ${r}V${base}Z` : '')
      c.dot?.setAttribute('cy', base - height - 9)
      heights.set(data[i].date, height)
    })
    heights = new Map()
    if (moving && columns.some((c) => c.from !== c.to)) {
      const start = performance.now()
      const step = (now) => {
        const t = Math.min(1, Math.max(0, (now - start) / 420))
        place(1 - (1 - t) ** 3)
        if (t < 1) frame = requestAnimationFrame(step)
      }
      place(0)
      frame = requestAnimationFrame(step)
    } else place(1)
    show(Math.min(at, data.length - 1))
  }

  function show(i) {
    columns[at]?.col.classList.remove('on')
    at = i
    if (i < 0) { tip.hidden = true; return }
    const d = data[i]
    columns[i].col.classList.add('on')
    tip.hidden = false
    tip.replaceChildren(h('strong', {}, day(d)), h('span', {}, plural(d[key], one)), h('span', {}, extra(d)), d.briefs ? h('span', {}, plural(d.briefs, 'brief')) : '')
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

  take(series)
  const figure = h('figure', { class: 'chart-wrap' }, caption(byWeek, data, title), box)
  figure.series = series
  figure.refresh = (newer) => {
    if (JSON.stringify(newer.series) === JSON.stringify(figure.series)) return
    const sameDays = newer.series.length === figure.series.length
    figure.series = newer.series
    take(newer.series)
    update(figure.firstChild, [...caption(byWeek, data, title).childNodes])
    if (!sameDays) at = -1
    draw(!still())
  }
  new ResizeObserver(() => {
    if (box.clientWidth === width) return
    draw(!drawn && !still())
    drawn = true
  }).observe(box)
  return figure
}

export function ranked(title, rows, key, name, { extra, note, none = 'Nothing in this range yet.' } = {}) {
  const max = Math.max(1, ...rows.map((r) => r[key]))
  return h('section', { class: 'panel' }, h('h2', {}, title), note && h('p', { class: 'panel-note' }, note),
    rows.length ? h('ol', { class: 'ranked' }, rows.map((r) => h('li', { 'data-key': r.name },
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
