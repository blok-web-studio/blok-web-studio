/* The builder's controls. The skeleton and these buttons always show the same list. */
import { START_PARTS, tierFor, type PartId, type Tier } from '../../site/config'
import type { Content } from '../../site/content/en'
import { feel } from './feel'
import { mark } from './marks'
import { MARKS } from './touch'
import { showPrice } from './offers'

const ARROW = (up: boolean) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${up ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg>`

export function setupBuilder(c: Content, changed: (parts: PartId[]) => void) {
  let parts: PartId[] = [...START_PARTS]
  const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-part]')]
  const list = $<HTMLOListElement>('.order'), mix = $<HTMLButtonElement>('#shuffle'), status = $<HTMLElement>('#build-status')
  const tier = (): Tier => tierFor(parts)
  let was = tier()

  function draw() {
    for (const b of buttons) b.setAttribute('aria-pressed', String(parts.includes(b.dataset.part as PartId)))
    mix.disabled = parts.length < 3
    const t = tier()
    // a new starting price rolls in
    if (t !== was) { was = t; $<HTMLElement>('.quote-name').textContent = c.build.tierNames[t] }
    showPrice($('.quote-price'), c, t)
    $('.quote-why').textContent = c.build.why[t]
    const before = new Map([...list.children].map((li) => [(li as HTMLElement).dataset.row!, li.getBoundingClientRect().top])), tall = list.offsetHeight
    const quote = document.querySelector<HTMLElement>('.quote')!
    // a row that stays is the same element, so whatever it is doing goes on
    const old = new Map(([...list.children] as HTMLElement[]).map((li) => [li.dataset.row!, li]))
    list.replaceChildren(...parts.map((p, i) => {
      const li = old.get(p) ?? document.createElement('li'), n = c.build.parts[p], s = document.createElement('span'); li.dataset.row = p
      s.textContent = n; li.replaceChildren(s)
      for (const d of [-1, 1]) {
        const b = document.createElement('button')
        b.type = 'button'; b.innerHTML = ARROW(d < 0); b.disabled = !parts[i + d]
        b.setAttribute('aria-label', d < 0 ? c.build.up(n) : c.build.down(n))
        b.addEventListener('click', () => {
          const next = [...parts]; [next[i], next[i + d]] = [next[i + d], next[i]]; parts = next
          draw(); changed(parts); feel.play('shift', 1, 0.3, { n: i + d, of: parts.length, way: -d })
          const row = list.children[i + d]?.querySelectorAll('button'), same = row?.[d < 0 ? 0 : 1]
          ;(same && !same.disabled ? same : row?.[d < 0 ? 1 : 0])?.focus()
        })
        li.append(b)
      }
      return li
    }))
    if (!before.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    // every row slides from where it was, a new one swings in, and what stands below follows
    const soft = 'linear(0, 0.013, 0.05, 0.2 9%, 0.55 20%, 0.82 29%, 0.95 35%, 1.02 41%, 1.045 47%, 1.04 55%, 1.01 70%, 0.998 82%, 1)'
    for (const [i, li] of ([...list.children] as HTMLElement[]).entries()) {
      const top = before.get(li.dataset.row!), d = top === undefined ? 0 : top - li.getBoundingClientRect().top
      if (top === undefined) li.animate([{ transform: 'translateX(4rem) rotateX(-70deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 760, easing: soft })
      else if (Math.abs(d) > 1) li.animate([{ transform: `translateY(${d}px)` }, { transform: 'translateY(0)' }], { duration: 640 + i * 18, easing: soft, composite: 'add' })
    }
    const by = tall - list.offsetHeight; if (by) for (const n of [mix, quote]) n.animate([{ transform: `translateY(${by}px)` }, { transform: 'translateY(0)' }], { duration: 640, easing: soft, composite: 'add' })
  }
  for (const b of buttons) b.addEventListener('click', () => {
    const p = b.dataset.part as PartId, on = parts.includes(p)
    parts = on ? parts.filter((x) => x !== p) : [...parts, p]
    status.textContent = on ? c.build.removed(c.build.parts[p]) : c.build.added(c.build.parts[p])
    draw(); changed(parts); feel.play('chip', 1, 0, { name: p, n: parts.length, way: on ? -1 : 1 }); { const r = b.getBoundingClientRect(); mark(on ? 'gather' : MARKS[p], r.left + r.width / 2, r.top + r.height / 2, 1, b) }
  })
  mix.addEventListener('click', () => {
    const old = parts
    do { parts = [...old]; for (let i = parts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [parts[i], parts[j]] = [parts[j], parts[i]] } } while (parts.every((p, i) => p === old[i]))
    status.textContent = c.build.shuffled
    draw(); changed(parts); feel.play('shuffle', 1, 0.2, { of: parts.length })
  })
  draw()
  return { parts: () => parts, tier, price: () => showPrice($('.quote-price'), c, tier()), names: () => parts.map((p) => c.build.parts[p]) }
}
