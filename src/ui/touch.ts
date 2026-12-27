/*
 * Knows what someone has just touched: which kind of thing, which one of its neighbours, from which side and how fast.
 * Every kind has a sound of its own in voices.ts and leaves a mark of its own, drawn by marks.ts.
 */
import { ROUTES } from '../../site/routes'
import { raw } from './era'
import { feel, type How } from './feel'
import { mark, type Mark } from './marks'
import type { Sound } from './voices'

const PAGE = new Map(Object.values(ROUTES).flatMap((r) => Object.entries(r).map(([k, p]) => [p as string, k])))
/** What a page is called among the sounds. */
export const pageOf = (path: string) => PAGE.get(path) ?? (path.startsWith('/guides/') ? 'guides' : /^\/work\/(\w+)\//.exec(path)?.[1] ?? 'services')
/** From the left edge of the screen to the right one, -1 to 1, a little narrower than it looks. */
export const side = (x: number) => (x / innerWidth) * 1.4 - 0.7

const THINGS = 'a, button, label, summary, input:not([type=radio]), textarea'
interface Thing { el: HTMLElement; what: Sound; name?: string; n?: number; of?: number; /** Its action makes the sound itself, so pressing it is only half of it. */ mark?: Mark }
const nth = (el: Element, among = el.parentElement) => { const all = among ? [...among.children] : []; return { n: Math.max(0, all.indexOf(el)), of: all.length } }
/** What each part of a site leaves behind when it is put in. */
export const MARKS: Record<string, Mark> = { about: 'slips', menu: 'strokes', gallery: 'frame', reviews: 'stars', map: 'ping', contact: 'dots', booking: 'hand', shop: 'coins', scene: 'crumbs', pages: 'slips' }
const KIND: Record<string, Mark> = { 'one-page': 'slips', business: 'crumbs', interactive: 'stars', custom: 'hand', redesign: 'strokes', other: 'ping' }

function thing(t: EventTarget | null): Thing | null {
  const el = (t as Element | null)?.closest?.<HTMLElement>(THINGS); if (!el || el.closest('.trap')) return null
  const is = (s: string) => el.matches(s), a = el instanceof HTMLAnchorElement ? el : null, li = el.closest('li')
  if (is('.logo')) return { el, what: 'logo', mark: 'crumbs' }
  if (is('.sound-btn')) return { el, what: 'soundOver' }
  if (is('.menu-btn')) return { el, what: 'menu', mark: 'ring' }
  if (is('.menu-links a')) return { el, what: 'menuItem', name: pageOf(a!.pathname), ...nth(el), mark: 'crumbs' }
  if (a?.hreflang) return { el, what: 'lang', name: a.hreflang, mark: 'dots' }
  if (a?.protocol === 'mailto:') return { el, what: 'mail', mark: 'slips' }
  if (a && /wa\.me|whatsapp/.test(a.href)) return { el, what: 'chat', mark: 'bubbles' }
  if (is('.run')) return { el, what: 'rail', mark: 'crumbs' }
  if (is('#use-layout')) return { el, what: 'carry', mark: 'crumbs' }
  if (is('.top-brief, .menu-brief, .flood.main')) return { el, what: 'brief', mark: 'stamp' }
  if (is('.flood')) return { el, what: 'flood', mark: 'drops' }
  if (is('.peek-all')) return { el, what: 'fan', mark: 'slips' }
  if (is('.onward')) return { el, what: 'onward' }
  if (is('.way')) return { el, what: 'way', name: pageOf(a!.pathname), mark: 'strokes' }
  if (a && a.origin !== location.origin) return { el, what: 'away', name: /instagram/.test(a.href) ? 'instagram' : /fiverr/.test(a.href) ? 'fiverr' : 'site', mark: /instagram/.test(a.href) ? 'frame' : /fiverr/.test(a.href) ? 'coins' : 'away' }
  if (is('.window, .peek-one a, .next a, .stop h2 a')) return { el, what: 'site', name: pageOf(a!.pathname), mark: 'frame' }
  if (is('.look, .toc a')) return { el, what: 'leaf', ...nth(li ?? el), mark: 'slips' }
  if (is('.foot-cols a')) return { el, what: 'pebble', ...nth(li ?? el), mark: 'crumbs' }
  if (is('.chip')) return { el, what: 'chip', name: el.dataset.part, mark: MARKS[el.dataset.part!] }
  if (is('.order button')) { const at = nth(li!); return { el, what: 'shift', ...at, name: el === li!.querySelector('button') ? 'up' : 'down', mark: 'strokes' } }
  if (is('.shuffle')) return { el, what: 'shuffle', of: document.querySelectorAll('.order li').length, mark: 'crumbs' }
  if (is('.pick')) { const v = el.querySelector('input')!, at = nth(el); return v.name === 'budget' ? { el, what: 'budget', name: v.value, ...at, mark: 'coins' } : { el, what: 'kind', name: v.value, ...at, mark: KIND[v.value] } }
  if (is('.marks button')) return { el, what: 'step', ...nth(el), mark: 'crumbs' }
  if (is('.q-go, .q-back')) { const q = Number(document.querySelector<HTMLElement>('.marks [aria-current]')?.dataset.go ?? 0); return { el, what: is('.q-go') ? 'nextBtn' : 'backBtn', n: q, mark: 'ring' } }
  if (is('.have-code')) return { el, what: 'ticket', mark: 'slips' }
  if (is('.undo, .again')) return { el, what: 'any', mark: 'ring' }
  if (is('summary')) return { el, what: 'drawer', ...nth(el.parentElement!), mark: 'strokes' }
  if (is('[data-shot]')) return { el, what: 'thumb', ...nth(el), mark: 'frame' }
  if (is('[data-fly]')) return { el, what: 'site', name: ['glyphix', 'wrenfield', 'dewen'][Number(el.dataset.fly)], mark: 'away' }
  if (is('.steps button')) return { el, what: 'plate', ...nth(li!), mark: 'crumbs' }
  if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) return { el, what: 'field', name: el.name }
  if (is('label')) return { el, what: 'field', name: el.getAttribute('for')?.slice(2) }
  if (is('.pill, .btn')) return { el, what: 'pane', mark: 'ring' }
  return a ? { el, what: 'under', mark: 'strokes' } : { el, what: 'any', mark: 'ring' }
}

