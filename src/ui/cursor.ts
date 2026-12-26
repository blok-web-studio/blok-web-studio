/* The pointer: a red dot that stretches with its speed and becomes something else over the things it can do something with. */
type Look = '' | 'small' | 'link' | 'text' | 'block' | 'label'

export function setupCursor() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const root = document.documentElement, el = document.createElement('div'), shape = document.createElement('i'), say = document.createElement('b')
  el.className = 'cur'; el.setAttribute('aria-hidden', 'true'); el.append(shape, say); document.body.append(el)
  let x = -100, y = -100, tx = x, ty = y, vx = 0, vy = 0, raf = 0, was = 0, look: Look | null = null, turn = 0, squeeze = 0, down = false
  const lookAt = (t: Element | null): [Look, string] => {
    if (!t) return ['', '']
    if (t.closest('input:not([type=radio]), textarea')) return ['text', '']
    const l = t.closest<HTMLElement>('[data-cursor]'); if (l && !t.closest('button, .pill')) return ['label', l.dataset.cursor!]
    // the header buttons answer by themselves, a ring round them would look like a highlight
    if (t.closest('.side, .menu')) return ['small', '']
    if (t.closest('a, button, label, summary')) return ['link', '']
    return t.closest('.hero, .foot-word, .brief-dot') ? ['block', ''] : ['', '']
  }
  const see = (t: Element | null) => {
    const [next, text] = lookAt(t); el.classList.toggle('on-red', !!t?.closest('.p-process main, .pill.red, .top-brief, .run, .peek-all'))
    if (next === look && say.textContent === text) return
    look = next; el.dataset.look = next; if (text) say.textContent = text
  }
  function frame(now: number) {
    const dt = Math.min(0.04, (now - was) / 1000), k = 1 - Math.exp(-dt * 26), ox = x, oy = y; was = now
    x += (tx - x) * k; y += (ty - y) * k
    const s = 1 - Math.exp(-dt * 12); vx += ((x - ox) / Math.max(dt, 0.004) - vx) * s; vy += ((y - oy) / Math.max(dt, 0.004) - vy) * s
    const fast = Math.hypot(vx, vy), long = look === 'label' || look === 'text' ? 0 : Math.min(1.5, fast / 1500); if (fast > 30) { let a = Math.atan2(vy, vx) - turn; a = Math.atan2(Math.sin(a), Math.cos(a)); if (Math.abs(a) > Math.PI / 2) a -= Math.sign(a) * Math.PI; turn += a * (1 - Math.exp(-dt * 16)) } else if (look === 'block') turn += dt * 0.7
    squeeze += (Number(down) - squeeze) * (1 - Math.exp(-dt * 20))
    el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`; shape.style.transform = `rotate(${(look === 'text' || look === 'label' ? 0 : turn).toFixed(3)}rad) scale(${(1 + long).toFixed(3)},${((1 - long * 0.16) * 1).toFixed(3)}) scale(${(1 - squeeze * 0.28).toFixed(3)})`
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.1 || fast > 4 || Math.abs(squeeze - Number(down)) > 0.01 || (look === 'block' && !document.hidden) ? requestAnimationFrame(frame) : 0
  }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(frame) } }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX; ty = e.clientY; if (!root.classList.contains('has-cur')) { x = tx; y = ty; root.classList.add('has-cur') } see(e.target as Element); go() }, { passive: true })
  addEventListener('scroll', () => { if (tx > 0) see(document.elementFromPoint(tx, ty)) }, { passive: true })
  addEventListener('pointerdown', () => { down = true; go() }); addEventListener('pointerup', () => { down = false; go() })
  root.addEventListener('pointerleave', () => root.classList.remove('has-cur'))
}
