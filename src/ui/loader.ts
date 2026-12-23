/* The loading screen: the wordmark fills as the 3D world arrives, then grows into the one on the page. */
const root = document.documentElement
/** The page is shown without the 3D world if that takes longer than this, in ms. The world joins in when it is ready. */
const PATIENCE = 12000, QUIET = 7000
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function setupLoader() {
  const el = document.getElementById('loader')!, count = el.querySelector<HTMLElement>('.loader-count')!
  let files: Record<string, [size: number, sent: number]> = {}
  try { files = JSON.parse(document.getElementById('load')?.textContent || '{}') } catch { /* no list, no steps in between */ }
  const total = Object.values(files).reduce((a, b) => a + b[1], 0) || 1, got: Record<string, number> = {}, began = performance.now()
  let heard = began, ended = false, shown = 0
  root.classList.add('booted')

  const set = (share: number) => {
    const n = Math.round(share * 100)
    if (n <= shown) return
    shown = n
    el.style.setProperty('--left', `${100 - n}%`); el.setAttribute('aria-valuenow', String(n)); count.textContent = String(n)
  }
  // the last tenth is for building the scene once the files are here
  const step = () => set((Object.values(got).reduce((a, b) => a + b, 0) / total) * 0.9)
  /** Takes the screen away without the 3D world. */
  const lift = () => {
    if (!root.classList.contains('covered')) return
    root.classList.add('lifting'); root.classList.remove('covered')
    setTimeout(() => { root.classList.remove('lifting'); el.remove() }, 450)
  }
  const watch = setInterval(() => { const now = performance.now(); if (now - began > PATIENCE || now - heard > QUIET) { clearInterval(watch); lift() } }, 500)

  return {
    /** Fetches what the opening scene needs and counts it as it comes in. The code that uses it then finds it in the cache. */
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
    touch: () => { heard = performance.now() },
    /** The scene is ready: the wordmark moves to its place on the page. */
    async finish() {
      ended = true; clearInterval(watch)
      if (!root.classList.contains('covered')) return
      set(1)
      const seen = (q: string) => [...document.querySelectorAll<SVGElement>(q)].find((s) => s.getBoundingClientRect().width)!
      const from = seen('.loader-word .loader-dim').getBoundingClientRect(), to = seen('#flat > svg').getBoundingClientRect()
      if (scrollY > innerHeight * 0.4) return lift()
      const word = el.querySelector<HTMLElement>('.loader-word')!
      word.style.transform = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width})`
      root.classList.add('lifting')
      await wait(720)
    },
    end() { ended = true; clearInterval(watch); if (root.classList.contains('lifting') && root.classList.contains('covered')) { root.classList.remove('covered', 'lifting'); el.remove(); getComputedStyle(document.getElementById('flat')!).visibility } else lift(); root.classList.remove('loading') },
  }
}