export function setupTouch() {
  let on: Thing | null = null, down: Thing | null = null, part = -1, tab = -1e4, pressed = -1e4, finger = false, lx = 0, ly = 0, lt = 0, fast = 0, chosen = ''
  const how = (t: Thing, x: number, y: number, phase: How['phase']): How => {
    const r = t.el.getBoundingClientRect()
    return { phase, name: t.name, n: t.n, of: t.of, x: Math.min(1, Math.max(-1, ((x - r.left) / Math.max(1, r.width)) * 2 - 1)), y: Math.min(1, Math.max(-1, 1 - ((y - r.top) / Math.max(1, r.height)) * 2)), high: 1 - y / innerHeight, fast, big: Math.min(1, r.width / 900), way: t.what === 'shift' ? (t.name === 'up' ? 1 : -1) : t.what === 'leaf' && y < r.top + r.height / 2 ? -1 : 1 }
  }
  // a link that is a picture is heard through its picture, and someone who sweeps over many things hears each of them more softly
  const hear = (t: Thing, x: number, y: number, phase: How['phase']) => (phase === 'over' || phase === 'down') && t.el.querySelector('.acting[data-act=picture]') ? undefined : feel.play(t.what, phase === 'over' ? 1 - fast * 0.45 : 1, side(x), how(t, x, y, phase))
  const leave = (t: Thing, x: number, y: number, k: number) => { if (t.mark) mark(t.mark, x, y, k, t.el, t.n) }

  raw.on(document, 'pointermove', (e: PointerEvent) => {
    const now = performance.now(), dt = Math.max(4, now - lt); fast += (Math.min(1, Math.hypot(e.clientX - lx, e.clientY - ly) / dt / 3.2) - fast) * (dt > 90 ? 1 : 0.3); lx = e.clientX; ly = e.clientY; lt = now
    // some things have parts of their own that the pointer runs across
    if (!on || e.pointerType === 'touch' || (on.what !== 'logo' && on.what !== 'rail')) return
    const r = on.el.getBoundingClientRect(), i = on.what === 'logo' ? Math.min(4, Math.floor(((lx - r.left) / r.width) * 4.55)) : Math.floor((lx - on.el.querySelector('.run-row')!.getBoundingClientRect().left) / (r.height * 0.36))
    if (i === part) return
    part = i; feel.play(on.what, 0.9, side(lx), { ...how(on, lx, ly, 'over'), n: i })
  }, { passive: true })
  raw.on(document, 'pointerover', (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const t = thing(e.target); if (t?.el === on?.el) return
    if (on?.el.isConnected && (on.what === 'flood' || on.what === 'menu')) hear(on, e.clientX, e.clientY, 'out')
    on = t; part = -1; if (!t || t.what === 'logo' || t.what === 'rail') return
    hear(t, e.clientX, e.clientY, 'over'); if (t.what === 'chip' || t.what === 'budget' || t.what === 'kind') leave(t, e.clientX, e.clientY, 0.35)
  }, { passive: true })
  raw.on(document, 'pointerdown', (e: PointerEvent) => {
    pressed = performance.now(); finger = e.pointerType === 'touch'; if (e.button || finger) return
    const t = down = thing(e.target); if (!t || (t.el as HTMLButtonElement).disabled || t.what === 'soundOver') return
    if (t.what !== 'shuffle') hear(t, e.clientX, e.clientY, 'down'); if (t.what !== 'chip') leave(t, e.clientX, e.clientY, 1)
  }, { passive: true })
  raw.on(document, 'pointerup', (e: PointerEvent) => {
    const t = thing(e.target); if (t && down?.el === t.el && ['flood', 'brief', 'pane', 'any'].includes(t.what)) hear(t, e.clientX, e.clientY, 'up'); down = null
    // words that were marked, the more of them the longer
    raw.timeout(() => { const s = String(getSelection() ?? ''); if (s && s !== chosen) feel.play('mark', 1, side(e.clientX), { big: Math.min(1, s.length / 160) }); chosen = s }, 0)
  }, { passive: true })

  /* ---------- the keyboard ---------- */
  raw.on(document, 'keydown', (e: KeyboardEvent) => { if (e.key === 'Tab') tab = performance.now() }, { capture: true })
  const middle = (el: Element) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] as const }
  raw.on(document, 'focusin', (e: FocusEvent) => {
    const t = thing(e.target), now = performance.now(); if (!t) return
    const byHand = now - pressed < 60; if (now - tab < 60 || (byHand && t.what === 'field')) { fast = 0; hear(t, ...middle(t.el), t.what === 'field' ? 'down' : 'over') }
  })
  raw.on(document, 'click', (e: MouseEvent) => {
    // a click without a pointer comes from the keyboard. A finger is heard here too, once it is sure that it did not want to scroll
    const tap = finger && e.detail > 0; if (!tap && (e.detail || !e.isTrusted || performance.now() - pressed < 900)) return
    const t = thing(e.target); if (!t || t.what === 'field' || t.what === 'soundOver') return
    const [x, y] = tap ? [e.clientX, e.clientY] as const : middle(t.el); if (t.what !== 'shuffle') hear(t, x, y, 'down'); if (t.what !== 'chip') leave(t, x, y, 0.8)
  }, { capture: true })
  raw.on(document, 'change', (e: Event) => { const t = e.target instanceof HTMLInputElement && e.target.type === 'radio' ? thing(e.target.closest('label')) : null; if (t && performance.now() - pressed > 900) hear(t, ...middle(t.el), 'down') })
  raw.on(document, 'input', (e: InputEvent) => {
    const el = e.target as HTMLInputElement; if (!(el instanceof HTMLTextAreaElement || (el instanceof HTMLInputElement && el.type !== 'radio'))) return
    const kind = e.inputType ?? '', ch = /^delete/.test(kind) ? 'back' : /Break|Paragraph/.test(kind) ? 'enter' : /Paste|Drop|Replacement/.test(kind) ? 'paste' : (e.data ?? 'a').slice(-1)
    // a line that is nearly full sounds a little fuller
    feel.play('key', 1, 0, { name: ch, big: Math.min(1, el.value.length / Math.max(40, Math.min(300, el.maxLength))) })
  })
  raw.on(document, 'copy', () => { feel.play('copy'); const r = getSelection()?.rangeCount ? getSelection()!.getRangeAt(0).getBoundingClientRect() : null; if (r?.width) mark('ring', r.left + r.width / 2, r.top + r.height / 2, 0.7, r) })
  raw.on(window, 'popstate', () => feel.play('back'))
}
