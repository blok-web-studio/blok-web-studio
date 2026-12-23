/* The scene: camera, light, marble, pointer, and when to draw. */
import * as THREE from 'three'
import type { PartId } from '../../site/config'
import { builder } from './builder'
import { craft } from './craft'
import { C, clamp01, lerp, smooth, type Station } from './kit'
import { shared, studio } from './look'
import { DESIGNS, makeMarble } from './marble'
import { rider, type Slot } from './rider'
import { runners, type Row, type Runner } from './runners'
import { servers } from './servers'
import { DEPTH, PLINTH, SIZE, STEP_GAP, businessSite, dewenProps, glyphixProps, interactive, numerals, onePage, shopApp, word, wordmark, workScreen, wrenfieldProps, type Work } from './stations'
import { Physics, type Toy } from './toys'
import { R, REST, buildTrack, type P } from './track'

export interface StopRange { id: string; a: number; b: number }
type Region = [cx: number, cy: number, w: number, h: number]
interface Stop { x: number; run: [number, number]; bg: string; track: string; at: [number, number, number]; size: [number, number]; yaw: number; pitch: number; wide: Region; tall: Region; tallAt?: [number, number, number]; tallSize?: [number, number]; turn?: [number, number] }

const X = { hero: 0, craft: 30, page: 60, business: 86, interactive: 112, custom: 138, demos: 182, dewen: 216, wrenfield: 244, clients: 284, glyphix: 314, process: 352, build: 402, care: 431, brief: 463 }
const RIGHT: Region = [0.42, -0.03, 0.52, 0.8], TOP: Region = [0, 0.25, 0.94, 0.5]
const SCREEN: Region = [0.36, -0.03, 0.62, 0.84], SCREEN_TALL: Region = [0, 0.24, 1, 0.52]
const SAND = '#dcc9ab', BLUE = '#27b0d3', LEAF = '#a7c957', AMBER = '#f2ae3d'
const LAST = STEP_GAP * 3
/** Where the scene sits on a short phone, where the words need more of the height. */
const SMALL: Record<string, Region> = { build: [0, 0.64, 0.55, 0.25], brief: [0, 0.72, 0.5, 0.18], process: [0, 0.46, 0.9, 0.36], craft: [0, 0.47, 0.9, 0.36], care: [0, 0.72, 0.6, 0.16] }
const STOPS: Record<string, Stop> = {
  hero: { x: X.hero, run: [0, 0], bg: C.redDeep, track: '#b01c2a', at: [0, 0, 0], size: [1, 1], yaw: -0.3, pitch: 0.16, wide: [0, 0, 1, 1], tall: [0, 0, 1, 1] },
  craft: { x: X.craft, run: [-3.4, 3.4], bg: '#17324a', track: '#2c5474', at: [0, 3.2, 0.4], size: [9, 6.6], yaw: -0.42, pitch: 0.13, wide: RIGHT, tall: [0, 0.3, 0.94, 0.5], tallSize: [9, 6.6] },
  's-page': { x: X.page, run: [-3, 3], bg: C.ivory, track: '#f8efe0', at: [0.1, 2.95, 0.6], size: [6, 7.1], yaw: -0.38, pitch: 0.17, wide: RIGHT, tall: TOP },
  's-business': { x: X.business, run: [-3.4, 3.4], bg: C.ivory, track: '#f8efe0', at: [0.35, 2.45, 0.6], size: [9.4, 6.4], yaw: -0.34, pitch: 0.2, wide: RIGHT, tall: TOP },
  's-interactive': { x: X.interactive, run: [-3.2, 3.2], bg: C.ivory, track: '#f8efe0', at: [0, 2.9, 1], size: [7.4, 7], yaw: -0.4, pitch: 0.13, wide: RIGHT, tall: TOP },
  's-custom': { x: X.custom, run: [-3.4, 3.4], bg: C.ivory, track: '#f8efe0', at: [1.1, 2.9, 0.6], size: [9.2, 7], yaw: -0.24, pitch: 0.14, wide: RIGHT, tall: TOP },
  demos: { x: X.demos, run: [-7.5, 11], bg: AMBER, track: '#fbd48a', at: [-0.2, 2.7, 1], size: [19.2, 7.2], yaw: -0.16, pitch: 0.12, wide: [0.45, -0.08, 0.53, 0.8], tall: [0, 0.24, 0.98, 0.5], tallSize: [21.4, 7.2] },
  'w-dewen': { x: X.dewen, run: [-3.6, 3.6], bg: '#10291f', track: '#245444', at: [0, 2.9, 0], size: [11.6, 6.4], yaw: -0.14, pitch: 0.09, wide: SCREEN, tall: SCREEN_TALL, tallSize: [11.8, 7] },
  'w-wrenfield': { x: X.wrenfield, run: [-3.8, 3.8], bg: SAND, track: '#cf9a63', at: [0, 3.55, 0.6], size: [10.8, 7.3], yaw: -0.2, pitch: 0.15, wide: SCREEN, tall: SCREEN_TALL, tallSize: [9.8, 7] },
  clients: { x: X.clients, run: [-5, 5], bg: '#d62839', track: '#b81f2e', at: [0, 2.3, 1], size: [15.4, 5.8], yaw: -0.16, pitch: 0.13, wide: [0.43, -0.1, 0.55, 0.74], tall: [0, 0.22, 0.98, 0.46], tallSize: [17, 5.8] },
  'w-glyphix': { x: X.glyphix, run: [-3.8, 3.8], bg: '#0c0d0c', track: '#2b2e27', at: [0.3, 3.55, 0.6], size: [9.6, 7.3], yaw: -0.2, pitch: 0.1, wide: SCREEN, tall: SCREEN_TALL, tallSize: [9.8, 7] },
  process: { x: X.process, run: [-1.8, LAST + 1.8], bg: LEAF, track: '#8fb043', at: [0.2, 2.1, 0.6], size: [14.6, 6], yaw: -0.2, pitch: 0.15, wide: [0.44, -0.36, 0.52, 0.78], tall: [0, 0.2, 0.94, 0.5], tallSize: [7.4, 5.4] },
  build: { x: X.build, run: [-3, 3], bg: BLUE, track: '#1c8fb0', at: [0, 3.1, 0.6], size: [6.2, 7.2], yaw: -0.34, pitch: 0.12, wide: RIGHT, tall: [0, 0.57, 0.8, 0.28] },
  care: { x: X.care, run: [-3.2, 3.2], bg: BLUE, track: '#1c8fb0', at: [0.1, 2.6, 0.5], size: [9.6, 5.9], yaw: -0.28, pitch: 0.2, wide: [0.44, -0.18, 0.5, 0.8], tall: [0, 0.6, 0.72, 0.28] },
  brief: { x: X.brief, run: [-6.6, -5], bg: C.redDeep, track: '#b01c2a', at: [-3.1, 3.15, 0.4], size: [8.2, 7.4], yaw: 0.26, pitch: 0.12, wide: [-0.52, 0, 0.42, 0.76], tall: [0, 0.62, 0.66, 0.28] },
}
/** Marbles lying on the track at each stop, from left to right: where, and how many in a row. The last of a row is the one that leaves. */
const ROWS: Record<string, [Row[], string[]]> = {
  craft: [[[-0.6, 1], [2, 2]], [AMBER, '#d62839', '#12a9cf']],
  's-page': [[[-0.2, 1], [2.4, 1]], ['#d62839', '#12a9cf']],
  's-business': [[[-1, 3], [3.4, 1]], ['#12a9cf', AMBER, '#d62839', '#6f9a2d']],
  's-interactive': [[[0, 1], [2.8, 1]], ['#6f9a2d', '#d62839']],
  's-custom': [[[-0.8, 2], [2.8, 1]], [AMBER, '#12a9cf', '#d62839']],
  demos: [[[-5.2, 1], [-2.4, 2]], ['#d62839', '#12a9cf', '#6f9a2d']],
  'w-dewen': [[[-0.4, 1], [2.4, 1]], [AMBER, '#d62839']],
  'w-wrenfield': [[[-1, 2], [2.6, 1]], ['#d62839', '#12a9cf', '#6f9a2d']],
  clients: [[[-2.8, 1], [0, 1], [2.8, 2]], ['#12a9cf', AMBER, '#a7c957', '#12a9cf']],
  'w-glyphix': [[[-0.4, 3]], ['#a7c957', AMBER, '#d62839']],
  process: [[[1, 1], [4.4, 1], [9, 1], [11.8, 1], [16.4, 2]], ['#d62839', '#12a9cf', AMBER]],
  build: [[[-0.4, 1], [2.2, 1]], [AMBER, '#d62839']],
  care: [[[-0.8, 2], [2.2, 1]], ['#d62839', AMBER, '#a7c957']],
}
/** How much further off the camera stands than a scene strictly needs. */
const BACK = 1.2, BACK_TALL = 1.1
const FOV = 28
// the fallback pictures in public/stills are this scene, framed on its own
const STILL = import.meta.env.DEV && new URLSearchParams(location.search).has('still')

