/* Buttons follow the pointer on a spring: they set off gently, drift after it and swing back when it leaves. */
import { frames, now } from './era'

const WHAT = '.pill, .flood, .peek-all, .menu-btn, .top-brief, .sound-btn, .mood-btn'
interface Leaning { x: number; y: number; vx: number; vy: number; gx: number; gy: number; box: DOMRect; in: boolean }

export function setupLean() {
  if (!matchMedia('(hover: hover)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const all = new Map<HTMLElement, Leaning>(); let raf = 0, was = 0
  function frame(t: number) {
    const h = Math.min(0.032, (t - was) / 1000) / 2; was = t
    for (const [el, b] of all) {
      for (let i = 0; i < 2; i++) { b.vx += ((b.gx - b.x) * 130 - b.vx * 15) * h; b.vy += ((b.gy - b.y) * 130 - b.vy * 15) * h; b.x += b.vx * h; b.y += b.vy * h }
      if (!el.isConnected || (!b.in && Math.abs(b.x) + Math.abs(b.y) < 0.05 && Math.abs(b.vx) + Math.abs(b.vy) < 0.5)) { el.style.translate = ''; all.delete(el); continue }
      el.style.translate = `${b.x.toFixed(2)}px ${b.y.toFixed(2)}px`
    }
    raf = all.size ? frames(frame) : 0
  }
  const of = (e: Event) => (e.target as Element).closest?.<HTMLElement>(WHAT) ?? null
  /** How far into the button the pointer is, from its middle at rest. */
  const aim = (b: Leaning, e: PointerEvent) => { b.gx = (e.clientX - b.box.left - b.box.width / 2) * 0.2; b.gy = (e.clientY - b.box.top - b.box.height / 2) * 0.28 }
  document.addEventListener('pointerover', (e) => {
    const el = of(e); if (!el || el.contains(e.relatedTarget as Node)) return
    const r = el.getBoundingClientRect(), old = all.get(el), b = old ?? { x: 0, y: 0, vx: 0, vy: 0, gx: 0, gy: 0, box: r, in: true }
    b.box = new DOMRect(r.left - b.x, r.top - b.y, r.width, r.height); b.in = true; all.set(el, b); aim(b, e)
    el.style.setProperty('--fx', `${e.clientX - r.left}px`); el.style.setProperty('--fy', `${e.clientY - r.top}px`)
    if (!raf) { was = now(); raf = frames(frame) }
  }, { passive: true })
  document.addEventListener('pointermove', (e) => { for (const [el, b] of all) if (b.in && el.contains(e.target as Node)) aim(b, e) }, { passive: true })
  document.addEventListener('pointerout', (e) => { const el = of(e), b = el && all.get(el); if (!el || !b || el.contains(e.relatedTarget as Node)) return; b.in = false; b.gx = b.gy = 0; const r = el.getBoundingClientRect(); el.style.setProperty('--fx', `${e.clientX - r.left}px`); el.style.setProperty('--fy', `${e.clientY - r.top}px`) }, { passive: true })
}
