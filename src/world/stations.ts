/* What stands at each stop. */
import * as THREE from 'three'
import { C, Toy, ball, box, clamp01, coin, disc, frame, glassPaint, glyph, glyphBox, lathe, lerp, paint, settle, smooth, station, type Station } from './kit'
import { R } from './track'
import { GLYPHS } from './glyphs'

export const SIZE = 3
export const DEPTH = 1.15
export const PLINTH = 5.6

/* ---------- the wordmark ---------- */

export interface Mark extends Station { box: { x0: number; x1: number; y0: number; y1: number }; letters: Toy[]; setStacked: (s: boolean) => void }

/** BLOK, placed so the full stop's seat is at the group's origin. */
export function wordmark(id: string, x: number, y: number, paints: THREE.Material): Mark {
  const st = station(id, x) as Mark
  st.group.position.y = y
  const dot = GLYPHS['.'], dotC = ((dot.b[0] + dot.b[2]) / 2) * SIZE
  st.letters = ['B', 'L', 'O', 'K'].map((ch) => {
    const t = new Toy(glyph(ch, SIZE, DEPTH, paints))
    const [x1, , x2] = glyphBox(ch, SIZE)
    t.half = (x2 - x1) / 2; t.pivot = SIZE / 2
    t.onTap = () => t.hop(6.5, ch === 'L' ? 'z' : ch === 'B' ? 'x' : 'y')
    st.group.add(t.obj); st.toys.push(t)
    return t
  })
  const plank = box(5.6, 0.16, DEPTH + 0.1, paint('#9c1522'), 0.05)
  st.group.add(plank)
  st.box = { x0: 0, x1: R, y0: 0, y1: SIZE }
  st.setStacked = (stacked) => {
    const w = (c: string) => GLYPHS[c].w * SIZE
    const mid = (c: string) => { const b = glyphBox(c, SIZE); return (b[0] + b[2]) / 2 }
    const start = stacked ? -(w('O') + w('K') + dotC) : -(w('B') + w('L') + w('O') + w('K') + dotC)
    const rowY = SIZE + 0.22
    const px: [number, number][] = stacked
      ? [[start + mid('B'), rowY], [start + w('B') + mid('L'), rowY], [start + mid('O'), 0], [start + w('O') + mid('K'), 0]]
      : [[start + mid('B'), 0], [start + w('B') + mid('L'), 0], [start + w('B') + w('L') + mid('O'), 0], [start + w('B') + w('L') + w('O') + mid('K'), 0]]
    st.letters.forEach((t, i) => { t.home.set(px[i][0], px[i][1], 0); t.update(0) })
    plank.visible = stacked
    plank.position.set(start + 2.95, SIZE + 0.1, 0)
    st.box = { x0: start, x1: R, y0: 0, y1: stacked ? rowY + SIZE : SIZE }
  }
  st.setStacked(false)
  st.update = () => {
    // letters shove their neighbours along the row instead of passing through them
    let pushed = false
    for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
      const a = st.letters[i], b = st.letters[j]
      if (Math.abs(a.home.y - b.home.y) > 1 || Math.abs(a.off.y - b.off.y) > SIZE * 0.85 || Math.abs(a.off.z - b.off.z) > DEPTH) continue
      const gap = b.home.x + b.off.x - a.home.x - a.off.x, over = a.half + b.half + 0.02 - gap
      if (over <= 0) continue
      const ka = a.held ? 0 : b.held ? 1 : 0.5
      a.off.x -= over * ka; b.off.x += over * (1 - ka)
      if (!a.held) a.vel.x = Math.min(a.vel.x, b.vel.x); if (!b.held) b.vel.x = Math.max(b.vel.x, a.vel.x)
      pushed = true
    }
    if (pushed) for (const t of st.letters) t.place()
    return false
  }
  return st
}

/* ---------- services: pages that stand up ---------- */

const white = () => paint(C.white, 0.5)

