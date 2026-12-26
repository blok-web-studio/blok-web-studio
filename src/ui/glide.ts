/* Springs for things in the page. Whatever they are doing, they can be sent somewhere else and go on from where they are. */
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
export interface Spring { x: number; v: number; to: number; stiff: number; damp: number }
export const spring = (x: number, stiff = 190, damp = 25): Spring => ({ x, v: 0, to: x, stiff, damp })
/** Moves it on. Returns whether it is still on its way. `fine` is what counts as there. */
export function move(s: Spring, dt: number, fine = 0.001) {
  for (let i = 0; i < 3; i++) { s.v += ((s.to - s.x) * s.stiff - s.v * s.damp) * (dt / 3); s.x += s.v * (dt / 3) }
  if (Math.abs(s.to - s.x) < fine && Math.abs(s.v) < fine * 12) { s.x = s.to; s.v = 0; return false }
  return true
}
/** Calls `step` every frame for as long as it returns true. The function it gives back sets it going. */
export function loop(step: (dt: number, now: number) => boolean) {
  let raf = 0, was = 0
  const frame = (now: number) => { const dt = Math.min(0.034, Math.max(0.001, (now - was) / 1000)); was = now; raf = 0; if (step(dt, now)) raf = requestAnimationFrame(frame) }
  return () => { if (!raf) { was = performance.now() - 8; raf = requestAnimationFrame(frame) } }
}
