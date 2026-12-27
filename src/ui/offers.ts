/* What the server says is on offer today: the banner, the crossed-out prices and the notes under them. Without an answer the page keeps its normal prices. */
import { PRICES, type Tier } from '../../site/config'
import { reel } from './reel'
import type { Content } from '../../site/content/en'

interface Offers {
  banner: { name: Record<string, string>; percent: number; ends: string; endsAt: string } | null
  smallBusiness: { percent: number; followers: number } | null
  referral: { percent: number } | null
}
let percent = 0
const bit = (tag: string, cls: string, text: string) => { const el = document.createElement(tag); if (cls) el.className = cls; el.textContent = text; return el }

/** Fills an element with a tier's starting price, and the normal one crossed out while a banner offer runs. */
export function showPrice(el: Element, c: Content, tier: Tier) {
  const full = PRICES.tiers[tier], now = Math.round(full * (1 - percent / 100))
  const box = el as HTMLElement; if (box.dataset.now === String(now)) return
  const say = 'bare' in box.dataset ? c.dollars(now) : c.from(now), said = el.querySelector<HTMLElement>('.cost') ?? bit('span', 'cost', say), out: (Node | string)[] = [said]
  if (box.dataset.now) reel(said, say)
  box.dataset.now = String(now)
  if (now !== full) { const was = bit('del', '', c.dollars(full)); was.prepend(bit('span', 'sr', c.offers.was + ' ')); out.push(' ', was) }
  if (c.local(now)) { const near = el.querySelector<HTMLElement>('.local') ?? bit('small', 'local', c.local(now)); reel(near, c.local(now)); out.push(' ', near) }
  // the price itself stays where it is, or its reels would start over
  for (const n of [...el.childNodes]) if (n !== said) n.remove()
  if (!said.isConnected) el.prepend(said)
  said.after(...out.slice(1))
}

export async function setupOffers(c: Content, changed: () => void) {
  const root = document.documentElement, bar = document.querySelector<HTMLElement>('.offer-bar')!
  let timer = 0, read = 0

  function show(o: Offers) {
    const b = o.banner && Date.parse(o.banner.endsAt) > Date.now() ? o.banner : null
    percent = b?.percent ?? 0
    if (b) bar.textContent = c.offers.banner(b.name[c.lang], b.percent, new Date(b.ends).toLocaleDateString(c.lang === 'tr' ? 'tr-TR' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }))
    bar.hidden = !b
    root.classList.toggle('has-offer', !!b)
    for (const el of document.querySelectorAll<HTMLElement>('[data-price]')) showPrice(el, c, el.dataset.price as Tier)
    const notes: Record<string, string> = {
      small: o.smallBusiness ? c.offers.small(o.smallBusiness.percent, o.smallBusiness.followers) : '',
      referral: o.referral ? c.offers.referral(o.referral.percent) : '',
    }
    for (const el of document.querySelectorAll<HTMLElement>('[data-note]')) { el.textContent = notes[el.dataset.note!]; el.hidden = !el.textContent }
    clearTimeout(timer)
    // a page left open drops the offer when it ends. Longer waits do not fit a timer and are covered by the next visit
    if (b) { const left = Date.parse(b.endsAt) - Date.now(); if (left < 2 ** 31) timer = window.setTimeout(() => show({ ...o, banner: null }), left) }
    changed()
  }
  async function load() {
    read = Date.now()
    try {
      const res = await fetch('/api/offers', { signal: AbortSignal.timeout(8000) }), out = await res.json()
      if (res.ok && out.ok) show(out)
    } catch { /* normal prices stay */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - read > 600000) load() })
  await load()
}
