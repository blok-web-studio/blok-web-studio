/*
 * One canvas behind the page. Every element with `data-act` gets a scene of its own that stays in its box:
 * the page scrolls and the scene goes with it. On the home page one thin stream runs behind the words.
 * One unit is one CSS pixel at z = 0.
 */
import * as THREE from 'three'
import { wake as makeWake } from './acts/wake'
import { studio } from './blocks/look'
import { feel } from './ui/feel'

/** What an act hears before each frame. Positions are pixels from the middle of its box, y up. */
export interface Seen {
  dt: number; time: number
  /** 0 when the box comes in at the bottom of the screen, 1 when it has left at the top. */
  pass: number
  /** For a box in a pinned section: 0 at its start, 1 at its end. */
  pin: number
  /** The pointer, and null where there is none. */
  at: { x: number; y: number } | null
  /** The pointer over the whole screen, -1 to 1, smoothed. */
  look: { x: number; y: number }
  /** Pixels scrolled since the last frame, smoothed. */
  speed: number
}
export interface Act {
  group: THREE.Object3D
  size: (w: number, h: number, view: { w: number; h: number }) => void
  /** Returns whether there is more to come without anyone touching the page. */
  step: (s: Seen) => boolean
  /** Casts shadows inside this distance from its middle. */
  shadow?: () => number
  press?: (x: number, y: number) => void
  /** The page has been laid out anew. */
  settle?: () => void
  /** Drawn wherever the page is scrolled to. */
  always?: boolean
  /** Things the page can ask of it. */
  tell?: (what: string, value: unknown) => void
}
export interface Kit { renderer: THREE.WebGLRenderer; env: THREE.Texture; phone: boolean; el: HTMLElement; load: (src: string) => Promise<THREE.Texture>; wake: () => void }
export type MakeAct = (k: Kit) => Act | Promise<Act>

const ACTS: Record<string, () => Promise<{ default: MakeAct }>> = {
  terrain: () => import('./acts/terrain'), skeleton: () => import('./acts/skeleton'), thread: () => import('./acts/thread'),
  dive: () => import('./acts/dive'), picture: () => import('./acts/picture'), towers: () => import('./acts/towers'), column: () => import('./acts/column'), word: () => import('./acts/word'), pill: () => import('./acts/pill'), rubik: () => import('./acts/rubik'), shelf: () => import('./acts/shelf'),
}
const FOV = 26

export interface Stage {
  measure: () => void
  /** Asks for a frame. */
  wake: () => void
  /** Passes something on to the act in an element. It waits if the act is still loading. */
  tell: (el: Element | null, what: string, value: unknown) => void
  /** Ends it. The engine itself is kept for the next page. */
  close: () => void
  stats: () => { ms: number; dpr: number; drawn: number; acts: number }
}

