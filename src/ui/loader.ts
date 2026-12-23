/* The wordmark is put together from toy bricks while the 3D world loads. Every brick stands for bytes that have arrived. */
import { GLYPHS } from '../world/glyphs'
import { glyphPath, LINE } from '../../site/render'

const COATS = [['#f2ae3d', '#c47f17'], ['#27b0d3', '#15809c'], ['#f2ede7', '#c9b9a6'], ['#a7c957', '#7a9a2f']]
/** Where each row of a letter is cut, from the bottom up, as a share of its width. */
const CUTS: Record<string, (number | null)[]> = { B: [0.46, null, 0.56], L: [0.52, null, null], O: [0.55, null, 0.45], K: [0.44, null, 0.52], '.': [] }
const SEAM = 0.007, LIP = 0.04, FALL = 460
const root = document.documentElement

/** The bricks of a wordmark, bottom row first, laid over a box with the same shape as the flat one. */
function bricks(cls: string, rows: string[]) {
  const made: { at: number; html: string }[] = [], H = 1.0657 + (rows.length - 1) * LINE
  let W = 0
  rows.forEach((row) => { let x = 0; for (const ch of row) x += GLYPHS[ch as 'B'].w; W = Math.max(W, x) })
  let n = 0
  rows.forEach((row, r) => {
    let x = 0
    const up = (rows.length - 1 - r) * 10
    for (const [l, ch] of [...row].entries()) {
      const g = GLYPHS[ch as 'B'], d = glyphPath(ch, x, r, true), [bx0, by0, bx1, by1] = g.b, top = 1.0343 - by1 + by0 + r * LINE, h = by1 - by0
      const cuts = CUTS[ch], tiers = cuts.length || 1
      for (let t = 0; t < tiers; t++) {
        const cut = cuts[t], xs = cut ? [0, cut, 1] : [0, 1], y0 = top + h * (1 - (t + 1) / tiers) + (t < tiers - 1 ? SEAM : -LIP), y1 = top + h * (1 - t / tiers)
        for (let i = 0; i < xs.length - 1; i++) {
          const a = x + bx0 + (bx1 - bx0) * xs[i] + (i ? SEAM : 0), w = x + bx0 + (bx1 - bx0) * xs[i + 1] - a, bh = y1 - y0
          const [face, side] = ch === '.' ? COATS[2] : COATS[(t * 2 + i + l) % 4]
          n++
          const f = (v: number) => v.toFixed(4), pc = (v: number, of: number) => ((v / of) * 100).toFixed(3) + '%'
          made.push({
            // the dot is the marble, so it always comes last
            at: ch === '.' ? 99 : up + t,
            html: `<svg viewBox="${f(a)} ${f(y0)} ${f(w)} ${f(bh)}" style="left:${pc(a, W)};top:${pc(y0, H)};width:${pc(w, W)};height:${pc(bh, H)};--r:${((n * 37) % 23) - 11}deg"><path fill="${side}" d="${d}"/><svg x="${f(a)}" y="${f(y0)}" width="${f(w)}" height="${f(bh - LIP)}" viewBox="${f(a)} ${f(y0)} ${f(w)} ${f(bh - LIP)}"><path fill="${face}" transform="translate(0 -${LIP})" d="${d}"/></svg></svg>`,
          })
        }
      }
      x += g.w
    }
  })
  const el = document.createElement('div')
  el.className = 'bricks ' + cls
  el.style.aspectRatio = `${W} / ${H}`
  el.innerHTML = made.sort((p, q) => p.at - q.at).map((m) => m.html).join('')
  return el
}

/** Drops bricks into a mark. Falling is left to CSS so that it stays smooth while the models are unpacked. */
class Mark {
  private all: HTMLElement[][]
  private from = 0
  private next = 0
  /** For every brick on its way: when it was asked for, and when it starts to fall. */
  private plan: [asked: number, start: number][] = []
  constructor(readonly els: HTMLElement[]) { this.all = els.map((e) => [...e.children] as HTMLElement[]) }
  get count() { return this.all[0].length }
  get dropped() { return this.from }
  /** Fills up to a share of the bricks. Returns when the last one has landed, in ms from now. */
  fill(share: number, gap: number) {
    const now = performance.now(), n = Math.round(share * this.count)
    this.next = Math.max(this.next, now)
    for (; this.from < n; this.from++) {
      for (const list of this.all) { const s = list[this.from]; s.style.animationDelay = `${Math.round(this.next - now)}ms`; s.classList.add('in') }
      this.plan[this.from] = [now, this.next]
      this.next += gap
    }
    return Math.max(0, this.next - gap + FALL - now)
  }
  /** Drops all that is left at once. Bricks still waiting for their turn stop waiting. */
  hurry(gap: number) {
    const now = performance.now()
    let at = now, n = 0
    this.plan.forEach((p, i) => {
      if (p[1] <= now) return
      at = now + gap * n++; p[1] = at
      for (const list of this.all) list[i].style.animationDelay = `${Math.round(at - p[0])}ms`
    })
    this.next = at + (n ? gap : 0)
    return this.fill(1, gap)
  }
  clear() { for (const s of this.all.flat()) s.classList.remove('in'); this.from = 0; this.next = 0; this.plan = [] }
}

