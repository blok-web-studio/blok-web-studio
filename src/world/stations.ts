/* What stands at each stop. */
import * as THREE from 'three'
import { C, box, clamp01, smooth, station, type Station, type Tick } from './kit'
import { glass, plastic, toyMaterial } from './look'
import { loadModel, type Model } from './models'
import { GLYPHS, standing } from './glyphs'
import { shatter, type Vessel } from './shatter'
import { R } from './track'
import { Toy, type Physics, type ToyOptions } from './toys'

export const SIZE = 3, DEPTH = 1.15, PLINTH = 5.6, STEP_GAP = 7
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)

/** Stands one model part in the stop as a toy, at the place it has in the model unless told otherwise. */
function put(st: Station, m: Model, name: string, o: ToyOptions & { at?: [number, number, number]; yaw?: number; s?: number; mat?: THREE.Material } = {}) {
  const obj = m.parts.get(name)!.clone()
  if (o.mat) obj.material = o.mat
  if (o.s) obj.scale.multiplyScalar(o.s)
  obj.geometry.computeBoundingBox()
  if (o.yaw !== undefined) obj.rotation.set(0, o.yaw, 0)
  // `at` is where its underside stands
  if (o.at) { obj.position.set(0, 0, 0); obj.updateMatrixWorld(true); obj.position.set(o.at[0], o.at[1] - new THREE.Box3().setFromObject(obj, true).min.y, o.at[2]) }
  return add(st, obj, o)
}
function add(st: Station, obj: THREE.Object3D, o: ToyOptions = {}) {
  st.group.add(obj)
  const t = new Toy(obj, { tap: (q) => q.hop(q.on || q.bob ? 5 : 4.6, 'y'), ...o })
  st.toys.push(t)
  return t
}
/** Several parts that move as one, turning about their shared middle. */
function bundle(parts: THREE.Object3D[], at: [number, number, number], yaw = 0, s = 1) {
  const g = new THREE.Group(), b = new THREE.Box3()
  for (const p of parts) { p.updateMatrixWorld(true); b.expandByObject(p) }
  const c = b.getCenter(V(0, 0, 0))
  for (const p of parts) { p.position.sub(c); g.add(p) }
  g.position.set(at[0], at[1] + (c.y - b.min.y) * s, at[2]); g.rotation.y = yaw; g.scale.setScalar(s)
  return g
}
const pop = (t: Toy) => { t.vel.z = 7; t.rvel.z = (Math.random() - 0.5) * 3 }
const spread = <T,>(a: T[], from = 0.1, to = 1) => a.map((v, i) => [v, from + ((to - from) * i) / Math.max(1, a.length - 1)] as [T, number])

/* ---------- words in solid letters ---------- */

export interface Mark extends Station { box: { x0: number; x1: number; y0: number; y1: number }; letters: Toy[]; setStacked: (s: boolean) => void; fill?: (n: number) => void }
const glyphMid = (c: string) => { const b = GLYPHS[c].b; return [((b[0] + b[2]) / 2) * SIZE, (standing(c).k * (b[3] - b[1]) / 2) * SIZE] }

/** Letters with a hole or a missing corner are several boxes, so nothing rests on thin air. Shares of the half size. */
const HULLS: Record<string, [number, number, number, number][]> = {
  L: [[-0.36, 0, 0.64, 1], [0, -0.6, 1, 0.4]],
  O: [[0, 0, 0.99, 0.36], [0, 0, 0.36, 0.99], [0, 0, 0.73, 0.73]],
  D: [[-0.3, 0, 0.7, 0.98], [0.05, 0, 0.94, 0.6]], B: [[-0.1, 0, 0.88, 0.98], [0, 0, 0.98, 0.5]],
  V: [[0, 0.6, 0.96, 0.38], [0, 0, 0.55, 0.4], [0, -0.7, 0.24, 0.29]],
}
const hull = (ch: string, t: Toy) => { if (HULLS[ch]) t.boxes = HULLS[ch].map(([x, y, w, h]) => [t.mid.x + x * t.half.x, t.mid.y + y * t.half.y, t.mid.z, w * t.half.x, h * t.half.y, t.half.z * 0.96]); return t }

