/*
 * Sideways scrolling on touch screens: a finger moving left or right scrolls the page as one moving up or down does.
 * Up and down stays entirely with the browser. It hands over only the sideways movement (`touch-action: pan-y`), which
 * is added to the scroll position here, pixel for pixel, and runs on after the finger lifts the way the phone's own scroll does.
 */
const SLOP = 12
const APPLE = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

/** Where a flick at `v` px/ms ends and how it gets there: Apple's steady decay, or Android's fling curve. */
function fling(v: number) {
  const speed = Math.min(8, Math.abs(v)), dir = Math.sign(v)
  if (APPLE) { const k = 0.002; return { ms: Math.log(Math.max(1, speed / 0.02)) / k, at: (t: number) => (dir * speed * (1 - Math.exp(-k * t))) / k } }
  const D = Math.log(0.78) / Math.log(0.9), C = 0.015 * 9.80665 * 39.37 * 160 * 0.84, l = Math.log((0.35 * speed * 1000) / C)
  const ms = 1000 * Math.exp(l / (D - 1)), far = C * Math.exp((D / (D - 1)) * l)
  return { ms, at: (t: number) => dir * far * (1 - (1 - Math.min(1, t / ms)) ** D) }
}

/**
 * `whose` tells who has the finger: '' the page, 'maybe' not known yet, 'toy' something in the scene, and 'page' a touch
 * that began on a toy and turned out to be a scroll. The browser no longer moves the page for that last one, so both directions are done here.
 */
export function sideScroll(whose: () => '' | 'maybe' | 'toy' | 'page') {
  let start: { x: number; y: number; top: number } | null = null, on = false, up = false, raf = 0
  let trail: { t: number; x: number }[] = []
  /** The finger's place along the direction it scrolls in. */
  const far = (p: Touch) => (up ? p.clientY : p.clientX)
  const halt = () => { cancelAnimationFrame(raf); raf = 0 }
  addEventListener('touchstart', (e) => {
    halt(); on = up = false
    const p = e.touches[0], el = e.target as Element
    start = e.touches.length === 1 && whose() !== 'toy' && !el.closest('input:not([type=radio]), textarea, .run, .faq-toy, .loader') && !document.documentElement.classList.contains('menu-open') ? { x: p.clientX, y: p.clientY, top: scrollY } : null
    trail = [{ t: e.timeStamp, x: p.clientX }]
  }, { passive: true })
  addEventListener('touchmove', (e) => {
    if (!start) return
    const who = whose()
    if (e.touches.length > 1 || who === 'toy') { start = null; return }
    if (who === 'maybe') return
    const p = e.touches[0], dx = p.clientX - start.x, dy = p.clientY - start.y
    if (!on) {
      if (who === 'page') { on = true; up = Math.abs(dy) >= Math.abs(dx); start.x += Math.sign(dx) * SLOP; start.y += Math.sign(dy) * SLOP; start.top = scrollY; trail = [] }
      else if (Math.max(Math.abs(dx), Math.abs(dy)) < SLOP) return
      else if (Math.abs(dy) >= Math.abs(dx)) { start = null; return }
      // from here on the page follows the finger, less those first few pixels, as the browser does it
      else { on = true; start.x += Math.sign(dx) * SLOP; start.top = scrollY }
    }
    trail.push({ t: e.timeStamp, x: far(p) }); if (trail.length > 12) trail.shift()
    scrollTo({ top: start.top + (up ? start.y : start.x) - far(p), behavior: 'instant' })
  }, { passive: true })
  addEventListener('touchend', (e) => {
    if (!start || !on) return
    start = null; on = false
    const last = trail[trail.length - 1], from = trail.find((q) => last.t - q.t < 100)!
    if (e.timeStamp - last.t > 80 || last.t - from.t < 8) return
    const v = (from.x - last.x) / (last.t - from.t)
    if (Math.abs(v) < 0.05) return
    const top = scrollY, f = fling(v), t0 = performance.now(); let set = top
    const step = (now: number) => {
      // something else moved the page: leave it to that
      if (Math.abs(scrollY - set) > 2) return
      const t = Math.max(0, now - t0); set = Math.min(document.documentElement.scrollHeight - innerHeight, Math.max(0, top + f.at(t)))
      scrollTo({ top: set, behavior: 'instant' })
      if (t < f.ms) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
  })
  addEventListener('touchcancel', () => { start = null; on = false })
  addEventListener('wheel', halt, { passive: true })
}
