/* How a site is built, told with a toy page: plain blocks, then colour, then something in 3D, then the same page laid out narrow. */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { C, box, clamp01, lerp, mesh, smooth, station, type Station } from './kit'
import { plastic } from './look'
import { loadModel } from './models'
import { Toy, type Physics } from './toys'

type Box4 = [x: number, y: number, w: number, h: number]
/** A rounded slab whose size can change without its corners changing shape. */
export function slab(w: number, h: number, d: number, r: number, m: THREE.Material) {
  const b = r * 2 + 0.02, g = new RoundedBoxGeometry(b, b, d, 4, Math.min(r, d / 2.05)), base = Float32Array.from(g.getAttribute('position').array), pos = g.getAttribute('position') as THREE.BufferAttribute
  const o = mesh(g, m), last = [0, 0]
  // the corners as seen from the front are rounder than the edge
  const e = Math.min(r, d / 2.05), nor = g.getAttribute('normal') as THREE.BufferAttribute
  if (r > e) { const k = b / 2 - r; for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1], ax = Math.abs(x) - k, ay = Math.abs(y) - k; if (ax > 0 && ay > 0) { const far = Math.max(ax, ay), len = Math.hypot(ax, ay); base[i * 3] = Math.sign(x) * (k + (ax / len) * far); base[i * 3 + 1] = Math.sign(y) * (k + (ay / len) * far); const nz = nor.getZ(i), flat = Math.sqrt(Math.max(0, 1 - nz * nz)); nor.setXYZ(i, Math.sign(x) * (ax / len) * flat, Math.sign(y) * (ay / len) * flat, nz) } } }
  const set = (nw: number, nh: number) => {
    if (nw === last[0] && nh === last[1]) return
    last[0] = nw; last[1] = nh
    const dx = (nw - b) / 2, dy = (nh - b) / 2
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, base[i * 3] + Math.sign(base[i * 3]) * dx, base[i * 3 + 1] + Math.sign(base[i * 3 + 1]) * dy, base[i * 3 + 2])
    pos.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere()
  }
  set(w, h)
  return { o, set }
}

/** Something on a block: where it sits on the wide page and on the narrow one, from the middle of its block. */
interface Item { o: THREE.Object3D; wide: [x: number, y: number, s: number]; tall: [x: number, y: number, s: number]; rises?: boolean; back?: boolean }
interface Tile { toy: Toy; wide: Box4; tall: Box4; faces: ReturnType<typeof slab>[]; items: Item[]; turned: number; want: number; at: number }

