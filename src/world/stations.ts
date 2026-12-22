/* What stands at each stop. */
import * as THREE from 'three'
import { C, box, clamp01, smooth, station, type Station, type Tick } from './kit'
import { glass, plastic, toyMaterial } from './look'
import { loadModel, type Model } from './models'
import { GLYPHS } from './glyphs'
import { R } from './track'
import { Toy, type ToyOptions } from './toys'

export const SIZE = 3, DEPTH = 1.15, PLINTH = 5.6, STEP_GAP = 6.1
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
const glyphMid = (c: string) => { const b = GLYPHS[c].b; return [((b[0] + b[2]) / 2) * SIZE, ((b[1] + b[3]) / 2) * SIZE] }

/** Letters with a hole or a missing corner are several boxes, so nothing rests on thin air. Shares of the half size. */
const HULLS: Record<string, [number, number, number, number][]> = {
  L: [[-0.36, 0, 0.64, 1], [0, -0.6, 1, 0.4]],
  O: [[0, 0, 0.99, 0.36], [0, 0, 0.36, 0.99], [0, 0, 0.73, 0.73]],
  D: [[-0.3, 0, 0.7, 0.98], [0.05, 0, 0.94, 0.6]], B: [[-0.1, 0, 0.88, 0.98], [0, 0, 0.98, 0.5]],
  V: [[0, 0.6, 0.96, 0.38], [0, 0, 0.55, 0.4], [0, -0.7, 0.24, 0.29]],
}
const hull = (ch: string, t: Toy) => { if (HULLS[ch]) t.boxes = HULLS[ch].map(([x, y, w, h]) => [t.mid.x + x * t.half.x, t.mid.y + y * t.half.y, t.mid.z, w * t.half.x, h * t.half.y, t.half.z * 0.96]); return t }

/** BLOK, placed so the full stop's seat is at the group's origin. */
export function wordmark(id: string, x: number, y: number, seats = false, changed: () => void = () => {}): Mark {
  let stacked = false, count = seats ? 0 : 4
  const ghosts: THREE.Mesh[] = []
  const plank = box(5.6, 0.16, DEPTH + 0.1, plastic('#9c1522'), 0.05)
  const drop: number[] = [1, 1, 1, 1]
  const st = station(id, x, async () => {
    const m = await loadModel('letters'), mat = toyMaterial({ ao: m.ao, tint: C.ivory })
    st.letters = ['B', 'L', 'O', 'K'].map((ch, i) => {
      const o = m.parts.get(ch)!.clone(); o.material = mat; o.position.set(0, 0, 0)
      // a hair narrower than the drawn letters, so a seam of shade shows between them
      o.scale.set(0.986, 1, 1)
      const t = add(st, o, { order: i / 3, tap: (q) => q.hop(6.5, ch === 'L' ? 'z' : ch === 'B' ? 'x' : 'y') })
      hull(ch, t)
      if (seats) { const g = new THREE.Mesh(o.geometry, plastic('#a51826', 0.7, 0)); g.scale.set(1, 1, 0.06); g.receiveShadow = true; ghosts.push(g); st.group.add(g) }
      return t
    })
    if (seats) { st.toys.length = 0; for (const t of st.letters) t.obj.visible = false }
    st.setStacked(stacked)
  }) as Mark
  st.letters = []; st.group.position.y = y; st.ground = y; st.group.add(plank)
  st.box = { x0: 0, x1: R, y0: 0, y1: SIZE }
  st.setStacked = (v) => {
    stacked = v
    const w = (c: string) => GLYPHS[c].w * SIZE, dot = glyphMid('.')[0], line = SIZE + 0.22
    const start = v ? -(w('O') + w('K') + dot) : -(w('B') + w('L') + w('O') + w('K') + dot)
    const at: [number, number][] = v ? [[start, line], [start + w('B'), line], [start, 0], [start + w('O'), 0]] : [[start, 0], [start + w('B'), 0], [start + w('B') + w('L'), 0], [start + w('B') + w('L') + w('O'), 0]]
    st.letters.forEach((t, i) => { const c = glyphMid('BLOK'[i]); t.home.set(at[i][0] + c[0], at[i][1] + c[1], 0); ghosts[i]?.position.copy(t.home).setZ(-DEPTH / 2 - 0.06) })
    plank.visible = v; plank.position.set(start + 2.95, SIZE + 0.1, 0)
    st.box = { x0: start, x1: R, y0: 0, y1: v ? line + SIZE : SIZE }
  }
  /** Drops letters into their seats until n of them stand there. */
  st.fill = (n) => {
    for (let i = count; i < n; i++) { drop[i] = 0; const t = st.letters[i]; if (t && !st.toys.includes(t)) st.toys.push(t) }
    if (n < count) for (let i = n; i < count; i++) drop[i] = 1
    count = n; changed(); st.group.userData.wake?.()
  }
  if (seats) st.stand = (k) => { const v = Math.max(0.001, smooth(k, 0, 0.6)); for (const g of ghosts) { g.scale.set(v, v, 0.06); g.visible = k > 0 } plank.scale.set(v, v, v); plank.visible = stacked && k > 0 }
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
    let at = -(ws.reduce((a, b) => a + b, 0) + (ws.length - 1) * 0.2) / 2
    ;[...text].forEach((ch, i) => { hull(ch, put(st, m, ch, { mat, s: k, at: [at + ws[i] / 2, 0, z], yaw: 0, order: i / (ws.length - 1), tap: (t) => t.hop(6.5, i % 2 ? 'y' : 'x') })); at += ws[i] + 0.2 })
  }) as Station & { width: number }
  return st
}

