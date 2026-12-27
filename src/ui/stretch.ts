/*
 * Scrolling on past the end of the page leads to the next one: a gauge rises under the footer, fills with every turn of the wheel and lets go
 * if nobody keeps it up. At the top the page gives a little, and the scenes answer to it.
 */
import { feel } from './feel'

export function setupStretch(draw: () => void) {
  // the name of the next page and of every page change is set in LOT
  void document.fonts.load('1em LOT')
  // a finger already gets a stretch of its own from the phone
  if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const root = document.documentElement, main = document.getElementById('main')!, foot = document.querySelector<HTMLElement>('.foot')!, next = document.querySelector<HTMLAnchorElement>('.onward')
  if (next) next.hidden = false
  let high = next?.offsetHeight ?? 0, goal = 0, speed = 0, raf = 0, was = 0, last = -1e4, told = false, wound = false, armed = false, fill = 0, shown = 0, fullFor = 0, going = false
  addEventListener('resize', () => { high = next?.offsetHeight ?? 0 })
  feel.pull = 0

  function frame(now: number) {
    const dt = Math.min(0.032, (now - was) / 1000), quiet = now - last; was = now
    if (going) { fill = 1; goal = -high } else {
      // a wheel comes in clicks, so it gets a moment between two of them
      if (goal > 0 && quiet > 70) goal *= Math.exp(-dt * 9)
      if (quiet > 420) { fill = Math.max(0, fill - dt * (0.35 + Math.min(1.9, (quiet - 420) / 420))); if (goal < 0) goal *= Math.exp(-dt * 7) }
      if (fill > 0) goal = -high * Math.min(1, 0.45 + fill * 0.75) * Math.min(1, fill * 14)
      fullFor = fill >= 1 && quiet < 320 ? fullFor + dt : 0
      if (fullFor > 0.22 && next) { going = true; next.click() }
    }
    // two small steps keep the spring steady when a frame is late
    for (let i = 0; i < 2; i++) { speed += ((goal - feel.pull) * 150 - speed * 21) * (dt / 2); feel.pull += speed * (dt / 2) }
    shown += (fill - shown) * (1 - Math.exp(-dt * 13))
    const still = !going && fill === 0 && shown < 0.002 && Math.abs(goal) < 0.4 && Math.abs(feel.pull) < 0.15 && Math.abs(speed) < 2
    if (fill > 0.2) wound = true; if (wound && fill === 0 && !going) { wound = false; feel.play('slack') }
    if (still) { feel.pull = goal = speed = shown = 0; told = false }
    // `top` and not a transform: that would lift the dark grounds of the sections over the canvas
    for (const p of [main, foot]) p.style.top = still ? '' : feel.pull.toFixed(1) + 'px'
    if (next) { next.style.setProperty('--fill', shown.toFixed(4)); next.style.transform = `translate3d(0,${Math.max(0, high + Math.min(0, feel.pull)).toFixed(1)}px,0)`; next.classList.toggle('full', fill >= 1) }
    draw(); raf = still ? 0 : requestAnimationFrame(frame)
  }
  addEventListener('wheel', (e) => {
    if (e.ctrlKey || going) return
    const now = performance.now(), quiet = now - last, d = e.deltaY * (e.deltaMode ? 16 : 1), end = root.scrollHeight - innerHeight, up = d < 0 && scrollY <= 0.5, down = d > 0 && scrollY >= end - 1.5
    last = now
    if (d < 0 && fill > 0) fill = Math.max(0, fill + d / 1300)
    if (!up && !down) { armed = false; if (!(fill > 0)) goal = 0; return }
    if (up) { const room = innerHeight * 0.11; goal = Math.min(room, goal - d * 0.24 * (1 - goal / room)) }
    else {
      // what is left of the swing that brought someone down here does not count. The next one does
      if (quiet > 180) armed = true
      if (armed && next) { const before = fill; fill = Math.min(1, fill + Math.min(160, d) / 2600); if (Math.floor(before * 16) !== Math.floor(fill * 16)) feel.play('notch', 1, 0, { big: fill }) }
      else goal = Math.max(-high * 0.3, goal - d * 0.05)
    }
    if (!told && (up || armed)) { told = true; feel.play('pull', 1, 0, { way: up ? 1 : -1 }) }
    if (!raf) { was = now; raf = requestAnimationFrame(frame) }
  }, { passive: true })
}