const WIDE = [7.7, 5.3], TALL = [3.7, 6.3], FOOT = 0.61, T = 0.17
export function craft(x: number, phys: Physics): Station {
  const tiles: Tile[] = []
  let board: ReturnType<typeof slab>, feet: THREE.Mesh[] = [], stage = 0, first = true, sized = -1, boat: Toy, seas: Toy[] = [], sun: Toy, k3 = 0
  const st = station('craft', x, async (s) => {
    const m = await loadModel('craft')
    const plain = plastic('#ded7cb', 0.6, 0.1), mark = plastic('#b9afa0', 0.6, 0.1), ivory = plastic(C.ivory, 0.4), ink = plastic(C.ink, 0.4)
    board = slab(WIDE[0], WIDE[1], 0.34, 0.16, plastic(C.white, 0.5, 0.2)); s.group.add(board.o)
    // a sheet standing on two toy blocks, so it is a page and not a screen
    feet = ['#d62839', '#f2ae3d'].map((c) => { const f = box(1.05, 0.5, 1.5, plastic(c, 0.36, 0.4), 0.14); s.group.add(f); return f })
    s.stand = (k) => { const v = Math.max(0.001, 1 - (1 - Math.min(1, k * 2.4)) ** 3); board.o.scale.set(v, v, v); for (const f of feet) { f.scale.setScalar(v); f.visible = k > 0 } board.o.visible = k > 0 }

    const bar = (w: number, mat: THREE.Material, h = 0.17) => box(w, h, 0.13, mat, 0.06)
    const disc = (r: number, mat: THREE.Material) => { const g = new THREE.CylinderGeometry(r, r, 0.14, 40); g.rotateX(Math.PI / 2); return mesh(g, mat) }
    const tile = (wide: Box4, tall: Box4, coat: string, front: Item[], back: Item[]) => {
      const g = new THREE.Group(), a = slab(wide[2], wide[3], T, 0.2, plastic(coat, 0.36, 0.4)), b = slab(wide[2], wide[3], T, 0.2, plain), rear = new THREE.Group()
      a.o.position.z = T / 2; b.o.position.z = -T / 2; rear.rotation.x = Math.PI
      for (const i of front) { i.o.position.z = T + 0.05; g.add(i.o) }
      for (const i of back) { i.back = true; i.o.position.z = T + 0.05; rear.add(i.o) }
      g.add(a.o, b.o, rear); s.group.add(g)
      const n = tiles.length, toy = new Toy(g, { order: 0.3 + n * 0.12, pops: true })
      const me: Tile = { toy, wide, tall, faces: [a, b], items: [...front, ...back], turned: 0, want: 0, at: n * 0.055 }
      toy.onTap = () => { if (n === 0) toy.vel.z = 6; else me.want ^= 1; s.group.userData.wake?.() }
      s.toys.push(toy); tiles.push(me)
      return me
    }
    // the opening block, three cards and the foot of the page. Each card means something different, as they do on a site
    const top = tile([0, 1.1, 7.1, 2.5], [0, 1.85, 3.1, 2.0], '#27b0d3',
      [{ o: bar(2.1, ivory, 0.24), wide: [-2.05, 0.62, 1], tall: [-0.6, 0.66, 0.68] }, { o: bar(1.5, ivory, 0.24), wide: [-2.35, 0.2, 1], tall: [-0.8, 0.36, 0.68] }, { o: bar(1.05, ink, 0.36), wide: [-2.575, -0.52, 1], tall: [-0.95, -0.06, 0.68] }],
      [{ o: bar(2.1, mark, 0.24), wide: [-2.05, 0.62, 1], tall: [-0.6, 0.66, 0.68] }, { o: bar(1.5, mark, 0.24), wide: [-2.35, 0.2, 1], tall: [-0.8, 0.36, 0.68] }, { o: bar(1.05, mark, 0.36), wide: [-2.575, -0.52, 1], tall: [-0.95, -0.06, 0.68] }, { o: box(2.9, 1.9, 0.1, mark, 0.05), wide: [1.75, 0, 1], tall: [0.75, -0.2, 0.45] }])
    const text = (mat: THREE.Material): Item[] => [0.24, -0.02, -0.28].map((y, i) => ({ o: bar([1.5, 1.5, 0.9][i], mat, 0.13), wide: [i === 2 ? -0.3 : 0, y, 1] as Item['wide'], tall: [i === 2 ? -0.3 : 0, y * 0.9, 1] as Item['tall'] }))
    const cw: Box4 = [0, -0.93, 2.24, 1.2], ch = 0.86
    tile([-2.43, cw[1], cw[2], cw[3]], [0, 0.29, 3.1, ch], '#f2ae3d', [{ o: disc(0.36, ivory), wide: [0, 0, 1], tall: [-1, 0, 0.8], rises: true }, { o: bar(1.5, ivory, 0.13), wide: [0, -0.02, 0.01], tall: [0.35, 0.1, 1] }], text(mark))
    tile([0, cw[1], cw[2], cw[3]], [0, -0.7, 3.1, ch], '#d62839', text(ivory), [{ o: disc(0.36, mark), wide: [0, 0, 1], tall: [0, 0, 0.8] }])
    tile([2.43, cw[1], cw[2], cw[3]], [0, -1.69, 3.1, ch], '#a7c957', [0, 1, 2].map((i) => ({ o: box(0.42, [0.4, 0.62, 0.84][i], 0.14, ivory, 0.06), wide: [-0.56 + i * 0.56, [-0.18, -0.07, 0.04][i], 1] as Item['wide'], tall: [-0.56 + i * 0.56, [-0.12, -0.05, 0.02][i], 0.72] as Item['tall'], rises: true })), text(mark))
    tile([0, -2.05, 7.1, 0.62], [0, -2.52, 3.1, 0.5], C.ink, [{ o: bar(1.6, ivory, 0.13), wide: [-2.4, 0, 1], tall: [-0.55, 0, 0.8] }, { o: bar(0.7, ivory, 0.13), wide: [2.8, 0, 1], tall: [1, 0, 0.8] }], [{ o: bar(1.6, mark, 0.13), wide: [-2.4, 0, 1], tall: [-0.55, 0, 0.8] }, { o: bar(0.7, mark, 0.13), wide: [2.8, 0, 1], tall: [1, 0, 0.8] }])

    // what comes out of the opening block
    const add = (name: string, order: number) => { const o = m.parts.get(name)!.clone(); s.group.add(o); const t = new Toy(o, { on: top.toy, pops: true, order, bob: name === 'boat' ? 0.05 : 0, tap: (q) => q.hop(5, name === 'boat' ? 'z' : 'y') }); s.toys.push(t); return t }
    sun = add('sun', 0.1); boat = add('boat', 0.3); seas = [add('sea2', 0), add('sea1', 0)]
    lay()
  })
  const turn = new THREE.Vector3(1, 0, 0)
  /** Puts everything where the present stage has it. */
  const lay = () => {
    const narrow = smooth(stage, 2.72, 3.12), W = lerp(WIDE[0], TALL[0], narrow), H = lerp(WIDE[1], TALL[1], narrow), mid = FOOT + H / 2 - 0.1
    board.set(W, H); board.o.position.set(0, mid, 0)
    feet.forEach((f, i) => f.position.set((i ? 1 : -1) * (W / 2 - 0.75), 0.25, 0))
    k3 = smooth(stage, 1.72, 2.12)
    for (const t of tiles) {
      const colour = smooth(stage - t.at * 1.6, 0.7, 0.98), side = Math.abs(colour - t.turned), [x0, y0, w0, h0] = t.wide, [x1, y1, w1, h1] = t.tall
      const w = lerp(w0, w1, narrow), h = lerp(h0, h1, narrow), lift = Math.sin(side * Math.PI) * (h / 2 + 0.25)
      for (const f of t.faces) f.set(w, h)
      t.toy.home.set(lerp(x0, x1, narrow), mid + lerp(y0, y1, narrow), 0.18 + T + lift + Math.sin(narrow * Math.PI) * (0.3 + (t.at % 0.22) * 17))
      t.toy.homeQ.setFromAxisAngle(turn, (1 - side) * Math.PI)
      for (const i of t.items) {
        const s = lerp(i.wide[2], i.tall[2], narrow), up = i.rises ? 1 + k3 * 2.2 : 1
        i.o.position.x = lerp(i.wide[0], i.tall[0], narrow); i.o.position.y = lerp(i.wide[1], i.tall[1], narrow); const deep = s * up * Math.max(0.001, i.back ? 1 - smooth(side, 0.25, 0.5) : smooth(side, 0.5, 0.75))
        // what is on the side turned away lies flat, or it would stick into the page
        i.o.scale.set(s, s, deep); i.o.position.z = T + 0.005 + 0.07 * deep; i.o.visible = s > 0.05 && deep > 0.01
      }
      t.toy.half.set(w / 2, h / 2, T + 0.1)
    }
    const hero = tiles[0].toy.home, s = lerp(0.9, 0.5, narrow), cx = lerp(1.72, 0.74, narrow), floor = hero.y - lerp(0.92, 0.74, narrow), z = hero.z + T
    const place = (t: Toy, px: number, py: number, pz: number) => { t.home.set(hero.x + cx + px * s, floor + py * s, z + pz * s); t.scale0.setScalar(s); t.obj.userData.k = k3 }
    place(seas[0], 0, 0.27, 0.32); place(boat, 0, 1.36, 0.76); place(seas[1], 0, 0.17, 1.28); place(sun, 1.12, 1.9, 0.36)
    // the bodies in the simulation follow once the new layout stands
    const now = narrow === 0 ? 0 : narrow === 1 ? 1 : -1
    if (now >= 0 && now !== sized) { sized = now; for (const t of st.toys) if (t.body && phys.st === st && t.state === 'home') { phys.forget(t); phys.add(t) } }
    else for (const t of st.toys) if (t.body && phys.st === st) phys.settle(t)
  }
  st.update = ({ dt, p, near }) => {
    const goal = clamp01(p) * 4
    let moving = false
    if (first) { stage = goal; first = false; moving = true }
    if (Math.abs(goal - stage) > 0.002) { stage += (goal - stage) * (1 - Math.exp(-dt * 9)); moving = true } else if (stage !== goal) { stage = goal; moving = true }
    for (const t of tiles) if (Math.abs(t.want - t.turned) > 0.001) { t.turned += Math.sign(t.want - t.turned) * Math.min(dt / 0.42, Math.abs(t.want - t.turned)); moving = true }
    if (moving) lay()
    return moving || (near && k3 > 0)
  }
  return st
}
