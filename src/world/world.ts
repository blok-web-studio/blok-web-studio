/* The scene: camera, light, marble, pointer, and when to draw. */
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { PartId } from '../../site/config'
import { C, type Toy, box, glassPaint, clamp01, disc, lerp, paint, smooth, type Station } from './kit'
import { R, REST, buildTrack } from './track'
import { DEPTH, PLINTH, SIZE, STEP_GAP, businessSite, dewenProps, glyphixProps, interactive, numerals, onePage, shopApp, stacks, wordmark, workScreen, wrenfieldProps, type Work } from './stations'
import { builder } from './builder'

export interface StopRange { id: string; a: number; b: number }
type Region = [cx: number, cy: number, w: number, h: number]
interface Stop { x: number; run: [number, number]; bg: string; track: string; at: [number, number, number]; size: [number, number]; yaw: number; pitch: number; wide: Region; tall: Region; tallSize?: [number, number]; turn?: [number, number] }

const X = { hero: 0, page: 28, business: 53, interactive: 79, custom: 104, loop: 122, dewen: 142, wrenfield: 168, glyphix: 194, process: 218, build: 262, care: 288, brief: 318 }
const RIGHT: Region = [0.4, -0.02, 0.5, 0.76], TOP: Region = [0, 0.24, 0.94, 0.5]
const SAND = '#dcc9ab', BLUE = '#27b0d3', LEAF = '#a7c957'
const STOPS: Record<string, Stop> = {
  hero: { x: X.hero, run: [0, 0], bg: C.redDeep, track: '#a31826', at: [0, 0, 0], size: [1, 1], yaw: -0.3, pitch: 0.16, wide: [0, 0, 1, 1], tall: [0, 0, 1, 1] },
  's-page': { x: X.page, run: [-3, 3], bg: C.ivory, track: '#fffaf0', at: [0, 2.9, 0.6], size: [5.6, 6.8], yaw: -0.4, pitch: 0.2, wide: RIGHT, tall: TOP },
  's-business': { x: X.business, run: [-3, 3], bg: C.ivory, track: '#fffaf0', at: [0.6, 2.4, 0], size: [9.4, 6], yaw: -0.3, pitch: 0.24, wide: RIGHT, tall: TOP },
  's-interactive': { x: X.interactive, run: [-3, 3], bg: C.ivory, track: '#fffaf0', at: [0, 2.5, 0.8], size: [6.4, 6], yaw: -0.46, pitch: 0.15, wide: RIGHT, tall: TOP },
  's-custom': { turn: [0.62, 0.86], x: X.custom, run: [-3, 3], bg: C.ivory, track: '#fffaf0', at: [0.35, 2.4, 0.6], size: [7.8, 6], yaw: -0.24, pitch: 0.17, wide: RIGHT, tall: TOP },
  'w-dewen': { x: X.dewen, run: [-3.5, 3.5], bg: '#10291f', track: '#1f4a39', at: [0, 2.9, 0.6], size: [10.6, 6.4], yaw: -0.3, pitch: 0.1, wide: [0.33, -0.02, 0.62, 0.76], tall: [0, 0.24, 1, 0.5], tallSize: [9.6, 6.4] },
  'w-wrenfield': { x: X.wrenfield, run: [-3.5, 3.5], bg: SAND, track: '#b98350', at: [0, 2.9, 0.6], size: [11.4, 6.4], yaw: -0.2, pitch: 0.15, wide: [0.33, -0.02, 0.62, 0.76], tall: [0, 0.24, 1, 0.5], tallSize: [9.8, 6.4] },
  'w-glyphix': { x: X.glyphix, run: [-3.5, 3.5], bg: '#0c0d0c', track: '#262926', at: [0, 2.9, 0.6], size: [11.4, 6.4], yaw: -0.34, pitch: 0.12, wide: [0.33, -0.02, 0.62, 0.76], tall: [0, 0.24, 1, 0.5], tallSize: [9.8, 6.4] },
  process: { x: X.process, run: [-1.8, STEP_GAP * 3 + 1.8], bg: LEAF, track: '#7f9f3b', at: [STEP_GAP * 1.5, 1.9, 0.4], size: [17, 6], yaw: -0.26, pitch: 0.18, wide: [0.36, 0.02, 0.6, 0.7], tall: [0, 0.2, 0.94, 0.5], tallSize: [7.6, 4.6] },
  build: { x: X.build, run: [-3, 3], bg: BLUE, track: '#1a8eae', at: [0, 3.1, 0.4], size: [6, 7.2], yaw: -0.36, pitch: 0.12, wide: RIGHT, tall: [0, 0.42, 0.9, 0.38] },
  care: { x: X.care, run: [-3, 3], bg: BLUE, track: '#1a8eae', at: [0, 1.7, 0.4], size: [7.8, 5], yaw: -0.3, pitch: 0.24, wide: RIGHT, tall: [0, 0.56, 0.8, 0.26] },
  brief: { x: X.brief, run: [-9, -2.2], bg: C.redDeep, track: '#a31826', at: [-3.4, 3, 0.4], size: [8.8, 7.4], yaw: 0.3, pitch: 0.14, wide: [-0.44, 0, 0.44, 0.76], tall: [0, 0.55, 0.7, 0.28] },
}
const FOV = 28
// the fallback pictures in public/stills are this scene, framed on its own
const STILL = import.meta.env.DEV && new URLSearchParams(location.search).has('still')

