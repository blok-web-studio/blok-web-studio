/* Text that ticks into place like the drums of an old station clock: every character turns through a few others and stops. */
import { feel } from './feel'

const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const FACE = 36, ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', abc = 'abcdefghijklmnopqrstuvwxyz'

/** The characters a drum passes on its way down to the one that stays. */
function way(ch: string, n: number) {
  for (const set of ['0123456789', ABC, abc]) { const i = set.indexOf(ch); if (i >= 0) return Array.from({ length: n + 1 }, (_, k) => set[(i + n - k) % set.length]) }
  if (/[A-ZÇĞİÖŞÜ]/.test(ch)) return [...'KOBLAM'.slice(0, n), ch]
  return /\p{L}/u.test(ch) ? [...'neorka'.slice(0, n), ch] : null
}
const running = new WeakMap<HTMLElement, number>()

/** Turns the text of an element into `text`. Afterwards it is plain text again. With `was`, only the characters that differ from it turn, counted from the end. With `digits`, only numbers do. `turns` is how many letters pass before the right one. */
export function flip(el: HTMLElement, text = el.textContent ?? '', wait = 0, { was = '', digits = false, turns = 2 } = {}) {
  const turn = (running.get(el) ?? 0) + 1; running.set(el, turn)
  if (still || !text.trim()) { el.textContent = text; return }
  const read = document.createElement('span'), show = document.createElement('span'); read.className = 'sr'; read.textContent = text; show.className = 'flip'; show.setAttribute('aria-hidden', 'true')
  const drums: [HTMLElement, number, number][] = []; let at = 0, seen = 0
  for (const word of text.split(/(\s+)/)) {
    if (!word.trim()) { show.append(word); seen += word.length; continue }
    const box = document.createElement('span'); box.className = 'flip-w'
    for (const ch of word) {
      const cell = document.createElement('span'); cell.className = 'flip-c'; cell.textContent = ch
      const num = /\d/.test(ch), n = num ? Math.min(8, 4 + (at % 9 >> 1)) : turns, old = was[was.length - text.length + seen++], faces = (was && old === ch) || (digits && !num) ? null : way(ch, n)
      if (faces) {
        cell.classList.add('turning'); const drum = document.createElement('span'); drum.className = 'drum'
        faces.forEach((f, i) => { const s = document.createElement('span'); s.textContent = f; s.style.transform = `rotateX(${-i * FACE}deg) translateZ(1.32em)`; drum.append(s) })
        cell.append(drum); drums.push([drum, faces.length - 1, at])
      }
      at++; box.append(cell)
    }
    show.append(box)
  }
  el.dispatchEvent(new Event('flipping', { bubbles: true })); el.replaceChildren(read, show)
  let last: Animation | null = null, longest = 0
  for (const [drum, n, i] of drums) {
    const steps = Array.from({ length: n + 1 }, (_, k) => ({ transform: `translateZ(-1.32em) rotateX(${k * FACE}deg)`, offset: 1 - (1 - k / n) ** 0.62, easing: 'cubic-bezier(.45,0,.25,1.35)' })), ms = 420 + n * 95, delay = wait + Math.min(i * 34, 700)
    const a = drum.animate(steps, { duration: ms, delay, fill: 'both' }); if (ms + delay > longest) { longest = ms + delay; last = a }
  }
  const end = () => { if (running.get(el) === turn) { el.textContent = text; el.dispatchEvent(new Event('flipped', { bubbles: true })) } }
  for (let i = 0; i < Math.min(9, drums.length + 3); i++) setTimeout(() => { const r = el.getBoundingClientRect(); feel.play('drum', 1, ((r.left + r.width / 2) / innerWidth) * 1.4 - 0.7, { big: i / (Math.min(9, drums.length + 3) - 1) }) }, wait + 90 + i * (longest - wait) / 11)
  if (last) last.onfinish = end; else end()
}

/** Everything marked with `data-tick` turns in when it comes on to the screen. */
export function setupTicks() {
  if (still) return
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); (e.target as HTMLElement).classList.remove('tick-wait'); const t = e.target as HTMLElement; flip(t, undefined, 0, { digits: t.matches('.cost, .price *, mark') }) } }, { rootMargin: '0px 0px -12% 0px' })
  for (const el of document.querySelectorAll<HTMLElement>('[data-tick]')) { el.classList.add('tick-wait'); io.observe(el) }
}
