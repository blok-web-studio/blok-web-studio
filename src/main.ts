import '@fontsource-variable/host-grotesk'
import './styles.css'
import type Lenis from 'lenis'
import { CONTENT } from '../site/render'
import { setupBrief } from './ui/brief'
import { setupBuilder } from './ui/build'
import { canDraw, flat, follow, reduced, showStills } from './ui/draw'
import { setupFaq } from './ui/faq'
import { setupMenu, setupPassage, setupRise } from './ui/frame'
import { setupLoader } from './ui/loader'
import { setupOffers } from './ui/offers'
import type { Stage } from './stage'

const root = document.documentElement
const content = CONTENT[document.body.dataset.lang ?? 'en']
let stage: Stage | null = null, lenis: Lenis | null = null
const loader = root.classList.contains('covered') ? setupLoader() : null

setupPassage()
const menu = setupMenu((open) => { if (open) lenis?.stop(); else lenis?.start() })
const goTo = (y: number, quick = false) => { if (lenis) lenis.scrollTo(y, { duration: quick ? 0.8 : 1.5 }); else scrollTo({ top: y, behavior: reduced ? 'auto' : 'smooth' }) }
const topOf = (el: Element) => Math.ceil(el.getBoundingClientRect().top + scrollY)

const build = setupBuilder(content, (parts) => stage?.parts(parts))
let sent = false
const brief = setupBrief(content, () => {}, (done, scroll) => { sent = done; stage?.finish(done); if (scroll) goTo(topOf(document.getElementById('brief')!), true) })
setupOffers(content, () => { build.price(); stage?.measure() })
setupFaq(() => stage?.measure())
document.querySelector('#use-layout')!.addEventListener('click', () => brief.prefill(build.tier(), build.names()))

/* ---------- links inside the page ---------- */
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]'), el = a && document.getElementById(a.hash.slice(1))
  if (!a || !el) return
  e.preventDefault(); menu.close(); lenis?.start()
  history.replaceState(null, '', a.hash)
  goTo(el.id === 'hero' ? 0 : topOf(el) + (el.matches('[data-pin], .night') ? 2 : 0))
  const h = el.querySelector<HTMLElement>('h1, h2, h3') ?? el
  h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none'
})

/* ---------- sections with steps ---------- */
const pins = [...document.querySelectorAll<HTMLElement>('[data-pin]')]
const stepsOf = (pin: HTMLElement) => [...pin.querySelectorAll<HTMLElement>('[data-step]')]
function showStep(pin: HTMLElement, at: number) { stepsOf(pin).forEach((s, k) => { s.classList.toggle('on', k === at); s.querySelector('button')?.setAttribute('aria-current', k === at ? 'step' : 'false') }) }
function pinSteps() {
  for (const pin of pins) {
    const list = stepsOf(pin)
    list.forEach((s, k) => { const h = s.querySelector('h3')!, b = document.createElement('button'); b.type = 'button'; b.append(...h.childNodes); b.addEventListener('click', () => { const len = pin.offsetHeight - innerHeight; goTo(topOf(pin) + (len * (k + 0.5)) / list.length, true) }); h.append(b) })
    showStep(pin, 0)
  }
}

/* ---------- a project's blocks turn round under the pointer ---------- */
for (const [i, id] of ['glyphix', 'dewen', 'wrenfield'].entries()) {
  const pic = document.querySelector<HTMLElement>(`[data-project="${id}"] .work-open`)
  pic?.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') stage?.flip(i, true) }); pic?.addEventListener('pointerleave', () => stage?.flip(i, false))
}

/* ---------- start ---------- */
/** For public/visits.js, which counts how loading went. */
const report = (outcome: 'shown' | 'no_webgl' | 'load_error' | 'reduced_motion') => performance.mark('scene:' + outcome)
function withoutStage(able: boolean) {
  loader?.end(); root.classList.remove('loading')
  // reduced motion is a choice, so only a browser that cannot draw gets an explanation
  if (!able && !reduced && !flat) document.querySelector<HTMLElement>('.no-webgl')!.hidden = false
  showStills()
}
async function start() {
  const load = loader ?? setupLoader()
  await document.fonts.ready
  // let the page paint before the 3D code arrives
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)))
  root.classList.add('has-world')
  pinSteps()
  const pictures = JSON.parse(document.getElementById('pictures')!.textContent!) as string[]
  const [made, LenisClass] = await Promise.race([load.stalled(45000), (async () => {
    await load.fetchFirst()
    const [{ createStage }, l] = await Promise.all([import('./stage'), import('lenis')])
    load.touch()
    return [await createStage(document.getElementById('world')!, pictures), l.default] as const
  })()])
  await load.finish()
  stage = made
  stage.parts(build.parts()); if (sent) stage.finish(true)
  stage.onStep((el, s) => { const pin = el.closest<HTMLElement>('[data-pin]'); if (pin) showStep(pin, s) })
  stage.onDark((d) => root.classList.toggle('dark', d))
  if (matchMedia('(hover: hover)').matches) lenis = new LenisClass({ lerp: 0.095, autoRaf: true })
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  stage.measure()
  load.end(); setupRise(); report('shown')
  brief.stepped()
  stage.start(scrollY < innerHeight * 0.5)
  follow(() => stage)
}
if (canDraw()) start().catch((e) => { console.error(e); root.classList.remove('has-world', 'dark'); stage = null; report('load_error'); withoutStage(true); brief.stepped() })
else { if (!flat) report(reduced ? 'reduced_motion' : 'no_webgl'); withoutStage(false) }
;(window as unknown as { __stage: () => Stage | null }).__stage = () => stage
// shows the offline page when there is no connection
if (import.meta.env.PROD && 'serviceWorker' in navigator) addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => {}) })