export function setupLoader() {
  const flat = document.getElementById('flat')!, line = bricks('flat-line', ['BLOK.']), stack = bricks('flat-stack', ['BL', 'OK.'])
  // the small mark stands where the scene of a stop will be
  const small = bricks('', ['BL', 'OK.']), holder = document.createElement('div')
  holder.className = 'wait'; holder.setAttribute('aria-hidden', 'true'); holder.append(small)
  flat.append(line, stack); document.body.append(holder)
  const big = new Mark([line, stack]), little = new Mark([small])
  let ended = false

  /* the first load */
  let files: Record<string, [size: number, sent: number]> = {}
  try { files = JSON.parse(document.getElementById('load')?.textContent || '{}') } catch { /* no list, no steps in between */ }
  const total = Object.values(files).reduce((a, b) => a + b[1], 0) || 1, got: Record<string, number> = {}
  let heard = performance.now()
  const began = heard
  let later = 0
  const step = () => {
    if (ended) return
    // files from the cache are all here at once. Then bricks only start if building the scene takes long
    const share = Object.values(got).reduce((a, b) => a + b, 0) / total, from = share > 0.99 && !big.dropped ? 900 : 300, early = began + from - performance.now()
    clearTimeout(later)
    if (early > 0) { later = window.setTimeout(step, early); return }
    // the last two bricks wait until the scene itself is standing
    big.fill(share * 0.9, 60); little.fill(share * 0.9, 60)
  }
  /** Fetches what the opening scene needs and counts it as it comes in. The code that uses it then finds it in the cache. */
  const fetchFirst = () => Promise.all(Object.entries(files).map(async ([url, [size, weight]]) => {
    try {
      const res = await fetch(url)
      if (!res.ok || !res.body) return
      const reader = res.body.getReader(); let n = 0
      for (;;) { const { done, value } = await reader.read(); if (done) break; n += value.length; got[url] = Math.min(weight, (n / size) * weight); heard = performance.now(); step() }
      got[url] = weight; step()
    } catch { /* whoever needs the file asks for it again and deals with it */ }
  }))

  /* a stop whose models are still on their way */
  const flow = new Map<string, number>()
  let waiting = false, timer = 0
  return {
    fetchFirst,
    /** Rejects once nothing has arrived for this long, so a dead connection still ends in a readable page. */
    stalled: (ms: number) => new Promise<never>((_, no) => { const t = setInterval(() => { if (ended) clearInterval(t); else if (performance.now() - heard > ms) { clearInterval(t); no(new Error('the 3D scene stopped loading')) } }, 1000) }),
    touch: () => { heard = performance.now() },
    /** The scene is ready. A load too quick to have shown any bricks does not start now. */
    async finish() {
      ended = true
      if (big.dropped) { little.hurry(14); await new Promise((r) => setTimeout(r, big.hurry(14))) }
    },
    end() { ended = true; root.classList.remove('loading', 'away'); setTimeout(() => { line.remove(); stack.remove(); little.clear() }, 1000) },
    away: (on: boolean) => root.classList.toggle('away', on),
    wait(on: boolean) {
      if (on === waiting) return
      waiting = on; clearTimeout(timer)
      if (on) { flow.clear(); timer = window.setTimeout(() => { little.clear(); root.classList.add('waiting') }, 260) } else root.classList.remove('waiting')
    },
    model(name: string, share: number) {
      if (!waiting) return
      flow.set(name, share)
      if (root.classList.contains('waiting')) little.fill(([...flow.values()].reduce((a, b) => a + b, 0) / flow.size) * 0.9, 45)
    },
  }
}