/* ---------- services ---------- */

export const onePage = (x: number) => station('s-page', x, async (st) => {
  const m = await loadModel('page'), sheet = put(st, m, 'sheet', { order: 0 })
  const cursor = m.parts.has('cursor')
  for (const [n, o] of spread(m.order.filter((q) => q !== 'sheet' && q !== 'cursor'), 0.2, 0.9)) put(st, m, n, { on: sheet, order: o, tap: pop })
  if (cursor) put(st, m, 'cursor', { order: 1, on: sheet, tap: pop })
})

export const businessSite = (x: number) => station('s-business', x, async (st) => {
  const m = await loadModel('business'), rack = put(st, m, 'rack', { order: 0 })
  for (const [n, o] of spread(m.order.filter((q) => q !== 'rack').reverse(), 0.15, 1)) put(st, m, n, { on: rack, order: o, tap: (t) => t.hop(6.5) })
})

export const interactive = (x: number) => station('s-interactive', x, async (st) => {
  const m = await loadModel('island')
  const frame = bundle([m.parts.get('frame')!.clone(), m.parts.get('sky')!.clone()], [0, 0, 0]); frame.position.z = -0.05
  add(st, frame, { order: 0 })
  const land = put(st, m, 'island', { bob: 0.1, order: 0.25 })
  for (const [n, o] of spread(['house', 'tree1', 'tree2', 'tree3', 'bush'], 0.45, 0.85)) put(st, m, n, { on: land, bob: 0.1, order: o })
  put(st, m, 'cloud1', { bob: 0.12, phase: 1.4, order: 0.8 }); put(st, m, 'cloud2', { bob: 0.14, phase: 3, order: 0.85 })
  put(st, m, 'balloon', { bob: 0.2, phase: 2.2, order: 0.95 }); put(st, m, 'rocket', { bob: 0.16, phase: 4.1, order: 1, tap: (t) => { t.vel.y = 13; t.rot.y -= Math.PI * 2 } })
  st.update = ({ near }) => near
})

