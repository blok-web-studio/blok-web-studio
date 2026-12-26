/* The parts every page has: the menu, headings that rise as they come into view, and the way from one page to the next. */
const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

export function setupMenu(toggled: (open: boolean) => void = () => {}) {
  const button = document.querySelector<HTMLButtonElement>('.menu-btn')!, word = button.querySelector<HTMLElement>('.menu-word')!, menu = document.getElementById('menu')!
  const set = (open: boolean) => {
    if (root.classList.contains('menu-open') === open) return
    root.classList.toggle('menu-open', open); button.setAttribute('aria-expanded', String(open)); word.textContent = open ? word.dataset.close! : word.dataset.open!
    toggled(open)
  }
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'))
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); button.focus() } })
  document.addEventListener('pointerdown', (e) => { if (root.classList.contains('menu-open') && !(e.target as Element).closest('.menu, .menu-btn')) set(false) })
  document.addEventListener('focusin', (e) => { if (root.classList.contains('menu-open') && !(e.target as Element).closest('.menu, .menu-btn')) set(false) })
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) set(false) })
  // the wordmark makes room for the page on the way down
  let last = scrollY
  addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - last) < 6) return; root.classList.toggle('down', y > last && y > 160); last = y }, { passive: true })
  return { close: () => set(false) }
}

/** Splits a heading into words that come up one after another. The text itself stays as it was for anyone who has it read out. */
export function setupRise() {
  if (reduced) return
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('up') } }, { rootMargin: '0px 0px -12% 0px' })
  for (const h of document.querySelectorAll<HTMLElement>('[data-rise]')) {
    let i = 0
    const words = (h.textContent ?? '').split(/(\s+)/).map((t) => { if (!t.trim()) return document.createTextNode(t); const o = document.createElement('span'), n = document.createElement('span'); o.className = 'word'; n.textContent = t; n.style.setProperty('--i', String(i++)); o.append(n); return o })
    h.replaceChildren(...words); h.classList.add('rise'); io.observe(h)
  }
}

/** Blocks close over the page before another page of the site opens, and open again there. Links stay links. */
export function setupPassage() {
  const KEY = 'blok-passage'
  const cover = (closing: boolean) => {
    const el = document.createElement('div'); el.className = 'passage'; el.setAttribute('aria-hidden', 'true')
    const n = innerWidth < 700 ? 6 : 12, size = Math.ceil(innerWidth / n), rows = Math.ceil(innerHeight / size)
    el.style.gridTemplateColumns = `repeat(${n}, 1fr)`; el.style.gridAutoRows = size + 'px'
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const b = document.createElement('i'), late = closing ? rows - 1 - j : j; b.style.setProperty('--d', `${Math.round(late * 34 + Math.random() * 170)}ms`); if (Math.random() < 0.09) b.className = 'red'; el.append(b) }
    el.classList.add(closing ? 'closing' : 'opening'); document.body.append(el)
    return { el, ms: rows * 34 + 170 + 380 }
  }
  let from = false
  try { from = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY) } catch { /* no storage: the page simply opens */ }
  if (from && !reduced) { const c = cover(false); root.classList.remove('arriving'); setTimeout(() => c.el.remove(), c.ms) } else root.classList.remove('arriving')
  if (reduced) return
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a')
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || a.origin !== location.origin || a.pathname === location.pathname || /^\/(admin|trial|api)/.test(a.pathname)) return
    e.preventDefault()
    try { sessionStorage.setItem(KEY, '1') } catch { /* same */ }
    const c = cover(true); setTimeout(() => { location.href = a.href }, c.ms - 60)
  })
  // coming back with the browser's own button finds the page as it was left, without the cover
  addEventListener('pageshow', (e) => { if (e.persisted) { document.querySelector('.passage')?.remove(); try { sessionStorage.removeItem(KEY) } catch { /* same */ } } })
}
