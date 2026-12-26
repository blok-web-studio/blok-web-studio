/* Small movements across the whole site: things drift at their own pace while the page scrolls, and buttons lean towards the pointer. */
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

export function setupMotion() {
  if (still) return
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in') } }, { rootMargin: '0px 0px -8% 0px' })
  for (const el of document.querySelectorAll('[data-in]')) { el.classList.add('coming'); io.observe(el) }

  // a number in data-drift is how far a thing lags behind over one screen, in pixels
  const drift = [...document.querySelectorAll<HTMLElement>('[data-drift]')].map((el) => ({ el, by: +el.dataset.drift!, y: 0 }))
  const lines = [...document.querySelectorAll<HTMLElement>('.run')].map((el) => ({ el, row: el.firstElementChild as HTMLElement, x: 0 }))
  const mark = document.querySelector<HTMLElement>('.far')
  let raf = 0, was = performance.now(), lastY = scrollY, push = 0
  const seen = new Set<Element>(), near = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target); go() })
  for (const l of lines) near.observe(l.el)
  function draw(now: number) {
    raf = 0; const dt = Math.min(0.05, (now - was) / 1000), y = scrollY, h = innerHeight; was = now; push += ((y - lastY) / Math.max(dt, 0.008) - push) * 0.12; lastY = y
    for (const d of drift) { const r = d.el.getBoundingClientRect(), mid = r.top - d.y + r.height / 2; if (mid < -h || mid > h * 2) continue; d.y = Math.round((mid / h - 0.5) * d.by * 10) / 10; d.el.style.translate = `0 ${d.y}px` }
    if (mark) mark.style.setProperty('--far', String(Math.min(1, y / Math.max(1, document.documentElement.scrollHeight - h))))
    let more = Math.abs(push) > 4
    for (const l of lines) if (seen.has(l.el)) { const wide = l.row.offsetWidth / 2; l.x = (l.x - dt * (70 + Math.min(1400, Math.abs(push) * 0.5))) % wide; l.row.style.transform = `translate3d(${l.x}px,0,0)`; more = true }
    if (more && !document.hidden) raf = requestAnimationFrame(draw)
  }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(draw) } }
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', go); document.addEventListener('visibilitychange', go); go()

  if (!matchMedia('(hover: hover)').matches) return
  for (const el of document.querySelectorAll<HTMLElement>('.pill, .menu-btn, .top-brief')) {
    el.addEventListener('pointermove', (e) => { const r = el.getBoundingClientRect(); el.style.translate = `${((e.clientX - r.left - r.width / 2) * 0.16).toFixed(1)}px ${((e.clientY - r.top - r.height / 2) * 0.22).toFixed(1)}px` })
    el.addEventListener('pointerleave', () => { el.style.translate = '' })
  }
}