interface Relief { o: THREE.Object3D; z: number; d: number }
/** A web page as a thick card with its sections in relief. Hinged at the bottom edge. */
function page(w: number, h: number, accent: string) {
  const g = new THREE.Group(), rel: Relief[] = []
  const slab = box(w, h, 0.24, white(), 0.09); slab.position.y = h / 2
  g.add(slab)
  const add = (o: THREE.Object3D, x: number, y: number, depth = 0.2) => { o.position.set(x, y, 0); g.add(o); rel.push({ o, z: 0.12 + depth / 2, d: rel.length * 0.07 }); return o }
  const top = h - 0.36
  add(coin(0.11, 0.14, paint(accent)), -w / 2 + 0.34, top, 0.14)
  for (let i = 0; i < 3; i++) add(box(0.34, 0.1, 0.12, paint(C.ink), 0.05), w / 2 - 0.4 - i * 0.46, top, 0.12)
  return { g, rel, add, slab }
}
const rise = (rel: Relief[], k: number) => { for (const r of rel) r.o.position.z = lerp(-0.02, r.z, settle(clamp01(k * 1.7 - r.d))) }
const stand = (p: number, delay = 0) => settle(clamp01((p + 0.42 - delay) / 0.5))

export function onePage(x: number): Station {
  const st = station('s-page', x)
  const w = 3.9, { g, rel, add } = page(w, 6, C.red)
  const hero = add(box(w - 0.5, 1.75, 0.34, paint(C.red), 0.08), 0, 4.45, 0.34)
  const o = coin(0.62, 0.5, paint(C.ivory)); o.position.set(0.85, 0, 0.25); hero.add(o)
  const h1 = box(1.25, 0.2, 0.16, paint(C.ivory), 0.06); h1.position.set(-0.85, 0.32, 0.2); hero.add(h1)
  const h2 = box(0.9, 0.2, 0.16, paint(C.ivory), 0.06); h2.position.set(-1.02, 0.02, 0.2); hero.add(h2)
  const bt = box(0.7, 0.28, 0.2, paint(C.ink), 0.13); bt.position.set(-1.12, -0.42, 0.22); hero.add(bt)
  add(box(1.55, 1.05, 0.26, paint(C.cyan), 0.07), -0.92, 2.8, 0.26)
  add(box(1.55, 1.05, 0.26, paint(C.green), 0.07), 0.92, 2.8, 0.26)
  for (let i = 0; i < 3; i++) add(box([3, 2.6, 1.8][i], 0.13, 0.1, paint('#cfc8be'), 0.05), -1.7 + [3, 2.6, 1.8][i] / 2, 1.95 - i * 0.26, 0.1)
  add(box(w - 0.5, 0.62, 0.2, paint(C.ink), 0.07), 0, 0.72, 0.2)
  st.group.add(g)
  const toy = new Toy(o, o.position.clone(), o.rotation.clone(), 1, true); toy.onTap = () => { toy.vel.z = 9; toy.rot.y -= Math.PI * 2 }
  const toy2 = new Toy(bt, bt.position.clone(), bt.rotation.clone(), 1, true); toy2.onTap = () => { toy2.vel.z = 6 }
  st.toys.push(toy, toy2)
  st.update = ({ p }) => { g.rotation.x = -Math.PI / 2 * 0.985 * (1 - stand(p)); rise(rel, clamp01((p + 0.15) / 0.7)); return false }
  return st
}

