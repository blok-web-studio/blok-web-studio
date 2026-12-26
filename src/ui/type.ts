/*
 * What titles do. Their letters open sideways from nothing, heavy at first and settling to their weight, and under the pointer they swell to the boldest
 * the typeface has, pushing their neighbours aside. The words stay ordinary text for search engines and for anyone who has them read out.
 */
import { feel } from './feel'

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const REST = 400, BOLD = 800
const TITLES = 'main h1, main h2, main h3:not(.sr), .way-name, .next-name, .run-row span'

interface Title { el: HTMLElement; letters: HTMLElement[]; w: Float32Array; on: Float32Array; size: number; seen: boolean; up: boolean; live: boolean; fill: boolean }

/** Splits a title into words and letters, leaving pictures between the words where they are. */
function split(el: HTMLElement): HTMLElement[] {
  const letters: HTMLElement[] = [], text = (el.textContent ?? '').replace(/\s+/g, ' ').trim(), keep = 'fill' in el.dataset, pics = keep ? [...el.childNodes] : [document.createTextNode(text)]
  const read = document.createElement('span'), show = document.createElement('span'); read.className = 'sr'; read.textContent = text; show.className = 'show'; show.setAttribute('aria-hidden', 'true')
  for (const n of pics) {
    if (n.nodeType !== 3) { show.append(n, ' '); continue }
    for (const word of (n.textContent ?? '').split(/\s+/)) {
      if (!word) continue
      const w = document.createElement('span'); w.className = keep ? 'near-word fill-w' : 'near-word'
      for (const ch of word) { const l = document.createElement('span'); l.className = 'near-l'; l.textContent = ch; letters.push(l); w.append(l) }
      show.append(w, ' ')
    }
  }
  el.replaceChildren(read, show); return letters
}

