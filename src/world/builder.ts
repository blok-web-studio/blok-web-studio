/* The page the visitor lays out: a toy page with room for two blocks side by side. Blocks drop into the free place, make room for one in the hand, and leave when they are dragged off the page. */
import * as THREE from 'three'
import type { PartId } from '../../site/config'
import { slab } from './craft'
import { C, box, clamp01, mesh, smooth, station, type Station } from './kit'
import { plastic } from './look'
import { loadModel, type Model } from './models'
import { Toy, type Physics } from './toys'

/* Sizes of the blocks, the same as in models/rows.py */
const BW = 2.15, BH = 1.08, OPEN = 1.3, GAP = 0.1, W = BW * 2 + GAP
const PAD = 0.26, BAR = 0.5, FOOT = 0.42, FRONT = 0.17, Z = FRONT + 0.152, MOST = 10
const IN = 0.24, OUT = 0.13, MOVE = 0.32
type Id = PartId | 'opening'
interface Row { id: Id; toy: Toy; x: THREE.Object3D; seat: THREE.Vector3; at: THREE.Vector2; /** Where a move began, its height counted from the top of the page, which moves too. */
  from: THREE.Vector3; mode: '' | 'in' | 'move' | 'jump'; t: number; lift: number; back: number; big: number; gone: boolean; slot: number;
  /** The place it last stood in, while it is on its way to `slot`. */
  rest: number; kick: number; hot: boolean; mine: boolean; loose: number }
export interface Builder extends Station {
  size: () => number
  set: (parts: PartId[]) => void
  onOrder?: (parts: PartId[]) => void
  /** Called while a block is held: gives it the place nearest to where the hand points on the page. */
  carry: (t: Toy, x: number, y: number) => void
}

/** What the loose piece of each block does when the block is touched. `p` runs 0 to 1, `w` swings and dies down. */
const ACT: Record<Id, (o: THREE.Object3D, p: number, w: number) => void> = {
  opening: (o, p) => { o.position.y += Math.sin(p * Math.PI) * 0.16; o.rotation.z = Math.sin(p * Math.PI * 2) * 0.12 },
  about: (o, _, w) => { o.rotation.z = w * 0.22; o.position.y += Math.abs(w) * 0.05 },
  menu: (o, p, w) => { o.position.y += Math.sin(Math.min(1, p * 1.6) * Math.PI) * 0.22; o.rotation.z = w * 0.16 },
  gallery: (o, p) => { o.position.z += Math.sin(p * Math.PI) * 0.42; o.rotation.y = smooth(p) * Math.PI * 2 },
  reviews: (o, p) => { o.position.z += Math.sin(p * Math.PI) * 0.3; o.rotation.z = -smooth(p) * Math.PI * 2 },
  map: (o, p) => { o.position.y += Math.abs(Math.sin(p * Math.PI * 2)) * 0.24 * (1 - p) },
  contact: (o, p) => { const k = Math.sin(p * Math.PI); o.position.x += k * 0.16; o.position.y += k * 0.2; o.position.z += k * 0.5; o.rotation.x = smooth(p) * Math.PI * 2 },
  booking: (o, p, w) => { o.rotation.z = w * 0.26; o.position.y += Math.sin(Math.min(1, p * 2) * Math.PI) * 0.12 },
  shop: (o, p, w) => { o.rotation.z = w * 0.24; o.position.y += Math.sin(Math.min(1, p * 1.6) * Math.PI) * 0.18 },
  scene: (o, p) => { o.rotation.y = smooth(p) * Math.PI * 2; o.position.z += Math.sin(p * Math.PI) * 0.12 },
  pages: (o, p, w) => { o.position.z += Math.sin(p * Math.PI) * 0.4; o.rotation.y = w * 0.4 },
}