export function businessSite(x: number): Station {
  const st = station('s-business', x)
  const accents = [C.red, C.cyan, C.green, C.ink, '#f0a63a', C.red]
  const pages = accents.map((a, i) => {
    const { g, rel, add } = page(2.9, 4.5, a)
    if (i === 0) {
      add(box(2.4, 1.25, 0.3, paint(a), 0.08), 0, 3.25, 0.3)
      add(box(0.7, 0.85, 0.22, paint('#e4dccf'), 0.06), -0.85, 1.95, 0.22); add(box(0.7, 0.85, 0.22, paint('#e4dccf'), 0.06), 0, 1.95, 0.22); add(box(0.7, 0.85, 0.22, paint('#e4dccf'), 0.06), 0.85, 1.95, 0.22)
      add(box(2.4, 0.13, 0.1, paint('#cfc8be'), 0.05), 0, 1.2, 0.1); add(box(1.6, 0.13, 0.1, paint('#cfc8be'), 0.05), -0.4, 0.95, 0.1)
      add(box(2.4, 0.4, 0.18, paint(C.ink), 0.06), 0, 0.45, 0.18)
    } else {
      add(box(2.4, 0.75, 0.26, paint(a), 0.07), 0, 3.5, 0.26)
      add(i % 2 ? coin(0.55, 0.26, paint(a)) : box(1.1, 1.1, 0.26, paint(a), 0.07), -0.62, 2.35, 0.26)
      for (let j = 0; j < 3; j++) add(box(1, 0.12, 0.1, paint('#cfc8be'), 0.05), 0.68, 2.65 - j * 0.28, 0.1)
      add(box(2.4, 0.9, 0.16, paint('#e4dccf'), 0.06), 0, 1.0, 0.16)
    }
    const holder = new THREE.Group(); holder.add(g)
    holder.position.set(-2.9 + i * 1.5, 0, 1.3 - i * 1.05)
    holder.rotation.y = -0.42
    st.group.add(holder)
    const toy = new Toy(holder, holder.position.clone(), holder.rotation.clone())
    toy.onTap = () => toy.hop(5.5, 'y')
    st.toys.push(toy)
    return { g, rel }
  })
  st.update = ({ p }) => {
    pages.forEach((q, i) => { q.g.rotation.x = -Math.PI / 2 * 0.985 * (1 - stand(p, i * 0.075)); rise(q.rel, clamp01((p + 0.12 - i * 0.07) / 0.6)) })
    return false
  }
  return st
}

const tinted = (color: string, body = 0.3) => glassPaint(color, body)

export function interactive(x: number): Station {
  const st = station('s-interactive', x)
  const g = new THREE.Group()
  const fr = frame(5.4, 5, 0.34, 0.36, white()); fr.position.y = 2.5; g.add(fr)
  const bar = box(4.74, 0.5, 0.2, paint(C.ink), 0.05); bar.position.set(0, 4.42, 0); g.add(bar)
  for (let i = 0; i < 3; i++) { const b = coin(0.1, 0.12, paint([C.red, C.green, C.cyan][i])); b.position.set(-2.1 + i * 0.32, 4.42, 0.12); g.add(b) }
  st.group.add(g)
  const cluster = new THREE.Group(); cluster.position.set(0, 2.15, 0); st.group.add(cluster)
  const defs: [THREE.Object3D, number, number, number][] = [
    [glyph('B', 1.5, 0.7, paint(C.red)), -1.15, -0.35, 0.9], [glyph('K', 1.35, 0.7, paint(C.ink)), 1.05, -1.25, 1.1],
    [coin(0.72, 0.6, tinted(C.cyan, 0.42)), 0.95, 0.85, 1.5], [glyph('L', 1.1, 0.6, paint(C.green)), -1.3, -1.55, 1.7], [ball(0.5, paint('#f0a63a', 0.25)), 0.05, 0.1, 2.3],
  ]
  defs.forEach(([o, dx, dy, dz], i) => {
    o.position.set(dx, dy, dz)
    const holder = new THREE.Group(); holder.add(o); cluster.add(holder)
    const toy = new Toy(o, o.position.clone(), o.rotation.clone(), 0.7, true); toy.onTap = () => { toy.rot.y -= Math.PI * 2; toy.vel.z = 5 }
    holder.userData = { i }
    st.toys.push(toy)
  })
  st.update = ({ p, t, near, reduced }) => {
    g.rotation.x = -Math.PI / 2 * 0.985 * (1 - stand(p))
    const out = smooth(p, -0.12, 0.45)
    cluster.children.forEach((h, i) => {
      const k = settle(clamp01(out * 1.8 - i * 0.16)), o = h.children[0]
      // each shape waits behind the frame and comes forward through it
      h.position.z = lerp(-defs[i][3] - 1.2, 0, k)
      h.position.y = lerp(-2.15 - defs[i][2] - 0.2, 0, smooth(k * 1.2)) + (reduced ? 0 : Math.sin(t * 0.9 + i * 1.7) * 0.09 * k)
      h.visible = p > -0.5
      if (!reduced) o.rotation.y += Math.sin(t * 0.5 + i) * 0.35
    })
    return near && !reduced
  }
  return st
}

