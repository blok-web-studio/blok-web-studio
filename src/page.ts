/* The pages beside the home page. They can be read at once, and the blocks join when their code is here. */
// The canvas is called #blocks here: public/visits.js reports how the scene loaded only for pages with a #world
import '@fontsource-variable/host-grotesk'
import './styles.css'
import { canDraw, follow, showStills } from './ui/draw'
import { setupMenu, setupPassage, setupRise } from './ui/frame'
import type { Stage } from './stage'
import type Lenis from 'lenis'

const root = document.documentElement
let stage: Stage | null = null, lenis: Lenis | null = null
setupPassage(); setupRise()
setupMenu((open) => { if (open) lenis?.stop(); else lenis?.start() })

async function start() {
  root.classList.add('has-world')
  await document.fonts.ready
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 60)))
  const [{ createStage }, l] = await Promise.all([import('./stage'), import('lenis')])
  stage = await createStage(document.getElementById('blocks')!, JSON.parse(document.getElementById('pictures')!.textContent!) as string[], true)
  stage.onDark((d) => root.classList.toggle('dark', d))
  if (matchMedia('(hover: hover)').matches) lenis = new l.default({ lerp: 0.095, autoRaf: true })
  stage.measure(); stage.start(scrollY < innerHeight * 0.5)
  // the canvas has the colour of the page from its first frame on
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('waiting')))
  follow(() => stage)
}
const without = () => { root.classList.remove('has-world', 'waiting', 'dark'); stage = null; showStills() }
if (canDraw()) start().catch((e) => { console.error(e); without() }); else without()
;(window as unknown as { __stage: () => Stage | null }).__stage = () => stage
