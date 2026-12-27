/* The sound button: a drop of red liquid that wobbles while there is music and stirs at a sound. Switched off, it draws in to a small gray bead that hardly moves. */
import { feel } from './feel'

const SIZE = 48, N = 48, BEAD = 0.42
export function setupDrop() {
  const button = document.querySelector<HTMLButtonElement>('.sound-btn'), cv = button?.querySelector('canvas'), c = cv?.getContext('2d'); if (!button || !cv || !c) return
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, dpr = Math.min(3, Math.max(2, devicePixelRatio || 1)), off = () => button.getAttribute('aria-pressed') === 'false'; cv.width = cv.height = SIZE * dpr
  // size: 1 a drop, BEAD a bead, on a soft spring. life: how lively it is. stir follows kick a little behind, so that nothing jerks
  let size = off() ? BEAD : 1, speed = 0, life = 0, kick = 0, stir = 0, t = 0, was = 0
  function draw() {
    const g = c!, full = Math.max(0, Math.min(1, (size - BEAD) / (1 - BEAD))); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, SIZE, SIZE); g.fillStyle = getComputedStyle(cv!).color
    g.beginPath(); for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, w = life * (1.6 * Math.sin(a * 3 + t * 2.6) + 1.3 * Math.sin(a * 2 - t * 1.9)) + stir * 1.3 * Math.sin(a * 4 + t * 4), r = (9.4 + stir * 0.9 + w) * size, x = 24 + Math.cos(a) * r, y = 24 + Math.sin(a) * r; if (i) g.lineTo(x, y); else g.moveTo(x, y) } g.closePath(); g.fill()
    // a small one circles it, and goes back into it when the sound goes off
    if (full > 0.02) { const a = t * 1.4, d = (9 + 6 * life * (0.55 + 0.45 * Math.sin(t * 1.1)) + stir * 1.5) * full; g.beginPath(); g.arc(24 + Math.cos(a) * d, 24 + Math.sin(a) * d, (1.7 + 0.5 * Math.sin(t * 3)) * full, 0, 7); g.fill() }
    g.beginPath(); g.ellipse(24 - 3.6 * size, 24 + (-4.4 + Math.sin(t * 2) * 0.6 * life) * size, 2.5 * size, 1.35 * size, -0.6, 0, 7); g.globalAlpha = 0.6; g.fillStyle = '#fff'; g.fill(); g.globalAlpha = 1
  }
  if (still) { cv.style.transition = 'none'; const set = () => { size = off() ? BEAD : 1; draw() }; set(); new MutationObserver(set).observe(button, { attributes: true, attributeFilter: ['aria-pressed'] }); return }
  function frame(now: number) {
    const dt = Math.min(0.04, (now - was) / 1000), on = !off(), h = dt / 2; was = now
    kick = Math.min(1, kick + (on ? feel.kick * 0.7 : 0)); feel.kick = 0
    for (let i = 0; i < 2; i++) { speed += (((on ? 1 : BEAD) - size) * 60 - speed * 12) * h; size += speed * h }
    life += ((button!.classList.contains('playing') ? 1 : on ? 0.4 : 0.22) - life) * (1 - Math.exp(-dt * 3)); kick *= Math.exp(-dt * 4); stir += (kick - stir) * (1 - Math.exp(-dt * 9)); t += dt * (0.25 + 0.95 * life + stir * 0.4); draw()
    requestAnimationFrame(frame)
  }
  was = performance.now(); requestAnimationFrame(frame)
}