export function builder(x: number, phys: Physics): Builder {
  let rows: Row[] = [], want: Id[] = [], model: Model | null = null, height = 4, wantH = 4, first = true, wait = 0
  const board = slab(W + PAD * 2, 4, FRONT * 2, 0.165, plastic(C.white, 0.42)), card = new THREE.Group(), top = new THREE.Group()
  const feet = [['#d62839', -1.5], ['#f2ae3d', 1.5]].map(([c, at]) => { const f = box(1.1, FOOT + 0.06, 1.5, plastic(c as string, 0.36, 0.4), 0.14); f.position.set(at as number, (FOOT + 0.06) / 2, 0); return f })
  // the bar every browser window has: three dots and an address
  ;['#d62839', '#f2ae3d', '#a7c957'].forEach((c, i) => { const g = new THREE.SphereGeometry(0.095, 20, 14); g.scale(1, 1, 0.6); const d = mesh(g, plastic(c)); d.position.set(-W / 2 + 0.16 + i * 0.28, 0, FRONT); top.add(d) })
  const address = box(2.6, 0.22, 0.09, plastic('#e4dccf', 0.5, 0.2), 0.045); address.position.set(0.55, 0, FRONT + 0.03); top.add(address)
  // round pegs show where the next block goes
  const PEGS = 8, pegG = new THREE.CylinderGeometry(0.13, 0.14, 0.09, 24); pegG.rotateX(Math.PI / 2)
  const pegs = new THREE.InstancedMesh(pegG, plastic('#e9dfd0', 0.5, 0.2), PEGS * MOST), shown = Array(MOST).fill(0) as number[], M = new THREE.Matrix4(), one = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3()
  pegs.receiveShadow = true; pegs.frustumCulled = false

  const st = station('build', x, async (s) => { model = await loadModel('rows'); card.add(board.o, top, pegs); s.group.add(card, ...feet); draw() }) as Builder
  const kick = (r: Row) => { if (!r.kick) r.kick = 0.001; st.group.userData.wake?.() }
  const make = (id: Id): Row => {
    const g = new THREE.Group(), a = model!.parts.get(id)!.clone(), b = model!.parts.get(id + '_x')!.clone(); g.add(a, b); st.group.add(g)
    const toy = new Toy(g, { fixed: id === 'opening', pops: true })
    g.scale.setScalar(0.001)
    const r: Row = { id, toy, x: b, seat: b.position.clone(), at: new THREE.Vector2(), from: new THREE.Vector3(), mode: '', t: 0, lift: 0, back: 0, big: 1, gone: false, slot: -1, rest: -1, kick: 0, hot: false, mine: false, loose: 0 }
    toy.home.z = Z; toy.onTap = (t) => { t.vel.z = 5; r.kick = 0; kick(r) }
    st.toys.push(toy); if (phys.st === st) phys.add(toy)
    return r
  }
  const lines = (n: number) => Math.max(1, Math.ceil(n / 2))
  const crown = () => FOOT + wantH - BAR - OPEN
  /** The middle of a place, counted from the left of the first line. */
  const place = (i: number, v: THREE.Vector2) => v.set(((i % 2) - 0.5) * (BW + GAP), crown() - GAP - BH / 2 - Math.floor(i / 2) * (BH + GAP))
  const live = () => rows.filter((r) => !r.gone && r.id !== 'opening')

  /** Gives every block its place. Within its line it slides there. To another line it is taken off and put back once the way is clear, so none crosses another. */
  const layout = (fresh: Row[] = []) => {
    const all = live(); wantH = BAR + OPEN + lines(all.length) * (BH + GAP) + PAD
    const grown = wantH, open = rows.find((r) => r.id === 'opening' && !r.gone)
    if (open) open.at.set(0, FOOT + grown - BAR - OPEN / 2)
    const moved = all.filter((r, i) => (r.rest !== i || r.mode === 'move' || r.mode === 'jump') && !fresh.includes(r)), mixed = moved.some((r) => r.toy.state === 'home' && Math.abs(r.rest - all.indexOf(r)) > 1)
    all.forEach((r, i) => {
      const was = r.rest; r.slot = i; place(i, r.at); if (fresh.includes(r)) r.rest = i
      if (!moved.includes(r)) return
      r.from.copy(r.toy.home); r.from.y -= height; r.t = 0; r.big = r.toy.grow; r.mode = mixed || Math.floor(was / 2) !== Math.floor(i / 2) ? 'jump' : 'move'; r.back = mixed ? 0.12 + i * 0.022 : 0.25
      // two that change places pass at different distances from the page
      r.lift = i > was ? 0.95 : 0
    })
  }
  const draw = () => {
    if (!model) return
    let left = false
    for (const r of rows) if (!r.gone && !want.includes(r.id)) { r.gone = left = true; phys.forget(r.toy); st.toys.splice(st.toys.indexOf(r.toy), 1) }
    const next = want.map((id) => rows.find((r) => r.id === id && !r.gone) ?? make(id)), fresh = next.filter((r) => !rows.includes(r))
    rows = [...next, ...rows.filter((r) => r.gone)]
    layout(fresh)
    next.forEach((r, i) => { r.toy.order = 0.4 + (0.6 * i) / Math.max(1, next.length - 1) })
    if (first) { height = wantH; for (const r of next) r.toy.home.set(r.at.x, r.at.y, Z) } else for (const r of fresh) { r.mode = 'in'; r.t = 0; r.toy.grow = 0 }
    // the others close up once the one that goes is nearly gone
    if (left) wait = 0.08
    first = false
    st.group.userData.wake?.()
  }
  st.stand = (k) => { const v = Math.max(0.001, 1 - (1 - Math.min(1, k * 2.4)) ** 3); card.scale.setScalar(v); card.position.y = FOOT * (1 - v); for (const f of feet) { f.scale.setScalar(v); f.visible = k > 0 } card.visible = k > 0 }
  st.passes = true
  st.size = () => height + FOOT
  st.set = (parts) => { want = ['opening', ...parts]; draw() }
  const tmp = new THREE.Vector2()
  st.carry = (t, px, py) => {
    const all = live(), me = all.find((r) => r.toy === t)
    if (!me || Math.abs(px) > W / 2 + 0.7) return
    const far = (i: number) => { place(i, tmp); return Math.hypot(tmp.x - px, tmp.y - py) }
    let to = me.slot; for (let i = 0; i < all.length; i++) if (far(i) < far(to) - (to === me.slot ? 0.2 : 0)) to = i
    if (to === me.slot) return
    const order = all.filter((r) => r !== me); order.splice(to, 0, me)
    rows = [rows.find((r) => r.id === 'opening' && !r.gone)!, ...order, ...rows.filter((r) => r.gone)]
    // everything between the two places moves along by one, so nothing has to be taken off for it
    me.slot = me.rest = to; layout(); me.mode = ''; me.toy.home.set(me.at.x, me.at.y, Z); want = ['opening', ...order.map((r) => r.id)]
    st.onOrder?.(order.map((r) => r.id as PartId))
  }
  /** A block dropped beside the page is taken out. One that was only knocked off goes back by itself. */
  const strays = (dt: number) => {
    let out: Row | null = null
    for (const r of live()) {
      const t = r.toy
      if (t.state === 'held') { r.mine = true; r.loose = 0 } else if (t.state !== 'free') { r.mine = false; r.loose = 0 } else {
        r.loose += dt
        if (r.mine && r.loose > 0.55) out = r; else if (!r.mine && r.loose > 0.8) t.state = 'back'
      }
    }
    if (!out) return
    want = want.filter((id) => id !== out!.id); draw(); st.onOrder?.(want.slice(1) as PartId[])
  }
  st.update = ({ dt }) => {
    let moving = false
    strays(dt)
    if (wait > 0) { wait -= dt; moving = true }
    if (wait <= 0 && Math.abs(wantH - height) > 0.004) { height += (wantH - height) * (1 - Math.exp(-dt * 22)); moving = true } else if (wait <= 0) height = wantH
    board.set(W + PAD * 2, height); board.o.position.y = FOOT + height / 2; top.position.y = FOOT + height - BAR / 2
    const drop = wantH - height
    for (const r of [...rows]) {
      const t = r.toy
      if (r.gone) {
        t.grow -= dt / OUT; moving = true
        if (t.grow <= 0) { st.group.remove(t.obj); rows.splice(rows.indexOf(r), 1) } else t.place(1, 0)
        continue
      }
      if (t.hot && !r.hot) kick(r)
      r.hot = t.hot
      if (r.kick) {
        r.kick += dt / 0.85; r.x.position.copy(r.seat); r.x.rotation.set(0, 0, 0); moving = true
        if (r.kick >= 1) r.kick = 0; else ACT[r.id](r.x, r.kick, Math.sin(r.kick * 22) * (1 - r.kick) ** 1.6)
      }
      if (wait > 0) continue
      const y = r.at.y - drop
      let hx = r.at.x, hy = y, hz = Z
      if (r.mode) {
        moving = true; r.t += dt
        if (r.mode === 'in') {
          const p = clamp01(r.t / IN); t.grow = Math.max(0.001, 1 - (1 - p) ** 2); hz += (1 - smooth(p)) * 1.3
          if (p >= 1) { r.mode = ''; t.grow = 1; t.click = 0.18; kick(r) }
        } else if (r.mode === 'move') {
          const p = clamp01(r.t / MOVE), e = smooth(p, 0.3, 0.82)
          t.grow = Math.min(1, r.big + p * 2); hx = r.from.x + (hx - r.from.x) * e; hy = r.from.y + height + (y - r.from.y - height) * e
          hz += Math.max(r.lift * smooth(p, 0, 0.2) * (1 - smooth(p, 0.8, 1)), (r.from.z - Z) * (1 - p))
          if (p >= 1) { r.mode = ''; r.rest = r.slot }
        } else {
          if (r.t > 0.1) r.rest = r.slot
          if (r.t < r.back) { hx = r.from.x; hy = r.from.y + height; hz = r.from.z; t.grow = Math.max(0.001, r.big * (1 - r.t / 0.1)) } else { const q = clamp01((r.t - r.back) / 0.18); t.grow = Math.max(0.001, 1 - (1 - q) ** 2); if (q >= 1) { r.mode = ''; t.grow = 1; t.click = 0.18 } }
        }
      }
      if (hx !== t.home.x || hy !== t.home.y || hz !== t.home.z) { t.home.set(hx, hy, hz); phys.settle(t); moving = true }
    }
    // pegs stand wherever no block does
    const all = live(), places = lines(all.length) * 2
    for (let i = 0; i < MOST; i++) {
      const r = all[i], bare = i < places && (!r || r.toy.loose || (r.mode !== '' && r.t < 0.12)) ? 1 : 0, was = shown[i]
      if (was !== bare) { shown[i] = Math.abs(bare - was) < 0.02 ? bare : was + (bare - was) * (1 - Math.exp(-dt * (bare ? 12 : 26))); moving = true }
      place(i, tmp)
      for (let j = 0; j < PEGS; j++) { P.set(tmp.x + ((j % 4) - 1.5) * 0.5, tmp.y - drop + (j < 4 ? 0.25 : -0.25), FRONT + 0.045 * shown[i]); K.setScalar(Math.max(0.0001, shown[i])); pegs.setMatrixAt(i * PEGS + j, M.compose(P, one, K)) }
    }
    pegs.instanceMatrix.needsUpdate = true
    return moving
  }
  return st
}
