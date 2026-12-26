/* The page gives a little when someone scrolls past its top or its end, and swings back. */
import { feel } from './feel'

export function setupStretch(draw: () => void) {
  // a finger already gets this from the phone itself
  if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const parts = [document.getElementById('main')!, document.querySelector<HTMLElement>('.foot')!], word = document.querySelector<HTMLElement>('.foot-word')
  let goal = 0, speed = 0, raf = 0, was = 0, last = 0, told = false
  const room = () => innerHeight * 0.2
  function frame(now: number) {
    const dt = Math.min(0.032, (now - was) / 1000); was = now
    if (now - last > 70) goal *= Math.exp(-dt * 9)
    // two small steps keep the spring steady when a frame is late
    for (let i = 0; i < 2; i++) { speed += ((goal - feel.pull) * 150 - speed * 19) * (dt / 2); feel.pull += speed * (dt / 2) }
    const still = Math.abs(goal) < 0.4 && Math.abs(feel.pull) < 0.15 && Math.abs(speed) < 2
    if (still) { feel.pull = goal = speed = 0; told = false }
    for (const p of parts) p.style.transform = still ? '' : `translate3d(0,${feel.pull.toFixed(2)}px,0)`
    if (word) word.style.scale = still || feel.pull > 0 ? '' : String(1 + Math.min(0.12, -feel.pull / 1400))
    draw(); raf = still ? 0 : requestAnimationFrame(frame)
  }
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || document.documentElement.classList.contains('menu-open')) return
    const end = document.documentElement.scrollHeight - innerHeight, up = e.deltaY < 0 && scrollY <= 0.5, down = e.deltaY > 0 && scrollY >= end - 1.5
    if (!up && !down) { goal = 0; return }
    // the further it is stretched, the less it gives
    const d = -e.deltaY * (e.deltaMode ? 16 : 1); goal = Math.max(-room(), Math.min(room(), goal + d * 0.34 * (1 - Math.abs(goal) / room()))); last = performance.now()
    if (!told && Math.abs(goal) > 30) { told = true; feel.play('pull', 0.5) }
    if (!raf) { was = performance.now(); raf = requestAnimationFrame(frame) }
  }, { passive: true })
}