/** BLOK, placed so the full stop's seat is at the group's origin. */
export function wordmark(id: string, x: number, y: number, seats = false, bridge: THREE.Group[] = [], changed: () => void = () => {}): Mark {
  let stacked = false, count = seats ? 0 : 4
  const ghosts: THREE.Mesh[] = []
  const drop: number[] = [1, 1, 1, 1]
  const st = station(id, x, async () => {
    const [m, p] = await Promise.all([loadModel('letters'), bridge.length ? loadModel('platform') : null]), mat = toyMaterial({ ao: m.ao, tint: C.ivory })
    // what the word stands on: a bridge of building blocks, one as long as each way of setting the word
    if (p) ['long', 'short'].forEach((n, i) => { const o = p.parts.get(n)!; o.position.y -= PLINTH; bridge[i].add(o) })
    st.letters = ['B', 'L', 'O', 'K'].map((ch, i) => {
      const o = m.parts.get(ch)!.clone(); o.material = mat; o.position.set(0, 0, 0)
      // a hair narrower than the drawn letters, so a seam of shade shows between them
      const k = standing(ch).k; o.scale.set(0.986 * k, k, k)
      const t = add(st, o, { order: i / 3, tap: (q) => q.hop(6.5, ch === 'L' ? 'z' : ch === 'B' ? 'x' : 'y') })
      hull(ch, t)
      if (seats) { const g = new THREE.Mesh(o.geometry, plastic('#a51826', 0.7, 0)); g.scale.set(1, 1, 0.06); g.userData.k = standing(ch).k; g.receiveShadow = true; ghosts.push(g); st.group.add(g) }
      return t
    })
    if (seats) { st.toys.length = 0; for (const t of st.letters) t.obj.visible = false }
    st.setStacked(stacked)
  }) as Mark
  st.letters = []; st.group.position.y = y; st.ground = y
  st.box = { x0: 0, x1: R, y0: 0, y1: SIZE }
  st.setStacked = (v) => {
    stacked = v
    const w = (c: string) => GLYPHS[c].w * SIZE, dot = glyphMid('.')[0], line = SIZE + 0.05
    const start = v ? -(w('O') + w('K') + dot) : -(w('B') + w('L') + w('O') + w('K') + dot)
    const at: [number, number][] = v ? [[start, line], [start + w('B'), line], [start, 0], [start + w('O'), 0]] : [[start, 0], [start + w('B'), 0], [start + w('B') + w('L'), 0], [start + w('B') + w('L') + w('O'), 0]]
    st.letters.forEach((t, i) => { const c = glyphMid('BLOK'[i]); t.home.set(at[i][0] + c[0], at[i][1] + c[1], 0); ghosts[i]?.position.copy(t.home).setZ(-DEPTH / 2 - 0.06) })
    st.box = { x0: start, x1: R, y0: 0, y1: v ? line + SIZE : SIZE }
  }
  /** Drops letters into their seats until n of them stand there. */
  st.fill = (n) => {
    for (let i = count; i < n; i++) { drop[i] = 0; const t = st.letters[i]; if (t && !st.toys.includes(t)) st.toys.push(t) }
    if (n < count) for (let i = n; i < count; i++) drop[i] = 1
    count = n; changed(); st.group.userData.wake?.()
  }
  if (seats) st.stand = (k) => { const v = Math.max(0.001, smooth(k, 0, 0.6)); for (const g of ghosts) { g.scale.set(v * 0.955 * g.userData.k, v * 0.955 * g.userData.k, 0.06); g.visible = k > 0 } }
  if (seats) st.update = ({ dt, p }) => {
    let moving = false
    st.letters.forEach((t, i) => {
      if (i < count) { if (!st.toys.includes(t)) { st.toys.push(t); drop[i] = 0; changed() } if (p > -0.3 && drop[i] < 1) { drop[i] = Math.min(1, drop[i] + dt / 0.6); moving = true } } else if (st.toys.includes(t)) {
        drop[i] -= dt / 0.35; moving = true
        if (drop[i] <= 0) { st.toys.splice(st.toys.indexOf(t), 1); t.obj.visible = false; if (t.state !== 'home') { t.state = 'home' } changed() }
      }
      t.order = 0; t.obj.userData.k = Math.max(0, drop[i])
    })
    return moving
  }
  return st
}

