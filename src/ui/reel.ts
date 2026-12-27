/*
 * A price on reels, like the ones of an old till: every digit is a strip of its own that moves up or down to the next number.
 * The strips only ever move on from where they are, so a price can change again and again on its way.
 */
import { feel } from './feel'

const still = matchMedia('(prefers-reduced-motion: reduce)').matches, NINE = '0123456789'
interface Set { cols: HTMLElement[]; show: HTMLElement; read: HTMLElement; head: Text; tail: Text; timer: number }
const sets = new WeakMap<HTMLElement, Set>()
const split = (text: string) => { const m = /^(\D*)(\d[\d.,]*\d|\d)([\s\S]*)$/.exec(text); return m ? [m[1], m[2], m[3]] : null }

function column(ch: string, shut: boolean) {
  const cell = document.createElement('span'); cell.className = 'reel-c' + (shut ? ' shut' : '')
  if (!/\d/.test(ch)) { cell.textContent = ch; return cell }
  // a hidden nought holds the place, so that the line stands as it would with plain text
  const hold = document.createElement('span'), strip = document.createElement('span'); hold.className = 'reel-h'; hold.textContent = '0'; strip.className = 'reel-s'
  for (const d of NINE) { const s = document.createElement('span'); s.textContent = d; strip.append(s) }
  strip.style.setProperty('--d', ch); cell.append(hold, strip); return cell
}
const kind = (cell: HTMLElement) => (cell.querySelector('.reel-s') ? 'digit' : cell.textContent!)

/** Moves the price in an element from what it says to `text`. */
export function reel(el: HTMLElement, text: string) {
  const to = split(text), from = split(el.querySelector('.sr')?.textContent ?? el.textContent ?? '')
  if (still || !to || !from) { el.textContent = text; return }
  let s = sets.get(el)
  if (!s?.show.isConnected) {
    const show = document.createElement('span'), read = document.createElement('span'); show.className = 'reel'; show.setAttribute('aria-hidden', 'true'); read.className = 'sr'
    s = { cols: [...from[1]].reverse().map((ch) => column(ch, false)), show, read, head: document.createTextNode(from[0]), tail: document.createTextNode(from[2]), timer: 0 }
    show.append(s.head, ...[...s.cols].reverse(), s.tail); el.replaceChildren(read, show); sets.set(el, s)
  }
  const set = s, was = set.read.textContent, digits = [...to[1]].reverse(); set.read.textContent = text; set.head.data = to[0]; set.tail.data = to[2]
  // places are counted from the right, where the ones are. A higher number opens new ones on the left
  digits.forEach((ch, i) => {
    const old = set.cols[i], want = /\d/.test(ch) ? 'digit' : ch
    if (!old || kind(old) !== want) { const c = column(want === 'digit' ? '0' : ch, true); if (old) old.replaceWith(c); else set.show.insertBefore(c, set.cols[i - 1] ?? set.tail); set.cols[i] = c }
  })
  void set.show.offsetWidth
  let turned = 0
  set.cols.forEach((c, i) => { const ch = digits[i]; c.classList.toggle('shut', ch === undefined); const strip = c.querySelector<HTMLElement>('.reel-s'); if (strip) { const d = ch ?? '0'; if (strip.style.getPropertyValue('--d') !== d) { strip.style.setProperty('--wait', turned++ * 0.055 + 's'); strip.style.setProperty('--d', d) } } })
  clearTimeout(set.timer)
  if (was !== text && el.getBoundingClientRect().top < innerHeight) for (let i = 0; i < 5; i++) setTimeout(() => { if (set.read.textContent === text) feel.play('count', i < 4 ? 0.7 : 1, 0.2, i < 4 ? { big: 0.25 + i * 0.18 } : { phase: 'up', big: 1 }) }, 70 + i * i * 34)
  // at rest it is plain text again
  set.timer = window.setTimeout(() => { if (set.show.isConnected) el.textContent = text }, 1500)
}