export function shopApp(x: number): Station {
  const st = station('s-custom', x)
  const shelf = new THREE.Group(); shelf.position.set(-1.35, 0, 0); st.group.add(shelf)
  const back = box(4.2, 5, 0.2, white(), 0.08); back.position.set(0, 2.5, -0.55); shelf.add(back)
  for (let i = 0; i < 4; i++) { const b = box(4.2, 0.16, 1.2, white(), 0.06); b.position.set(0, 0.1 + i * 1.6, 0); shelf.add(b) }
  const goods: [THREE.Object3D, number, number][] = [
    [glyph('B', 0.95, 0.5, paint(C.red)), -1.3, 2], [disc(0.38, 0.95, paint(C.cyan)), 0, 2], [glyph('K', 0.95, 0.5, paint(C.ink)), 1.3, 2],
    [disc(0.5, 0.5, paint('#f0a63a')), -1.3, 1], [glyph('O', 0.95, 0.45, paint(C.green)), 0, 1],
    [glyph('L', 1, 0.5, paint(C.cyan)), 1.3, 1], [box(0.9, 0.8, 0.7, paint(C.green), 0.08), -1.3, 0], [glyph('4', 1, 0.5, paint(C.red)), 0, 0], [disc(0.42, 0.85, paint(C.ink)), 1.3, 0],
  ]
  goods.forEach(([o, gx, row]) => {
    const h = new THREE.Box3().setFromObject(o)
    o.position.set(gx, 0.18 + row * 1.6 - h.min.y, 0.05); shelf.add(o)
    const toy = new Toy(o, o.position.clone(), o.rotation.clone()); toy.onTap = () => toy.hop(3.2, 'y')
    st.toys.push(toy)
  })
  const dash = new THREE.Group(); dash.position.set(2.75, 0, 1); dash.rotation.y = -0.28; st.group.add(dash)
  const dg = new THREE.Group(); dash.add(dg)
  const slab = box(2.9, 3.3, 0.24, paint(C.ink, 0.5), 0.09); slab.position.y = 1.65; dg.add(slab)
  const bars = [0.6, 1.05, 0.8, 1.45].map((h, i) => { const b = box(0.4, 1, 0.3, paint([C.cyan, C.green, C.cyan, C.red][i]), 0.05); b.position.set(-0.93 + i * 0.62, 0.4, 0.2); dg.add(b); return { b, h } })
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 14, 48, Math.PI * 1.5), paint(C.green)); ring.position.set(-0.72, 2.6, 0.2); ring.rotation.z = Math.PI / 2; ring.castShadow = true; dg.add(ring)
  for (let i = 0; i < 3; i++) { const b = box([1.1, 0.9, 0.6][i], 0.12, 0.1, paint(C.ivory), 0.05); b.position.set(0.15 + [1.1, 0.9, 0.6][i] / 2, 2.85 - i * 0.26, 0.16); dg.add(b) }
  st.update = ({ p }) => {
    shelf.rotation.x = -Math.PI / 2 * 0.985 * (1 - stand(p)); dg.rotation.x = -Math.PI / 2 * 0.985 * (1 - stand(p, 0.12))
    bars.forEach(({ b, h }, i) => { const k = Math.max(0.12, h * settle(clamp01((p - i * 0.06) / 0.5))); b.scale.y = k; b.position.y = 0.32 + k / 2 })
    return false
  }
  return st
}

/* ---------- work: a screen and its props ---------- */

