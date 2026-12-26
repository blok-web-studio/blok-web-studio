/*
 * How a page moves while someone scrolls. Every piece has a place it comes from and glides between there and its own place, in both directions,
 * a little behind the scroll. Places are measured once and only transforms change, so the browser never lays the page out again for it.
 */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches
type Kind = 'up' | 'side' | 'zoom' | 'leave' | 'grow'
/** What moves how. The first match counts. */
const WHAT: [Kind, string][] = [
  ['grow', '[data-grow]'], ['leave', '.open h1, .guide h1, .build h1, .hero h1, .case h1'],
  ['side', '.part h2, .care-words h2, .faq > h2, .peek-title'], ['zoom', '.part figure .sheet, .next .sheet, .peek-one'],
  ['up', '[data-in], .part-copy > :not(ul), .part-copy li, .cost-one, .foot-big li, .foot-cols > ul, .next-name, .parts, .foot-clock'],
]
interface Piece { el: HTMLElement; kind: Kind; top: number; h: number; late: number; p: number; set: string }

export function setupMotion() {
  if (still) return
  const all: Piece[] = [], seen = new Set<Element>()
  for (const [kind, what] of WHAT) for (const el of document.querySelectorAll<HTMLElement>(what)) { if (seen.has(el)) continue; seen.add(el); const i = [...el.parentElement!.children].indexOf(el); all.push({ el, kind, top: 0, h: 0, late: kind === 'up' || kind === 'zoom' ? (i % 4) * 0.13 : 0, p: kind === 'up' || kind === 'side' || kind === 'zoom' ? 0 : -1, set: '' }) }
  const lines = [...document.querySelectorAll<HTMLElement>('.run')].map((el) => ({ el, row: el.firstElementChild!.nextElementSibling as HTMLElement, x: 0, wide: 1, top: 0 })), mark = document.querySelector<HTMLElement>('.far')
  let vh = innerHeight, vw = innerWidth, end = 1, raf = 0, was = performance.now(), lastY = scrollY, push = 0
  /** Where it stands on the page, whatever it has been moved by. */
  const topOf = (el: HTMLElement) => { let y = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop; return y }
  function measure() { vh = innerHeight; vw = innerWidth; end = Math.max(1, document.documentElement.scrollHeight - vh); for (const m of all) { m.top = topOf(m.el); m.h = m.el.offsetHeight } for (const l of lines) { l.wide = l.row.offsetWidth / 2; l.top = topOf(l.el) } go() }
  function draw(now: number) {
    raf = 0; const dt = Math.min(0.05, (now - was) / 1000), y = scrollY; was = now; push += ((y - lastY) / Math.max(dt, 0.008) - push) * (1 - Math.exp(-dt * 7)); lastY = y
    let more = Math.abs(push) > 4
    for (const m of all) {
      let goal: number
      if (m.kind === 'grow') goal = Math.min(1, Math.max(0, (y - m.top + vh * 0.35) / (vh * 1.05)))
      else if (m.kind === 'leave') goal = Math.min(1, Math.max(0, y / (vh * 0.9)))
      // the last things on a page have less way left to come up
      else { const way = Math.max(1, Math.min(vh * 0.5, (end + vh - m.top) * 0.9)); goal = Math.min(1, Math.max(0, (y + vh - m.top - way * m.late) / (way * (1 - m.late * 0.6)))) }
      if (m.p < 0) m.p = goal
      const d = goal - m.p; if (Math.abs(d) < 0.0006) m.p = goal; else { m.p += d * (1 - Math.exp(-dt * 6.2)); more = true }
      const p = m.p, e = 1 - (1 - p) ** 2; let t: string
      if (m.kind === 'grow') { t = p.toFixed(4); if (t !== m.set) m.el.style.setProperty('--g', t); m.set = t; continue }
      if (m.kind === 'up') t = p >= 1 ? '' : `translate3d(0,${((1 - e) * vh * 0.17).toFixed(1)}px,0) rotate(${((1 - e) * 2.4).toFixed(2)}deg)`
      else if (m.kind === 'side') t = p >= 1 ? '' : `translate3d(${((e - 1) * vw * 0.16).toFixed(1)}px,${((1 - e) * vh * 0.08).toFixed(1)}px,0)`
      else if (m.kind === 'zoom') t = p >= 1 ? '' : `translate3d(0,${((1 - e) * vh * 0.12).toFixed(1)}px,0) scale(${(0.78 + 0.22 * e).toFixed(4)})`
      else t = p <= 0 ? '' : `translate3d(0,${(p * vh * 0.24).toFixed(1)}px,0) scale(${(1 - p * 0.1).toFixed(4)})`
      if (t === m.set) continue
      m.set = t; m.el.style.transform = t; if (m.kind === 'up' || m.kind === 'side') m.el.style.opacity = p >= 1 ? '' : Math.min(1, p * 2.2).toFixed(3)
    }
    if (mark) mark.style.transform = `scaleY(${Math.min(1, y / end).toFixed(4)})`
    for (const l of lines) if (l.top < y + vh) { l.x = (l.x - dt * (70 + Math.min(1400, Math.abs(push) * 0.5))) % l.wide; l.row.style.transform = `translate3d(${l.x.toFixed(1)}px,0,0) skewX(${Math.max(-9, Math.min(9, push * -0.004)).toFixed(2)}deg)`; more = true }
    if (more && !document.hidden) raf = requestAnimationFrame(draw)
  }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(draw) } }
  let t = 0; new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(measure, 120) }).observe(document.body)
  document.documentElement.classList.add('moving'); addEventListener('scroll', go, { passive: true }); addEventListener('resize', measure); document.addEventListener('visibilitychange', go); measure()

  if (!matchMedia('(hover: hover)').matches) return
  // buttons lean towards the pointer, and the filling of the large ones starts where it came in
  for (const el of document.querySelectorAll<HTMLElement>('.pill, .menu-btn, .top-brief, .flood, .peek-all, .sound-btn')) {
    let r: DOMRect | null = null
    el.addEventListener('pointerenter', (e) => { r = el.getBoundingClientRect(); el.style.setProperty('--fx', `${e.clientX - r.left}px`); el.style.setProperty('--fy', `${e.clientY - r.top}px`) })
    el.addEventListener('pointermove', (e) => { if (r) el.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.14).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.2).toFixed(1)}px` })
    el.addEventListener('pointerleave', (e) => { if (r) { el.style.setProperty('--fx', `${e.clientX - r.left}px`); el.style.setProperty('--fy', `${e.clientY - r.top}px`) } el.style.translate = ''; r = null })
  }
}
/** The time at the studio, a character turning whenever it changes. */
export function setupClock(flip: (el: HTMLElement, text: string, wait: number, how: { was: string; digits: boolean }) => void) {
  const el = document.querySelector<HTMLElement>('[data-clock]'); if (!el) return
  const say = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', second: '2-digit' }); let was = el.textContent!, near = false
  new IntersectionObserver((es) => { near = es[0].isIntersecting }).observe(el)
  const tell = () => { const t = say.format(new Date()); if (near && !document.hidden) flip(el, t, 0, { was, digits: true }); else el.textContent = t; was = t; setTimeout(tell, 1000 - (Date.now() % 1000) + 5) }
  tell()
}
