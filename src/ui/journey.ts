/*
 * The process page. In the first part every step has a picture that swings in from its own side and tells a small part of its own story.
 * In the second, our own work, one site stays on the screen while the steps travel past it sideways and leave it a little more finished.
 */
import { feel } from './feel'

export function setupJourney() {
  const pics = [...document.querySelectorAll<HTMLElement>('.step-pic')], making = document.querySelector<HTMLElement>('.making'); if (!pics.length && !making) return
  const note = document.querySelector<HTMLElement>('.step-pic .note-text'), text = note?.textContent ?? '', rest = document.createElement('span'), said = document.createElement('span'), stops = [...(making?.querySelectorAll<HTMLElement>('[data-make]') ?? [])], rail = [...(making?.querySelectorAll<HTMLElement>('.rail span') ?? [])]
  // the message types itself. What is still to come holds its place, so no line jumps
  if (note) { rest.className = 'to-come'; note.replaceChildren(said, rest) }
  const topOf = (el: HTMLElement) => { let y = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop; return y }
  const all = pics.map((el) => ({ el, top: 0, h: 0, p: 0, q: 0 })); let from = 0, long = 1, vh = innerHeight, s = -1, raf = 0, was = 0, typed = -1, here = -1
  const clamp = (x: number) => Math.min(1, Math.max(0, x)), soft = (x: number) => { const t = clamp(x); return t * t * t * (t * (t * 6 - 15) + 10) }
  function measure() { vh = innerHeight; for (const a of all) { a.top = topOf(a.el); a.h = a.el.offsetHeight } if (making) { from = topOf(making); long = Math.max(1, making.offsetHeight - vh) } go() }
  function draw(t: number) {
    raf = 0; const dt = Math.min(0.05, (t - was) / 1000), k = 1 - Math.exp(-dt * (matchMedia('(hover: none)').matches ? 12 : 5.5)); was = t; let more = false
    const near = (now: number, goal: number) => { const n = now + (goal - now) * k; if (Math.abs(goal - n) < 0.0006) return goal; more = true; return n }
    for (const [i, a] of all.entries()) {
      const p = near(a.p, clamp((scrollY + vh - a.top) / (vh * 0.72))), q = near(a.q, clamp((scrollY + vh * 0.62 - a.top - a.h * 0.5) / (vh * 0.3)))
      if (p !== a.p || q !== a.q) { a.p = p; a.q = q; a.el.style.setProperty('--in', (1 - (1 - p) ** 2.4).toFixed(4)); a.el.style.setProperty('--q', soft(q).toFixed(4)) }
      if (!i && note) { const n = Math.round(clamp((p - 0.5) / 0.5) * text.length); if (n !== typed) { typed = n; said.textContent = text.slice(0, n); rest.textContent = text.slice(n) } }
    }
    if (making) {
      // each step rests for a while before the next one travels in
      const x = clamp((scrollY - from) / long) * (stops.length - 0.35) - 0.35, i = Math.floor(x), goal = x < 0 ? 0 : Math.min(stops.length - 1, i + soft((x - i - 0.18) / 0.64)); s = s < 0 ? goal : near(s, goal)
      making.style.setProperty('--s', s.toFixed(4)); for (let n = 1; n < 4; n++) making.style.setProperty('--r' + n, clamp(s - n + 1).toFixed(4))
      // the site leans to the side its words are not on
      const j = Math.min(stops.length - 2, Math.floor(s)), f = s - j; making.style.setProperty('--side', ((j % 2 ? -1 : 1) * (1 - 2 * f)).toFixed(4))
      const on = Math.round(s); if (on !== here) { if (here >= 0) feel.play('stage', 1, 0, { n: on, way: on > here ? 1 : -1 }); here = on; rail.forEach((r, n) => r.classList.toggle('on', n === on)); stops.forEach((r, n) => r.classList.toggle('on', n === on)) }
    }
    if (more) raf = requestAnimationFrame(draw)
  }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(draw) } }
  let t = 0; new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(measure, 120) }).observe(document.body)
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', measure); measure()
}