const SCREEN_VERT = /* glsl */ `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`
const SCREEN_FRAG = /* glsl */ `
uniform sampler2D a, b; uniform float k, on; varying vec2 vUv;
void main(){
  vec2 q=abs(vUv-.5)*vec2(6.96,4.35)-vec2(3.48,2.175)+.1; float r=length(max(q,0.))-.1; if(r>0.) discard;
  float e=smoothstep(0.,1.,k);
  vec3 c = vUv.x < 1.-e ? texture2D(a, vec2(vUv.x+e*.35, vUv.y)).rgb*(1.-.45*e) : texture2D(b, vec2(vUv.x-(1.-e), vUv.y)).rgb;
  gl_FragColor=vec4(c*on,1.);
  #include <colorspace_fragment>
}`

export interface Work extends Station { go: (d: number) => void; load: () => void; screen: Toy; url: string }
export function workScreen(id: string, x: number, shots: string[], body: string, props: (st: Station) => ((k: Parameters<NonNullable<Station['update']>>[0]) => boolean) | void): Work {
  const st = station('w-' + id, x) as Work
  const g = new THREE.Group(); st.group.add(g)
  const slab = box(7.3, 4.7, 0.34, paint(body, 0.35), 0.14)
  const holder = new THREE.Group(); holder.position.set(0, 3.15, 0); holder.add(slab)
  const blank = new THREE.DataTexture(new Uint8Array([20, 20, 20, 255]), 1, 1); blank.needsUpdate = true
  const mat = new THREE.ShaderMaterial({ vertexShader: SCREEN_VERT, fragmentShader: SCREEN_FRAG, uniforms: { a: { value: blank }, b: { value: blank }, k: { value: 0 }, on: { value: 0 } } })
  const face = new THREE.Mesh(new THREE.PlaneGeometry(6.96, 4.35), mat); face.position.z = 0.176; holder.add(face)
  g.add(holder)
  const foot = box(2.6, 0.8, 1.5, paint(body, 0.35), 0.1); foot.position.y = 0.4; g.add(foot)
  st.screen = new Toy(holder, holder.position.clone(), holder.rotation.clone(), 0.8, true)
  st.screen.obj.userData.screen = st
  st.toys.push(st.screen)
  const tex: (THREE.Texture | null)[] = shots.map(() => null)
  let cur = 0, want = 0, k = 0, dir = 1, loading = false, on = 0, auto = -1
  const loader = new THREE.TextureLoader()
  st.load = () => {
    if (loading) return
    loading = true
    shots.forEach((s, i) => loader.load(s, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; tex[i] = t; st.group.userData.wake?.() }))
  }
  st.go = (d) => { want += d; auto = -2; st.group.userData.wake?.() }
  const extra = props(st)
  const n = shots.length, mod = (i: number) => ((i % n) + n) % n
  st.update = (tick) => {
    const { p, dt } = tick
    if (p > -1.2) st.load()
    // scrolling through the stop turns the screens until the visitor takes over
    if (auto !== -2) { const a = Math.min(2, Math.floor(clamp01(p) * 3)); if (a !== auto) { want += auto < 0 ? 0 : a - auto; auto = a } }
    g.rotation.x = -Math.PI / 2 * 0.985 * (1 - stand(p))
    const lit = tex[mod(cur)] ? smooth(p, -0.2, 0.05) : 0
    on += (lit - on) * (1 - Math.exp(-dt * 7))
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

const bottle: [number, number][] = [[0, 0], [0.5, 0], [0.56, 0.06], [0.56, 1.25], [0.5, 1.42], [0.26, 1.56], [0.24, 1.72], [0, 1.72]]
const jar: [number, number][] = [[0, 0], [0.66, 0], [0.74, 0.07], [0.74, 0.62], [0.68, 0.7], [0, 0.7]]

export function dewenProps(st: Station) {
  const make = (kind: 'bottle' | 'jar', color: string, x: number, z: number, s: number) => {
    const g = new THREE.Group()
    const glass = lathe(kind, kind === 'bottle' ? bottle : jar, tinted(color, 0.14)); glass.renderOrder = 2
    const core = lathe(kind + 'in', (kind === 'bottle' ? bottle : jar).map(([a, b]) => [a * 0.84, 0.08 + b * (kind === 'bottle' ? 0.62 : 0.74)] as [number, number]), paint(color, 0.3))
    const cap = kind === 'bottle' ? disc(0.28, 0.55, paint('#101512', 0.35)) : disc(0.76, 0.34, paint('#101512', 0.35)); cap.position.y = kind === 'bottle' ? 1.98 : 0.87
    const collar = disc(kind === 'bottle' ? 0.3 : 0.77, 0.08, new THREE.MeshStandardMaterial({ color: '#c79a52', metalness: 0.9, roughness: 0.3 }), 0.02); collar.position.y = kind === 'bottle' ? 1.72 : 0.71
    g.add(core, glass, cap, collar); g.scale.setScalar(s); g.position.set(x, 0, z); st.group.add(g)
    const t = new Toy(g); t.onTap = () => t.hop(4.6, 'y'); st.toys.push(t)
  }
  make('bottle', '#e9a94e', 4.45, 0.7, 1.15); make('jar', '#7fe0a8', 3.35, 2.0, 0.95); make('bottle', '#a583f2', -4.4, 0.7, 0.95)
}

export function wrenfieldProps(st: Station) {
  const wood = paint('#a8703d', 0.55), cloth = paint('#f0e7d6', 0.95)
  const sofa = new THREE.Group()
  const p = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material, r = 0.14) => { const o = box(w, h, d, m, r); o.position.set(x, y, z); sofa.add(o) }
  p(3, 0.3, 1.25, 0, 0.32, 0, wood, 0.06); p(1.3, 0.36, 1.1, -0.67, 0.62, 0.05, cloth); p(1.3, 0.36, 1.1, 0.67, 0.62, 0.05, cloth)
  p(3, 0.85, 0.34, 0, 0.95, -0.52, cloth); p(0.32, 0.7, 1.25, -1.5, 0.72, 0, cloth); p(0.32, 0.7, 1.25, 1.5, 0.72, 0, cloth)
  for (const lx of [-1.3, 1.3]) for (const lz of [-0.45, 0.45]) p(0.12, 0.2, 0.12, lx, 0.1, lz, wood, 0.03)
  sofa.position.set(-4.7, 0, 1.0); sofa.rotation.y = 0.62; sofa.scale.setScalar(0.92); st.group.add(sofa)
  const t = new Toy(sofa); t.onTap = () => t.hop(3.4); st.toys.push(t)
  const lamp = new THREE.Group()
  const base = disc(0.4, 0.1, paint(C.ink)); base.position.y = 0.05
  const pole = disc(0.045, 3, paint(C.ink), 0.01); pole.position.y = 1.55
  const shadeM = new THREE.MeshStandardMaterial({ color: '#fff0d4', roughness: 0.8, emissive: '#ffb45e', emissiveIntensity: 0.9 })
  const shade = lathe('shade', [[0.42, 0.8], [0.72, 0], [0.7, 0], [0.4, 0.8]], shadeM); shade.position.y = 2.75; shadeM.side = THREE.DoubleSide
  lamp.add(base, pole, shade); lamp.position.set(4.5, 0, 0.5); st.group.add(lamp)
  const glow = new THREE.PointLight('#ffb060', 14, 7, 1.8); glow.position.set(4.5, 2.7, 0.9); st.group.add(glow)
  let lit = 1, target = 1
  const lt = new Toy(lamp); lt.onTap = () => { target = target ? 0 : 1; lt.rvel.z += 1.6 }; st.toys.push(lt)
  const table = new THREE.Group()
  const top = disc(0.8, 0.12, wood); top.position.y = 0.66; const leg = disc(0.3, 0.6, wood); leg.position.y = 0.3
  const vase = lathe('vase', [[0, 0], [0.16, 0], [0.24, 0.2], [0.12, 0.42], [0.14, 0.5], [0, 0.5]], paint('#5f6b52')); vase.position.y = 0.72
  table.add(top, leg, vase); table.position.set(3.1, 0, 2.0); st.group.add(table)
  const tt = new Toy(table); tt.onTap = () => tt.hop(3.6, 'y'); st.toys.push(tt)
  return ({ dt }: { dt: number }) => { lit += (target - lit) * (1 - Math.exp(-dt * 8)); shadeM.emissiveIntensity = lit * 0.9; glow.intensity = lit * 14; return Math.abs(target - lit) > 0.01 }
}

