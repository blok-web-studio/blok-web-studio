import type Lenis from 'lenis'
import { CONTENT } from '../site/render'
import { WORK_URLS, type WorkId } from '../site/config'
import { setupBrief } from './ui/brief'
import { setupBuilder } from './ui/build'
import type { StopRange, World } from './world/world'

const root = document.documentElement
const content = CONTENT[document.body.dataset.lang ?? 'en']
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const stops = [...document.querySelectorAll<HTMLElement>('[data-stop]')]
const params = new URLSearchParams(location.search)

let world: World | null = null
let lenis: Lenis | null = null
let ranges: StopRange[] = []

const build = setupBuilder(content, (parts) => world?.setParts(parts))
const brief = setupBrief(content, (done) => { world?.finish(done); if (done) { const y = document.getElementById('brief')!.getBoundingClientRect().top + scrollY; if (lenis) lenis.scrollTo(y); else scrollTo({ top: y, behavior: 'smooth' }) } })
document.querySelector('#use-layout')?.addEventListener('click', () => brief.prefill(build.tier(), build.names()))

/* ---------- where each stop starts and ends ---------- */
let vh = innerHeight
function measure() {
  vh = document.getElementById('world')!.clientHeight || innerHeight
  ranges = stops.map((el) => {
    const top = el.getBoundingClientRect().top + scrollY
    return { id: el.dataset.stop!, a: top, b: Math.max(top + 1, top + el.offsetHeight - vh) }
  })
  world?.measure(ranges)
  onScroll()
}

const smooth = (x: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
const shown = new Map<HTMLElement, number>()
function onScroll() {
  const y = scrollY
  world?.scroll(y)
  if (!root.classList.contains('has-world')) return
  // text leaves before the world changes colour, and the next text arrives after it
  // stops taller than the screen scroll under the header, so it takes the stop's colour there
  const cur = ranges.findIndex((r, i) => y >= r.a - 4 && (y < r.b + vh * 0.5 || i === ranges.length - 1))
  root.classList.toggle('head-solid', cur >= 0 && y > ranges[cur].a + 12 && getComputedStyle(stops[cur].firstElementChild!).position === 'relative')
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
const DARK = new Set(['hero', 'brief', 'w-dewen', 'w-glyphix'])
const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav a[href^="#"]')]
const groupOf = (id: string) => (id.startsWith('s-') ? 'services' : id.startsWith('w-') ? 'work' : id === 'care' ? 'build' : id)
const steps = [...document.querySelectorAll<HTMLElement>('[data-step]')]
function setHeader(id: string) {
  root.style.setProperty('--head', DARK.has(id) ? 'var(--ivory)' : 'var(--ink)')
  root.style.setProperty('--head-bg', id === 'brief' ? '#c8202f' : id === 'build' ? '#27b0d3' : 'transparent')
  root.classList.toggle('past-hero', id !== 'hero')
  for (const a of links) { if (a.hash === '#' + groupOf(id)) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current') }
}
function onStop(id: string, p: number) {
  const i = stops.findIndex((s) => s.dataset.stop === id)
  setHeader(p > 1.5 && stops[i + 1] ? stops[i + 1].dataset.stop! : id)
  if (id === 'process') steps.forEach((s, k) => s.classList.toggle('on', k === 0 || p * 4 > k + 0.04))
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

document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]')
  const el = a && document.getElementById(a.hash.slice(1))
  if (!a || !el) return
  e.preventDefault()
  openMenu(false)
  history.replaceState(null, '', a.hash)
  const y = el.getBoundingClientRect().top + scrollY + 1
  const far = Math.abs(y - scrollY) / vh
  if (lenis) lenis.scrollTo(y, { duration: Math.min(3.2, 0.9 + far * 0.16), easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) })
  else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' })
  const h = el.querySelector<HTMLElement>('h1, h2')
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none' }
})

for (const b of document.querySelectorAll<HTMLButtonElement>('[data-shot]')) b.addEventListener('click', () => world?.shot(b.dataset.work!, Number(b.dataset.shot)))

/* ---------- start ---------- */
function withoutWorld() {
  root.classList.add('no-world')
  for (const img of document.querySelectorAll<HTMLImageElement>('.still')) { img.loading = 'lazy'; img.src = img.dataset.src! }
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) setHeader((e.target as HTMLElement).dataset.stop!) }, { rootMargin: '-40px 0px -90% 0px' })
  stops.forEach((s) => io.observe(s))
}
function canDraw() {
  if (reduced || params.has('flat')) return false
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

async function start() {
  await document.fonts.ready
  // let the page paint before the 3D code arrives
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)))
  const [{ createWorld }, { default: LenisClass }] = await Promise.all([import('./world/world'), import('lenis')])
  world = createWorld(document.getElementById('world')!, document.getElementById('flat')!, reduced)
  world.setParts(build.parts())
  world.onOrder((p) => build.setOrder(p))
  world.onStop(onStop)
  world.onOpen((id) => window.open(WORK_URLS[id as WorkId], '_blank', 'noopener'))
  root.classList.add('has-world')
  if (matchMedia('(hover: hover)').matches) {
    lenis = new LenisClass({ lerp: 0.1, autoRaf: true })
  }
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  measure()
  world.start()
  new ResizeObserver(() => measure()).observe(document.getElementById('main')!)
}

addEventListener('scroll', onScroll, { passive: true })
addEventListener('resize', measure)
if (canDraw()) start().catch((e) => { console.error(e); root.classList.remove('has-world'); withoutWorld() })
else withoutWorld()
if (import.meta.env.DEV) (window as unknown as { __w: () => World | null }).__w = () => world
