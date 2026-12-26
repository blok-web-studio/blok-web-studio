/*
 * Every page of the site runs this. Each part looks for its own piece of the page and leaves the others alone.
 * `boot` starts one page. The next page is brought into the same document and booted again, see ui/turn.ts and ui/era.ts.
 */
import { raw } from './ui/era'
import '@fontsource-variable/host-grotesk'
import './styles.css'
import type Lenis from 'lenis'
import type { Tier } from '../site/config'
import { en } from '../site/content/en'
import { tr } from '../site/content/tr'
import { setupBrief } from './ui/brief'
import { setupBuilder } from './ui/build'
import { canDraw, flat, follow, reduced, showStills } from './ui/draw'
import { setupFaq } from './ui/faq'
import { arrive, setupMenu, setupPassage } from './ui/frame'
import { flip, setupTicks } from './ui/flip'
import { setupLoader } from './ui/loader'
import { setupMotion } from './ui/motion'
import { setupCursor } from './ui/cursor'
import { refresh, setupSound } from './ui/sound'
import { setupStretch } from './ui/stretch'
import { setupLean } from './ui/lean'
import { hang, setupMood } from './ui/mood'
import { began, setupTurns } from './ui/turn'
import { feel } from './ui/feel'
import { setupOffers } from './ui/offers'
import { setupType } from './ui/type'
import { ROUTES } from '../site/routes'
import type { Stage } from './stage'

const root = document.documentElement
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)
let stage: Stage | null = null, lenis: Lenis | null = null, pages = 0

