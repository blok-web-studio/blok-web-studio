/* The sound button: a drop of red liquid that wobbles while there is music, jumps at every sound, and melts into a puddle when it is switched off. */
import { feel } from './feel'

const SIZE = 48, N = 48
export function setupDrop() {
  const button = document.querySelector<HTMLButtonElement>('.sound-btn'), cv = button?.querySelector('canvas'), c = cv?.getContext('2d'); if (!button || !cv || !c) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, dpr = Math.min(3, Math.max(2, devicePixelRatio || 1)); cv.width = cv.height = SIZE * dpr
  // up: 1 a drop, 0 a puddle, on a spring so that it plops. life: how lively it is
  let up = button.getAttribute('aria-pressed') === 'false' ? 0 : 1, speed = 0, life = 0, kick = 0, t = 0, raf = 0, was = 0
  function draw() {
    const g = c!, v = Math.max(0, up), soft = Math.min(1, v), look = getComputedStyle(cv!); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, SIZE, SIZE)
    const flat = Math.max(-0.25, Math.min(0.25, speed * 0.018)), paint = (on: number, a: number) => { g.globalAlpha = a; g.fillStyle = on ? look.color : look.outlineColor; g.fill() }
    const shape = () => { g.beginPath(); for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, w = soft * (life * (1.6 * Math.sin(a * 3 + t * 2.6) + 1.3 * Math.sin(a * 2 - t * 1.9)) + kick * 2.4 * Math.sin(a * 4 + t * 9)), r = 9.4 + (1 - soft) * 1.2 + kick * 0.9 + w, x = 24 + Math.cos(a) * r * (1.12 - 0.12 * v - flat), y = 24 + (1 - v) * 6.5 + Math.sin(a) * r * (0.2 + 0.8 * v + flat); if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.closePath() }
    shape(); paint(0, 1 - soft); shape(); paint(1, soft)
    if (soft > 0.05) {
      // a small one circles it, and dips back into it now and then
      const a = t * 1.4, d = 9 + 6 * life * (0.55 + 0.45 * Math.sin(t * 1.1)) + kick * 3; g.beginPath(); g.arc(24 + Math.cos(a) * d, 24 + (1 - v) * 6 + Math.sin(a) * d, (1.7 + 0.5 * Math.sin(t * 3)) * soft, 0, 7); paint(1, soft)
      g.beginPath(); g.ellipse(20.4, 19.6 + Math.sin(t * 2) * 0.6 * life + (1 - v) * 6, 2.5 * soft, 1.35 * soft, -0.6, 0, 7); g.globalAlpha = 0.6 * soft; g.fillStyle = '#fff'; g.fill()
    }
    g.globalAlpha = 1
  }
  function frame(now: number) {
    raf = 0; const dt = Math.min(0.04, (now - was) / 1000); was = now
    const on = button!.getAttribute('aria-pressed') !== 'false', playing = button!.classList.contains('playing'), goal = on ? 1 : 0, h = dt / 2
    if (feel.kick) { kick = Math.min(1, kick + feel.kick * 0.7); feel.kick = 0 }
    for (let i = 0; i < 2; i++) { speed += ((goal - up) * 150 - speed * 13) * h; up += speed * h }
    life += ((playing ? 1 : on ? 0.4 : 0) - life) * (1 - Math.exp(-dt * 4)); kick *= Math.exp(-dt * 5); t += dt * (0.7 + 0.5 * life + kick); draw()
    if (on || Math.abs(up) > 0.002 || Math.abs(speed) > 0.01) raf = requestAnimationFrame(frame)
  }
  if (still) { const set = () => { up = button.getAttribute('aria-pressed') === 'false' ? 0 : 1; draw() }; set(); new MutationObserver(set).observe(button, { attributes: true, attributeFilter: ['aria-pressed'] }); return }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(frame) } }
  new MutationObserver(go).observe(button, { attributes: true, attributeFilter: ['aria-pressed', 'class'] }); draw(); go()
}
