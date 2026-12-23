/*
 * Sideways swipes on touch screens. The browser keeps every up and down movement, so scrolling is never touched.
 * A swipe counts once the finger lifts, and only if it went clearly sideways, with one finger, away from the screen
 * edge (where the phone has its own back gesture), and did not have a toy in it.
 */
export function onSwipe(act: (dir: 1 | -1, from: Element) => void, busy: () => boolean) {
  let start: { x: number; y: number; t: number; el: Element } | null = null
  addEventListener('touchstart', (e) => {
    const p = e.touches[0], el = e.target as Element
    start = e.touches.length === 1 && p.clientX > 22 && p.clientX < innerWidth - 22 && !el.closest('input:focus, textarea, .run, .top, .loader') ? { x: p.clientX, y: p.clientY, t: performance.now(), el } : null
  }, { passive: true })
  addEventListener('touchmove', (e) => { if (e.touches.length > 1 || busy()) start = null }, { passive: true })
  addEventListener('touchcancel', () => { start = null })
  addEventListener('touchend', (e) => {
    const s = start, p = e.changedTouches[0]; start = null
    if (!s || busy()) return
    const dx = p.clientX - s.x, dy = p.clientY - s.y
    if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.7 && performance.now() - s.t < 900) act(dx < 0 ? 1 : -1, s.el)
  }, { passive: true })
}
