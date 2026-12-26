/* The parts every page has: the menu, and the way from one page to the next. */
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

/** One sheet slides over the page before another page of the site opens, and slides on there. Links stay links. */
export function setupPassage() {
  const KEY = 'blok-passage', MS = 520
  const sheet = (cls: string) => { const el = document.createElement('div'); el.className = 'passage ' + cls; el.setAttribute('aria-hidden', 'true'); document.body.append(el); return el }
  let from = false
  try { from = sessionStorage.getItem(KEY) === '1'; sessionStorage.removeItem(KEY) } catch { /* no storage: the page simply opens */ }
  if (from && !reduced) { const el = sheet('opening'); setTimeout(() => el.remove(), MS + 160) }
  root.classList.remove('arriving')
  if (reduced) return
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a')
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || a.origin !== location.origin || a.pathname === location.pathname || /^\/(admin|trial|api)/.test(a.pathname)) return
    e.preventDefault()
    try { sessionStorage.setItem(KEY, '1') } catch { /* same */ }
    sheet('closing'); setTimeout(() => { location.href = a.href }, MS)
  })
  // coming back with the browser's own button finds the page as it was left, without the cover
  addEventListener('pageshow', (e) => { if (e.persisted) { document.querySelector('.passage')?.remove(); try { sessionStorage.removeItem(KEY) } catch { /* same */ } } })
}

/** The mark in the page list slides to the link under the pointer and back to the current page. */
export function setupBar() {
  const bar = document.querySelector<HTMLElement>('.bar'), mark = bar?.querySelector<HTMLElement>('.bar-mark'), here = bar?.querySelector<HTMLElement>('[aria-current]') ?? null
  if (!bar || !mark) return
  const go = (a: HTMLElement | null) => { bar.classList.toggle('marked', !!a); for (const l of bar.querySelectorAll('a')) l.classList.toggle('lit', l === a); if (a) { mark.style.width = a.offsetWidth + 'px'; mark.style.translate = a.offsetLeft + 'px 0' } }
  for (const a of bar.querySelectorAll('a')) { a.addEventListener('pointerenter', () => go(a)); a.addEventListener('focus', () => go(a)) }
  bar.addEventListener('pointerleave', () => go(here)); bar.addEventListener('focusout', () => go(here)); document.fonts.ready.then(() => go(here)); addEventListener('resize', () => go(here))
}
