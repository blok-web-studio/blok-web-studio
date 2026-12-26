/* What the large text does. The words stay ordinary text for search engines and for anyone who has them read out. */
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

/** Headings come up word by word. */
function rise(all: NodeListOf<HTMLElement>) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('up') } }, { rootMargin: '0px 0px -10% 0px' })
  for (const h of all) {
    let i = 0
    const words = (h.textContent ?? '').split(/(\s+)/).map((t) => { if (!t.trim()) return document.createTextNode(t); const o = document.createElement('span'), n = document.createElement('span'); o.className = 'word'; n.textContent = t; n.style.setProperty('--i', String(i++)); o.append(n); return o })
    h.replaceChildren(...words); h.classList.add('rise'); io.observe(h)
  }
}

/** Letters rise and lean away from the pointer. Only their transform changes, so nothing has to be laid out again. */
function near(all: NodeListOf<HTMLElement>) {
  const io = new IntersectionObserver((es) => { for (const e of es) { const b = blocks.find((k) => k.el === e.target)!; b.seen = e.isIntersecting; if (e.isIntersecting) b.el.classList.add('up') } }, { rootMargin: '0px 0px -8% 0px' })
  const blocks = [...all].map((el) => {
    const text = el.textContent ?? '', read = document.createElement('span'), show = document.createElement('span'), letters: HTMLElement[] = []
    read.className = 'sr'; read.textContent = text; show.setAttribute('aria-hidden', 'true')
    for (const [w, word] of text.split(' ').entries()) {
      if (w) show.append(' ')
      const o = document.createElement('span'); o.className = 'near-word'
      for (const ch of word) { const l = document.createElement('span'); l.className = 'near-l'; l.textContent = ch; l.style.setProperty('--i', String(letters.length)); letters.push(l); o.append(l) }
      show.append(o)
    }
    el.replaceChildren(read, show); el.classList.add('near'); io.observe(el)
    return { el, letters, seen: false, size: 1, at: [] as [number, number][], now: letters.map(() => 0) }
  })
  let x = -9999, y = -9999, raf = 0
  const measure = () => { for (const b of blocks) { b.size = parseFloat(getComputedStyle(b.el).fontSize); b.el.classList.add('measuring'); for (const l of b.letters) l.style.width = ''; const w = b.letters.map((l) => l.getBoundingClientRect()); b.at = w.map((r) => [r.left + r.width / 2, r.top + r.height / 2 + scrollY]); w.forEach((r, i) => { b.letters[i].style.width = r.width + 'px' }); void b.el.offsetHeight; b.el.classList.remove('measuring') } }
  const draw = () => {
    raf = 0; let more = false
    for (const b of blocks) {
      if (!b.seen) continue
      const reach = b.size * 1.35
      b.letters.forEach((l, i) => {
        const [lx, ly] = b.at[i] ?? [0, 0], d = Math.hypot(lx - x, ly - scrollY - y), goal = Math.max(0, 1 - d / reach) ** 1.3, v = b.now[i] + (goal - b.now[i]) * 0.16
        if (Math.abs(v - b.now[i]) < 0.002) return
        b.now[i] = v; more = true; l.style.translate = `0 ${(-v * 0.11).toFixed(3)}em`; l.style.rotate = `${(v * Math.max(-1, Math.min(1, (lx - x) / reach)) * 13).toFixed(2)}deg`
      })
    }
    if (more) raf = requestAnimationFrame(draw)
  }
  const go = () => { raf ||= requestAnimationFrame(draw) }
  document.fonts.ready.then(measure); let t = 0
  addEventListener('resize', () => { clearTimeout(t); t = window.setTimeout(measure, 150) })
  if (matchMedia('(hover: hover)').matches) { addEventListener('pointermove', (e) => { x = e.clientX; y = e.clientY; go() }, { passive: true }); document.documentElement.addEventListener('pointerleave', () => { x = y = -9999; go() }) }
}

/** A sentence that fills in as it passes through the screen, its pictures opening on the way. */
function fill(all: NodeListOf<HTMLElement>) {
  for (const el of all) {
    const bits: HTMLElement[] = []
    for (const n of [...el.childNodes]) {
      if (n.nodeType !== 3) { bits.push(n as HTMLElement); continue }
      n.replaceWith(...(n.textContent ?? '').split(/(\s+)/).map((t) => { if (!t.trim()) return document.createTextNode(t); const s = document.createElement('span'); s.className = 'fill-w'; s.textContent = t; bits.push(s); return s }))
    }
    el.classList.add('fill')
    const draw = () => { const r = el.getBoundingClientRect(), p = (innerHeight * 0.88 - r.top) / (innerHeight * 0.12 + r.height * 0.8); bits.forEach((b, i) => b.classList.toggle('on', p * bits.length > i + 0.4)) }
    addEventListener('scroll', draw, { passive: true }); addEventListener('resize', draw); draw()
  }
}
export function setupType() {
  if (reduced) return
  rise(document.querySelectorAll('[data-rise]')); near(document.querySelectorAll('[data-near]')); fill(document.querySelectorAll('[data-fill]'))
}