export function glyphixProps(st: Station) {
  const N = 9, bars: { m: THREE.MeshStandardMaterial; o: THREE.Mesh; ph: number }[] = []
  let kick = 0
  for (const side of [-1, 1]) for (let i = 0; i < N; i++) {
    const m = new THREE.MeshStandardMaterial({ color: '#1c2208', emissive: '#c8f135', emissiveIntensity: 0.4, roughness: 0.4 })
    const o = box(0.2, 1, 0.2, m, 0.09)
    const a = (i / (N - 1)) * 1.1
    o.position.set(side * (4.15 + Math.sin(a) * 2.6), 0, -0.3 + (1 - Math.cos(a)) * 4.2)
    st.group.add(o); bars.push({ m, o, ph: i * 0.55 + (side > 0 ? 0 : 0.4) })
    const t = new Toy(o); t.onTap = () => { kick = 1 }; st.toys.push(t)
  }
  return ({ t, dt, near, reduced }: { t: number; dt: number; near: boolean; reduced: boolean }) => {
    kick = Math.max(0, kick - dt * 0.9)
    const beat = reduced ? 0.4 : Math.pow(0.5 + 0.5 * Math.sin(t * 5.4), 6)
    bars.forEach((b) => {
      const lvl = reduced ? 0.5 + 0.3 * Math.sin(b.ph * 2) : clamp01(0.28 + 0.3 * Math.sin(t * 2.3 + b.ph * 2.1) * Math.sin(t * 1.1 - b.ph) + 0.35 * beat * Math.max(0, Math.cos(b.ph * 0.8)) + kick * 0.6)
      const h = 0.3 + lvl * 3.4
      b.o.scale.y = h; b.o.position.y = h / 2; b.m.emissiveIntensity = 0.25 + lvl * 1.5
    })
    return near && !reduced
  }
}

