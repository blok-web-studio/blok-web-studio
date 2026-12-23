import type Lenis from 'lenis'
import { CONTENT } from '../site/render'
import { WORK_URLS, type WorkId } from '../site/config'
import { setupBrief } from './ui/brief'
import { setupBuilder } from './ui/build'
import { setupFaq } from './ui/faq'
import { setupLoader } from './ui/loader'
import { setupOffers } from './ui/offers'
import { sideScroll } from './ui/swipe'
import type { StopRange, World } from './world/world'

const root = document.documentElement
const content = CONTENT[document.body.dataset.lang ?? 'en']
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const stops = [...document.querySelectorAll<HTMLElement>('[data-stop]')]
const params = new URLSearchParams(location.search)

let world: World | null = null
let lenis: Lenis | null = null
let ranges: StopRange[] = []
const loader = root.classList.contains('covered') ? setupLoader() : null

const build = setupBuilder(content, (parts) => world?.setParts(parts))
let answers = 0, sent = false
const brief = setupBrief(content, (n) => { answers = n; world?.answered(n) }, (done, scroll) => { sent = done; world?.finish(done); if (scroll) { const y = document.getElementById('brief')!.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y); else scrollTo({ top: y, behavior: 'smooth' }) } })
setupOffers(content, () => { build.price(); measure() })
document.querySelector('#use-layout')?.addEventListener('click', () => brief.prefill(build.tier(), build.names()))

/* ---------- where each stop starts and ends ---------- */
let vh = innerHeight
/** The questions are no part of the 3D page. The header takes their colours while it is over them. */
const faq = document.getElementById('faq')!
const questions = setupFaq(() => measure())
let faqTop = 0, faqEnd = 0, overFaq = false, lastStop = 'hero'
function measure() {
  vh = document.getElementById('world')!.clientHeight || innerHeight
  ranges = stops.map((el) => {
    const top = el.getBoundingClientRect().top + scrollY
    return { id: el.dataset.stop!, a: top, b: Math.max(top + 1, top + el.offsetHeight - vh) }
  })
  faqTop = faq.getBoundingClientRect().top + scrollY; faqEnd = faqTop + faq.offsetHeight
  world?.measure(ranges)
  onScroll()
}

const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const shown = new Map<HTMLElement, number>()
function onScroll() {
  const y = scrollY
  const over = y + 36 >= faqTop && y + 36 < faqEnd
  if (over !== overFaq) { overFaq = over; setHeader(lastStop) }
  world?.cover(y >= faqTop && y + vh <= faqEnd)
  world?.scroll(y)
  if (root.classList.contains('loading')) {
    const at = [...ranges].reverse().find((r) => y >= r.a - vh * 0.4)
    if (at) setHeader(at.id)
  }
  if (!root.classList.contains('has-world')) return
  // text leaves before the world changes colour, and the next text arrives after it
  // stops taller than the screen scroll under the header, so it takes the stop's colour there
  const cur = ranges.findIndex((r, i) => y >= r.a - 4 && (y < r.b + vh * 0.5 || i === ranges.length - 1))
  root.classList.toggle('head-solid', overFaq || cur >= 0 && y > ranges[cur].a + 12 && getComputedStyle(stops[cur].firstElementChild!).position === 'relative')
  ranges.forEach((r, i) => {
    let v = 1
    if (y > r.b && i < ranges.length - 1) v = 1 - smooth((y - r.b) / vh, 0.06, 0.4)
    else if (y < r.a) v = 1 - smooth((r.a - y) / vh, 0.1, 0.42)
    v = Math.round(v * 100) / 100
    const el = stops[i]
    if (shown.get(el) !== v) { shown.set(el, v); el.style.setProperty('--show', String(v)) }
  })
}

