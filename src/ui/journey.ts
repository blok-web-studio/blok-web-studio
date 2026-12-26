/*
 * The process page makes one site while someone reads. Where they are in the text says how far the site is: a number that glides,
 * from the message (0) over words, look, 3D and phone to the decision (5) and the live site (6). The styles turn it into pictures.
 */
export function setupJourney() {
  const made = document.querySelector<HTMLElement>('.made'); if (!made) return
  const stops = [...document.querySelectorAll<HTMLElement>('[data-at]')], note = made.querySelector<HTMLElement>('.note-text')!, text = note.textContent!, rest = document.createElement('span'), said = document.createElement('span')
  // the message types itself. What is still to come holds its place, so no line jumps
  rest.className = 'to-come'; note.replaceChildren(said, rest)
  const topOf = (el: HTMLElement) => { let y = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop; return y }
  let at: [y: number, k: number][] = [], now = -1, raf = 0, was = 0, typed = -1, vh = innerHeight
  const measure = () => { vh = innerHeight; at = stops.map((s) => [topOf(s) + Math.min(s.offsetHeight, vh * 0.6) / 2, Number(s.dataset.at)]); go() }
  const where = () => { const y = scrollY + vh * (innerWidth < 861 ? 0.68 : 0.5); if (!at.length || y <= at[0][0]) return at.length ? Math.max(-0.7, (y - at[0][0]) / (vh * 0.8)) : 0; for (let i = 1; i < at.length; i++) if (y < at[i][0]) return at[i - 1][1] + ((y - at[i - 1][0]) / (at[i][0] - at[i - 1][0])) * (at[i][1] - at[i - 1][1]); return at[at.length - 1][1] }
  function draw(t: number) {
    raf = 0; const dt = Math.min(0.05, (t - was) / 1000), goal = where(); was = t
    if (now === -1) now = goal
    now += (goal - now) * (1 - Math.exp(-dt * 5)); if (Math.abs(goal - now) < 0.0008) now = goal
    // every stage rests while its words are read and changes in between
    for (let k = 1; k <= 6; k++) { const f = Math.min(1, Math.max(0, (now - k + 0.72) / 0.56)); made!.style.setProperty('--r' + k, (f * f * (3 - 2 * f)).toFixed(4)) }
    made!.style.setProperty('--come', Math.min(1, Math.max(0, now / 0.7 + 1)).toFixed(4))
    const n = Math.round(Math.min(1, Math.max(0, (now + 0.42) / 0.5)) * text.length); if (n !== typed) { typed = n; said.textContent = text.slice(0, n); rest.textContent = text.slice(n) }
    if (now !== goal) raf = requestAnimationFrame(draw)
  }
  const go = () => { if (!raf) { was = performance.now(); raf = requestAnimationFrame(draw) } }
  let t = 0; new ResizeObserver(() => { clearTimeout(t); t = window.setTimeout(measure, 120) }).observe(document.body)
  addEventListener('scroll', go, { passive: true }); addEventListener('resize', measure); measure()
}