let engine: { renderer: THREE.WebGLRenderer; env: THREE.Texture } | null = null
export async function createStage(host: HTMLElement): Promise<Stage> {
  const phone = matchMedia('(pointer: coarse)').matches && innerWidth < 900 || innerWidth < 560
  const renderer = engine?.renderer ?? new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.setClearAlpha(0); renderer.autoClear = false
  renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.shadowMap.type = THREE.PCFShadowMap
  host.append(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 60, 9000), env = engine?.env ?? studio(renderer)
  engine = { renderer, env }
  const sun = new THREE.DirectionalLight('#fff3e6', 2.4), fill = new THREE.HemisphereLight('#ffffff', '#cfc4b8', 0.5)
  sun.castShadow = true; sun.shadow.mapSize.setScalar(1024); sun.shadow.radius = 5; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 1.2
  scene.add(sun, sun.target, fill)

  const pictures = new Map<string, Promise<THREE.Texture>>()
  const load = (src: string) => {
    let p = pictures.get(src)
    if (!p) pictures.set(src, p = (async () => { const img = await createImageBitmap(await (await fetch(src)).blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' }), t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; renderer.initTexture(t); return t })())
    return p
  }

  interface Held { el: HTMLElement; pin: HTMLElement | null; sticky: boolean; act: Act | null; w: number; h: number; asked: boolean; late: [string, unknown][] }
  const held: Held[] = [...document.querySelectorAll<HTMLElement>('[data-act]')].map((el) => ({ el, pin: el.closest<HTMLElement>('[data-pin]'), sticky: false, act: null, w: 0, h: 0, asked: false, late: [] }))
  const paper = makeWake(phone)
  let vw = 1, vh = 1, dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 1.5)
  /*
   * A finger scrolls the page before the next frame can be drawn, so a canvas that stays put has its scenes trailing behind the page.
   * There it lies on the page and scrolls with it, a little taller than the screen, and it stays put only while something in view does.
   * The flight through the work draws to the edges of the screen itself, and keeps to the plain way.
   */
  const rides = matchMedia('(hover: none)').matches && !document.querySelector('.dive')
  let over = 0, high = 1, long = 0, laid = NaN
  /** Whether it is standing still on the screen while the page scrolls past. */
  const stuck = (k: Held) => { if (k.pin) { const p = k.pin.getBoundingClientRect(); return p.top < 1 && p.bottom > vh - 1 } return k.sticky && k.el.getBoundingClientRect().top <= parseFloat(getComputedStyle(k.el).top) + 1 }
  /** Puts the canvas where this frame is drawn for. */
  function place(y: number) {
    if (!rides) return
    const still = held.some((k) => { if (!k.act?.group.visible || !stuck(k)) return false; const r = k.el.getBoundingClientRect(); return r.bottom > 0 && r.top < vh })
    const top = still ? y - over : Math.min(y - over, long - high), off = top - y
    host.style.position = still ? 'fixed' : 'absolute'; host.style.transform = `translate3d(0,${(still ? -over : top).toFixed(1)}px,0)`
    if (off !== laid) { laid = off; camera.setViewOffset(vw, vh, 0, off, vw, high) }
  }

  async function open(k: Held) {
    k.asked = true
    const act = await (await ACTS[k.el.dataset.act!]()).default({ renderer, env, phone, el: k.el, load, wake })
    act.group.visible = false; scene.add(act.group); k.act = act
    k.w = k.h = 0; fit(k); for (const [a, b] of k.late) act.tell?.(a, b)
    await renderer.compileAsync(act.group, camera, scene)
    k.el.classList.add('acting'); wake()
  }
  const fit = (k: Held) => { const r = k.el.getBoundingClientRect(); if (k.act && (Math.abs(r.width - k.w) > 1 || Math.abs(r.height - k.h) > 1)) { k.w = r.width; k.h = r.height; k.act.size(k.w, k.h, { w: vw, h: vh }) } }
  function measure() {
    host.style.height = ''; vw = host.clientWidth; vh = host.clientHeight; over = rides ? Math.round(vh * 0.08) : 0; high = vh + over * 2; long = document.body.offsetHeight; laid = NaN
    if (rides) host.style.height = high + 'px'
    for (const k of held) k.sticky = getComputedStyle(k.el).position === 'sticky'
    dpr = Math.min(dpr, Math.max(1, Math.sqrt(2.7e6 / (vw * high)))); paper.size(vw, vh)
    renderer.setPixelRatio(dpr); renderer.setSize(vw, high)
    camera.aspect = vw / vh; camera.position.z = vh / (2 * Math.tan((FOV * Math.PI) / 360)); camera.near = camera.position.z * 0.12; camera.far = camera.position.z * 11; camera.updateProjectionMatrix()
    for (const k of held) fit(k)
    for (const k of held) k.act?.settle?.()
    place(scrollY); wake()
  }

  feel.tap = (x, y, k) => { paper.tap((x - vw / 2) * 1.115, (vh / 2 - y) * 1.115, k); wake() }
  let at: { x: number; y: number } | null = null, lx = 0, ly = 0, speed = 0, lastY = scrollY, running = false, prev = 0, time = 0, ms = 16, slow = 0, drawn = 0, shadeAt = 0
  addEventListener('pointermove', (e) => { at = { x: e.clientX, y: e.clientY }; wake() }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { at = null; wake() })
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if ((e as PointerEvent).pointerType === 'touch') { at = null; wake() } })
  // a finger that comes down may only want to scroll, so on glass it is the tap that counts
  let finger = false
  addEventListener('pointerdown', (e) => { finger = e.pointerType === 'touch'; if (!finger) press(e) }, { passive: true }); addEventListener('click', (e) => { if (finger && e.detail) press(e) })
  function press(e: MouseEvent) {
    at = { x: e.clientX, y: e.clientY }; const on = e.target as Element, thing = on.closest('a, button, label, summary, input, textarea'); let hit = false
    // a button that lies on a scene is what was meant, and not the scene under it
    for (const k of held) if (k.act?.press && (!thing || thing.contains(k.el) || k.el.contains(on)) && k.act.group.visible) { const r = k.el.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) { hit = true; k.act.press(e.clientX - r.left - r.width / 2, r.top + r.height / 2 - e.clientY) } }
    if (!hit && !thing && !e.button) { feel.play('ground', 1, (e.clientX / vw) * 1.4 - 0.7, { high: 1 - e.clientY / vh, name: on.closest('.foot, .making, .dark main') ? 'stone' : on.closest('.p-process main') ? 'red' : 'paper' }); feel.tap(e.clientX, e.clientY, 0.55) }
    wake(); if (finger) at = null
  }

  /** Scenes come to rest when nobody has touched the page for this long, in ms. */
  const REST = 20000; let touched = performance.now()
  let lit: Held | null = null
  function wake() { touched = performance.now(); if (!running && !document.hidden) { running = true; prev = performance.now(); requestAnimationFrame(frame) } }
  function frame(now: number) {
    if (document.hidden) { running = false; return }
    // the first frame after a wait can carry a time from before it was asked for
    const gap = Math.max(0, now - prev), calm = Math.min(1, Math.max(0, 1 - (now - touched - REST) / 2000)), dt = Math.min(0.05, gap / 1000) * calm, y = scrollY, dy = y - lastY; prev = now; lastY = y; time += dt
    speed += (dy - speed) * (1 - Math.exp(-dt * 9)); if (Math.abs(speed) < 0.02) speed = 0
    const gx = at ? (at.x / vw) * 2 - 1 : 0, gy = at ? 1 - (at.y / vh) * 2 : 0
    lx += (gx - lx) * (1 - Math.exp(-dt * 3.5)); ly += (gy - ly) * (1 - Math.exp(-dt * 3.5))
    let more = Math.abs(gx - lx) + Math.abs(gy - ly) > 0.004 || speed !== 0 || dy !== 0, shade: Held | null = null
    for (const k of held) {
      const r = k.el.getBoundingClientRect(), reach = vh * 0.3
      if (!k.asked && r.top < vh * 1.9 && r.bottom > -vh * 0.9) { open(k).catch((e) => { console.error(e) }); continue }
      if (!k.act) continue
      const seen = k.act.always || (r.bottom > -reach && r.top < vh + reach && r.width > 0)
      k.act.group.visible = seen
      if (!seen) continue
      // pictures may change their size as the page scrolls, which costs them nothing
      if ((k.el.dataset.act === 'picture' || k.el.dataset.act === 'pill') && (Math.abs(r.width - k.w) > 0.4 || Math.abs(r.height - k.h) > 0.4)) { k.w = r.width; k.h = r.height; k.act.size(k.w, k.h, { w: vw, h: vh }) }
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2, p = k.pin?.getBoundingClientRect()
      k.act.group.position.set(cx - vw / 2, vh / 2 - cy, 0)
      more = k.act.step({ dt, time, pass: Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))), pin: p ? Math.min(1, Math.max(0, -p.top / Math.max(1, p.height - vh))) : 0, at: at && { x: at.x - cx, y: cy - at.y }, look: { x: lx, y: ly }, speed }) || more
      if (k.act.shadow?.() && r.bottom > -reach && r.top < vh + reach) shade = k
    }
    place(y)
    if (shade) {
      const S = shade.act!.shadow!(), g = shade.act!.group.position, c = sun.shadow.camera
      sun.position.set(g.x - 520, g.y + 760, 1150); sun.target.position.copy(g)
      if (shadeAt !== S) { shadeAt = S; c.left = c.bottom = -S; c.right = c.top = S; c.near = 10; c.far = 3600; c.updateProjectionMatrix() }
    }
    more = paper.step(dt, at && { x: at.x - vw / 2, y: vh / 2 - at.y }) || feel.pull !== 0 || more
    // the light always casts, because switching that on and off builds every material anew. The shadow itself is drawn every other frame, and only where something needs it
    renderer.shadowMap.needsUpdate = !!shade && (drawn % 2 === 0 || shade !== lit); lit = shade
    // the paper first, and what it left behind in depth is wiped, so it can never lie over anything
    renderer.clear(); if (paper.alive) { renderer.render(paper.scene, camera); renderer.clearDepth() }
    renderer.render(scene, camera); drawn++
    // a machine that cannot keep up gets fewer pixels
    if (gap < 200) { ms += (gap - ms) * 0.05; slow = ms > 18.5 ? slow + 1 : Math.max(0, slow - 2); if (slow > 60 && dpr > 0.8) { slow = 0; ms = 16; dpr = Math.max(0.75, dpr - 0.25); measure() } }
    if (!more || !calm) { running = false; return }
    requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange', wake); addEventListener('scroll', wake, { passive: true })
  measure()
  const first = held.filter((k) => { const r = k.el.getBoundingClientRect(); return r.top < vh && r.bottom > 0 })
  await Promise.all(first.map(open))
  // the rest is made ready while nothing else happens, so that scrolling never waits for it
  const quiet = () => new Promise<void>((r) => { if ('requestIdleCallback' in window) requestIdleCallback(() => r(), { timeout: 1500 }); else setTimeout(r, 200) })
  void (async () => { await new Promise((r) => setTimeout(r, 900)); for (const k of held) if (!k.asked) { await quiet(); await open(k).catch((e) => { console.error(e) }) } })()
  return {
    measure, wake,
    close() {
      running = true; const gone = (o: THREE.Object3D) => { const m = o as THREE.Mesh; if (!m.geometry) return; m.geometry.dispose(); for (const t of [m.material].flat()) t.dispose(); m.customDepthMaterial?.dispose() }
      scene.traverse(gone); paper.scene.traverse(gone); sun.dispose(); for (const p of pictures.values()) p.then((t) => { t.dispose(); (t.image as ImageBitmap).close() }, () => {}); renderer.domElement.remove()
    },
    tell(el, what, value) { const k = held.find((q) => q.el === el); if (!k) return; if (k.act) k.act.tell?.(what, value); else k.late.push([what, value]); wake() },
    stats: () => ({ ms, dpr, drawn, acts: held.filter((k) => k.act).length }),
  }
}