export const shopApp = (x: number) => station('s-custom', x, async (st) => {
  const m = await loadModel('shop'), c = m.parts.get('shelf')!.position
  const bx = (px: number, py: number, pz: number, a: number, b: number, d: number): [number, number, number, number, number, number] => [px - c.x, py - c.y, pz - c.z, a, b, d]
  const shelf = put(st, m, 'shelf', { order: 0, boxes: [bx(0, 0.15, 0, 2.7, 0.15, 0.85), bx(0, 1.925, -0.12, 2.55, 0.075, 0.62), bx(0, 3.475, -0.12, 2.55, 0.075, 0.62), bx(0, 2.7, -0.72, 2.65, 2.5, 0.08), bx(-2.58, 2.7, -0.05, 0.1, 2.5, 0.75), bx(2.58, 2.7, -0.05, 0.1, 2.5, 0.75)] })
  put(st, m, 'awning', { on: shelf, order: 0.3 })
  const round = new Set(['mug', 'plant', 'candle', 'teapot'])
  for (const [n, o] of spread(['gift', 'plant', 'bag', 'mug', 'candle', 'books', 'camera', 'headphones', 'teapot'], 0.4, 1)) put(st, m, n, { on: shelf, order: o, shape: round.has(n) ? 'cylinder' : 'box' })
  const till = put(st, m, 'till', { order: 0.35 })
  const bars = [0, 1, 2, 3].map((i) => put(st, m, 'bar' + i, { on: till, order: 0.6 + i * 0.12, tap: pop }))
  void bars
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

export interface Work extends Station { go: (d: number) => void }
interface WorkSetup { id: string; shots: number; body: string; at: [number, number, number]; s?: number; props: (st: Station) => Promise<((k: Tick) => boolean) | void> }
export function workScreen(x: number, w: WorkSetup): Work {
  let extra: ((k: Tick) => boolean) | void
  const n = w.shots, tex: (THREE.Texture | null)[] = Array(n).fill(null)
  const blank = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1); blank.needsUpdate = true
  const mat = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, uniforms: { a: { value: blank }, b: { value: blank }, k: { value: 0 }, on: { value: 0 } } })
  const st = station('w-' + w.id, x, async () => {
    const m = plastic(w.body, 0.3), s = w.s ?? 1
    const body = box(7.34, 4.73, 0.3, m, 0.15), lip = box(7.1, 4.49, 0.06, plastic('#0c0d0c', 0.2), 0.03), back = box(5.4, 3, 0.3, m, 0.14); back.position.z = -0.2
    lip.position.z = 0.14
    const face = new THREE.Mesh(new THREE.PlaneGeometry(6.96, 4.35), mat); face.position.z = 0.176
    const head = new THREE.Group(); head.add(body, lip, back, face); head.position.set(w.at[0], w.at[1], w.at[2]); head.rotation.x = -0.04; head.scale.setScalar(s)
    head.userData.screen = st
    const bottom = w.at[1] - 2.3 * s, neck = box(1.1, bottom + 0.7, 0.36, m, 0.12), foot = box(3.2, 0.2, 1.8, m, 0.09)
    neck.position.set(w.at[0], (bottom + 0.7) / 2, w.at[2] - 0.34 * s); foot.position.set(w.at[0], 0.1, w.at[2] - 0.2)
    const base = new THREE.Group(); base.add(neck, foot)
    add(st, base, { fixed: true, order: 0, tap: () => {} })
    add(st, head, { fixed: true, order: 0.2, tap: () => {} })
    const loader = new THREE.TextureLoader()
    for (let i = 0; i < n; i++) loader.load(`/shots/${w.id}-${i}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[i] = t; st.group.userData.wake?.() })
    extra = await w.props(st)
  }) as Work
  let cur = 0, want = 0, k = 0, dir = 1, on = 0, auto = -1
  st.go = (d) => { want += d; auto = -2; st.group.userData.wake?.() }
  const mod = (i: number) => ((i % n) + n) % n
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

export async function dewenProps(st: Station) {
  const [m, labels] = await Promise.all([loadModel('vessels'), new THREE.TextureLoader().loadAsync('/models/labels.webp')])
  labels.colorSpace = THREE.SRGBColorSpace; labels.anisotropy = 8
  const print = new THREE.MeshStandardMaterial({ map: labels, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })
  const stone = put(st, m, 'stone', { at: [0.1, 0, 2.2], yaw: 0.06, s: 1.12, order: 0, fixed: true, tap: () => {} })
  const top = stone.half.y * 2 - 0.05
  // name, quarter of the label sheet, radius and height of its label, glass, place
  const make = (name: string, q: number, r: number, y: number, tint: string, body: number, at: [number, number, number], yaw: number, s: number, order: number) => {
    const solid = m.parts.get(name)!.clone(), shell = m.parts.get(name + '_glass')!.clone()
    shell.material = glass(tint, body); shell.renderOrder = 2; shell.castShadow = false
    const arc = Math.min(2.1, 1.5 / r * 0.62), h = (arc * r) / 1.6
    const g = new THREE.CylinderGeometry(r + 0.012, r + 0.012, h, 40, 1, true, -arc / 2, arc), uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + (q % 2)) / 2, (uv.getY(i) + (q < 2 ? 1 : 0)) / 2)
    const label = new THREE.Mesh(g, print); label.position.y = y; label.renderOrder = 3; label.userData.noBounds = true
    add(st, bundle([solid, shell, label], [at[0], top + at[1], at[2]], yaw, s), { on: stone, order, shape: 'cylinder', tap: (t) => t.hop(5, 'y') })
  }
  make('airless', 3, 0.38, 0.86, '#ffd2c8', 0.1, [-3.0, 0, 1.75], 0.16, 1.9, 0.45)
  make('pump', 1, 0.52, 0.72, '#cdbcff', 0.1, [-1.3, 0, 2.2], 0.04, 1.86, 0.6)
  make('jar', 2, 0.82, 0.4, '#e6fff0', 0.14, [0.72, 0, 2.85], -0.06, 1.46, 0.75)
  make('dropper', 0, 0.46, 0.5, '#ffd58a', 0.1, [2.85, 0, 2.3], -0.12, 2.05, 0.9)
  put(st, m, 'sprig1', { at: [3.95, 0, 0.9], yaw: 0.2, s: 1.5, order: 0.95 }); put(st, m, 'sprig2', { at: [-4.1, 0, 0.8], yaw: -0.2, s: 1.35, order: 1 })
}

export async function wrenfieldProps(st: Station) {
  const m = await loadModel('room'), K = 1.3, lampMat = toyMaterial({ ao: m.ao })
  const at = (x: number, y: number, z: number): [number, number, number] => [x, y, z]
  put(st, m, 'rug', { at: at(0, 0, 1.7), yaw: undefined, s: 1.15, order: 0, fixed: true, tap: () => {} })
  const sofa = put(st, m, 'sofa', { at: at(-0.7, 0.06, 0.7), yaw: 0.05, s: K, order: 0.2 })
  const seat = 0.06 + 1.02 * K
  put(st, m, 'cushion1', { at: at(-2.35, seat, 0.75), yaw: 0.35, s: K, on: sofa, order: 0.55 }); put(st, m, 'cushion2', { at: at(0.85, seat, 0.75), yaw: -0.4, s: K, on: sofa, order: 0.6 })
  put(st, m, 'chair', { at: at(3.35, 0.04, 2.0), yaw: -0.75, s: K, order: 0.35 })
  put(st, m, 'plant', { at: at(-4.35, 0, 0.3), yaw: 0, s: K, order: 0.45, shape: 'cylinder' })
  let lit = 1, target = 1
  const lamp = put(st, m, 'lamp', { at: at(2.5, 0.04, 0.1), yaw: 0, s: K, order: 0.5, mat: lampMat, tap: (t) => { target = target ? 0 : 1; t.rvel.z += 1.6 } })
  const table = put(st, m, 'table', { at: at(-0.5, 0.06, 2.75), yaw: 0.05, s: K, order: 0.65 }), y = 0.06 + 0.83 * K
  put(st, m, 'books', { at: at(-1.05, y, 2.7), yaw: 0.3, s: K, on: table, order: 0.85 }); put(st, m, 'cup', { at: at(0.25, y, 2.85), yaw: -0.5, s: K, on: table, order: 0.95, shape: 'cylinder' })
  // the light itself lives in the scene the whole time: one that comes and goes makes every material compile again
  const glow = new THREE.Object3D(); lamp.obj.add(glow); glow.position.set(-0.55, 1.0, 0.25); st.group.userData.lamp = glow
  return ({ dt }: Tick) => {
    const to = target * smooth(st.made, 0.7, 1)
    lit += (to - lit) * (1 - Math.exp(-dt * 8)); lampMat.userData.glow.value = 0.12 + lit * 0.88; st.group.userData.lit = lit * 16
    return Math.abs(to - lit) > 0.01
  }
}

export async function glyphixProps(st: Station) {
  const m = await loadModel('phone')
  const strips = m.order.filter((n) => n.startsWith('strip')).sort().map((n) => { const o = m.parts.get(n)!.clone(), mat = toyMaterial({ ao: m.ao, coat: 0 }); o.material = mat; o.castShadow = false; return { o, k: mat.userData.glow as { value: number } } })
  // the strips light on their own, so the plastic under them stays dark
  for (const s of strips) { const c = s.o.geometry.getAttribute('col'); const g = s.o.geometry.clone(), a = new Float32Array(c.count * 4); for (let i = 0; i < c.count; i++) a.set([c.getX(i), c.getY(i), c.getZ(i), 0], i * 4); g.setAttribute('col', new THREE.BufferAttribute(a, 4)); s.o.geometry = g }
  let kick = 0
  const beatTap = (t: Toy) => { kick = 1; t.hop(4) }
  add(st, bundle([m.parts.get('phone')!.clone(), ...strips.map((s) => s.o)], [3.3, 0, 1.6], -0.32, 0.98), { order: 0.5, tap: beatTap })
  const speaker = put(st, m, 'speaker', { at: [-3.5, 0, 1.6], yaw: 0.38, s: 1.12, order: 0.65, tap: beatTap })
  put(st, m, 'buds', { at: [0.2, 0, 2.9], yaw: 0.2, s: 1.05, order: 0.85 })
  const barM = Array.from({ length: 13 }, () => new THREE.MeshStandardMaterial({ color: '#161a08', emissive: '#c8f135', emissiveIntensity: 0.4, roughness: 0.4 }))
  const bars = barM.map((mat, i) => { const o = box(0.24, 1, 0.24, mat, 0.11); o.position.set(-1.75 + i * 0.3, 0, 0.9); o.castShadow = false; st.group.add(o); return o })
  return ({ t, dt, near }: Tick) => {
    kick = Math.max(0, kick - dt * 0.9)
    const beat = Math.pow(0.5 + 0.5 * Math.sin(t * 5.4), 6), up = smooth(st.made, 0.7, 1)
    strips.forEach((s, i) => { const l = clamp01(0.18 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 5.4 - i * 1.1), 3) + 0.4 * beat + kick); s.k.value = (0.1 + l * 1.25) * up })
    bars.forEach((o, i) => { const l = clamp01(0.25 + 0.3 * Math.sin(t * 2.3 + i * 1.2) * Math.sin(t * 1.1 - i * 0.6) + 0.35 * beat * Math.max(0, Math.cos((i - 6) * 0.45)) + kick * 0.5), h = 0.26 + l * 2 * up; o.scale.y = h; o.position.y = h / 2; barM[i].emissiveIntensity = (0.25 + l * 1.5) * up })
    if (speaker.state === 'home') speaker.off.z = beat * 0.04
    return near
  }
}

/* ---------- process: a numeral and a prop for each step ---------- */

export function numerals(x: number): Station {
  const base = new THREE.Color('#8fb043'), lit = new THREE.Color(C.ivory)
  let all: { t: Toy; prop: Toy; m: THREE.MeshPhysicalMaterial; was: number }[] = []
  const st = station('process', x, async () => {
    const [m, p] = await Promise.all([loadModel('letters'), loadModel('steps')])
    all = ['envelope', 'laptop', 'list', 'flag'].map((name, i) => {
      const mat = toyMaterial({ ao: m.ao, tint: '#8fb043' })
      const t = put(st, m, String(i + 1), { mat, s: 1.3, at: [i * STEP_GAP - 1.15, 0, -0.3], yaw: 0, order: i * 0.2, tap: (q) => q.hop(6, 'y') })
      const prop = put(st, p, name, { at: [i * STEP_GAP + 1.55, 0, 1.0], yaw: -0.22, s: name === 'flag' ? 1.12 : 1.08, order: 0.3 + i * 0.2 })
      return { t, prop, m: mat, was: -1 }
    })
  })
  st.update = ({ p, dt }) => {
    let moving = false
    all.forEach((n, i) => {
      const now = p * 4 > i + 0.04 ? 1 : 0
      // steps the camera has passed come apart, so they never stand behind the words
      n.t.obj.userData.k = n.prop.obj.userData.k = 1 - smooth((st.group.userData.at ?? 0) - i, 0.78, 1.12)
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
  const m = await loadModel('care'), S = 1.12, h = m.parts.get('ivory')!, H = (() => { h.geometry.computeBoundingBox(); const b = h.geometry.boundingBox!; return (b.max.y - b.min.y) * S })()
  const plans = [['ivory'], ['red', 'ivory', 'red'], ['ink', 'ivory', 'ink', 'ivory', 'ink', 'ivory']]
  plans.forEach((pucks, i) => {
    let under: Toy | undefined
    pucks.forEach((name, j) => {
      under = put(st, m, name, { at: [(i - 1) * 2.85, j * (H - 0.03), 0], yaw: 0.05 * ((j * 7) % 3 - 1), s: S, on: under, order: (i + j) / 7, shape: 'cylinder', tap: (t) => { for (const q of st.toys) if (Math.abs(q.home.x - t.home.x) < 0.2 && q.home.y >= t.home.y) q.hop(3 + (q.home.y - t.home.y) * 0.9) } })
    })
    if (i === 0) put(st, m, 'lock', { at: [-2.85, H - 0.02, 0], yaw: 0.12, s: 1.05, on: under, order: 0.7 })
    if (i === 1) put(st, m, 'wrench', { at: [0, 3 * (H - 0.03), 0], yaw: -0.1, s: 0.86, on: under, order: 0.9 })
  })
})
