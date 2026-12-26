/* The parts every page has: the menu, and the way from one page to the next. */
import { feel } from './feel'
import { raw } from './era'
import { flip } from './flip'
import { ahead, turn } from './turn'

const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

export function setupMenu() {
  const button = document.querySelector<HTMLButtonElement>('.menu-btn')!, word = button.querySelector<HTMLElement>('.menu-word')!, menu = document.getElementById('menu')!
  const names = [...menu.querySelectorAll<HTMLElement>('.menu-name')], texts = names.map((n) => n.textContent!); let openAt = 0
  const set = (open: boolean) => {
    if (root.classList.contains('menu-open') === open) return
    root.classList.toggle('menu-open', open); button.setAttribute('aria-expanded', String(open)); word.textContent = open ? word.dataset.close! : word.dataset.open!
    feel.play(open ? 'open' : 'close', open ? 1 : 0.6)
    // the names tick into place each time it opens
    if (open) { openAt = scrollY; names.forEach((n, i) => flip(n, texts[i], 380 + i * 70, { turns: 4 })) }
  }
  button.addEventListener('click', () => set(button.getAttribute('aria-expanded') !== 'true'))
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); button.focus() } })
  document.addEventListener('pointerdown', (e) => { if (root.classList.contains('menu-open') && !(e.target as Element).closest('.menu, .side')) set(false) })
  document.addEventListener('focusin', (e) => { if (root.classList.contains('menu-open') && !(e.target as Element).closest('.menu, .side')) set(false) })
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) set(false) })
  // the wordmark makes room for the page on the way down
  let last = scrollY
  addEventListener('scroll', () => { const y = scrollY; if (root.classList.contains('menu-open') && Math.abs(y - openAt) > 120) set(false); if (Math.abs(y - last) < 6) return; root.classList.toggle('down', y > last && y > 160); last = y }, { passive: true })
  return { close: () => set(false) }
}

const KEY = 'blok-passage', KEY_NAME = 'blok-passage-name'
const cover = (cls: string) => { const el = document.createElement('div'), n = document.createElement('span'); el.className = 'passage ' + cls; el.setAttribute('aria-hidden', 'true'); el.append(n); document.body.append(el); return [el, n] as const }

/** The full stop of the wordmark grows from the link over the whole page, and shrinks back into the wordmark on the next one. Links stay links. */
export function setupPassage(nameOf: (path: string) => string) {
  if (reduced) { root.classList.remove('arriving'); return }
  let going = false
  const inside = (a: HTMLAnchorElement | null | undefined): a is HTMLAnchorElement => !!a && !a.target && !a.hasAttribute('download') && a.origin === location.origin && a.pathname !== location.pathname && !/^\/(admin|trial|api)|\.html$/.test(a.pathname)
  // a page someone is about to open is fetched ahead
  document.addEventListener('pointerover', (e) => { const a = (e.target as Element).closest?.('a'); if (inside(a)) ahead(a.pathname).catch(() => {}) }, { passive: true })
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a')
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !inside(a)) return
    e.preventDefault(); if (going) return
    going = true; feel.play('go', 1)
    const r = a.getBoundingClientRect(), name = nameOf(a.pathname), [el, sign] = cover('closing')
    el.style.setProperty('--x', (e.clientX || r.left + r.width / 2) + 'px'); el.style.setProperty('--y', (e.clientY || r.top + r.height / 2) + 'px'); setTimeout(() => flip(sign, name), 120)
    try { sessionStorage.setItem(KEY, '1'); sessionStorage.setItem(KEY_NAME, name) } catch { /* no storage: the next page simply opens */ }
    void turn(a.href, el, new Promise((ok) => raw.timeout(ok as () => void, 760)))
  })
  // coming back with the browser's own button finds the page as it was left, without the cover
  addEventListener('pageshow', (e) => { if (e.persisted) { going = false; document.querySelector('.passage')?.remove(); clear() } })
}
const clear = () => { try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY_NAME) } catch { /* same */ } }
/** Uncovers a page someone came to through a link. */
export function arrive() {
  let name = ''
  try { name = sessionStorage.getItem(KEY_NAME) ?? '' } catch { /* no name */ }
  clear(); document.querySelectorAll('.passage.closing').forEach((n) => n.remove())
  if (!root.classList.contains('arriving')) return
  const [el, sign] = cover('opening'), d = document.querySelector('.logo .dot')?.getBoundingClientRect(); sign.textContent = name
  if (d) { el.style.setProperty('--x', d.left + d.width / 2 + 'px'); el.style.setProperty('--y', d.top + d.height / 2 + 'px') }
  root.classList.remove('arriving'); setTimeout(() => el.remove(), 1100)
}