function boot() {
  const content = document.body.dataset.lang === 'tr' ? tr : en
  stage = null; lenis = null; feel.pull = 0
  const loader = $('#loader') && root.classList.contains('covered') ? setupLoader() : null
  if (!loader) $('#loader')?.remove()

  /** The name of a page of this site, shown on the way there. */
  setupPassage((path) => {
    for (const [lang, r] of Object.entries(ROUTES)) for (const [k, p] of Object.entries(r)) if (p === path) { const c = lang === 'tr' ? tr : en; return k === 'home' ? 'BLOK.' : c.nav[k as keyof typeof c.nav] }
    return content.work.find((x) => path === `/work/${x.id}/`)?.name ?? ''
  })
  const menu = setupMenu()
  const goTo = (y: number, quick = false) => { if (lenis) lenis.scrollTo(y, { duration: quick ? 0.8 : 1.5 }); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }) }
  const topOf = (el: Element) => Math.ceil(el.getBoundingClientRect().top + scrollY)

  /* ---------- the layout, taken from its own page to the brief ---------- */
  const LAYOUT = 'blok-layout', skeleton = $('[data-own]')
  const build = $('#build') ? setupBuilder(content, (parts) => stage?.tell(skeleton, 'parts', parts)) : null
  $('#use-layout')?.addEventListener('click', () => { try { sessionStorage.setItem(LAYOUT, JSON.stringify([build!.tier(), build!.names()])) } catch { /* no storage: the brief starts empty */ } })
  const wordBox = $('.brief-dot'); let answered = 0
  const brief = $('#brief-form') ? setupBrief(content, (n) => { answered = n; stage?.tell(wordBox, 'step', n) }, (done, scroll) => { stage?.tell(wordBox, 'finish', done); sent = done; if (scroll) goTo(0, true) }) : null
  let sent = !!brief && !$('.done')!.hidden
  if (brief) try { const kept = sessionStorage.getItem(LAYOUT); if (kept) { sessionStorage.removeItem(LAYOUT); const [tier, names] = JSON.parse(kept) as [Tier, string[]]; brief.prefill(tier, names) } } catch { /* same */ }
  if ($('.offer-bar')) setupOffers(content, () => { build?.price(); stage?.measure() })
  if ($('#faq')) setupFaq(() => stage?.measure())

  /* ---------- links inside the page ---------- */
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href*="#"]'), el = a && a.pathname === location.pathname && document.getElementById(a.hash.slice(1))
    if (!a || !el) return
    e.preventDefault(); menu.close()
    history.replaceState(null, '', a.hash); goTo(topOf(el))
    const h = el.querySelector<HTMLElement>('h1, h2, h3') ?? el
    h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none'
  })

  /* ---------- sections with steps ---------- */
  const pins = [...document.querySelectorAll<HTMLElement>('[data-pin]')].map((el) => ({ el, steps: [...el.querySelectorAll<HTMLElement>('[data-step]')], at: -1 }))
  type Pin = (typeof pins)[number]
  const stepTop = (p: Pin, k: number) => topOf(p.el) + ((p.el.offsetHeight - innerHeight) * (k + 0.5)) / p.steps.length
  function readPins() {
    for (const p of pins) {
      const r = p.el.getBoundingClientRect(), at = Math.min(p.steps.length - 1, Math.max(0, Math.floor((-r.top / Math.max(1, r.height - innerHeight)) * p.steps.length)))
      if (at === p.at) continue
      p.at = at; p.el.style.setProperty('--at', String(at))
      p.steps.forEach((s, k) => { s.classList.toggle('on', k === at); s.classList.toggle('past', k < at); s.querySelector('button')?.setAttribute('aria-current', k === at ? 'step' : 'false') })
    }
  }
  function startPins() {
    for (const p of pins) p.steps.forEach((s, k) => { const h = s.querySelector('h2, h3')!, b = document.createElement('button'); b.type = 'button'; b.append(...h.childNodes); b.dataset.say = b.textContent!; b.addEventListener('click', () => goTo(stepTop(p, k), true)); h.append(b) })
    addEventListener('scroll', readPins, { passive: true }); addEventListener('resize', readPins); readPins()
  }
  /** A link to one step lands on it. */
  function land() {
    const el = location.hash && document.getElementById(location.hash.slice(1)), p = el && pins.find((q) => q.steps.includes(el))
    if (el) scrollTo(0, p ? stepTop(p, p.steps.indexOf(el)) : topOf(el))
  }

  /* ---------- the work strip and its list ---------- */
  const strip = $('[data-act="gallery"]')
  if (strip) {
    const names = [...document.querySelectorAll<HTMLElement>('[data-front]')], front = (id: string) => names.forEach((n) => { const on = n.dataset.front === id; if (on && !n.classList.contains('on')) flip(n, n.dataset.say); n.classList.toggle('on', on) })
    for (const n of names) n.dataset.say = n.textContent!
    front('glyphix'); strip.addEventListener('front', (e) => front((e as CustomEvent<string>).detail))
  }

  /* ---------- start ---------- */
  /** For public/visits.js, which counts how loading went. */
  const report = (outcome: 'shown' | 'no_webgl' | 'load_error' | 'reduced_motion') => performance.mark('scene:' + outcome, { startTime: performance.now() - began })
  /** Everything that moves in the page itself, once it can be seen. */
  function animate() { setupType(); setupTicks(); setupMotion() }
  setupCursor(); setupLean(); hang(); refresh(); setupStretch(() => stage?.wake())
  function without(able: boolean) {
    root.classList.remove('has-world'); stage = null; loader?.end(); root.classList.remove('loading')
    // reduced motion is a choice, so only a browser that cannot draw gets an explanation
    const note = $('.no-webgl'); if (note && !able && !reduced && !flat) note.hidden = false
    showStills(); animate(); arrive()
  }
  async function start() {
    const era = pages
    root.classList.add('has-world'); startPins()
    await document.fonts.ready
    if (!loader && !root.classList.contains('arriving')) { animate(); land() }
    // let the page paint before the 3D code arrives
    await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)))
    const load = async () => { const [{ createStage }, l] = await Promise.all([import('./stage'), import('lenis')]); loader?.touch(); return [await createStage($('.world')!), l.default] as const }
    const [made, LenisClass] = await (loader ? Promise.race([loader.stalled(45000), loader.fetchFirst().then(load)]) : load())
    await loader?.finish()
    stage = made; if (era !== pages) { made.close(); return }
    if (build) stage.tell(skeleton, 'parts', build.parts())
    stage.tell(wordBox, 'step', answered); if (sent) stage.tell(wordBox, 'finish', true)
    if (matchMedia('(hover: hover)').matches) lenis = new LenisClass({ lerp: 0.085, autoRaf: true })
    if (loader) { land(); animate() } else if (root.classList.contains('arriving')) { land(); arrive(); setTimeout(animate, 350) }
    loader?.end(); report('shown'); brief?.stepped()
    follow(() => stage)
  }
  if (canDraw()) start().catch((e) => { console.error(e); report('load_error'); without(true); brief?.stepped() })
  else { if (!flat) report(reduced ? 'reduced_motion' : 'no_webgl'); without(false) }
}

setupSound(); setupMood(() => stage?.wake())
setupTurns({ close() { pages++; lenis?.destroy(); stage?.close(); lenis = null; stage = null }, start: boot })
boot()
;(window as unknown as { __stage: () => Stage | null }).__stage = () => stage
// shows the offline page when there is no connection
if (import.meta.env.PROD && 'serviceWorker' in navigator) raw.on(window, 'load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