export function setupType() {
  if (reduced) return
  const titles: Title[] = [], byEl = new Map<Element, Title>(), hover = matchMedia('(hover: hover)').matches
  const io = new IntersectionObserver((es) => { for (const e of es) { const t = byEl.get(e.target); if (!t) continue; t.seen = e.isIntersecting; if (e.isIntersecting && !t.up) open(t) } }, { rootMargin: '0px 0px -7% 0px' })

  function take(el: HTMLElement) {
    // steps have their title in a button, projects in a link
    const box = el.querySelector<HTMLElement>(':scope > button, :scope > a') ?? el
    if (box.querySelector('.show') || box.classList.contains('sr') || !box.textContent?.trim()) return
    const step = !!el.closest('[data-step], .faq, .stop, .run, .part-copy, .cost-one'), letters = split(box)
    const t: Title = { el: box, letters, w: new Float32Array(letters.length), on: new Float32Array(letters.length), size: parseFloat(getComputedStyle(box).fontSize), seen: false, up: false, live: false, fill: 'fill' in box.dataset }
    titles.push(t); byEl.set(box, t); box.classList.add('near'); if (step || t.fill) { t.up = t.live = true } else box.classList.add('shut'); io.observe(box)
  }
  /** The letters open one after another. Lines are kept as they are, so nothing below moves. */
  function open(t: Title) {
    t.up = true; t.el.classList.remove('shut'); lines(t)
    const wide = t.letters.map((l) => l.offsetWidth), each = Math.min(26, 520 / t.letters.length)
    let last: Animation | null = null
    t.letters.forEach((l, i) => { last = l.animate([{ width: '0px', opacity: 0, fontVariationSettings: `"wght" ${BOLD}` }, { width: `${wide[i] * 1.06}px`, opacity: 1, fontVariationSettings: '"wght" 640', offset: 0.55 }, { width: `${wide[i]}px`, opacity: 1, fontVariationSettings: `"wght" ${REST}` }], { duration: 920, delay: i * each, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }) })
    if (last) (last as Animation).onfinish = () => { t.live = true }; else t.live = true
  }
  /** Holds every line together, so a bolder word never drops to the next one. */
  function lines(t: Title) {
    const show = t.el.querySelector<HTMLElement>('.show'); if (!show) return
    for (const b of show.querySelectorAll('br')) b.remove(); show.style.whiteSpace = ''
    if (t.fill) return
    let y: number | null = null; const breaks: Element[] = []
    for (const w of show.querySelectorAll<HTMLElement>('.near-word')) { const top = w.offsetTop; if (y !== null && top > y + t.size * 0.4) breaks.push(w); y = top }
    for (const w of breaks) w.before(document.createElement('br')); show.style.whiteSpace = 'nowrap'
  }
  document.querySelectorAll<HTMLElement>(TITLES).forEach(take)

  let x = -9999, y = -9999, raf = 0, was = 0
  function draw(now: number) {
    const dt = Math.min(0.05, (now - was) / 1000), a = 1 - Math.exp(-dt * 13), b = 1 - Math.exp(-dt * 5.5); was = now; raf = 0; let more = false
    for (const t of titles) {
      if (!t.seen || !t.live) continue
      const r = t.el.getBoundingClientRect(), reach = Math.max(46, t.size * 1.25), near = x > r.left - reach && x < r.right + reach && y > r.top - reach && y < r.bottom + reach
      let any = near; if (!near) for (const v of t.on) if (v) { any = true; break }
      if (!any) continue
      // all places are read before anything is written
      const at = near ? t.letters.map((l) => l.getBoundingClientRect()) : null
      t.letters.forEach((l, i) => {
        const q = at?.[i], d = q ? Math.hypot((q.left + q.width / 2 - x) / 1.15, (q.top + q.height / 2 - y) / 0.8) / reach : 9, goal = d < 1 ? (Math.cos(d * Math.PI) + 1) / 2 : 0, v = t.on[i]
        if (!goal && !v) return
        const n = v + (goal - v) * (goal > v ? a : b); t.on[i] = n < 0.004 && !goal ? 0 : n; if (Math.abs(n - goal) > 0.004) more = true
        const w = Math.round(REST + (BOLD - REST) * t.on[i]); if (w !== t.w[i]) { t.w[i] = w; l.style.fontVariationSettings = t.on[i] ? `"wght" ${w}` : ''
          // the typeface ends at 800, an outline in the colour of the text takes it further, and room is made for it
          const more = Math.max(0, t.on[i] - 0.25) / 0.75; l.style.webkitTextStroke = more ? `${(more * 0.052).toFixed(4)}em currentColor` : ''; l.style.margin = more ? `0 ${(more * 0.046).toFixed(4)}em` : '' }
      })
    }
    if (more) raf = requestAnimationFrame(draw)
  }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(draw) } }
  if (hover) { addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; x = e.clientX; y = e.clientY; go() }, { passive: true }); addEventListener('scroll', go, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { x = y = -9999; go() }) }
  let wait = 0; addEventListener('resize', () => { clearTimeout(wait); wait = window.setTimeout(() => { for (const t of titles) { t.size = parseFloat(getComputedStyle(t.el).fontSize); if (t.up) lines(t) } }, 160) })
  // text that has ticked into place is plain again, and is taken back in
  document.addEventListener('flipped', (e) => { const el = e.target as HTMLElement, t = byEl.get(el); if (!t) return; t.letters = split(el); t.w = new Float32Array(t.letters.length); t.on = new Float32Array(t.letters.length); lines(t); t.live = true })
  document.addEventListener('flipping', (e) => { const t = byEl.get(e.target as HTMLElement); if (t) { t.live = false; t.letters = [] } })

  document.addEventListener('click', (e) => { const s = (e.target as Element).closest?.('.inlay-switch'); if (s) { s.classList.toggle('flipped'); feel.play('press', 1) } })
  // the sentence on the home page fills in as it passes through the screen, its pictures opening on the way
  for (const t of titles) if (t.fill) {
    // the two things in it come a little after the words around them
    const bits = [...t.el.querySelectorAll<HTMLElement>('.fill-w, .inlay')], late = bits.map((b, i) => i + (b.classList.contains('inlay-switch') ? 2.6 : b.classList.contains('inlay') ? 2 : 0)); t.el.classList.add('fill')
    const read = () => { const r = t.el.getBoundingClientRect(), p = (innerHeight * 0.88 - r.top) / (innerHeight * 0.12 + r.height * 0.8); bits.forEach((b, i) => b.classList.toggle('on', p * bits.length > late[i] + 0.4)) }
    addEventListener('scroll', read, { passive: true }); addEventListener('resize', read); read()
  }
}