/* ---------- header follows the stop ---------- */
const DARK = new Set(['hero', 'brief', 'clients', 'craft', 'w-dewen', 'w-glyphix'])
const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav a[href^="#"]')]
const groupOf = (id: string) => (id.startsWith('s-') ? 'services' : id.startsWith('w-') || id === 'demos' || id === 'clients' ? 'work' : id === 'care' ? 'build' : id)
const steps: Record<string, HTMLElement[]> = {}
for (const s of stops) { const l = [...s.querySelectorAll<HTMLElement>('[data-step]')]; if (l.length) { steps[s.dataset.stop!] = l; l[0].classList.add('on') } }
function setHeader(id: string) {
  lastStop = id
  if (overFaq) id = 'faq'
  root.style.setProperty('--head', DARK.has(id) ? 'var(--ivory)' : 'var(--ink)')
  root.style.setProperty('--head-on', DARK.has(id) ? 'var(--ink)' : 'var(--ivory)')
  root.style.setProperty('--head-bg', id === 'brief' ? '#c8202f' : id === 'build' ? '#27b0d3' : id === 'faq' ? 'var(--ivory)' : 'transparent')
  root.classList.toggle('past-hero', id !== 'hero')
  for (const a of links) { if (a.hash === '#' + groupOf(id)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current') }
}
function onStop(id: string, p: number) {
  const i = stops.findIndex((s) => s.dataset.stop === id)
  setHeader(p > 1.5 && stops[i + 1] ? stops[i + 1].dataset.stop! : id)
  // one step at a time, the one the scene is showing. The page turns its blocks over a little before a quarter is up
  const list = steps[id]
  if (list) { const at = Math.min(list.length - 1, Math.max(0, Math.floor(p * list.length + (id === 'craft' ? 0.25 : -0.04)))); list.forEach((s, k) => { s.classList.toggle('on', k === at); s.classList.toggle('past', k < at); s.querySelector('button')?.setAttribute('aria-current', k === at ? 'step' : 'false') }) }
}

/* ---------- menu ---------- */
const menu = document.querySelector<HTMLButtonElement>('.menu-btn')!
function openMenu(open: boolean) {
  root.classList.toggle('menu-open', open)
  menu.setAttribute('aria-expanded', String(open))
  menu.textContent = open ? menu.dataset.close! : menu.dataset.open!
  if (open) lenis?.stop(); else lenis?.start()
}
menu.addEventListener('click', () => openMenu(menu.getAttribute('aria-expanded') !== 'true'))
addEventListener('keydown', (e) => { if (e.key === 'Escape' && root.classList.contains('menu-open')) { openMenu(false); menu.focus() } })

/* A link to another part of the page does not scroll there. The scene comes apart and the next one is built in its place. */
let going = false
document.addEventListener('click', async (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
  const el = a && document.getElementById(a.hash.slice(1))
  if (!a || !el) return
  e.preventDefault()
  openMenu(false)
  if (going) return
  history.replaceState(null, '', a.hash)
  const target = (el.dataset.stop ? el : el.querySelector<HTMLElement>('[data-stop]')) ?? el, id = target.dataset.stop
  const place = () => Math.ceil(target.getBoundingClientRect().top + scrollY)
  if (world && id && id !== world.here()) {
    going = true
    lenis?.stop(); root.classList.add('jumping')
    await world.travel(id, () => {
      // from here the page is where the link leads. The words come in once most of the scene stands
      if (lenis) lenis.scrollTo(place(), { immediate: true, force: true }); else scrollTo(0, place())
      onScroll()
      setTimeout(() => { root.classList.add('landing'); root.classList.remove('jumping') }, 380)
    })
    lenis?.start(); going = false; root.classList.remove('landing')
  } else if (lenis) lenis.scrollTo(place(), { duration: 0.8 })
  else scrollTo({ top: place(), behavior: reduced ? 'auto' : 'smooth' })
  const h = target.querySelector<HTMLElement>('h1, h2, h3')
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none' }
})

/* ---------- sideways ---------- */
const glide = (y: number) => { if (lenis) lenis.scrollTo(y, { duration: 0.9 }); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }) }
const toStep = (id: string, k: number) => { const r = ranges.find((v) => v.id === id)!; glide(r.a + ((r.b - r.a) * (k + 0.5)) / steps[id].length) }
sideScroll(() => (going ? 'toy' : world?.finger() ?? ''))

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-shot]')) b.addEventListener('click', () => world?.shot(b.dataset.work!, Number(b.dataset.shot)))

/* ---------- start ---------- */
/** For public/visits.js, which counts how loading went. */
const report = (outcome: 'shown' | 'no_webgl' | 'load_error' | 'reduced_motion') => performance.mark('scene:' + outcome)
function withoutWorld(able: boolean) {
  loader?.end(); root.classList.remove('loading')
  root.classList.add('no-world')
  // reduced motion is a choice, so only a browser that cannot draw gets an explanation
  if (!able && !reduced && !params.has('flat')) document.querySelector<HTMLElement>('.no-webgl')!.hidden = false
  for (const img of document.querySelectorAll<HTMLImageElement>('.still')) { img.loading = 'lazy'; img.src = img.dataset.src! }
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setHeader((e.target as HTMLElement).dataset.stop!) }, { rootMargin: '-40px 0px -90% 0px' })
  stops.forEach((s) => io.observe(s))
}
function canDraw() {
  if (reduced || params.has('flat')) return false
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

async function start() {
  const load = loader ?? setupLoader()
  measure()
  await document.fonts.ready
  // let the page paint before the 3D code arrives
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)))
  const [made, LenisClass] = await Promise.race([load.stalled(45000), (async () => {
    await load.fetchFirst()
    const [{ createWorld }, lenis] = await Promise.all([import('./world/world'), import('lenis')])
    load.touch()
    return [await createWorld(document.getElementById('world')!, document.getElementById('flat')!, content.lang), lenis.default] as const
  })()])
  await load.finish()
  world = made
  world.setParts(build.parts())
  brief.stepped(); world.answered(answers); if (sent) world.finish(true)
  world.onOrder((p) => build.setOrder(p))
  world.onStop(onStop)
  world.slot(brief.slot)
  world.onOpen((id) => window.open(WORK_URLS[id as WorkId], '_blank', 'noopener'))
  load.end()
  root.classList.add('has-world')
  report('shown')
  if (matchMedia('(hover: hover)').matches) {
    lenis = new LenisClass({ lerp: 0.1, autoRaf: true })
  }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  measure()
  // with the scene there, the name of a step goes to it
  for (const id in steps) steps[id].forEach((s, k) => { const h = s.querySelector('h3')!, b = document.createElement('button'); b.type = 'button'; b.append(...h.childNodes); b.addEventListener('click', () => toStep(id, k)); h.append(b) })
  world.start()
  // measured once a change of height has settled: every measurement sizes the scene again
  let settle = 0
  new ResizeObserver(() => { clearTimeout(settle); settle = window.setTimeout(measure, 90) }).observe(document.getElementById('main')!)
  questions.toy()
}

addEventListener('scroll', onScroll, { passive: true })
addEventListener('resize', measure)
if (canDraw()) start().catch((e) => { console.error(e); root.classList.remove('has-world'); world = null; report('load_error'); withoutWorld(true) })
else { if (!params.has('flat')) report(reduced ? 'reduced_motion' : 'no_webgl'); withoutWorld(false) }
if (import.meta.env.DEV) (window as unknown as { __w: () => World | null }).__w = () => world
// shows the offline page when there is no connection
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