/** A whole word on the floor: the sign that opens a part of the page. */
export function word(id: string, x: number, text: string, color: string, height: number, z: number): Station & { width: number } {
  const st = station(id, x, async () => {
    const m = await loadModel('letters'), mat = toyMaterial({ ao: m.ao, tint: color }), k = height / SIZE
    const ws = [...text].map((ch) => { const g = m.parts.get(ch)!.geometry; g.computeBoundingBox(); return (g.boundingBox!.max.x - g.boundingBox!.min.x) * k })
    let at = -(ws.reduce((a, b) => a + b, 0) + (ws.length - 1) * 0.32) / 2
    ;[...text].forEach((ch, i) => { hull(ch, put(st, m, ch, { mat, s: k, at: [at + ws[i] / 2, 0, z], yaw: 0, order: i / (ws.length - 1), tap: (t) => t.hop(6.5, i % 2 ? 'y' : 'x') })); at += ws[i] + 0.32 })
  }) as Station & { width: number }
  return st
}

/* ---------- services ---------- */

export const onePage = (x: number) => station('s-page', x, async (st) => {
  const m = await loadModel('page'), sheet = put(st, m, 'sheet', { order: 0 })
  // from the back to the front, each a little proud of what it is stuck to
  const depth = (n: string) => m.parts.get(n)!.position.z
  for (const [n, o] of spread(m.order.filter((q) => q !== 'sheet').sort((a, b) => depth(a) - depth(b)), 0, 1)) { const t = put(st, m, n, { on: sheet, order: o, pops: true, tap: pop }); t.home.z += /headline|button|sun/.test(n) ? 0.1 : 0.05 }
})

/** Six pages in a row like dominoes. Take, tap or knock one and the rest go down with it. */
export const businessSite = (x: number, phys: Physics) => Object.assign(station('s-business', x, async (st) => {
  const m = await loadModel('business'), pages: Toy[] = []
  const tip = (i: number, dir: 1 | -1) => { if (pages[i]?.state === 'home') { phys.release(pages[i]); phys.tip(pages[i], -dir) } }
  // from the front page to the last one
  const row = [...m.order].sort((a, b) => m.parts.get(b)!.position.z - m.parts.get(a)!.position.z)
  row.forEach((n, i) => pages.push(put(st, m, n, { order: 1 - i / (row.length - 1), domino: true, tap: () => { tip(i, 1); tip(i - 1, -1) } })))
  // a page goes over its thin foot, whatever stands out further up
  for (const t of pages) { const { mid, half } = t, foot = 0.1; t.boxes = [[mid.x, mid.y, mid.z, half.x * 0.98, half.y * 0.99, foot], [mid.x, mid.y + half.y * 0.15, mid.z, half.x * 0.8, half.y * 0.6, half.z * 0.95]] }
  // the page in the hand clips the one behind it and the one in front
  pages.forEach((t, i) => { t.onGrab = () => { tip(i + 1, 1); tip(i - 1, -1) } })
  // the last one needs room to lie down
}), { back: -11 })

export const interactive = (x: number) => station('s-interactive', x, async (st) => {
  const m = await loadModel('island')
  add(st, bundle([m.parts.get('frame')!.clone(), m.parts.get('sky')!.clone()], [0, 0, 0]), { order: 0 }).bears = true
  const land = put(st, m, 'island', { bob: 0.08, order: 0.45 })
  for (const [n, o] of spread(['house', 'tree1', 'tree2'], 0, 1)) put(st, m, n, { on: land, bob: 0.08, order: o, pops: true })
  put(st, m, 'cloud1', { bob: 0.1, phase: 1.4, order: 0.9, pops: true }); put(st, m, 'sun', { bob: 0.1, phase: 3, order: 1, pops: true, shape: 'ball' })
  // the island floats clear of the picture behind it
  for (const t of st.toys.slice(1)) t.home.z += 0.62
  st.update = ({ near }) => near
})

