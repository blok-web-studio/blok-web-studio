/* The loading screen: the wordmark fills up as the files come in. It moves on the compositor, so it stays smooth while the scene is being built. */
import { feel, type Later } from './feel'

const root = document.documentElement
/** The page is shown without the 3D if that takes longer than this, in ms. It joins in when it is ready. */
const PATIENCE = 12000, QUIET = 7000
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** Where each letter of the wordmark is full, and the full stop, as shares of its width. */
const LETTERS = [0.21, 0.41, 0.66, 0.91, 0.985]
/** When a CSS curve has come a share of its way, both 0 to 1. */
function due(share: number, [x1, y1, x2, y2]: number[]) {
  const at = (u: number, a: number, b: number) => 3 * (1 - u) ** 2 * u * a + 3 * (1 - u) * u * u * b + u ** 3
  let lo = 0, hi = 1; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (at(m, y1, y2) < share) lo = m; else hi = m }
  return at(lo, x1, x2)
}

export function setupLoader() {
  const el = document.getElementById('loader')!, mask = el.querySelector<HTMLElement>('.loader-mask')!, inner = mask.firstElementChild as HTMLElement, reel = el.querySelector<HTMLElement>('.loader-reel')!
  let files: Record<string, [size: number, sent: number]> = {}
  try { files = JSON.parse(document.getElementById('load')?.textContent || '{}') } catch { /* no list, no steps in between */ }
  const total = Object.values(files).reduce((a, b) => a + b[1], 0) || 1, got: Record<string, number> = {}, began = performance.now()
  let heard = began, ended = false, goal = 0, begun: Promise<unknown> = Promise.resolve()
  /** Glides from wherever it is to a share of the whole. The browser runs this on its own, whatever the page is busy with. */
  const glide = (to: number, ms: number, curve = [0.3, 0, 0.2, 1]) => {
    if (to <= goal) return
    const easing = `cubic-bezier(${curve})`, from = Math.max(0, 1 + new DOMMatrix(getComputedStyle(mask).transform).m41 / (mask.offsetWidth || 1)), row: Later[] = []
    const add = (x: number, what: Later[1], pan: number, how: Later[4]) => { if (x > from && x <= to) row.push([due((x - from) / (to - from), curve) * ms, what, 1, pan, how]) }
    for (let i = 1; i <= 25; i++) add(i / 25, 'reel', 0, { big: i / 25 })
    LETTERS.forEach((x, n) => add(x, n < 4 ? 'fill' : 'full', x - 0.5, { n }))
    goal = to; el.setAttribute('aria-valuenow', String(Math.round(to * 100)))
    const set = (n: HTMLElement, v: string) => { const from = getComputedStyle(n).transform; for (const a of n.getAnimations()) a.cancel(); n.style.transform = v; n.animate([{ transform: from === 'none' ? 'translate3d(0,0,0)' : from }, { transform: v }], { duration: ms, easing }) }
    set(mask, `translate3d(${(to - 1) * 100}%,0,0)`); set(inner, `translate3d(${(1 - to) * 100}%,0,0)`); set(reel, `translate3d(0,${(-to * 100) / 1.01}%,0)`)
    // heard from the moment it is seen to move, which can be later when the page is busy
    begun = Promise.all(mask.getAnimations().map((a) => a.ready)).then(() => { if (root.classList.contains('covered')) feel.ahead(row) }).catch(() => {})
  }
  mask.style.transform = 'translate3d(-100%,0,0)'; inner.style.transform = 'translate3d(100%,0,0)'
  // files are the first half, building the scene the rest
  const step = () => { const s = (Object.values(got).reduce((a, b) => a + b, 0) / total) * 0.5; if (s - goal > 0.08 || s >= 0.5) glide(s, 700) }
  const lift = () => {
    if (!root.classList.contains('covered')) return
    if (goal < 1) feel.ahead([])
    feel.play('lift'); root.classList.add('lifting'); root.classList.remove('covered')
    setTimeout(() => { root.classList.remove('lifting'); el.remove() }, 1000)
  }
  const watch = setInterval(() => { const now = performance.now(); if (now - began > PATIENCE || now - heard > QUIET) { clearInterval(watch); lift() } }, 500)
  return {
    /** Fetches the 3D code and counts it as it comes in. The import then finds it in the cache. */
    fetchFirst: () => Promise.all(Object.entries(files).map(async ([url, [size, weight]]) => {
      try {
        const res = await fetch(url)
        if (!res.ok || !res.body) return
        const reader = res.body.getReader(); let n = 0
        for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; got[url] = Math.min(weight, (n / size) * weight); heard = performance.now(); step() }
        got[url] = weight; step()
      } catch { /* whoever needs the file asks for it again and deals with it */ }
    })),
    /** Rejects once nothing has arrived for this long, so a dead connection does not leave the page waiting for a scene. */
    stalled: (ms: number) => new Promise<never>((_, no) => { const t = setInterval(() => { if (ended) clearInterval(t); else if (performance.now() - heard > ms) { clearInterval(t); no(new Error('the 3D scene stopped loading')) } }, 1000) }),
    /** The glide has to be under way before the scene keeps the page busy. */
    async touch() { heard = performance.now(); glide(0.93, 2600, [0.2, 0.5, 0.4, 1]); await Promise.race([begun, wait(80)]) },
    async finish() { ended = true; clearInterval(watch); if (!root.classList.contains('covered')) return; glide(1, 480); await Promise.race([begun, wait(600)]); await wait(500) },
    end() { ended = true; clearInterval(watch); lift(); root.classList.remove('loading') },
  }
}