export interface World {
  measure: (ranges: StopRange[]) => void
  scroll: (y: number) => void
  setParts: (p: PartId[]) => void
  onOrder: (f: (p: PartId[]) => void) => void
  /** Shows another screen of a site. False when there is none further that way and `stay` was not asked for. */
  shot: (id: string, d: number, wrap?: boolean) => boolean
  /** How many of the brief's questions are answered, and whether it was sent. */
  answered: (n: number) => void
  finish: (done: boolean) => void
  /** Something opaque lies over the whole scene, so there is nothing to draw. */
  cover: (on: boolean) => void
  onStop: (f: (id: string, p: number) => void) => void
  onOpen: (f: (id: string) => void) => void
  start: () => void
  /** Takes the scene apart and builds another. `swap` runs while nothing is standing. */
  travel: (id: string, swap: () => void) => Promise<void>
  here: () => string
  /** Whose the finger on the screen is, for src/ui/swipe.ts. */
  finger: () => '' | 'maybe' | 'toy' | 'page'
  /** Asks the page, frame by frame, whether the marble has a place in the form. */
  slot: (f: () => Slot | null) => void
}

export async function createWorld(host: HTMLElement, flat: HTMLElement, lang: string): Promise<World> {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.info.autoReset = false
  host.append(renderer.domElement)
  const canvas = renderer.domElement

  const scene = new THREE.Scene()
  scene.environment = studio(renderer)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 160)

  const sun = new THREE.DirectionalLight('#fff4e4', 2.3)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.radius = 5
  sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0004
  const SPAN = 11.5, sc = sun.shadow.camera; sc.left = sc.bottom = -SPAN; sc.right = sc.top = SPAN; sc.near = 1; sc.far = 48
  const fill = new THREE.HemisphereLight('#ffffff', '#ffffff', 0.4)
  const bulb = new THREE.PointLight('#ffb060', 0, 9, 1.7)
  scene.add(sun, sun.target, fill, bulb)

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

  /* ---------- track ---------- */
  const zones = Object.entries(STOPS).map(([id, s]) => ({ x: s.x + (id === 'process' ? LAST / 2 : 0), w: id === 'process' ? LAST / 2 : 0, c: new THREE.Color(s.track) }))
  const zc = new THREE.Color()
  const colorAt = (x: number) => {
    let i = zones.findIndex((z) => z.x > x); if (i < 0) return zones[zones.length - 1].c; if (i === 0) return zones[0].c
    const a = zones[i - 1], b = zones[i], x0 = a.x + a.w, x1 = b.x - b.w
    return zc.copy(a.c).lerp(b.c, smooth((x - x0) / (x1 - x0), 0.24, 0.42))
  }
  const H = PLINTH + R, Y = REST
  /* One soft bend per stop: in from the front left, under the words, and off to the right a little further back. */
  const bend = (x: number, more = 0): P[] => [[x - 9 - more, Y, 7.2], [x - 3, Y, 5.6], [x + 4, Y, 4.2]]
  const before: P[] = [[0, H, 0], [1.5, H, 0], [3.2, H - 0.25, 0.1], [7.5, 4.3, 0.9], [12, 2.1, 2.9], [15.5, 0.95, 4.9], ...bend(X.craft), ...bend(X.page), ...bend(X.business), ...bend(X.interactive), ...bend(X.custom), [X.demos - 13, Y, 6.8], [X.demos - 5, Y, 4.8]]
  const after: P[] = [[X.demos + 15, Y, 2.6], ...bend(X.dewen), ...bend(X.wrenfield), ...bend(X.clients, 4), ...bend(X.glyphix), [X.process - 11, Y, 7], [X.process - 4, Y, 5.4], [X.process + 2, Y, 4.5], [X.process + LAST / 2, Y, 4.6], [X.process + LAST + 3, Y, 4.4], ...bend(X.build), ...bend(X.care), [X.brief - 14, Y, 4], [X.brief - 9.8, Y, 3.6]]
  const demosO = X.demos + 6.9
  const track = buildTrack(before, { x: demosO, y: REST, height: 4.7, z0: 3.4, z1: 1.5 }, after, [[X.brief - 8.6, R + 0.02, 3.5], [X.brief - 7, R, 3.3], [X.brief - 2.6, R, 2.9], [X.brief - 0.5, R, 2], [X.brief + 0.15, R, 0.9], [X.brief, R, 0]], colorAt, 1.12)
  scene.add(track.mesh)
  const phys = new Physics(track.samples, R)
  const others = runners(track, Object.entries(ROWS).map(([id, [rows, colors]]) => ({ id, x: STOPS[id].x, run: STOPS[id].run, rows, colors, oneWay: id === 'craft' })))
  scene.add(others.mesh)
  phys.onKnock = (m, v) => { others.push(m as Runner, v); wake() }

  /* ---------- stations ---------- */
  const bridge = [new THREE.Group(), new THREE.Group()]
  const hero = wordmark('hero', X.hero, PLINTH, false, bridge), seat = wordmark('brief', X.brief, 0, true, [], () => phys.leave())
  /* The bridge the word stands on. Its sizes are in models/platform.py */
  const tables = [false, true].map((stacked, i) => { hero.setStacked(stacked); hero.group.add(bridge[i]); return { g: bridge[i], edge: { x0: hero.box.x0 - 0.75, x1: 1.05, z: 1.78 } } })
  // on the first look it comes up under the letters once the camera has moved clear of the words
  hero.stand = (k) => { for (const t of tables) t.g.position.y = -11 * (1 - smooth(k, 0, 0.75)) - 20 * (1 - smooth(intro, 0.3, 0.85)) }
  const works: Record<string, Work> = {
    dewen: workScreen(X.dewen, { id: 'dewen', shots: 5, body: '#1f4a39', at: [0, 3.75, -1.6], s: 0.84, props: (st) => dewenProps(st, phys) }),
    wrenfield: workScreen(X.wrenfield, { id: 'wrenfield', shots: 4, body: '#a8703d', at: [0, 4.85, -1.6], s: 0.84, props: wrenfieldProps }),
    glyphix: workScreen(X.glyphix, { id: 'glyphix', shots: 3, body: '#26292a', at: [0, 4.85, -1.6], s: 0.84, props: glyphixProps }),
  }
  const build = builder(X.build, phys)
  const stations: Station[] = [hero, craft(X.craft, phys), onePage(X.page), businessSite(X.business, phys), interactive(X.interactive), shopApp(X.custom), word('demos', X.demos - 3.9, 'DEMO', C.ink, 3.6, -0.4), works.dewen, works.wrenfield,
    word('clients', X.clients, lang === 'tr' ? 'CANLI' : 'LIVE', C.ivory, lang === 'tr' ? 2.95 : 3.7, 0), works.glyphix, numerals(X.process), build, servers(X.care), seat]
  const byId = new Map(stations.map((s) => [s.id, s]))
  const numbersSt = byId.get('process')!
  for (const s of stations) { scene.add(s.group); s.group.userData.wake = () => wake() }

  /* ---------- marble ---------- */
  const KEY = 'blok-marble'
  const recall = () => { try { return Number(localStorage.getItem(KEY) ?? -1) } catch { return -1 } }
  const remember = (n: number) => { try { localStorage.setItem(KEY, String(n)) } catch { /* private mode: a random one each time */ } }
  const asked = import.meta.env.DEV ? new URLSearchParams(location.search).get('ball') : null
  let kind = recall(); kind = kind < 0 ? Math.floor(Math.random() * DESIGNS) : (kind + 1 + Math.floor(Math.random() * (DESIGNS - 1))) % DESIGNS
  if (asked) kind = Number(asked); else if (STILL) kind = 0
  remember(kind)
  const ball = makeMarble(R, kind), marble = new THREE.Group()
  marble.add(ball.mesh); scene.add(marble); ball.mesh.rotation.set(0.35, 0.4, 0.5)
  let hop = 0, hopV = 0, squash = 0, squashV = 0, hopSpin = 0
  const poke = () => { hopV = 9.5; squashV = -5; hopSpin = 1; const n = (ball.design() + 1) % DESIGNS; ball.change(n); remember(n); wake() }
  /* From the track into the budget rail of the form and back. `ride` is how far it has jumped, 0 on the track and 1 in the rail */
  const off = rider(renderer, scene, camera, ball.mesh, [sun, fill, bulb])
  let slot: () => Slot | null = () => null, ride = 0, seated: Slot | null = null, crouch = 0

  /* ---------- scroll ---------- */
  let ranges: StopRange[] = [], y = 0, u = 0, uShown = -1, finished = 0, wantFinish = 0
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
  const read = (v: number) => { const i = Math.max(0, Math.min(ranges.length - 1, Math.floor(v))), f = v - i; return { i, id: ranges[i].id, nx: ranges[i + 1]?.id, p: Math.min(1, f * 2), tr: Math.max(0, f * 2 - 1) } }

  /* ---------- camera ---------- */
  let vw = 1, vh = 1, tall = false, intro = 0, introOn = false, hold = 0.95
  const heroPose = { cx: 0, cy: 0, w: 1 }
  /** On a phone: where the words of a stop begin, so the scene can stay above them. */
  const words = { hero: 0, build: 0, care: 0 }, HEAD = 64
  /** The header stands lower on the opening scene while an offer runs above it. */
  let heroHead = HEAD
  interface Pose { x: number; y: number; z: number; w: number; h: number; yaw: number; pitch: number; cx: number; cy: number; fw: number; fh: number }
  const pose = (id: string, p: number): Pose => {
    const s = STOPS[id], r: Region = STILL ? [0, 0, 0.84, 0.86] : tall && vh < (id === 'craft' || id === 'process' ? 780 : 700) && SMALL[id] ? SMALL[id] : tall ? s.tall : s.wide, size = (tall && s.tallSize) || s.size, at = (tall && s.tallAt) || s.at
    const o: Pose = { x: s.x + at[0], y: at[1], z: at[2], w: size[0], h: size[1], yaw: s.yaw + (p - 0.5) * 0.12, pitch: s.pitch + (id === 'hero' || id === 'brief' ? 0 : 0.05), cx: r[0], cy: r[1], fw: r[2], fh: r[3] }
    // squarer windows have less room beside the text
    if (!tall && !STILL && id !== 'hero' && vw / vh < 1.5) { const n = smooth(1.5 - vw / vh, 0, 0.2); o.fw *= 1 - 0.14 * n; o.fh *= 1 - 0.16 * n; o.cx += Math.sign(o.cx) * 0.07 * n }
    if (STILL && id === 'demos') o.w = 22
    if (STILL && (id === 'w-wrenfield' || id === 'w-glyphix')) { o.w *= 1.22; o.h *= 1.22; o.y += 0.35 }
    if (id !== 'hero' && !STILL) { const k = tall ? BACK_TALL : BACK; o.w *= k; o.h *= k }
    if (id === 'hero') {
      const b = hero.box
      o.x = X.hero + (b.x0 + b.x1) / 2; o.y = PLINTH + (b.y0 + b.y1) / 2; o.z = DEPTH / 2; o.w = b.x1 - b.x0; o.h = 0.01
      // it opens exactly on the flat word, then steps back until the whole table is in the picture
      const k = smooth(intro), unit = Math.min((heroPose.w * vw) / (b.x1 - b.x0) / 1.2, (words.hero - heroHead) / (b.y1 + PLINTH + 1.4)), full = tall ? (unit * (b.x1 - b.x0)) / vw : Math.min(0.5, (0.8 * vh * (b.x1 - b.x0)) / (SIZE + PLINTH) / vw)
      o.cx = lerp(heroPose.cx, tall ? 0.02 : 0.96 - full - 0.06, k); o.cy = lerp(heroPose.cy, tall ? 1 - (2 * (heroHead + (b.y1 / 2 + 0.7) * unit)) / vh : 0.3, k); o.fw = lerp(heroPose.w, full, k); o.fh = 1
      if (STILL) { o.cx = -0.02; o.cy = 0.36; o.fw = Math.min(0.62, (0.7 * vh * (b.x1 - b.x0)) / (SIZE + PLINTH) / vw) }
      o.yaw = lerp(0, tall ? -0.36 : -0.3, k); o.pitch = lerp(0, tall ? 0.14 : 0.17, k)
    }
    if (id === 'build') { const h = build.size(); const k = STILL ? 1 : tall ? BACK_TALL : BACK; o.h = Math.max(4.6, h + 0.9) * k; o.y = h / 2 + 0.05; o.w = 5.6 * k; if (tall && !STILL) { o.pitch += 0.1; const room = words.build - HEAD; o.fh = (room * 0.78) / vh; o.cy = 1 - (2 * (HEAD + room * 0.4)) / vh } }
    if (id === 'care' && tall && !STILL) { const room = words.care - HEAD; o.pitch += 0.08; o.fw = 0.9; o.fh = (room * 0.76) / vh; o.cy = 1 - (2 * (HEAD + room * 0.38)) / vh }
    if (STILL && (id === 'build' || id === 'care')) { o.w *= 1.4; o.h *= 1.4 }
    // the camera walks along the steps with the marble
    if (id === 'process') { const n = clamp01((p * 4 - 0.5) / 3) * 3, w = Math.min(2, Math.floor(n)), e = w + smooth(n - w, 0.2, 0.8); o.x = X.process + 0.2 + (tall ? STEP_GAP * e : lerp(STEP_GAP * 0.45, LAST - STEP_GAP * 0.45, e / 3)); numbersSt.group.userData.at = (o.x - X.process - 0.2) / STEP_GAP; numbersSt.group.userData.span = STILL ? [9, 10] : tall ? [0.25, 0.55] : [0.7, 0.95]; if (STILL) { o.x = X.process + LAST / 2 + 0.3; o.w = 24; numbersSt.group.userData.at = 0 } }
    return o
  }
  const mix = (a: Pose, b: Pose, t: number) => { const o = {} as Pose; for (const k in a) o[k as keyof Pose] = lerp(a[k as keyof Pose], b[k as keyof Pose], t); return o }
  const dir = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), centre = new THREE.Vector3(), seen = new THREE.Vector3()
  const sway = new THREE.Vector2(), TH = Math.tan((FOV * Math.PI) / 360)
  const aim = (o: Pose, still = false) => {
    const asp = vw / vh, d = Math.max(o.w / (2 * TH * asp * o.fw), o.h / (2 * TH * o.fh)), sw = still ? 0 : intro
    const yaw = o.yaw + sway.x * 0.07 * sw, pitch = Math.max(0, o.pitch + sway.y * 0.035 * sw)
    dir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
    centre.set(o.x, o.y, o.z)
    camera.position.copy(centre).addScaledVector(dir, d)
    camera.lookAt(centre)
    right.setFromMatrixColumn(camera.matrix, 0); up.setFromMatrixColumn(camera.matrix, 1)
    camera.position.addScaledVector(right, -o.cx * d * TH * asp).addScaledVector(up, -o.cy * d * TH)
    camera.near = Math.max(0.5, d - 24); camera.far = d + 60; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
  }
  /** Where a point lands on screen, and how large a marble there looks. */
  const look = (p: THREE.Vector3) => { seen.copy(p).applyMatrix4(camera.matrixWorldInverse); const depth = -seen.z; return { x: seen.x / (depth * TH * (vw / vh)), y: seen.y / (depth * TH), size: 1 / depth, depth } }
  /** Slides the camera just enough that the whole marble is in the picture. */
  const keep = (p: THREE.Vector3) => {
    const q = look(p), asp = vw / vh, ry = (R * 1.5) / (q.depth * TH), rx = ry / asp
    const top = 1 - ry - (tall ? 0.12 : 0.14), dx = q.x - THREE.MathUtils.clamp(q.x, -1 + rx, 1 - rx), dy = q.y - THREE.MathUtils.clamp(q.y, -1 + ry, top)
    if (!dx && !dy) return
    right.setFromMatrixColumn(camera.matrixWorld, 0); up.setFromMatrixColumn(camera.matrixWorld, 1)
    camera.position.addScaledVector(right, dx * q.depth * TH * asp).addScaledVector(up, dy * q.depth * TH); camera.updateMatrixWorld()
  }

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), pointer = new THREE.Vector2(), plane = new THREE.Plane(), hitP = new THREE.Vector3(), grip = new THREE.Vector3(), aimAt = new THREE.Vector3(), homeW = new THREE.Vector3(), sph = new THREE.Sphere()
  let hot: Toy | null = null, held: Toy | null = null, heldIn: Station | null = null, downAt = 0, moved = 0, sx = 0, sy = 0, dragX = 0, wait = 0, dirty = true
  type Hit = [Toy, Station, THREE.Vector3]
  let pressed: { hit: Hit | null; ball: boolean; other: Runner | null; touch: boolean; id: number; near: boolean; sure: boolean } | null = null
  /* A touch that starts on something that can be taken is kept from the browser at once, or it would turn into a scroll before the hand has shown what it wants.
     '' is the browser's, 'maybe' is undecided, 'toy' has taken it, and 'page' goes to the scrolling in src/ui/swipe.ts. */
  let claim: '' | 'maybe' | 'toy' | 'page' = ''
  let tapped: { t: number; x: number; y: number; hit: Hit | null } | null = null
  const loose = (h: Hit | null) => !!h && !h[0].fixed && !h[0].obj.userData.screen
  const trail: { t: number; x: number; y: number }[] = []
  const setNdc = (e: PointerEvent) => { ndc.set((e.clientX / vw) * 2 - 1, 1 - (e.clientY / vh) * 2); pointer.copy(ndc) }
  const onBall = () => { if (ride > 0) return Infinity; ray.setFromCamera(ndc, camera); sph.set(marble.position, R * (hoverOk ? 1.12 : 1.6)); return ray.ray.intersectSphere(sph, hitP) ? hitP.distanceTo(camera.position) : Infinity }
  const pick = (): [Toy, Station, THREE.Vector3] | null => {
    ray.setFromCamera(ndc, camera)
    const s = active
    if (!s || !s.group.visible) return null
    let best: [Toy, Station, THREE.Vector3] | null = null, bd = Infinity
    for (const t of s.toys) if (t.obj.visible) { const h = ray.intersectObject(t.obj, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = [t, s, h.point] } }
    return best && bd < onBall() + 0.001 ? best : null
  }
  /** The nearest thing that can be taken within `px` of the finger. */
  const pickNear = (x: number, y: number, px: number): Hit | null => {
    let best: Hit | null = null
    for (let r = 12; r <= px && !best; r += 12) for (let i = 0; i < 8 && !best; i++) {
      const a = (i / 8) * Math.PI * 2; ndc.set(((x + Math.cos(a) * r) / vw) * 2 - 1, 1 - ((y + Math.sin(a) * r) / vh) * 2)
      const h = pick(); if (loose(h)) best = h
    }
    ndc.set((x / vw) * 2 - 1, 1 - (y / vh) * 2)
    return best
  }
  /** Follows the hand. Near its own place on screen, a toy feels the pull of it. */
  const follow = () => {
    if (!held || !heldIn) return
    ray.setFromCamera(ndc, camera)
    if (!ray.ray.intersectPlane(plane, hitP)) return
    // the depth is the only thing that ends. There the toy slides along it and stays under the hand
    const [z0, z1] = phys.depth(held), z = hitP.z - grip.z, to = THREE.MathUtils.clamp(z, z0, z1) + grip.z
    if (z !== to - grip.z && Math.abs(ray.ray.direction.z) > 0.2) ray.ray.at((to - ray.ray.origin.z) / ray.ray.direction.z, hitP)
    aimAt.copy(hitP).sub(grip)
    if (heldIn === build) { const near = Math.abs(aimAt.x - X.build) < 3; if (near) { // where the hand points on the page itself, not on the nearer plane the row is carried in
      const k = (heldIn.group.position.z + held.home.z - camera.position.z) / (aimAt.z - camera.position.z); build.carry(held, camera.position.x + (aimAt.x - camera.position.x) * k - X.build, camera.position.y + (aimAt.y - camera.position.y) * k) } }
    homeW.copy(held.home).add(heldIn.group.position)
    const a = look(aimAt), h = look(homeW), asp = vw / vh, reach = heldIn === build ? 0.36 : Math.max(0.09, Math.min(0.2, (held.size * 0.55 * h.size) / TH)), d = Math.hypot((a.x - h.x) * asp, a.y - h.y)
    phys.drag(aimAt, phys.canHome(held) ? 1 - smooth(d, reach * 0.4, reach) : 0)
  }
  const take = (h: [Toy, Station, THREE.Vector3], e: PointerEvent) => {
    const [t, s, at] = h
    if (t.obj.userData.screen || t.fixed) { held = t; heldIn = s; return }
    if (phys.st !== s || !phys.grab(t)) return
    held = t; heldIn = s; if (claim) claim = 'toy'
    homeW.copy(t.pos).add(s.group.position); grip.copy(at).sub(homeW)
    // held a little nearer than it stood, so it passes in front of its neighbours
    const n = camera.getWorldDirection(new THREE.Vector3()).negate().setY(0).normalize(); homeW.copy(at).addScaledVector(n, 0.6)
    grip.addScaledVector(n, 0); plane.setFromNormalAndCoplanarPoint(n, homeW)
    if (e.pointerType !== 'touch') canvas.setPointerCapture(e.pointerId)
    document.documentElement.classList.add('grabbing'); follow(); wake()
  }
  addEventListener('pointermove', (e) => {
    setNdc(e)
    if (pressed && e.pointerId === pressed.id) {
      moved = Math.max(moved, Math.hypot(e.clientX - sx, e.clientY - sy))
      trail.push({ t: performance.now(), x: e.clientX, y: e.clientY }); if (trail.length > 8) trail.shift()
      if (!held && claim === 'maybe') {
        // after two taps it is always the toy. Otherwise a quick flick up or down is meant for the page, and anything slower or sideways for the toy
        const ms = performance.now() - downAt, fast = moved / Math.max(1, ms), upDown = Math.abs(e.clientY - sy) > Math.abs(e.clientX - sx) * 1.2
        if (pressed.sure ? moved > 3 : moved > 8 && (ms > 70 || moved > 28)) {
          clearTimeout(wait)
          if (pressed.sure || (pressed.near ? fast < 0.3 : !upDown || fast < 0.55)) take(pressed.hit!, e); else { claim = 'page'; pressed = null }
        }
      } else if (!held && pressed.hit && moved > (pressed.touch ? 7 : 4)) {
        // a screen follows a sideways finger a little, and leaves the scrolling to the page
        if (!pressed.touch || Math.abs(e.clientX - sx) > Math.abs(e.clientY - sy)) { clearTimeout(wait); take(pressed.hit, e) } else { clearTimeout(wait); pressed = null }
      }
      if (held?.obj.userData.screen) held.rvel.y += e.movementX * 0.012
      else follow()
    }
    dirty = true; wake()
  }, { passive: true })
  addEventListener('pointerdown', (e) => {
    if (e.target !== canvas || e.button || !e.isPrimary || trip) return
    setNdc(e); sx = dragX = e.clientX; sy = e.clientY; moved = 0; downAt = performance.now(); trail.length = 0
    let hit = pick(), near = false, sure = false
    const touch = e.pointerType === 'touch', ball = !hit && onBall() < Infinity; claim = ''
    const other = hit || ball ? null : (ray.setFromCamera(ndc, camera), others.hit(ray.ray, hoverOk ? 1.12 : 1.5)?.r ?? null)
    if (touch) {
      const again = tapped && downAt - tapped.t < 420 && Math.hypot(sx - tapped.x, sy - tapped.y) < 48 ? tapped : null; tapped = null
      if (again) {
        // the first tap may have sent it hopping, so the one that was tapped counts wherever it is by now
        const h = loose(hit) ? hit : again.hit && active!.toys.includes(again.hit[0]) ? again.hit : pickNear(sx, sy, 36)
        if (h && h !== hit) { const b = new THREE.Box3().setFromObject(h[0].obj); hit = [h[0], h[1], h === again.hit ? b.getCenter(new THREE.Vector3()) : h[2]] }
        sure = loose(hit)
      } else if (!hit && !ball && !other) { hit = pickNear(sx, sy, 12); near = !!hit }
      if (loose(hit)) claim = 'maybe'
    }
    pressed = { hit, ball, other, touch, id: e.pointerId, near, sure }
    if (hit && touch) wait = window.setTimeout(() => { if (pressed?.hit && moved < 9) take(pressed.hit, e) }, 190)
  })
  // this comes right after pointerdown, while the browser still waits to hear whose touch it is
  canvas.addEventListener('touchstart', (e) => { if (claim && e.cancelable) e.preventDefault() }, { passive: false })
  canvas.addEventListener('touchmove', (e) => { if ((held || claim) && e.cancelable) e.preventDefault() }, { passive: false })
  canvas.addEventListener('contextmenu', (e) => { if (held || pressed) e.preventDefault() })
  const letGo = (e: PointerEvent) => {
    clearTimeout(wait)
    const was = pressed, t = held; pressed = null; held = null; heldIn = null; claim = ''
    document.documentElement.classList.remove('grabbing')
    const quick = e.type === 'pointerup' && moved < (e.pointerType === 'touch' ? 12 : 6) && performance.now() - downAt < 450
    // remembered in case a second tap follows
    if (quick && e.pointerType === 'touch') tapped = { t: performance.now(), x: e.clientX, y: e.clientY, hit: loose(was?.hit ?? null) ? was!.hit : pickNear(e.clientX, e.clientY, 36) }
    const screen = (t ?? was?.hit?.[0])?.obj.userData.screen as Work | undefined
    if (screen) { const dx = e.clientX - dragX; if (Math.abs(dx) > 36) { if (e.pointerType !== 'touch') screen.go(dx < 0 ? 1 : -1) } else if (quick) openCb(screen.id) }
    else if (t && !t.fixed) {
      const now = performance.now(), q = trail.find((v) => now - v.t < 90) ?? trail[trail.length - 1], span = q ? Math.max(16, now - q.t) / 1000 : 1
      homeW.copy(t.pos).add(active!.group.position); const m = (2 * look(homeW).depth * TH) / vh
      const vx = q ? ((e.clientX - q.x) / span) * m : 0, vy = q ? ((q.y - e.clientY) / span) * m : 0
      right.setFromMatrixColumn(camera.matrixWorld, 0); camera.getWorldDirection(dir).setY(0).normalize()
      phys.drop(t, new THREE.Vector3(0, vy, 0).addScaledVector(right, vx).addScaledVector(dir, Math.max(0, vy) * 0.45))
      if (quick) t.onTap?.(t)
    } else if (quick && was?.ball) poke()
    else if (quick && was?.other) others.push(was.other, was.other.ahead ? 9 : -9)
    else if (quick && was?.hit) { const q = was.hit[0]; if (q.state === 'home') q.onTap?.(q); else if (q.body) { q.body.velocity.set(0, 7, 0); q.body.angularVelocity.set(2, 5, 1); q.body.wakeUp() } }
    dirty = true; wake()
  }
  addEventListener('pointerup', letGo); addEventListener('pointercancel', (e) => { if (pressed || held) letGo(e); claim = '' })
  document.addEventListener('pointerleave', () => { ndc.set(9, 9); pointer.set(0, 0); dirty = true; wake() })
  const hoverOk = matchMedia('(hover: hover)').matches

  /* ---------- from one scene straight to another ---------- */
  const OUT = 0.6, IN = 1.05
  let trip: { t: number; id: string; swapped: boolean; swap: () => void; done: () => void; set?: boolean; from: ReturnType<typeof look>; to: ReturnType<typeof look>; bg: string } | null = null
  let active: Station | null = hero

  /* ---------- drawing ---------- */
  const bgA = new THREE.Color(), bgB = new THREE.Color(), mPos = new THREE.Vector3(), mWas = new THREE.Vector3(), disp = new THREE.Vector3(), axis = new THREE.Vector3(), q = new THREE.Quaternion(), flat3 = new THREE.Vector3()
  let flying: [x: number, y: number, r: number, squash: number] | null = null
  let covered = false, raf = 0, tPrev = 0, clock = 0, awake = 0, first = true, running = false
  let dpr = Math.min(devicePixelRatio || 1, 1.5), slow = 0, fast = 0
  function wake() { awake = Math.max(awake, 3); if (!raf && running && !document.hidden) { tPrev = performance.now(); raf = requestAnimationFrame(frame) } }
  const sOf = (r: ReturnType<typeof read>) => {
    const a = runs[r.id]
    if (!r.nx || !r.tr) return lerp(a[0], a[1], r.id === 'process' || r.id === 'demos' ? r.p : smooth(r.p) * 0.5 + r.p * 0.5)
    // camera and marble cover the same share of the way, so neither leaves the other behind
    const A = STOPS[r.id], B = STOPS[r.nx], k = smooth(r.tr)
    return track.sAt(lerp(A.x + A.run[1], B.x + B.run[0], k))
  }
  /** Whether a place is in the picture, with room for a marble and its shadow. */
  const inView = (p: THREE.Vector3) => { const v = look(p), m = (R * 2.4 * v.size) / TH; return v.depth > 0 && Math.abs(v.y) < 1 + m && Math.abs(v.x) < 1 + (m * vh) / vw }
  /** Whether a loose toy has left what the visitor sees. On a phone the form covers the lower part. */
  const lost = (t: Toy, st: Station) => {
    const v = look(homeW.copy(t.pos).add(st.group.position)), m = (t.size * 0.4 * v.size) / TH, S = tall && st === seat ? (vh < 700 && SMALL.brief) || STOPS.brief.tall : null
    return v.depth < 1 || Math.abs(v.x) > 1 + (m * vh) / vw || v.y < (S ? S[1] - S[3] - 0.2 : -1) - m || (v.y > 1 + m && t.body?.sleepState === 2)
  }
  const sink = (v: number, x: number) => { for (const p of track.pieces) p.g.position.y = v <= 0 ? 0 : -11 * smooth(clamp01(v * 1.5 - Math.min(1, Math.abs(p.x - x) / 16) * 0.5)) }

  function frame(now: number) {
    raf = 0
    if (covered && !trip) { awake = 0; return }
    const raw = now - tPrev, dt = Math.min(0.05, Math.max(0.001, raw / 1000)); tPrev = now; clock += dt
    let busy = false
    if (trip) {
      trip.t += dt; busy = true
      if (!trip.swapped && trip.t >= OUT) { trip.swapped = true; for (const s of stations) if (s.id === trip.id) s.made = 0; trip.swap(); u = toU(y); intro = 1; if (trip.id === 'hero') hero.made = 0 }
    }
    const goal = toU(y)
    if (!trip) { u = Math.abs(goal - u) > 2.5 ? goal : u + (goal - u) * (1 - Math.exp(-dt * 11)); if (Math.abs(goal - u) > 0.0004) busy = true; else u = goal } else if (trip.swapped) u = goal
    // the solid letters hold still under the flat ones until those have faded
    if (introOn && intro < 1) { hold -= dt; if (hold <= 0) intro = Math.min(1, intro + dt / 1.7); busy = true }
    const tx = held ? sway.x : ndc.x > 1 ? 0 : pointer.x, ty = held ? sway.y : ndc.x > 1 ? 0 : pointer.y, e = 1 - Math.exp(-dt * 3.2)
    sway.x += (tx - sway.x) * e; sway.y += (ty - sway.y) * e; if (Math.abs(tx - sway.x) + Math.abs(ty - sway.y) > 0.004) busy = true

    const r = read(u), { i, id, nx, p, tr } = r, k = smooth(tr)
    const a = pose(id, p), o = nx && tr > 0 ? mix(a, pose(nx, 0), k) : a
    if (tr > 0) { const rise = Math.sin(k * Math.PI); o.w *= 1 + rise * 0.2; o.h *= 1 + rise * 0.2; o.pitch += rise * 0.06 }
    aim(o)

    // marble
    let s = sOf(r)
    finished += (wantFinish - finished) * (1 - Math.exp(-dt * 3)); if (Math.abs(wantFinish - finished) > 0.002) busy = true; else finished = wantFinish
    if (id === 'brief' && finished > 0) s = lerp(s, track.length, smooth(finished))
    track.at(s, mPos)
    if (introOn && !trip) keep(mPos)
    if (trip) {
      const m = smooth(trip.t / (OUT + IN * 0.75)), to = trip.swapped ? look(mPos) : trip.to, asp = vw / vh
      const nx2 = lerp(trip.from.x, to.x, m), ny = lerp(trip.from.y, to.y, m) + Math.sin(m * Math.PI) * 0.22, size = lerp(trip.from.size, to.size, m)
      flat3.set((nx2 * TH * asp) / size, (ny * TH) / size, -1 / size); mPos.copy(flat3.applyMatrix4(camera.matrixWorld))
      marble.quaternion.premultiply(q.setFromAxisAngle(axis.set(0.3, 0, -1).normalize(), dt * 7 * Math.sin(m * Math.PI)))
    }
    // the others on the track, and what the marble does to them
    if (trip) { if (trip.swapped && !trip.set) { trip.set = true; others.reset(s) } } else if (others.step(dt, s, inView)) { busy = true; dirty = true }
    if (!first) {
      disp.subVectors(mPos, mWas); const d = disp.length()
      if (d > 0.0005 && d < 6 && !trip && !ride) { axis.crossVectors(up.set(0, 1, 0), disp).normalize(); if (axis.lengthSq() > 0.5) marble.quaternion.premultiply(q.setFromAxisAngle(axis, d / R)) }
    }
    mWas.copy(mPos)
    if (hop > 0 || hopV > 0 || Math.abs(squash) + Math.abs(squashV) > 0.01) {
      busy = true
      hopV -= 30 * dt; hop += hopV * dt
      if (hop <= 0) { if (hopV < -2) { squashV = hopV * 0.6; hopV *= -0.32 } else hopV = 0; hop = 0 }
      squashV += (-squash * 420 - squashV * 13) * dt; squash += squashV * dt
      if (Math.abs(squash) + Math.abs(squashV) < 0.02) squash = squashV = 0
      const turn = Math.min(hopSpin, dt * 1.6); hopSpin -= turn; marble.quaternion.premultiply(q.setFromAxisAngle(axis.set(0.35, 1, 0).normalize(), turn * Math.PI * 2))
    }
    const sq = THREE.MathUtils.clamp(squash, -0.22, 0.22)
    marble.position.copy(mPos); marble.position.y += hop + sq * R * 0.5
    // squash along the world's up, whatever way the marble has rolled
    ball.mesh.scale.setScalar(1 + sq * 0.4); if (ball.tick(dt)) busy = true

    /* into the form: a jump off the track, and then it rolls in the rail as the answer changes */
    const want = !trip && !wantFinish && intro >= 1 && (id === 'brief' || (nx === 'brief' && tr > 0.94)) ? slot() : null
    if (want || ride > 0) {
      if (want && !seated) { squashV = -4.5; crouch = 0.12; seated = { ...want } }
      if (want && seated) {
        const g = ride < 1 ? 1 : 1 - Math.exp(-dt * (want.held ? 38 : 11)), dx = (want.x - seated.x) * g
        if (ride === 1 && Math.abs(want.x - seated.x) > 0.2) { busy = true; marble.quaternion.premultiply(q.setFromAxisAngle(axis.setFromMatrixColumn(camera.matrixWorld, 2), -dx / want.r)) }
        // sideways it rolls, down from the block at the end of the rail it drops, and it moves with the page at once
        seated = { x: Math.abs(want.x - seated.x) > 0.2 ? seated.x + dx : want.x, y: want.y, r: want.r, held: want.held }
      }
      if (crouch > 0) crouch -= dt; else { const was = ride; ride = clamp01(ride + (want ? dt : -dt) / 0.8); if (want && was < 1 && ride === 1) squashV = -7 }
      if (ride < 1 || !want) busy = true
      const k = smooth(ride), from = look(marble.position), to = seated!, px = vh / 2 / TH
      const r = lerp(R * from.size * px, to.r, k), sx2 = lerp(((from.x + 1) / 2) * vw, to.x, k), sy2 = lerp(((1 - from.y) / 2) * vh, to.y, k) - Math.sin(k * Math.PI) * Math.min(230, vh * 0.26)
      if (ride > 0) {
        const near = r / (R * px)
        marble.position.set((((sx2 / vw) * 2 - 1) * TH * (vw / vh)) / near, ((1 - (sy2 / vh) * 2) * TH) / near, -1 / near).applyMatrix4(camera.matrixWorld); marble.updateMatrixWorld()
        if (ride < 1) marble.quaternion.premultiply(q.setFromAxisAngle(axis.setFromMatrixColumn(camera.matrixWorld, 2), (want ? -1 : 1) * dt * 11 * Math.sin(k * Math.PI)))
        ball.mesh.scale.setScalar(1)
      }
      ball.mesh.castShadow = ride === 0; flying = k > 0.12 ? [sx2, sy2, r, ride === 1 ? sq : 0] : null
    } else { flying = null; seated = null }
    off.show(!!flying)

    /* colour */
    const homeBg = STOPS[id].bg
    bgA.set(homeBg); if (nx && tr > 0) bgA.lerp(bgB.set(STOPS[nx].bg), smooth(tr, ...(STOPS[id].turn ?? [0.36, 0.64])))
    if (trip) { const m = smooth(trip.t / (OUT + IN), 0.22, 0.55); bgA.set(trip.bg).lerp(bgB.set(STOPS[trip.id].bg), m) }
    bgMat.uniforms.c.value.copy(bgA); bgMat.uniforms.o.value.set(o.cx * 0.8, o.cy * 0.8 + 0.1); bgMat.uniforms.asp.value = vw / vh
    ball.uniforms.room.value.copy(bgA)
    const lum = bgA.r * 0.21 + bgA.g * 0.72 + bgA.b * 0.07
    floorMat.opacity = lerp(0.62, 0.26, smooth(lum, 0.02, 0.5))
    fill.color.copy(bgA).lerp(bgB.set('#ffffff'), 0.6); fill.groundColor.copy(bgA)
    scene.environmentIntensity = lerp(0.5, 0.75, smooth(lum, 0, 0.3))
    if (uShown !== u) { stopCb(id, tr > 0 ? 1 + tr : p); uShown = u }

    // light follows the view in whole texels so shadow edges hold still
    const texel = (SPAN * 2) / 1536, lx = Math.round(o.x / texel) * texel
    sun.position.set(lx - 7.5, o.y + 15, 12); sun.target.position.set(lx, Math.min(o.y, 7), 0); floor.position.x = lx

    /* stations */
    const now2 = nx && tr > 0.5 ? byId.get(nx)! : byId.get(id)!
    if (active !== now2) { active = now2; dirty = true; if (!active.ready && !active.failed) void upload(active) }
    shared.ground.value = active === hero ? PLINTH : 0
    if (active.ready && !trip && phys.st !== active) {
      const S = STOPS[active.id], w = ((tall && S.tallSize) || S.size)[0] / 2, extra = active === numbersSt ? LAST : 0
      phys.enter(active, active === hero ? { x0: hero.box.x0 - 1.2, x1: hero.box.x1 + 0.55, z0: -1.9, z1: 1.75 } : { x0: S.x + S.at[0] - w - 0.6, x1: S.x + S.at[0] + w + 0.8 + extra, z0: active.back ?? -4, z1: 6.4 }, others.at(active.id))
    }
    if (held) follow()
    if (!trip && phys.step(dt, ride ? mPos : marble.position)) { busy = true; dirty = true }
    const reach = o.w * 0.9 + 18
    for (const st of stations) {
      const n = ranges.findIndex((v) => v.id === st.id), cx = st.group.position.x + (st === numbersSt ? LAST / 2 : 0)
      const vis = st.ready && (trip ? n === i : Math.abs(cx - o.x) < reach + (st === numbersSt ? LAST / 2 : 0) && Math.abs(n - i) < 2)
      st.group.visible = vis
      if (!vis) continue
      const sp = n === i ? (tr > 0 ? 1 + tr : p) : n === i + 1 ? tr - 1 : n > i ? -1 : 2
      // put together on the way in, or as soon as the models arrive
      let made = 1
      if (trip && !trip.swapped) made = st.made < 1 ? st.made : 1 - trip.t / OUT
      else {
        if (st.made < 1 && (sp > -0.62 || first)) { st.made = first && st === hero ? 1 : Math.min(1, st.made + dt / IN); busy = true }
        made = Math.min(st.made, sp < 0 ? clamp01((sp + 0.62) / 0.54) : 1)
      }
      st.stand?.(made)
      const near = n === i || (n === i + 1 && tr > 0.5)
      if (st.update?.({ dt, t: clock, p: sp, near })) busy = true
      // nothing thrown out of the picture is gone for good
      if (st === phys.st && !trip && tr === 0 && n === i) for (const t of st.toys) {
        if (t.state === 'free' && lost(t, st)) { busy = true; t.away += dt; if (t.away > 1.3) phys.fetch(t) } else t.away = 0
      }
      for (const t of st.toys) { if (t.state === 'home' && t.rest(dt)) busy = true; t.place(Math.min(made, t.obj.userData.k ?? 1), clock) }
    }
    others.draw(trip ? (d) => track.pieceAt(d).position.y : () => 0, inView)
    if (trip) {
      sink(trip.swapped ? 1 - smooth((trip.t - OUT) / (IN * 0.9)) : smooth(trip.t / OUT), o.x)
      if (trip.t >= OUT + IN) { const f = trip.done; trip = null; sink(0, 0); dirty = true; f() }
    }

    // things you can touch
    if (dirty && !held) {
      dirty = false
      const h = ndc.x > 1 || !hoverOk || trip ? null : pick(), t = h?.[0] ?? null, onMarble = !t && !trip && hoverOk && ndc.x <= 1 && (onBall() < Infinity || (ray.setFromCamera(ndc, camera), !!others.hit(ray.ray, 1.12)))
      if (t !== hot) { if (hot) hot.hot = false; hot = t; if (hot) hot.hot = true; busy = true }
      canvas.style.cursor = onMarble || t?.obj.userData.screen ? 'pointer' : t && !t.fixed ? 'grab' : ''
    }
    if (first) first = false

    const room = works.wrenfield.group, lamp = room.userData.lamp as THREE.Object3D | undefined
    if (lamp && room.visible) { lamp.getWorldPosition(bulb.position); bulb.intensity = lamp.parent!.visible ? room.userData.lit : 0 } else bulb.intensity = 0
    renderer.info.reset()
    if (flying) off.draw(...flying, vw, vh)
    renderer.render(scene, camera)
    if (busy) awake = 3; else awake--
    if (raw > 0 && raw < 120 && busy) {
      if (raw > 21) { slow++; fast = 0 } else { fast++; if (fast > 90) slow = 0 }
      if (slow > 24 && dpr > 0.8) { dpr = Math.max(0.8, dpr * 0.84); slow = 0; renderer.setPixelRatio(dpr) }
    }
    if (import.meta.env.DEV || location.search.includes('stats')) (window as unknown as { __blok: object }).__blok = { u, dpr, scene, camera, marble, active, ride, phys, others: () => others.line().map((r) => ({ id: r.group.id, s: r.s, v: r.v, ahead: r.ahead, p: look(r.pos) })), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, awake, ball: look(marble.position), stop: active.id, toys: () => active!.toys.map((t) => ({ state: t.state, p: look(homeW.copy(t.loose ? t.pos : t.home).add(active!.group.position)), h: look(homeW.copy(t.home).add(active!.group.position)) })) }
    if (awake > 0 && !document.hidden) raf = requestAnimationFrame(frame)
  }
  /* models arrive in the order they will be seen, and are sent to the graphics card before they are needed */
  const upload = async (s: Station) => { await s.load(); if (s.ready) { await renderer.compileAsync(s.group, camera, scene).catch(() => {}); wake() } }
  let queue: Promise<void> | null = null
  const fetchAll = () => (queue ??= (async () => {
    const from = Math.max(0, read(toU(y)).i), order = [...stations.slice(from), ...stations.slice(0, from).reverse()]
    for (const s of order) await upload(s)
  })())

  const size = () => {
    vw = host.clientWidth; vh = host.clientHeight; tall = vw / vh < 0.9 || vw <= 860
    camera.aspect = vw / vh
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false)
    hero.setStacked(tall); seat.setStacked(true); if (phys.st === hero) phys.leave()
    tables.forEach((t, i) => { t.g.visible = tall === !!i }); hero.table = tables[tall ? 1 : 0].edge
    // the hero is framed so the solid letters land exactly on the flat ones
    const svg = flat.querySelector<SVGElement>(tall ? '.flat-stack' : '.flat-line')!, b = svg.getBoundingClientRect(), top = b.top + scrollY
    const vb = (svg as SVGSVGElement).viewBox.baseVal, k = b.width / vb.width
    const x1 = b.left + ((hero.box.x1 - hero.box.x0) / SIZE) * k, bottom = top + b.height - 0.0314 * k
    for (const id of ['hero', 'build', 'care'] as const) { const c = document.querySelector<HTMLElement>(`#${id} .copy`)!; words[id] = c.getBoundingClientRect().top - c.parentElement!.getBoundingClientRect().top }
    heroHead = HEAD + (document.querySelector<HTMLElement>('.offer-bar')?.offsetHeight ?? 0)
    heroPose.w = (x1 - b.left) / vw
    heroPose.cx = ((b.left + x1) / 2 / vw) * 2 - 1
    heroPose.cy = 1 - ((bottom - ((hero.box.y1 / SIZE) * k) / 2) / vh) * 2
    wake()
  }
  document.addEventListener('visibilitychange', () => wake())
  await hero.load()
  // without its letters there is no opening scene, and the page does better with the flat one
  if (!hero.ready) throw new Error('the opening scene did not load')

  // draw the first scene once, unseen: the graphics card prepares its shadows and materials now, not in the opening move
  const always: THREE.Object3D[] = []
  scene.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; always.push(o) } })
  hero.group.visible = true
  renderer.render(scene, camera)
  for (const o of always) o.frustumCulled = true

  return {
    measure: (r) => { ranges = r; size() },
    scroll: (v) => { y = v; dirty = true; wake() },
    setParts: (p) => build.set(p),
    onOrder: (f) => { build.onOrder = f },
    shot: (id, d, wrap = true) => { const w = works[id]; if (!w || (!wrap && (w.at() + d < 0 || w.at() + d >= w.shots))) return false; w.go(d); return true },
    cover: (on) => { if (covered !== on) { covered = on; if (!on) wake() } },
    answered: (n) => seat.fill!(n),
    finish: (d) => { wantFinish = d ? 1 : 0; if (d) seat.letters.forEach((t, i) => setTimeout(() => { if (t.state === 'home') t.hop(5.5, i === 2 ? 'z' : i === 3 ? 'y' : ''); wake() }, 900 + i * 130)); wake() },
    onStop: (f) => { stopCb = f; uShown = -1 },
    onOpen: (f) => { openCb = f },
    start: () => { running = true; u = toU(y); if (u > 0.3) { intro = 1; for (const s of stations) s.made = 0 } introOn = true; renderer.compile(scene, camera); wake(); setTimeout(fetchAll, 120) },
  finger: () => claim,
    slot: (f) => { slot = f },
    here: () => active?.id ?? 'hero',
    travel: (id, swap) => new Promise((done) => {
      const target = byId.get(id)!, n = ranges.findIndex((r) => r.id === id)
      void upload(target)
      const from = look(marble.position), was = pose(id, 0), at = new THREE.Vector3()
      aim(was, true); track.at(sOf({ i: n, id, nx: ranges[n + 1]?.id, p: 0, tr: 0 }), at)
      trip = { t: 0, id, swapped: false, swap, done, from, to: look(at), bg: '#' + bgMat.uniforms.c.value.getHexString() }
      // from here on it is the scene's again
      ride = 0; flying = seated = null; off.show(false); ball.mesh.castShadow = true
      wake()
    }),
  }
}