export const shopApp = (x: number) => station('s-custom', x, async (st) => {
  const m = await loadModel('shop'), c = m.parts.get('shelf')!.position
  const bx = (px: number, py: number, pz: number, a: number, b: number, d: number): [number, number, number, number, number, number] => [px - c.x, py - c.y, pz - c.z, a, b, d]
  const shelf = put(st, m, 'shelf', { order: 0, boxes: [bx(0, 0.15, 0, 2.7, 0.15, 0.85), bx(0, 1.925, -0.12, 2.55, 0.075, 0.62), bx(0, 3.475, -0.12, 2.55, 0.075, 0.62), bx(0, 2.7, -0.72, 2.65, 2.5, 0.08), bx(-2.58, 2.7, -0.05, 0.1, 2.5, 0.75), bx(2.58, 2.7, -0.05, 0.1, 2.5, 0.75)] })
  put(st, m, 'awning', { on: shelf, order: 0.35 }).home.y += 0.09
  const shapes: Record<string, ToyOptions['shape']> = { mug: 'cylinder', plant: 'cylinder', tin: 'cylinder', ballA: 'ball' }
  for (const [n, o] of spread(['gift', 'plant', 'letter3', 'mug', 'ballA', 'bag', 'letter1', 'tin', 'letter2'], 0, 1)) put(st, m, n, { on: shelf, order: o, pops: true, shape: shapes[n] })
  const board = put(st, m, 'board', { order: 0.3 })
  for (let i = 0; i < 4; i++) put(st, m, 'bar' + i, { on: board, order: i / 3, pops: true, tap: pop }).home.z += 0.06
})

/* ---------- work: a screen and its props ---------- */

const SCREEN_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
const SCREEN_FRAG = /* glsl */ `
uniform sampler2D a, b; uniform float k, on; varying vec2 vUv;
void main(){
  vec2 q=abs(vUv-.5)*vec2(6.96,4.35)-vec2(3.48,2.175)+.12; float r=length(max(q,0.))-.12; if(r>0.) discard;
  float e=smoothstep(0.,1.,k);
  vec3 c = vUv.x < 1.-e ? texture2D(a, vec2(vUv.x+e*.35, vUv.y)).rgb*(1.-.45*e) : texture2D(b, vec2(vUv.x-(1.-e), vUv.y)).rgb;
  gl_FragColor=vec4(c*on,1.);
  #include <colorspace_fragment>
}`

