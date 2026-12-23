/* The page the visitor lays out: rows make room, a new one pops into the gap, and any of them can be dragged or thrown. */
import * as THREE from 'three'
import type { PartId } from '../../site/config'
import { C, box, station, type Station } from './kit'
import { plastic } from './look'
import { loadModel, type Model } from './models'
import { Toy, type Physics } from './toys'

const W = 4.4, ROW = 0.62, GAP = 0.09, PAD = 0.24, TOP = 6.2
type Id = PartId | 'opening'
interface Row { id: Id; toy: Toy; y: number; gone: number; h: number }
export interface Builder extends Station {
  size: () => number
  set: (parts: PartId[]) => void
  onOrder?: (parts: PartId[]) => void
  /** Called while a row is held: moves its place to the gap nearest `y`. */
  carry: (t: Toy, y: number) => void
}

export function builder(x: number, phys: Physics): Builder {
  let rows: Row[] = [], want: Id[] = [], model: Model | null = null, height = 2.4, wantH = 2.4, scale = 1, first = true, wait = 0, gap = 0
  const slab = plastic(C.white, 0.42)
  const mid = box(W + PAD * 2, 1, 0.26, slab, 0.02), top = box(W + PAD * 2, 0.4, 0.26, slab, 0.12), low = box(W + PAD * 2, 0.4, 0.26, slab, 0.12)
  const foot = box(3.4, 0.2, 1.5, plastic(C.ink), 0.09), card = new THREE.Group()
  const st = station('build', x, async (s) => { model = await loadModel('rows'); card.add(mid, top, low); foot.position.set(0, 0.1, 0); s.group.add(card, foot); draw() }) as Builder
  const hOf = (id: Id) => (id === 'opening' ? 1.3 : ROW)
  const make = (id: Id): Row => {
    const m = model!.parts.get(id)!.clone(); m.scale.setScalar(scale); m.position.set(0, 0, 0); m.quaternion.identity(); st.group.add(m)
    const toy = new Toy(m, { fixed: id === 'opening', pops: true, tap: (t) => { t.vel.z = 6 } })
    m.userData.row = id; toy.home.z = Z(toy)
    st.toys.push(toy); if (phys.st === st) phys.add(toy)
    return { id, toy, y: 0, gone: 0, h: hOf(id) }
  }
  /** Every row lies with its back on the page, however far its toys stand out. */
  const Z = (t: Toy) => 0.132 + t.half.z
  const layout = () => {
    const live = rows.filter((r) => !r.gone), total = live.reduce((a, r) => a + r.h + GAP, 0) - GAP + PAD * 2
    scale = Math.min(1, TOP / total); wantH = total * scale
    let y = wantH + 0.2 - PAD * scale
    for (const r of live) { r.y = y - (r.h * scale) / 2; y -= (r.h + GAP) * scale }
  }
  const draw = () => {
    if (!model) return
    for (const r of rows) if (!r.gone && !want.includes(r.id)) { r.gone = 1; phys.forget(r.toy); st.toys.splice(st.toys.indexOf(r.toy), 1) }
    const was = scale, next = want.map((id) => rows.find((r) => r.id === id && !r.gone) ?? make(id)), fresh = next.filter((r) => !rows.includes(r))
    rows = [...next, ...rows.filter((r) => r.gone)]
    layout()
    next.forEach((r, i) => { r.toy.order = 0.4 + (0.6 * i) / Math.max(1, next.length - 1); if (first || fresh.includes(r)) r.toy.home.set(0, r.y, Z(r.toy)); if (was !== scale || fresh.includes(r)) resize(r) })
    if (first) height = wantH; else for (const r of fresh) r.toy.grow = 0
    // rows close up only once the one that goes is nearly gone, and a new one waits for its gap
    wait = rows.some((r) => r.gone === 1) ? 0.09 : 0; gap = fresh.length && !first ? 0.12 : 0
    first = false
    st.group.userData.wake?.()
  }
  const resize = (r: Row) => {
    const t = r.toy, k = scale / t.scale0.x
    if (!first && t.grow > 0) t.fit /= k
    t.scale0.setScalar(scale); t.half.multiplyScalar(k); t.mid.multiplyScalar(k); t.size *= k
    if (t.body && phys.st === st) { phys.forget(t); phys.add(t) } else t.body = null
  }
  st.stand = (k) => { const v = Math.max(0.001, 1 - (1 - Math.min(1, k * 2.4)) ** 3); card.scale.set(1, v, 1); foot.scale.setScalar(v); foot.visible = card.visible = k > 0 }
  st.passes = true
  st.size = () => height + 0.2
  st.set = (parts) => { want = ['opening', ...parts]; draw() }
  st.carry = (t, y) => {
    const live = rows.filter((r) => !r.gone && r.id !== 'opening'), me = live.find((r) => r.toy === t)
    if (!me) return
    const others = live.filter((r) => r !== me), at = others.filter((r) => r.y > y).length, order = [...others.slice(0, at), me, ...others.slice(at)]
    if (order.every((r, i) => r === live[i])) return
    rows = [rows.find((r) => r.id === 'opening')!, ...order, ...rows.filter((r) => r.gone)]
    layout(); me.toy.home.y = me.y; want = ['opening', ...order.map((r) => r.id)]
    st.onOrder?.(order.map((r) => r.id as PartId))
  }
  st.update = ({ dt }) => {
    let moving = false
    const e = 1 - Math.exp(-dt * 24)
    wait = Math.max(0, wait - dt); if (!wait) gap = Math.max(0, gap - dt)
    if (wait || gap) moving = true
    if (!wait && Math.abs(wantH - height) > 0.003) { height += (wantH - height) * e; moving = true } else if (!wait) height = wantH
    card.position.y = 0.2; mid.scale.y = Math.max(0.01, height - 0.4); mid.position.y = height / 2; low.position.y = 0.2; top.position.y = height - 0.2
    for (const r of [...rows]) {
      const t = r.toy
      if (r.gone) {
        t.grow -= dt / 0.13; moving = true
        if (t.grow <= 0) { st.group.remove(t.obj); rows.splice(rows.indexOf(r), 1) } else t.place(1, 0)
        continue
      }
      if (t.grow < 1 && !gap && !wait) t.grow = Math.min(1, t.grow + dt / 0.18)
      if (t.grow < 1) moving = true
      if (Math.abs(t.fit - 1) > 0.002) { t.fit += (1 - t.fit) * e; moving = true } else t.fit = 1
      if (wait) continue
      t.home.z = Z(t)
      if (Math.abs(r.y - t.home.y) > 0.002) { t.home.y += (r.y - t.home.y) * e; moving = true; phys.settle(t) } else if (t.home.y !== r.y) { t.home.y = r.y; phys.settle(t) }
    }
    return moving
  }
  return st
}
