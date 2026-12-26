/* The loading screen: the wordmark fills up as the files come in. It moves on the compositor, so it stays smooth while the scene is being built. */
const root = document.documentElement
/** The page is shown without the 3D if that takes longer than this, in ms. It joins in when it is ready. */
const PATIENCE = 12000, QUIET = 7000
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function setupLoader() {
  const el = document.getElementById('loader')!, mask = el.querySelector<HTMLElement>('.loader-mask')!, inner = mask.firstElementChild as HTMLElement, reel = el.querySelector<HTMLElement>('.loader-reel')!
  let files: Record<string, [size: number, sent: number]> = {}
  try { files = JSON.parse(document.getElementById('load')?.textContent || '{}') } catch { /* no list, no steps in between */ }
  const total = Object.values(files).reduce((a, b) => a + b[1], 0) || 1, got: Record<string, number> = {}, began = performance.now()
  let heard = began, ended = false, goal = 0
  /** Glides from wherever it is to a share of the whole. The browser runs this on its own, whatever the page is busy with. */
  const glide = (to: number, ms: number, easing = 'cubic-bezier(.3,0,.2,1)') => {
    if (to <= goal) return
    goal = to; el.setAttribute('aria-valuenow', String(Math.round(to * 100)))
    const set = (n: HTMLElement, v: string) => { const from = getComputedStyle(n).transform; for (const a of n.getAnimations()) a.cancel(); n.style.transform = v; n.animate([{ transform: from === 'none' ? 'translate3d(0,0,0)' : from }, { transform: v }], { duration: ms, easing }) }
    set(mask, `translate3d(${(to - 1) * 100}%,0,0)`); set(inner, `translate3d(${(1 - to) * 100}%,0,0)`); set(reel, `translate3d(0,${(-to * 100) / 1.01}%,0)`)
  }
  mask.style.transform = 'translate3d(-100%,0,0)'; inner.style.transform = 'translate3d(100%,0,0)'
  // files are the first half, building the scene the rest
  const step = () => { const s = (Object.values(got).reduce((a, b) => a + b, 0) / total) * 0.5; if (s - goal > 0.08 || s >= 0.5) glide(s, 700) }
  const lift = () => {
    if (!root.classList.contains('covered')) return
    root.classList.add('lifting'); root.classList.remove('covered')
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
    touch: () => { heard = performance.now(); glide(0.93, 2600, 'cubic-bezier(.2,.5,.4,1)') },
    async finish() { ended = true; clearInterval(watch); if (!root.classList.contains('covered')) return; glide(1, 480); await wait(500) },
    end() { ended = true; clearInterval(watch); lift(); root.classList.remove('loading') },
  }
}