export interface World {
  measure: (ranges: StopRange[]) => void
  scroll: (y: number) => void
  setParts: (p: PartId[]) => void
  onOrder: (f: (p: PartId[]) => void) => void
  shot: (id: string, d: number) => void
  finish: (done: boolean) => void
  onStop: (f: (id: string, p: number) => void) => void
  onOpen: (f: (id: string) => void) => void
  start: () => void
  jump: () => void
}

export function createWorld(host: HTMLElement, flat: HTMLElement, reduced: boolean): World {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.info.autoReset = false
  host.append(renderer.domElement)
  const canvas = renderer.domElement

  const scene = new THREE.Scene()
  const pm = new THREE.PMREMGenerator(renderer)
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture
  scene.environmentIntensity = 0.5
  pm.dispose()
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 160)

  const sun = new THREE.DirectionalLight('#fff4e4', 2.5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.radius = 5
  sun.shadow.normalBias = 0.05; sun.shadow.bias = -0.0004
  const sc = sun.shadow.camera; sc.left = sc.bottom = -11; sc.right = sc.top = 11; sc.near = 1; sc.far = 48
  const fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 0.7)
  scene.add(sun, sun.target, fill)

  // backdrop: the world's colour with a soft pool of light, the floor only adds shadow to it
  const bgMat = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { c: { value: new THREE.Color() }, o: { value: new THREE.Vector2() }, asp: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v=position.xy; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `uniform vec3 c; uniform vec2 o; uniform float asp; varying vec2 v;
      float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ float d=length((v-o)*vec2(asp,1.))*.62; float g=mix(1.13,.9,smoothstep(0.,1.5,d));
        gl_FragColor=vec4(c*g,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h(gl_FragCoord.xy)-.5)/255.; }`,
  })
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat); bg.frustumCulled = false; bg.renderOrder = -10
  scene.add(bg)
  const floorMat = new THREE.ShadowMaterial({ opacity: 0.3 })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), floorMat); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
  scene.add(floor)

  /* ---------- stations ---------- */
  const letters = paint(C.ivory, 0.36)
  const hero = wordmark('hero', X.hero, PLINTH, letters)
  const seat = wordmark('brief', X.brief, 0, letters)
  const plinths = [16.2, 10].map((w) => { const b = box(w, PLINTH, 3.4, paint('#b81c2b', 0.55), 0.12); b.position.set(1.05 - w / 2, -PLINTH / 2, 0); hero.group.add(b); return b })
  const shots = (n: string, c: number) => Array.from({ length: c }, (_, i) => `/shots/${n}-${i}.webp`)
  const works: Record<string, Work> = {
    dewen: workScreen('dewen', X.dewen, shots('dewen', 5), '#1a3d2f', dewenProps),
    wrenfield: workScreen('wrenfield', X.wrenfield, shots('wrenfield', 4), '#a8703d', wrenfieldProps),
    glyphix: workScreen('glyphix', X.glyphix, shots('glyphix', 3), '#1c1e1c', glyphixProps),
  }
  const build = builder(X.build)
  const stations: Station[] = [hero, onePage(X.page), businessSite(X.business), interactive(X.interactive), shopApp(X.custom), works.dewen, works.wrenfield, works.glyphix, numerals(X.process), build, stacks(X.care), seat]
  for (const s of stations) { scene.add(s.group); s.group.userData.wake = () => wake() }

  /* ---------- track and marble ---------- */
  const zones = Object.values(STOPS).map((s) => ({ x: s.x, c: new THREE.Color(s.track) }))
  const zc = new THREE.Color()
  const colorAt = (x: number) => {
    let i = zones.findIndex((z) => z.x > x); if (i < 0) return zones[zones.length - 1].c; if (i === 0) return zones[0].c
    const a = zones[i - 1], b = zones[i]
    return zc.copy(a.c).lerp(b.c, b.x === X.process ? smooth((x - a.x) / (b.x - a.x), 0.3, 0.42) : smooth((x - a.x) / (b.x - a.x), 0.4, 0.6))
  }
  const F = 2.9 // how far in front of the models the track runs
  const track = buildTrack(
    [[0, PLINTH + R, 0], [1.1, PLINTH + R, 0], [2.8, PLINTH + 0.25, 0.1], [6.5, 4.1, 0.9], [11, 1.75, 2.1], [15, REST + 0.04, F], [18, REST, F], [38, REST, F], [40.5, 1.7, F], [43, REST, F], [63, REST, F], [65.5, 1.7, F + 0.3], [68, REST, F + 0.4], [89, REST, F + 0.4], [91.5, 1.6, F + 0.2], [94, REST, F], [114, REST, F]],
    { x: X.loop, r: 2.6, z0: F, z1: F - 1.7 },
    [[130, REST, F], [152, REST, F], [155, 1.7, F], [158, REST, F], [178, REST, F], [181, 1.6, F], [184, REST, F], [205, REST, F], [212, REST, 2.2], [238, REST, 2.2], [246, 1.8, 2.6], [251, REST, F], [271, REST, F], [274.5, 1.7, F], [278, REST, F], [298, REST, F], [302, 1.4, F], [305.5, 0.62, F]],
    [[306.6, R, F], [312, R, F], [315.8, R, 2.8], [317.6, R, 1.9], [318.15, R, 0.9], [318, R, 0]], colorAt, 1.12,
  )
  scene.add(track.mesh)
  const probe = new THREE.Vector3()
  for (let s = 0, next = 0; s < track.end; s += 0.3) {
    track.at(s, probe)
    const h = probe.y - REST
    if (h < 0.45 || s < next || Math.abs(probe.x - X.loop) < 3 || probe.x < 2.4) continue
    next = s + 1.7
    const c = disc(0.3, 1, paint('#' + colorAt(probe.x).getHexString(), 0.5), 0.02); c.scale.y = h + 0.1; c.position.set(probe.x, h / 2, probe.z); scene.add(c)
  }

  const marble = new THREE.Group()
  const glassMat = glassPaint()
  const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 48, 32), glassMat); glass.renderOrder = 5
  marble.add(glass)
  // painted swirl inside the glass
  const swirl = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 })
  swirl.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=normalize(position);')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;').replace('#include <color_fragment>', `
      float a=atan(vP.z,vP.x)+vP.y*2.6+sin(vP.y*4.)*.35, w=fwidth(a)*.8+.01, k=mod(a*3./6.2831853,3.);
      vec3 c0=vec3(.93,.88,.8), c1=vec3(.68,.022,.04), c2=vec3(.88,.38,.045);
      float f=fract(k), e=smoothstep(.5-w,.5+w,f); vec3 band=k<1.?c1:(k<2.?c2:c1);
      diffuseColor.rgb=mix(c0,band,e*(1.-smoothstep(1.-w*2.,1.,f)));`)
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(R * 0.86, 48, 32), swirl); core.castShadow = true
  marble.add(core)
  scene.add(marble)

  /* ---------- scroll ---------- */
  let ranges: StopRange[] = [], y = 0, yShown = 0, u = 0, uShown = -1, finished = 0, wantFinish = 0
  let stopCb: (id: string, p: number) => void = () => {}, openCb: (id: string) => void = () => {}
  const runs: Record<string, [number, number]> = {}
  for (const [id, s] of Object.entries(STOPS)) runs[id] = [track.sAt(s.x + s.run[0]), track.sAt(s.x + s.run[1])]
  runs.hero = [0, 0]
  /** Scroll position to a number whose whole part is the stop: dwell runs 0 to 0.5, travel to the next 0.5 to 1. */
  const toU = (py: number) => {
    for (let i = 0; i < ranges.length; i++) {
      const r = ranges[i], n = ranges[i + 1]
      if (py <= r.b || !n) return i + 0.5 * clamp01((py - r.a) / Math.max(1, r.b - r.a))
      if (py < n.a) return i + 0.5 + 0.5 * ((py - r.b) / (n.a - r.b))
    }
    return 0
  }

  /* ---------- camera ---------- */
  let vw = 1, vh = 1, tall = false, intro = reduced ? 1 : 0, introOn = false, hold = 0.95
  const heroPose = { cx: 0, cy: 0, w: 1 }
  interface Pose { x: number; y: number; z: number; w: number; h: number; yaw: number; pitch: number; cx: number; cy: number; fw: number; fh: number }
  const pose = (id: string, p: number): Pose => {
    const s = STOPS[id], r: Region = STILL ? [0, 0, 0.84, 0.8] : tall ? s.tall : s.wide, size = (tall && s.tallSize) || s.size
    const o: Pose = { x: s.x + s.at[0], y: s.at[1], z: s.at[2], w: size[0], h: size[1], yaw: s.yaw + (p - 0.5) * 0.12, pitch: s.pitch, cx: r[0], cy: r[1], fw: r[2], fh: r[3] }
    // squarer windows have less room beside the text
    if (!tall && !STILL && id !== 'hero' && vw / vh < 1.5) { const n = smooth(1.5 - vw / vh, 0, 0.2); o.fw *= 1 - 0.14 * n; o.fh *= 1 - 0.16 * n; o.cx += Math.sign(o.cx) * 0.08 * n }
    if (id === 'hero') {
      const b = hero.box
      o.x = X.hero + (b.x0 + b.x1) / 2; o.y = PLINTH + (b.y0 + b.y1) / 2; o.z = DEPTH / 2; o.w = b.x1 - b.x0; o.h = 0.01
      o.cx = heroPose.cx; o.cy = heroPose.cy; o.fw = heroPose.w; o.fh = 1
      const k = smooth(intro)
      o.yaw = lerp(0, tall ? -0.36 : -0.3, k); o.pitch = lerp(0, tall ? 0.12 : 0.15, k)
      o.w *= lerp(1, tall ? 1.04 : 1.02, k)
    }
    if (id === 'build') { const h = build.size(); o.h = Math.max(4.4, h + 0.9); o.y = h / 2 + 0.05; o.w = 5.6 }
    // on narrow screens these stops are taller than the screen, so the model scrolls away with the text
    if (tall && (id === 'build' || id === 'brief')) { const r = ranges.find((q) => q.id === id); if (r) o.cy += (2 * Math.max(0, Math.min(yShown, r.b) - r.a)) / vh }
    if (id === 'process' && tall) { const n = clamp01((p * 4 - 0.5) / 3) * 3, w = Math.min(2, Math.floor(n)); o.x = s.x + STEP_GAP * (w + smooth(n - w, 0.25, 0.75)) }
    if (id === 'process' && !tall) o.x += (p - 0.5) * 1.6
    return o
  }
  const mix = (a: Pose, b: Pose, t: number) => { const o = {} as Pose; for (const k in a) o[k as keyof Pose] = lerp(a[k as keyof Pose], b[k as keyof Pose], t); return o }
  const dir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), centre = new THREE.Vector3()
  const sway = new THREE.Vector2()
  const aim = (o: Pose) => {
    const th = Math.tan((FOV * Math.PI) / 360), asp = vw / vh
    const d = Math.max(o.w / (2 * th * asp * o.fw), o.h / (2 * th * o.fh))
    const yaw = o.yaw + sway.x * 0.07 * intro, pitch = Math.max(0.0, o.pitch + sway.y * 0.035 * intro)
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    centre.set(o.x, o.y, o.z)
    camera.position.copy(centre).addScaledVector(dir, d)
    camera.lookAt(centre)
    right.setFromMatrixColumn(camera.matrix, 0); up.setFromMatrixColumn(camera.matrix, 1)
    camera.position.addScaledVector(right, -o.cx * d * th * asp).addScaledVector(up, -o.cy * d * th)
    camera.near = Math.max(0.5, d - 24); camera.far = d + 60; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
  }

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), pointer = new THREE.Vector2(), plane = new THREE.Plane(), hitP = new THREE.Vector3(), grab = new THREE.Vector3(), last = new THREE.Vector3()
  let hot: Toy | null = null, held: Toy | null = null, heldIn: Station | null = null, downAt = 0, moved = 0, sx = 0, sy = 0, lift = 0, dirty = true
  const setNdc = (e: PointerEvent) => { ndc.set((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2); pointer.copy(ndc) }
  const pick = (): [Toy, Station, THREE.Vector3] | null => {
    ray.setFromCamera(ndc, camera)
    let best: [Toy, Station, THREE.Vector3] | null = null, bd = Infinity
    for (const s of stations) if (s.group.visible) for (const t of s.toys) {
      const h = ray.intersectObject(t.obj, true)[0]
      if (h && h.distance < bd) { bd = h.distance; best = [t, s, h.point] }
    }
    return best
  }
  const onCanvas = (e: Event) => e.target === canvas
  addEventListener('pointermove', (e) => {
    setNdc(e)
    if (held) {
      const dx = e.clientX - sx; moved += Math.abs(dx) + Math.abs(e.clientY - sy); sx = e.clientX; sy = e.clientY
      ray.setFromCamera(ndc, camera)
      if (ray.ray.intersectPlane(plane, hitP)) {
        if (heldIn!.id === 'build') { if (moved > 3) heldIn!.group.userData.rowDrag.move(hitP) }
        else if (held.obj.userData.screen) { held.rvel.y += dx * 0.012; held.off.x += dx * 0.002 }
        else {
          const nx = hitP.x - grab.x, ny = hitP.y - grab.y
          held.vel.set((nx - last.x) * 14, Math.max(0, ny - last.y) * 10, 0); last.set(nx, ny, 0)
          held.off.x = nx; held.off.y = held.light ? ny : Math.max(0, ny)
        }
      }
    }
    dirty = true; wake()
  }, { passive: true })
  const take = (e: PointerEvent, h: [Toy, Station, THREE.Vector3]) => {
    ;[held, heldIn] = h; held.held = true; downAt = performance.now(); moved = 0; sx = e.clientX; sy = e.clientY
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(dir).negate().setY(0).normalize(), h[2]); grab.copy(h[2]).sub(held.off); last.copy(held.off)
    if (heldIn.id === 'build') heldIn.group.userData.rowDrag.start(held, h[2])
    if (e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId)
    document.documentElement.classList.add('grabbing'); wake()
  }
  addEventListener('pointerdown', (e) => {
    if (!onCanvas(e) || e.button || !e.isPrimary) return
    setNdc(e); const h = pick(); if (!h) return
    // a swipe over the page scrolls, so a finger has to rest on a row before it lifts
    if (h[1].id === 'build' && e.pointerType === 'touch') lift = window.setTimeout(() => take(e, h), 220)
    else take(e, h)
  })
  canvas.addEventListener('touchmove', (e) => { if (heldIn?.id === 'build' && e.cancelable) e.preventDefault() }, { passive: false })
  canvas.addEventListener('contextmenu', (e) => { if (held || lift) e.preventDefault() })
  let dragX = 0
  addEventListener('pointerdown', (e) => { dragX = e.clientX })
  const drop = (e: PointerEvent) => {
    clearTimeout(lift); lift = 0
    if (!held) return
    const t = held, s = heldIn!; t.held = false; held = heldIn = null
    document.documentElement.classList.remove('grabbing')
    if (s.id === 'build') s.group.userData.rowDrag.end()
    const w = t.obj.userData.screen as Work | undefined, dx = e.clientX - dragX
    if (w && Math.abs(dx) > 36) w.go(dx < 0 ? 1 : -1)
    else if (e.type === 'pointerup' && moved < 6 && performance.now() - downAt < 450) { if (w) openCb(w.id); else t.onTap?.() }
    wake()
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop)
  document.addEventListener('pointerleave', () => { ndc.set(9, 9); pointer.set(0, 0); dirty = true; wake() })

  /* ---------- drawing ---------- */
  const bgA = new THREE.Color(), bgB = new THREE.Color(), mPos = new THREE.Vector3(), mWas = new THREE.Vector3(), disp = new THREE.Vector3(), axis = new THREE.Vector3(), q = new THREE.Quaternion()
  let raf = 0, tPrev = 0, clock = 0, awake = 0, first = true, running = false
  let dpr = Math.min(devicePixelRatio || 1, 1.5), slow = 0, fast = 0
  const ids = () => ranges.map((r) => r.id)
  function wake() { awake = Math.max(awake, 3); if (!raf && running && !document.hidden) { tPrev = performance.now(); raf = requestAnimationFrame(frame) } }

  function frame(now: number) {
    raf = 0
    const raw = now - tPrev, dt = Math.min(0.05, Math.max(0.001, raw / 1000)); tPrev = now; clock += dt
    let busy = false
    const goal = toU(y)
    if (yShown !== y) { yShown = y; busy = true }
    u = reduced || Math.abs(goal - u) > 2.5 ? goal : u + (goal - u) * (1 - Math.exp(-dt * 11))
    if (Math.abs(goal - u) > 0.0004) busy = true; else u = goal
    // the solid letters hold still under the flat ones until those have faded
    if (introOn && intro < 1) { hold -= dt; if (hold <= 0) intro = Math.min(1, intro + dt / 1.7); busy = true }
    const tx = held ? sway.x : ndc.x > 1 ? 0 : pointer.x, ty = held ? sway.y : ndc.x > 1 ? 0 : pointer.y, e = 1 - Math.exp(-dt * 3.2)
    if (!reduced) { sway.x += (tx - sway.x) * e; sway.y += (ty - sway.y) * e; if (Math.abs(tx - sway.x) + Math.abs(ty - sway.y) > 0.004) busy = true }

    const list = ids(), i = Math.min(list.length - 1, Math.floor(u)), f = u - i, id = list[i], nx = list[i + 1]
    const p = Math.min(1, f * 2), tr = Math.max(0, f * 2 - 1), k = smooth(tr)
    const a = pose(id, p)
    const o = nx && tr > 0 ? mix(a, pose(nx, 0), k) : a
    if (tr > 0) { const lift = Math.sin(k * Math.PI); o.w *= 1 + lift * 0.22; o.h *= 1 + lift * 0.22; o.pitch += lift * 0.06 }
    aim(o)
    bgA.set(STOPS[id].bg); if (nx && tr > 0) bgA.lerp(bgB.set(STOPS[nx].bg), smooth(tr, ...(STOPS[id].turn ?? [0.36, 0.64])))
    bgMat.uniforms.c.value.copy(bgA); bgMat.uniforms.o.value.set(o.cx * 0.8, o.cy * 0.8 + 0.1); bgMat.uniforms.asp.value = vw / vh
    glassMat.uniforms.world.value.copy(bgA)
    const lum = bgA.r * 0.21 + bgA.g * 0.72 + bgA.b * 0.07
    floorMat.opacity = lerp(0.62, 0.26, smooth(lum, 0.02, 0.5))
    fill.color.copy(bgA).lerp(bgB.set('#ffffff'), 0.72); fill.groundColor.copy(bgA)
    scene.environmentIntensity = lerp(0.34, 0.5, smooth(lum, 0.0, 0.3))
    if (uShown !== u) { stopCb(id, tr > 0 ? 1 + tr : p); uShown = u }

    // marble
    const r0 = runs[id], r1 = nx ? runs[nx] : r0
    let s = lerp(r0[0], r0[1], id === 'process' ? p : smooth(p) * 0.5 + p * 0.5)
    if (nx && tr > 0) s = lerp(r0[1], r1[0], tr * tr * (3 - 2 * tr) * 0.6 + tr * 0.4)
    finished += (wantFinish - finished) * (1 - Math.exp(-dt * 3)); if (Math.abs(wantFinish - finished) > 0.002) busy = true; else finished = wantFinish
    if (id === 'brief' && finished > 0) s = lerp(s, track.length, smooth(finished))
    track.at(s, mPos)
    if (!first) {
      disp.subVectors(mPos, mWas); const d = disp.length()
      if (d > 0.0005 && d < 6) { axis.crossVectors(up.set(0, 1, 0), disp).normalize(); if (axis.lengthSq() > 0.5) marble.quaternion.premultiply(q.setFromAxisAngle(axis, d / R)) }
    }
    mWas.copy(mPos); marble.position.copy(mPos)

    // light follows the view in whole texels so shadow edges hold still
    const texel = 22 / 1024, lx = Math.round(o.x / texel) * texel
    sun.position.set(lx - 7.5, o.y + 15, 12); sun.target.position.set(lx, 1.6, 0); floor.position.x = lx

    // things you can touch
    if (dirty && !held) {
      dirty = false
      const h = ndc.x > 1 ? null : hoverOk ? pick() : null, t = h?.[0] ?? null
      if (t !== hot) { if (hot) hot.hot = false; hot = t; if (hot) hot.hot = true; canvas.style.cursor = hot ? (hot.obj.userData.screen ? 'pointer' : 'grab') : ''; busy = true }
    }
    const reach = o.w * 0.9 + 16
    stations.forEach((st) => {
      const cx = st.group.position.x + (st.id === 'process' ? STEP_GAP * 1.5 : 0), n = list.indexOf(st.id)
      const vis = Math.abs(cx - o.x) < reach && (n === i || n === i + 1 || n === i - 1 || first)
      st.group.visible = vis
      if (!vis && !first) return
      const sp = n === i ? (tr > 0 ? 1 + tr : p) : n === i + 1 ? tr - 1 : n > i ? -1 : 2
      for (const t of st.toys) if (t.update(dt)) busy = true
      if (st.update?.({ dt, t: clock, p: sp, near: n === i || (n === i + 1 && tr > 0.5), pointer, reduced })) busy = true
    })
    if (first) first = false

    renderer.info.reset()
    renderer.render(scene, camera)
    if (busy) awake = 3; else awake--
    if (raw > 0 && raw < 120 && busy) {
      if (raw > 21) { slow++; fast = 0 } else { fast++; if (fast > 90) slow = 0 }
      if (slow > 24 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.84); slow = 0; renderer.setPixelRatio(dpr) }
    }
    ;(window as unknown as { __blok: object }).__blok = { u, dpr, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, awake }
    if (awake > 0 && !document.hidden) raf = requestAnimationFrame(frame)
  }
  const hoverOk = matchMedia('(hover: hover)').matches

  const size = () => {
    vw = host.clientWidth; vh = host.clientHeight; tall = vw / vh < 0.9 || vw <= 860
    camera.aspect = vw / vh
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false)
    hero.setStacked(tall); seat.setStacked(true)
    plinths[0].visible = !tall; plinths[1].visible = tall
    // the hero is framed so the solid letters land exactly on the flat ones
    const svg = flat.querySelector<SVGElement>(tall ? '.flat-stack' : '.flat-line')!, b = svg.getBoundingClientRect(), top = b.top + scrollY
    const vb = (svg as SVGSVGElement).viewBox.baseVal, k = b.width / vb.width
    const x1 = b.left + ((hero.box.x1 - hero.box.x0) / SIZE) * k, bottom = top + b.height - 0.0314 * k
    heroPose.w = (x1 - b.left) / vw
    heroPose.cx = ((b.left + x1) / 2 / vw) * 2 - 1
    heroPose.cy = 1 - ((bottom - ((hero.box.y1 / SIZE) * k) / 2) / vh) * 2
    wake()
  }
  document.addEventListener('visibilitychange', () => wake())

  return {
    measure: (r) => { ranges = r; size() },
    scroll: (v) => { y = v; dirty = true; wake() },
    setParts: (p) => build.set(p),
    onOrder: (f) => { build.onOrder = f },
    shot: (id, d) => works[id]?.go(d),
    finish: (d) => { wantFinish = d ? 1 : 0; if (d) seat.letters.forEach((t, i) => setTimeout(() => { t.hop(5.5, i === 2 ? 'z' : i === 3 ? 'y' : ''); wake() }, 650 + i * 130)); wake() },
    onStop: (f) => { stopCb = f; uShown = -1 },
    onOpen: (f) => { openCb = f },
    start: () => { running = true; u = toU(y); if (u > 0.3) intro = 1; introOn = true; renderer.compile(scene, camera); wake() },
    jump: () => { u = toU(y); intro = 1; wake() },
  }
}
