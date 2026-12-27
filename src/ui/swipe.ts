/*
 * The parts that travel sideways as the page scrolls answer a sideways swipe too. The page follows the finger, and letting go
 * moves it on to the next place where something comes to rest, or back.
 */
import { DIVE, placeOf } from '../../site/dive'
import { raw } from './era'

export function setupSwipe(goTo: (y: number) => void) {
  const topOf = (el: Element) => el.getBoundingClientRect().top + scrollY
  const areas: { el: HTMLElement; places: () => number[] }[] = []
  const making = document.querySelector<HTMLElement>('.making')
  if (making) {
    const n = making.querySelectorAll('[data-make]').length
    // where each step rests, as ui/journey.ts counts it
    areas.push({ el: making.querySelector<HTMLElement>('.making-in')!, places: () => { const long = making.offsetHeight - innerHeight; return Array.from({ length: n }, (_, i) => topOf(making) + (long * (i + 0.4)) / (n - 0.35)) } })
  }
  const dive = document.querySelector<HTMLElement>('.dive')
  if (dive) areas.push({ el: dive.querySelector<HTMLElement>('.pin-in')!, places: () => [topOf(dive), ...DIVE.flatMap(({ shots }, k) => Array.from({ length: shots }, (_, i) => topOf(dive) + placeOf(k, i) * innerHeight))] })

  for (const { el, places } of areas) {
    let x0 = 0, y0 = 0, from = 0, dx = 0, t0 = 0, way: 'side' | 'up' | null = null, list: number[] = []
    // one on or back from the place nearest to where the swipe began
    const next = (ahead: boolean) => { const at = list.reduce((a, p, i) => (Math.abs(p - from) < Math.abs(list[a] - from) ? i : a), 0); return list[at + (ahead ? 1 : -1)] }
    raw.on(el, 'touchstart', (e: TouchEvent) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; from = scrollY; dx = 0; t0 = performance.now(); way = e.touches.length === 1 && getComputedStyle(el).position === 'sticky' ? null : 'up' }, { passive: true })
    raw.on(el, 'touchmove', (e: TouchEvent) => {
      if (way === 'up') return
      dx = e.touches[0].clientX - x0; const dy = e.touches[0].clientY - y0
      if (!way) { if (Math.hypot(dx, dy) < 10) return; way = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'side' : 'up'; if (way === 'up') return; list = places() }
      const to = next(dx < 0); if (to === undefined) return
      scrollTo({ top: from + (to - from) * Math.min(1, Math.abs(dx) / (innerWidth * 0.9)), behavior: 'instant' })
    }, { passive: true })
    raw.on(el, 'touchend', () => {
      if (way !== 'side') return
      const quick = Math.abs(dx) / Math.max(1, performance.now() - t0) > 0.4
      goTo((Math.abs(dx) > innerWidth * 0.22 || (quick && Math.abs(dx) > 30) ? next(dx < 0) : undefined) ?? from)
    }, { passive: true })
    // a touchpad swiped sideways scrolls like it does upwards
    raw.on(el, 'wheel', (e: WheelEvent) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && !e.ctrlKey) { e.preventDefault(); scrollBy({ top: e.deltaX, behavior: 'instant' }) } }, { passive: false })
  }
}
