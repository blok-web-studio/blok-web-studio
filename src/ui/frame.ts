/* The parts every page has: the menu, and the way from one page to the next. */
import { feel } from './feel'
import { raw } from './era'
import { flip } from './flip'
import { loop, move, spring } from './glide'
import { scramble } from './scramble'
import { pageOf } from './touch'
import { ahead, turn } from './turn'

const root = document.documentElement
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * The menu grows out of its button. Its outline is one shape on springs: the left edge runs ahead, the bottom drops after it, first beside the buttons and
 * then along to the far side, and both bend with their speed. Turning round halfway only gives the springs another goal.
 */
export function setupMenu() {
  const button = document.querySelector<HTMLButtonElement>('.menu-btn')!, word = button.querySelector<HTMLElement>('.menu-word')!, menu = document.getElementById('menu')!, body = menu.querySelector<HTMLElement>('.menu-body')!
  const links = [...menu.querySelectorAll<HTMLAnchorElement>('.menu-links a')].map((a) => { const name = a.querySelector<HTMLElement>('.menu-name')!; return { a, name, text: name.textContent!, x: 0, y: 0, on: false } })
  const foot = [...menu.querySelectorAll<HTMLElement>('.menu-foot > *')]
  let open = false, openAt = 0, full = 0
  // everything in pixels from the menu's upper left: its width and height, the button, the free edge, and the column's near side
  let W = 0, H = 0, B = 48, edge = 13, near = 0, column = true
  const left = spring(0, 118, 17.5), right = spring(0, 128, 14.5), far = spring(0, 150, 17), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

  function measure() {
    const m = menu.getBoundingClientRect(), b = button.getBoundingClientRect(), under = button.nextElementSibling!.getBoundingClientRect()
    W = m.width; B = b.width; edge = Math.min(18, innerWidth - b.right); full = body.offsetHeight; H = full
    column = under.top > b.bottom - 4; near = column ? W - B - (under.top - b.bottom) : W
    for (const l of links) { const r = l.a.getBoundingClientRect(); l.x = r.left - m.left; l.y = r.top - m.top }
  }
  /** Where the buttons stand in a row: down from the button first, then out under the others, which stay outside. */
  function underRow() {
    const x = clamp(left.x, 0, W - B), y = Math.max(B, right.x), h = B / 2, gap = 8, top = B + gap, f = (v: number) => v.toFixed(1)
    const arc = (r: number, X: number, Y: number, inner = false) => `A${f(r)} ${f(r)} 0 0 ${inner ? 0 : 1} ${f(X)} ${f(Y)}`
    const wide = W - B - x, tall = y - top, head = `M${f(W - h)} 0${arc(h, W, h)}`
    // still only the button, drawn out downwards
    if (wide < 1 || tall < 2) return `${head}L${f(W)} ${f(y - h)}${arc(h, W - h, y)}${arc(h, W - B, y - h)}L${f(W - B)} ${f(h)}${arc(h, W - h, 0)}Z`
    const R = Math.min(26, y / 2), ri = Math.min(gap, wide / 2), ro = Math.min(26, wide - ri, tall / 2), sag = clamp(right.v * 0.02, -18, 30)
    return `${head}L${f(W)} ${f(y - R)}${arc(R, W - R, y)}C${f(W - (W - x) * 0.3)} ${f(y + sag)} ${f(x + (W - x) * 0.3)} ${f(y + sag)} ${f(x + ro)} ${f(y)}${arc(ro, x, y - ro)}L${f(x)} ${f(top + ro)}${arc(ro, x + ro, top)}L${f(W - B - ri)} ${f(top)}${arc(ri, W - B, top - ri, true)}L${f(W - B)} ${f(h)}${arc(h, W - h, 0)}Z`
  }
  /** One closed outline, drawn clockwise from the upper left. */
  function outline() {
    if (!column) return underRow()
    const x = clamp(left.x, 0, W - B), h = B / 2, wide = near - x, give = Math.max(column ? 1.4 : 1, (H - B) / Math.max(1, near - edge)), R = Math.min(B * 0.5, 26), f = (v: number) => v.toFixed(1)
    // there is only as much of the lower part as there is room beside the buttons
    const drop = clamp(right.x - B, 0, Math.max(0, wide * give)), yr = B + drop, yl = B + clamp(far.x - B, 0, Math.max(0, wide * give)), sag = clamp(right.v * 0.03 + (right.x - far.x) * 0.1, -34, 52)
    // a short side is all corner and has nothing to bend
    const rl = Math.min(R, yl / 2), rt = Math.min(h, yl / 2), bulge = clamp(left.v * 0.022, -2 * Math.max(0, x - 1), 34) * clamp((yl - rl - rt) / 110, 0, 1)
    // the round corners are quarter circles, or what the room allows
    const arc = (r: number, X: number, Y: number, inner = false) => `A${f(r)} ${f(r)} 0 0 ${inner ? 0 : 1} ${f(X)} ${f(Y)}`
    const head = `M${f(x + rt)} 0L${f(W - h)} 0${arc(h, W, h)}`
    const left_ = `${arc(rl, x, yl - rl)}Q${f(x + bulge)} ${f((yl - rl + rt) / 2)} ${f(x)} ${f(rt)}${arc(rt, x + rt, 0)}Z`
    if (drop < 0.6) return `${head}${arc(h, W - h, B)}L${f(x + rl)} ${f(yl)}${left_}`
    const low = (X: number, r: number) => `L${f(X)} ${f(yr - r)}${arc(r, X - r, yr)}C${f(X - r - (X - x) * 0.3)} ${f(yr + sag)} ${f(x + rl + (X - x) * 0.3)} ${f(yl + sag)} ${f(x + rl)} ${f(yl)}`
    // inside, the edge follows the round head of the next button and gives a little when the panel swings
    const gap = W - B - near, want = h + gap + clamp(right.v * 0.012, -9, 14), ri = Math.min(want, drop * 0.62), ro = Math.min(R, drop - ri, Math.max(0, wide / 2))
    return `${head}${arc(h, W - h, B)}L${f(near + ri)} ${f(B)}${arc(ri, near, B + ri, true)}${low(near, ro)}${left_}`
  }
  function show(l: (typeof links)[number], ms = 850) { l.a.classList.remove('set'); scramble(l.name, l.text, ms, () => l.a.classList.add('set')) }
  const go = loop((dt) => {
    const span = W - B - edge, run = clamp((W - B - left.x) / span, 0, 1), fall = clamp((right.x - B) / (H - B), 0, 1)
    // the height sets off while the width is still on its way, and the width goes back once the panel is half up
    if (!column) { if (open) { right.to = H; left.to = right.x > B + 24 ? edge : W - B } else { left.to = W - B; right.to = run < 0.5 ? B : right.to } }
    else if (open) { left.to = edge; right.to = run > 0.24 ? H : B } else { right.to = B; left.to = fall < 0.5 ? W - B : left.to }
    far.to = right.x
    const a = move(left, dt, 0.2), b = move(right, dt, 0.2), c = move(far, dt, 0.2)
    menu.style.clipPath = `path('${outline()}')`
    if (open) for (const [i, l] of links.entries()) if (!l.on && left.x < l.x + 30 && far.x + (right.x - far.x) * clamp((l.x - left.x) / Math.max(1, near - left.x), 0, 1) > l.y + l.a.offsetHeight * 0.7) { l.on = true; l.a.classList.add('on'); show(l, 780 + i * 25) }
    for (const n of foot) n.classList.toggle('on', open && fall > 0.8)
    if (a || b || c || left.to !== left.x || right.to !== right.x) return true
    if (!open) rest()
    return false
  })
  function rest() { menu.style.visibility = menu.style.clipPath = ''; for (const l of links) { l.on = false; l.a.classList.remove('on', 'set'); l.name.textContent = l.text } }

  function set(to: boolean) {
    if (open === to) return
    open = to; root.classList.toggle('menu-open', open); button.setAttribute('aria-expanded', String(open)); word.textContent = open ? word.dataset.close! : word.dataset.open!
    feel.play(open ? 'menuOpen' : 'menuShut', 1, 0.4, { of: links.length })
    if (open) {
      openAt = scrollY; const fresh = !menu.style.clipPath; measure(); menu.style.visibility = 'visible'
      if (fresh) { left.x = W - B; right.x = far.x = B; left.v = right.v = far.v = 0 }
      for (const l of links) { l.on = false; l.a.classList.remove('on', 'set') }
    }
    if (reduced) { left.x = left.to = open ? edge : W - B; right.x = right.to = far.x = far.to = open ? H : B; if (open) { menu.style.clipPath = `path('${outline()}')`; for (const l of links) l.a.classList.add('on', 'set'); for (const n of foot) n.classList.add('on') } else rest(); return }
    go()
  }
  for (const l of links) l.a.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && open && l.a.classList.contains('set')) show(l, 520) })
  button.addEventListener('click', () => set(!open))
  addEventListener('resize', () => { if (open) { measure(); left.x = edge; right.x = far.x = H; go() } })
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { set(false); button.focus() } })
  const outside = (e: Event) => { if (open && !(e.target as Element).closest('.menu, .side')) set(false) }
  document.addEventListener('pointerdown', outside); document.addEventListener('focusin', outside)
  menu.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) set(false) })
  // the wordmark makes room for the page on the way down
  let last = scrollY
  addEventListener('scroll', () => { const y = scrollY; if (open && Math.abs(y - openAt) > 120) set(false); if (Math.abs(y - last) < 6) return; root.classList.toggle('down', y > last && y > 160); last = y }, { passive: true })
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
    going = true; feel.play('go', 1, 0, { name: pageOf(a.pathname) })
    const r = a.getBoundingClientRect(), name = nameOf(a.pathname), [el, sign] = cover('closing')
    el.style.setProperty('--x', (e.clientX || r.left + r.width / 2) + 'px'); el.style.setProperty('--y', (e.clientY || r.top + r.height / 2) + 'px'); setTimeout(() => flip(sign, name), 120)
    // fingers drum on the table for as long as the cover is closed
    feel.ahead(Array.from({ length: 28 }, (_, i) => [1000 + Math.floor(i / 4) * 940 + (i % 4) * 88, 'idle', 1 - i * 0.02, 0, { n: i % 4, of: i >> 2, name: pageOf(a.pathname) }]))
    try { sessionStorage.setItem(KEY, '1'); sessionStorage.setItem(KEY_NAME, name) } catch { /* no storage: the next page simply opens */ }
    void turn(a.href, el, new Promise((ok) => raw.timeout(ok as () => void, 760)))
  })
  // coming back with the browser's own button finds the page as it was left, without the cover
  addEventListener('pageshow', (e) => { if (e.persisted) { going = false; document.querySelector('.passage')?.remove(); clear() } })
}
const clear = () => { try { sessionStorage.removeItem(KEY); sessionStorage.removeItem(KEY_NAME) } catch { /* same */ } }
/** Uncovers a page someone came to through a link. */
export function arrive() {
  feel.ahead([]); let name = ''
  try { name = sessionStorage.getItem(KEY_NAME) ?? '' } catch { /* no name */ }
  clear(); document.querySelectorAll('.passage.closing').forEach((n) => n.remove())
  if (!root.classList.contains('arriving')) return
  const [el, sign] = cover('opening'), d = document.querySelector('.logo .dot')?.getBoundingClientRect(); sign.textContent = name
  if (d) { el.style.setProperty('--x', d.left + d.width / 2 + 'px'); el.style.setProperty('--y', d.top + d.height / 2 + 'px') }
  root.classList.remove('arriving'); feel.play('land', 1, 0, { name: pageOf(location.pathname) }); setTimeout(() => el.remove(), 1100)
}