/* ---------- process: numerals ---------- */

export const STEP_GAP = 4.3
export function numerals(x: number): Station {
  const st = station('process', x)
  const base = new THREE.Color('#86a83f'), lit = new THREE.Color(C.ivory)
  const all = ['1', '2', '3', '4'].map((ch, i) => {
    const m = new THREE.MeshStandardMaterial({ color: base, roughness: 0.42 })
    const o = glyph(ch, 3.6, 1.3, m); o.position.set(i * STEP_GAP, 0, -0.4)
    st.group.add(o)
    const t = new Toy(o); t.onTap = () => t.hop(6, 'y'); st.toys.push(t)
    return { t, m, was: -1 }
  })
  st.update = ({ p, dt }) => {
    let moving = false
    all.forEach((n, i) => {
      const now = p * 4 > i + 0.04 ? 1 : 0
      if (n.was >= 0 && now !== n.was) { if (now) { n.t.vel.y = 4.6; n.t.rvel.z = -1.4 } moving = true }
      n.was = now
      const to = now ? lit : base
      n.m.color.lerp(to, 1 - Math.exp(-dt * 7))
      if (Math.abs(n.m.color.r - to.r) + Math.abs(n.m.color.b - to.b) > 0.004) moving = true
    })
    return moving
  }
  return st
}

/* ---------- care: three stacks ---------- */

export function stacks(x: number): Station {
  const st = station('care', x)
  const cols = [C.ivory, C.red, C.ink]
  ;[1, 3, 6].forEach((n, i) => {
    for (let j = 0; j < n; j++) {
      const o = disc(1.05, 0.56, paint(j % 2 ? C.ivory : cols[i]), 0.09)
      o.position.set((i - 1) * 2.7, 0.28 + j * 0.57, 0); st.group.add(o)
      const t = new Toy(o); t.onTap = () => { for (const q of st.toys) if (Math.abs(q.home.x - t.home.x) < 0.1 && q.home.y >= t.home.y) q.hop(3 + (q.home.y - t.home.y) * 0.9) }
      st.toys.push(t)
    }
  })
  return st
}