export interface Work extends Station { go: (d: number) => void; at: () => number; shots: number }
interface WorkSetup { id: string; shots: number; body: string; at: [number, number, number]; s?: number; props: (st: Station) => Promise<((k: Tick) => boolean) | void> }
export function workScreen(x: number, w: WorkSetup): Work {
  let extra: ((k: Tick) => boolean) | void
  const n = w.shots, tex: (THREE.Texture | null)[] = Array(n).fill(null)
  const blank = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1); blank.needsUpdate = true
  const mat = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, uniforms: { a: { value: blank }, b: { value: blank }, k: { value: 0 }, on: { value: 0 } } })
  const st = station('w-' + w.id, x, async () => {
    const m = plastic(w.body, 0.3), s = w.s ?? 1
    const body = box(7.6, 5, 0.42, m, 0.19)
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6.96, 4.35), mat); face.position.z = 0.216
    const head = new THREE.Group(); head.add(body, face); head.position.set(w.at[0], w.at[1], w.at[2]); head.scale.setScalar(s)
    head.userData.screen = st
    // a picture board on a block, not a monitor
    const bottom = w.at[1] - 2.5 * s, base = box(4.6 * s, bottom, 1.3, m, 0.16)
    base.position.set(w.at[0], bottom / 2, w.at[2])
    add(st, base, { fixed: true, order: 0, tap: () => {} })
    add(st, head, { fixed: true, order: 0.2, tap: () => {} })
    const loader = new THREE.TextureLoader()
    for (let i = 0; i < n; i++) loader.load(`/shots/${w.id}-${i}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[i] = t; st.group.userData.wake?.() })
    extra = await w.props(st)
  }) as Work
  let cur = 0, want = 0, k = 0, dir = 1, on = 0, auto = -1
  st.go = (d) => { want += d; auto = -2; st.group.userData.wake?.() }
  const mod = (i: number) => ((i % n) + n) % n
  st.at = () => mod(want); st.shots = n
  st.update = (tick) => {
    const { p, dt } = tick
    // scrolling through the stop turns the screens until the visitor takes over
    if (auto !== -2) { const a = Math.min(2, Math.floor(clamp01(p) * 3)); if (a !== auto) { want += auto < 0 ? 0 : a - auto; auto = a } }
    const lit = tex[mod(cur)] ? smooth(st.made, 0.4, 0.8) * smooth(p, -0.35, 0) : 0
    on += (lit - on) * (1 - Math.exp(-dt * 8))
    if (k > 0 || (want !== cur && tex[mod(cur + Math.sign(want - cur))])) {
      if (k === 0) dir = Math.sign(want - cur)
      k = Math.min(1, k + dt * (Math.abs(want - cur) > 1 ? 2.6 : 1.5))
      mat.uniforms.a.value = tex[mod(dir > 0 ? cur : cur - 1)]; mat.uniforms.b.value = tex[mod(dir > 0 ? cur + 1 : cur)]
      mat.uniforms.k.value = dir > 0 ? k : 1 - k
      if (k >= 1) { cur += dir; k = 0 }
    }
    if (k === 0 && tex[mod(cur)]) { mat.uniforms.a.value = tex[mod(cur)]; mat.uniforms.k.value = 0 }
    mat.uniforms.on.value = on
    const more = extra?.(tick) ?? false
    return more || k > 0 || want !== cur || Math.abs(lit - on) > 0.004
  }
  return st
}

export async function dewenProps(st: Station, phys: Physics) {
  const [m, labels] = await Promise.all([loadModel('vessels'), new THREE.TextureLoader().loadAsync('/models/labels.webp')])
  labels.colorSpace = THREE.SRGBColorSpace; labels.anisotropy = 8
  const print = new THREE.MeshStandardMaterial({ map: labels, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })
  // a bottle either side of the board and the low jar in front of it, each on its own stone
  const slab = (x: number, z: number, w: number) => { const t = put(st, m, 'stone', { at: [x, 0, z], yaw: 0, s: 1, order: 0.15, fixed: true, tap: () => {} }); t.scale0.set(w, 1, w); t.half.x *= w; t.half.z *= w; return t }
  const top = 0.42, stones: { x: number; z: number; r: number }[] = [], broken = shatter(st, phys, { stones, top, z0: -0.55, z1: 3 })
  // name, quarter of the label sheet, radius and height of its label, glass, place
  const make = (name: string, q: number, r: number, y: number, tint: string, color: string, body: number, at: [number, number, number], yaw: number, s: number, order: number, foot: number) => {
    const on = slab(at[0], at[2], foot); stones.push({ x: at[0], z: at[2], r: foot })
    const solid = m.parts.get(name)!.clone(), cap = m.parts.get(name + '_cap')!.clone(), shell = m.parts.get(name + '_glass')!.clone()
    shell.material = glass(tint, body); shell.renderOrder = 2; shell.castShadow = false
    const arc = Math.min(2.1, 1.5 / r * 0.62), h = (arc * r) / 1.6
    const g = new THREE.CylinderGeometry(r + 0.012, r + 0.012, h, 40, 1, true, -arc / 2, arc), uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + (q % 2)) / 2, (uv.getY(i) + (q < 2 ? 1 : 0)) / 2)
    const label = new THREE.Mesh(g, print); label.position.y = y; label.renderOrder = 3; label.userData.noBounds = true
    const toy = add(st, bundle([solid, cap, shell, label], [at[0], top + at[1], at[2]], yaw, s), { on, order, shape: 'cylinder', brittle: true, tap: (t) => t.hop(5, 'y') })
    const vessel: Vessel = { toy, shell, cap, tint, color, spill: r * s * 1.7 }
    toy.onBreak = () => broken.smash(vessel)
  }
  make('pump', 1, 0.54, 0.62, '#cdbcff', '#7a4be8', 0.1, [-4.75, 0, -0.5], 0.12, 1.8, 0.5, 1.3)
  make('jar', 2, 0.82, 0.34, '#e6fff0', '#8fd6a0', 0.14, [0.1, 0, 1.1], 0, 1.05, 0.65, 1.2)
  make('dropper', 0, 0.5, 0.52, '#ffd58a', '#f0a51e', 0.1, [4.75, 0, -0.5], -0.12, 1.85, 0.8, 1.3)
  return ({ dt }: Tick) => broken.update(dt)
}

export async function wrenfieldProps(st: Station) {
  const m = await loadModel('room'), lampMat = toyMaterial({ ao: m.ao })
  const at = (x: number, y: number, z: number): [number, number, number] => [x, y, z]
  const sofa = put(st, m, 'sofa', { at: at(-3.0, 0, 1.35), yaw: 0.34, s: 1.02, order: 0.25 })
  put(st, m, 'cushion1', { at: at(-4.15, 1.12, 1.75), yaw: 0.6, s: 0.95, on: sofa, order: 0.6, pops: true }); put(st, m, 'cushion2', { at: at(-1.75, 1.12, 0.95), yaw: 0.1, s: 0.95, on: sofa, order: 0.7, pops: true })
  put(st, m, 'plant', { at: at(4.95, 0, 0.1), yaw: 0, s: 1.25, order: 0.45, shape: 'cylinder' })
  let lit = 1, target = 1
  const lamp = put(st, m, 'lamp', { at: at(3.4, 0, 1.0), yaw: 0, s: 1.05, order: 0.5, mat: lampMat, tap: (t) => { target = target ? 0 : 1; t.rvel.z += 1.6 } })
  const table = put(st, m, 'table', { at: at(1.15, 0, 1.9), yaw: 0, s: 1.1, order: 0.4, shape: 'cylinder' })
  put(st, m, 'cup', { at: at(1.1, 0.88, 1.9), yaw: -0.5, s: 1.2, on: table, order: 0.9, shape: 'cylinder', pops: true })
  // the light itself lives in the scene the whole time: one that comes and goes makes every material compile again
  const glow = new THREE.Object3D(); lamp.obj.add(glow); glow.position.set(0, 0.95, 0.5); st.group.userData.lamp = glow
  return ({ dt }: Tick) => {
    const to = target * smooth(st.made, 0.7, 1)
    lit += (to - lit) * (1 - Math.exp(-dt * 8)); lampMat.userData.glow.value = 0.12 + lit * 0.88; st.group.userData.lit = lit * 16
    return Math.abs(to - lit) > 0.01
  }
}

/** Two notes and a level meter made of pucks on pegs: the app makes lights follow music. */
export async function glyphixProps(st: Station) {
  const m = await loadModel('note'), mats = [0, 1].map(() => toyMaterial({ ao: m.ao, coat: 0.7 }))
  let kick = 0
  const beatTap = (t: Toy) => { kick = 1; t.hop(4.5) }
  const notes = [put(st, m, 'pair', { at: [1.75, 0, 1.1], yaw: -0.2, s: 0.68, order: 0.6, mat: mats[0], tap: beatTap }), put(st, m, 'note', { at: [3.95, 0, 1.1], yaw: 0.1, s: 0.62, order: 0.8, mat: mats[1], tap: beatTap })]
  const S = 0.72, PEGS = 5, HIGH = 7, at = [-2.15, 0, 1.1]
  put(st, m, 'stand', { at: [at[0], 0, at[2]], yaw: 0, s: S, order: 0, fixed: true, tap: () => { kick = 1 } })
  const puck = m.parts.get('puck')!, H = 0.352 * S, lit = new THREE.Color('#d4ff3a'), dark = new THREE.Color('#4a5226'), c = new THREE.Color(), M = new THREE.Matrix4(), one = new THREE.Quaternion(), P = V(0, 0, 0), K = V(0, 0, 0)
  const pucks = new THREE.InstancedMesh(puck.geometry, toyMaterial({ ao: m.ao, coat: 0.7 }), PEGS * HIGH); pucks.castShadow = pucks.receiveShadow = true; pucks.frustumCulled = false; st.group.add(pucks)
  for (let i = 0; i < PEGS * HIGH; i++) pucks.setColorAt(i, dark)
  const level = Array(PEGS).fill(0) as number[]
  return ({ t, dt, near }: Tick) => {
    kick = Math.max(0, kick - dt * 0.9)
    const beat = Math.pow(0.5 + 0.5 * Math.sin(t * 5.4), 6), up = smooth(st.made, 0.6, 1)
    mats.forEach((q, i) => { q.userData.glow.value = 0.4 + 1.1 * Math.pow(0.5 + 0.5 * Math.sin(t * 5.4 - i * 1.3), 4) + kick * 1.5 })
    for (let i = 0; i < PEGS; i++) {
      const want = clamp01(0.36 + 0.3 * Math.sin(t * 2.3 + i * 1.2) * Math.sin(t * 1.1 - i * 0.6) + 0.3 * beat + kick * 0.5) * HIGH
      // a meter: up at once, down slowly
      level[i] = want > level[i] ? lerpTo(level[i], want, dt * 22) : lerpTo(level[i], want, dt * 5)
      for (let j = 0; j < HIGH; j++) {
        const k = i * HIGH + j, there = clamp01(up * (HIGH + 2) - j - i * 0.4), on = clamp01(level[i] - j)
        // the pucks lie on one another, so a lit one only changes colour
        P.set(at[0] + (-1.5 + i * 0.75) * S, 0.3 * S + (j + 0.5) * H + (1 - there) * 1.6, at[2]); K.setScalar(there > 0 ? S : 0.0001)
        pucks.setMatrixAt(k, M.compose(P, one, K)); pucks.setColorAt(k, c.copy(dark).lerp(lit, on))
      }
    }
    pucks.visible = up > 0; pucks.instanceMatrix.needsUpdate = true; pucks.instanceColor!.needsUpdate = true
    notes.forEach((n, i) => { if (n.state === 'home' && !n.vel.y && n.off.y === 0) n.obj.rotation.z = Math.sin(t * 2.7 + i) * 0.04 })
    return near
  }
}
const lerpTo = (a: number, b: number, k: number) => a + (b - a) * (1 - Math.exp(-k))

/* ---------- process: a numeral and a prop for each step ---------- */

export function numerals(x: number): Station {
  const base = new THREE.Color('#8fb043'), lit = new THREE.Color(C.ivory)
  let all: { t: Toy; prop: Toy; m: THREE.MeshPhysicalMaterial; was: number }[] = []
  const st = station('process', x, async () => {
    const [m, p] = await Promise.all([loadModel('letters'), loadModel('steps')])
    all = ['envelope', 'demo', 'tick', 'flag'].map((name, i) => {
      const mat = toyMaterial({ ao: m.ao, tint: '#8fb043' })
      const t = put(st, m, String(i + 1), { mat, s: 1.376, at: [i * STEP_GAP - 1.15, 0, -0.3], yaw: 0, order: i * 0.2, pops: true, tap: (q) => q.hop(6, 'y') })
      const prop = put(st, p, name, { at: [i * STEP_GAP + 1.95, 0, 0.35], yaw: -0.1, s: 0.95, pops: true, order: 0.3 + i * 0.2 })
      return { t, prop, m: mat, was: -1 }
    })
  })
  st.update = ({ p, dt }) => {
    let moving = false
    all.forEach((n, i) => {
      // only the step being read is lit
      const now = Math.min(3, Math.max(0, Math.floor(p * 4 - 0.04))) === i ? 1 : 0
      // only the steps that fit in the picture stand, so none is ever cut off at its edge
      const [full, gone] = (st.group.userData.span as [number, number] | undefined) ?? [9, 10]
      n.t.obj.userData.k = n.prop.obj.userData.k = 1 - smooth(Math.abs((st.group.userData.at ?? 0) - i), full, gone)
      if (n.was >= 0 && now !== n.was) { if (now) { if (n.t.state === 'home') { n.t.vel.y = 4.6; n.t.rvel.z = -1.4 } if (n.prop.state === 'home') n.prop.hop(5.4) } moving = true }
      n.was = now
      const to = now ? lit : base
      n.m.color.lerp(to, 1 - Math.exp(-dt * 7))
      if (Math.abs(n.m.color.r - to.r) + Math.abs(n.m.color.b - to.b) > 0.004) moving = true
    })
    return moving
  }
  return st
}

/* ---------- care: three stacks of servers ---------- */

export const stacks = (x: number) => station('care', x, async (st) => {
  const m = await loadModel('care'), S = 1.08, h = m.parts.get('ivory')!, H = (() => { h.geometry.computeBoundingBox(); const b = h.geometry.boundingBox!; return (b.max.y - b.min.y) * S })()
  const plans = [['ivory'], ['red', 'ivory', 'red'], ['ink', 'ivory', 'ink', 'ivory', 'ink', 'ivory']]
  plans.forEach((pucks, i) => {
    let under: Toy | undefined
    pucks.forEach((name, j) => {
      under = put(st, m, name, { at: [(i - 1) * 2.85, j * H, 0], yaw: 0, s: S, on: under, order: (i + j) / 7, shape: 'cylinder', tap: (t) => { for (const q of st.toys) if (Math.abs(q.home.x - t.home.x) < 0.2 && q.home.y >= t.home.y) q.hop(3 + (q.home.y - t.home.y) * 0.9) } })
    })
    if (i === 0) put(st, m, 'lock', { at: [-2.85, H, 0], yaw: 0.12, s: 1.05, on: under, order: 0.7 })
    if (i === 1) put(st, m, 'wrench', { at: [0, 3 * H, 0], yaw: -0.1, s: 0.86, on: under, order: 0.9 })
  })
})
