/* Letters that keep changing until they have found the word, from left to right. Every letter holds the width it ends with, so nothing moves. */
import { feel } from './feel'
import { loop, reduced } from './glide'

const LOW = 'abcdefghijklnopqrstuvxyzçğıöşü', HIGH = 'ABCDEFGHIJKLNOPQRSTUVXYZÇĞÖŞÜ'
const pen = document.createElement('canvas').getContext('2d')
/** The letters that fit a cell, so that they never run into each other. */
function fits(all: string, room: number, font: string) { if (!pen) return all; pen.font = font; const w = [...all].map((c) => pen.measureText(c).width), ok = [...all].filter((_, i) => w[i] < room * 1.18 && w[i] > room * 0.5); return ok.length > 3 ? ok.join('') : [...all].sort((a, b) => Math.abs(w[all.indexOf(a)] - room) - Math.abs(w[all.indexOf(b)] - room)).slice(0, 5).join('') }
const now_ = new WeakMap<HTMLElement, { stop: () => void }>()

/** `ms` is how long the last letter takes, `done` runs once the word stands. A new call takes over from a running one. */
export function scramble(el: HTMLElement, text: string, ms = 850, done: () => void = () => {}) {
  now_.get(el)?.stop()
  if (reduced) { el.textContent = text; done(); return }
  const read = document.createElement('span'), show = document.createElement('span'); read.className = 'sr'; read.textContent = text; show.setAttribute('aria-hidden', 'true'); show.className = 'mix'
  const cells: { el: HTMLElement; ch: string; end: number; next: number; all: string }[] = [], n = text.replace(/\s/g, '').length
  for (const word of text.split(/(\s+)/)) {
    if (!word.trim()) { show.append(word); continue }
    const w = document.createElement('span'); w.className = 'mix-w'
    for (const ch of word) { const c = document.createElement('span'); c.textContent = ch; w.append(c); cells.push({ el: c, ch, end: ms * (0.3 + (0.7 * (cells.length + 1)) / n), next: 0, all: '' }) }
    show.append(w)
  }
  el.replaceChildren(read, show)
  const css = getComputedStyle(el), font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`, wide = cells.map((c) => c.el.getBoundingClientRect().width); cells.forEach((c, i) => { c.all = fits(c.ch === c.ch.toLocaleUpperCase('tr') ? HIGH : LOW, wide[i], font); c.el.style.width = wide[i].toFixed(2) + 'px'; c.el.className = 'mix-l loose' })
  let t = 0, live = true
  const turn = (c: (typeof cells)[number]) => { const all = c.all; let ch = c.ch; while (ch === c.ch || ch === c.el.textContent) ch = all[Math.floor(Math.random() * all.length)]; c.el.textContent = ch }
  cells.forEach(turn)
  loop((dt) => {
    if (!live) return false
    t += dt * 1000; let left = 0, moved = false
    for (const c of cells) {
      if (t >= c.end) { if (c.next !== Infinity) { c.next = Infinity; c.el.textContent = c.ch; c.el.className = 'mix-l'; moved = true } continue }
      left++; if (t >= c.next) { turn(c); c.next = t + 42 + Math.random() * 34 }
    }
    if (moved) { const r = el.getBoundingClientRect(); feel.play('letter', 1, ((r.left + r.width / 2) / innerWidth) * 1.4 - 0.7, { big: 1 - left / cells.length }) }
    if (left) return true
    live = false; el.textContent = text; done(); return false
  })()
  now_.set(el, { stop: () => { if (live) { live = false; el.textContent = text } } })
}
