/* The questions. One is open at a time: colour floods its row from the marker, the row makes room, and the answer follows. All of it can turn round halfway. */
import { feel } from './feel'
import { loop, move, reduced, spring } from './glide'

/** `moved` is called when the section has reached its new height. */
export function setupFaq(moved: () => void) {
  const root = document.getElementById('faq')!, list = root.querySelector<HTMLElement>('.faq-list')!
  const all = [...root.querySelectorAll('details')].map((d) => ({ d, answer: d.querySelector<HTMLElement>('.answer')!, s: spring(Number(d.open), 150, 20), high: 0, open: d.open, busy: false }))
  type Row = (typeof all)[number]

  function draw(r: Row) {
    const p = r.s.x; r.d.style.setProperty('--p', p.toFixed(4))
    // at rest an open answer has its own height, so it fits however the text wraps
    r.answer.style.height = r.busy ? Math.max(0, r.high * p).toFixed(1) + 'px' : r.open ? '' : '0px'
  }
  const go = loop((dt) => {
    let more = false
    for (const r of all) {
      if (!r.busy) continue
      if (move(r.s, dt)) more = true
      else { r.busy = false; if (!r.open) r.d.open = false; moved() }
      draw(r)
    }
    return more
  })
  function set(r: Row, open: boolean) {
    if (r.open === open) return
    r.open = open; if (open) r.d.open = true
    r.d.classList.toggle('spread', open); r.d.querySelector('summary')!.setAttribute('aria-expanded', String(open))
    if (reduced) { r.s.x = r.s.to = Number(open); r.d.open = open; draw(r); moved(); return }
    if (!r.busy) { r.answer.style.height = ''; r.high = r.answer.offsetHeight; r.busy = true }
    r.s.to = Number(open); draw(r); go()
  }
  function pick(row: Row, open = true) { for (const r of all) set(r, r === row && open); list.classList.toggle('one', open); feel.play('drawer', 1, -0.1, { phase: 'up', n: all.indexOf(row), way: open ? 1 : -1 }) }
  for (const r of all) {
    r.d.classList.toggle('spread', r.open); draw(r)
    const line = r.d.querySelector('summary')!; line.setAttribute('aria-expanded', String(r.open))
    line.addEventListener('click', (e) => { e.preventDefault(); pick(r, !r.open) })
    // the browser opens one by itself when its text is searched for
    r.d.addEventListener('toggle', () => { if (r.d.open && !r.open) pick(r) })
  }
  root.classList.add('live')
}
