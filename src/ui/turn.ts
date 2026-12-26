/* From one page of the site to another without leaving the document. Anything unusual falls back to an ordinary page load. */
import { next, raw } from './era'

interface Ways { /** Ends the scenes of the page that goes. */ close: () => void; /** Starts everything the new page needs. */ start: () => void }
let ways: Ways, busy = false
/** When the page that is showing began, for the time its scene took. */
export let began = 0
const ENTRY = () => [...document.querySelectorAll<HTMLScriptElement>('script[type=module][src]')].map((s) => new URL(s.src).pathname).find((p) => /main/.test(p))
const HEAD = 'title, meta, link:not([rel=stylesheet], [rel=modulepreload], [rel=preload], [rel=prefetch]), script[type="application/ld+json"]'
const ready = new Map<string, Promise<string>>()
const read = async (path: string) => { const r = await fetch(path, { headers: { accept: 'text/html' }, signal: AbortSignal.timeout(9000) }); if (!r.ok || r.redirected || !/html/.test(r.headers.get('content-type') ?? '')) throw new Error('not a page of the site'); return r.text() }
/** Fetches a page someone is about to open. */
export function ahead(path: string) { if (!ready.has(path)) { const p = read(path); p.catch(() => ready.delete(path)); ready.set(path, p) } return ready.get(path)! }

/** Swaps the page. `cover` stays over it, and `wait` is how long the cover needs to close. */
export async function turn(href: string, cover: HTMLElement | null, wait: Promise<unknown>, back = false) {
  if (busy) return
  busy = true
  const to = new URL(href, location.href)
  try {
    const [text] = await Promise.all([ahead(to.pathname), wait]), doc = new DOMParser().parseFromString(text, 'text/html'), entry = ENTRY()
    const same = [...doc.querySelectorAll<HTMLScriptElement>('script[type=module][src]')].some((s) => new URL(s.getAttribute('src')!, location.href).pathname === entry)
    if (!doc.getElementById('main') || !entry || !same) throw new Error('another version of the site')
    // the visit counter closes its books as if the page had been left
    const from = location.href; if (!back) history.replaceState({ ...history.state, y: scrollY }, ''); dispatchEvent(new Event('pagehide'))
    ways.close(); next(); ready.clear()
    if (!back) history.pushState({}, '', to)
    const root = document.documentElement, mood = root.classList.contains('aurora'), now = doc.documentElement
    root.lang = now.lang; root.dataset.own = now.classList.contains('dark') ? '1' : ''; root.setAttribute('style', now.getAttribute('style') ?? ''); root.className = [...now.classList].filter((c) => !['no-js', 'no-world'].includes(c)).concat('visited', 'arriving', ...(mood ? ['aurora', 'dark'] : [])).join(' ')
    document.head.querySelectorAll(HEAD).forEach((n) => n.remove()); document.head.append(...[...doc.head.querySelectorAll(HEAD)].map((n) => document.importNode(n, true)))
    document.body.className = doc.body.className; document.body.dataset.lang = doc.body.dataset.lang; doc.body.querySelectorAll('script:not([type="application/json"]), #loader').forEach((n) => n.remove())
    document.body.replaceChildren(...[...doc.body.childNodes].map((n) => document.importNode(n, true)), ...(cover ? [cover] : []))
    scrollTo({ top: back ? (history.state?.y ?? 0) : 0, behavior: 'instant' }); began = performance.now(); performance.clearMarks()
    Object.defineProperty(document, 'referrer', { value: from, configurable: true })
    ways.start(); const s = document.createElement('script'); s.src = '/visits.js'; document.head.append(s); raw.timeout(() => s.remove(), 4000)
    busy = false
  } catch (e) { console.warn(e); if (back) location.reload(); else location.href = to.href }
}
export function setupTurns(w: Ways) {
  ways = w; history.scrollRestoration = 'manual'
  if (typeof history.state?.y === 'number' && !location.hash) scrollTo({ top: history.state.y, behavior: 'instant' })
  let path = location.pathname
  raw.on(window, 'pagehide', () => { history.replaceState({ ...history.state, y: scrollY }, '') })
  raw.on(window, 'popstate', () => { if (location.pathname !== path) { path = location.pathname; void turn(location.href, null, Promise.resolve(), true) } })
  raw.on(document, 'turned', () => { path = location.pathname })
}
