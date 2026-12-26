/* The loading screen: a hundred blocks, one for each percent. */
const root = document.documentElement
/** The page is shown without the 3D if that takes longer than this, in ms. It joins in when it is ready. */
const PATIENCE = 12000, QUIET = 7000
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

export function setupLoader() {
  const el = document.getElementById('loader')!, count = el.querySelector<HTMLElement>('.loader-count')!, cells = [...el.querySelectorAll<HTMLElement>('.loader-blocks i')]
  let files: Record<string, [size: number, sent: number]> = {}
  try { files = JSON.parse(document.getElementById('load')?.textContent || '{}') } catch { /* no list, no steps in between */ }
  const total = Object.values(files).reduce((a, b) => a + b[1], 0) || 1, got: Record<string, number> = {}, began = performance.now()
  let heard = began, ended = false, goal = 0, shown = 0, raf = 0
  // the lowest row first, each row in its own order
  const order = cells.map((c, i) => [c, 9 - Math.floor(i / 10), Math.random()] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((c) => c[0])
  const draw = () => {
    raf = 0
    if (shown >= goal) return
    shown = Math.min(goal, shown + Math.max(1, Math.ceil((goal - shown) * 0.14)))
    for (let i = 0; i < shown; i++) order[i]?.classList.add('on')
    el.setAttribute('aria-valuenow', String(shown)); count.textContent = String(shown)
    raf = requestAnimationFrame(draw)
  }
  const set = (share: number) => { goal = Math.max(goal, Math.round(share * 100)); raf ||= requestAnimationFrame(draw) }
  // the last tenth is for building the scene once the files are here
  const step = () => set((Object.values(got).reduce((a, b) => a + b, 0) / total) * 0.9)
  const lift = () => {
    if (!root.classList.contains('covered')) return
    root.classList.add('lifting'); root.classList.remove('covered')
    setTimeout(() => { root.classList.remove('lifting'); el.remove() }, 700)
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
    touch: () => { heard = performance.now(); set(0.94) },
    async finish() { ended = true; clearInterval(watch); if (!root.classList.contains('covered')) return; set(1); await wait(520) },
    end() { ended = true; clearInterval(watch); lift(); root.classList.remove('loading') },
  }
}
