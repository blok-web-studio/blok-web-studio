/* The page the visitor lays out: rows drop in, fly off, and can be dragged into a new order. */
import * as THREE from 'three'
import type { PartId } from '../../site/config'
import { C, Toy, ball, box, clamp01, coin, disc, glyph, paint, settle, station, type Station } from './kit'

const W = 4.4, ROW = 0.62, GAP = 0.09, PAD = 0.24
const ivory = () => paint(C.ivory), ink = () => paint(C.ink)
type Put = (o: THREE.Object3D, x: number, y?: number, z?: number) => THREE.Object3D

const LOOK: Record<PartId | 'opening', { color: string; draw: (put: Put) => void }> = {
  opening: { color: C.red, draw: (put) => { put(coin(0.42, 0.36, ivory()), 1.35, 0, 0.12); put(box(1.7, 0.17, 0.12, ivory(), 0.05), -1.05, 0.22); put(box(1.1, 0.17, 0.12, ivory(), 0.05), -1.35, -0.06); put(box(0.62, 0.22, 0.16, ink(), 0.1), -1.59, -0.38) } },
  about: { color: C.ivory, draw: (put) => { put(coin(0.21, 0.2, paint('#f0a63a')), -1.7); for (let i = 0; i < 3; i++) put(box(2.6 - i * 0.6, 0.09, 0.1, paint('#b9b1a4'), 0.04), 0.05 - i * 0.3, 0.16 - i * 0.16) } },
  menu: { color: '#f0a63a', draw: (put) => { for (let i = 0; i < 3; i++) { put(box(1.9 - i * 0.3, 0.09, 0.1, ink(), 0.04), -0.95 - i * 0.15, 0.16 - i * 0.16); put(box(0.36, 0.09, 0.1, ink(), 0.04), 1.65, 0.16 - i * 0.16) } } },
  gallery: { color: C.ivory, draw: (put) => { [C.red, C.cyan, C.green, C.ink].forEach((c, i) => put(box(0.86, 0.42, 0.22, paint(c), 0.05), -1.44 + i * 0.96)) } },
  reviews: { color: C.green, draw: (put) => { for (let i = 0; i < 3; i++) { put(coin(0.15, 0.16, ivory()), -1.72 + i * 1.34); put(box(0.72, 0.09, 0.1, ivory(), 0.04), -1.14 + i * 1.34, 0.08); put(box(0.5, 0.09, 0.1, ivory(), 0.04), -1.25 + i * 1.34, -0.09) } } },
  map: { color: '#8fd3c4', draw: (put) => { put(box(2.1, 0.07, 0.08, ivory(), 0.03), -0.85, -0.05).rotation.z = 0.12; put(box(0.07, 0.5, 0.08, ivory(), 0.03), -1.2); put(ball(0.17, paint(C.red, 0.3)), -0.55, 0.06, 0.16); for (let i = 0; i < 3; i++) put(box(0.9, 0.08, 0.1, ink(), 0.04), 1.38, 0.16 - i * 0.16) } },
  contact: { color: C.ink, draw: (put) => { put(box(1.3, 0.3, 0.12, ivory(), 0.06), -1.3); put(box(1.3, 0.3, 0.12, ivory(), 0.06), 0.12); put(box(0.9, 0.32, 0.2, paint(C.red), 0.14), 1.42) } },
  booking: { color: C.ivory, draw: (put) => { for (let i = 0; i < 14; i++) put(box(0.2, 0.17, 0.14, paint(i === 9 ? C.red : '#c9c1b4'), 0.04), -1.76 + (i % 7) * 0.28, i < 7 ? 0.13 : -0.11); put(box(1.1, 0.3, 0.2, ink(), 0.13), 1.3) } },
  shop: { color: '#2b5fd0', draw: (put) => { put(glyph('B', 0.42, 0.3, ivory()), -1.6, -0.21); put(disc(0.16, 0.42, paint('#f0a63a')), -0.6, 0, 0.1); put(glyph('K', 0.42, 0.3, paint(C.green)), 0.4, -0.21); put(ball(0.21, paint(C.red, 0.3)), 1.4, 0, 0.1) } },
  scene: { color: '#17324a', draw: (put) => { put(glyph('L', 0.44, 0.36, paint(C.red)), -1.3, -0.22, 0.2).userData.spin = 1; put(ball(0.25, paint(C.cyan, 0.2)), 0, 0, 0.26); put(coin(0.23, 0.28, paint(C.green)), 1.3, 0, 0.2).userData.spin = -1 } },
  pages: { color: C.cyan, draw: (put) => { for (let i = 0; i < 5; i++) put(box(0.56, 0.42, 0.1, paint(C.white), 0.05), -1.3 + i * 0.65, 0, 0.02 + i * 0.05) } },
}

interface Row { id: PartId | 'opening'; toy: Toy; g: THREE.Group; y: number; gone: boolean; h: number }
export interface Builder extends Station { size: () => number; set: (parts: PartId[]) => void; onOrder?: (parts: PartId[]) => void }

export function builder(x: number): Builder {
  const st = station('build', x) as Builder
  const hinge = new THREE.Group(); st.group.add(hinge)
  const fit = new THREE.Group(); hinge.add(fit)
  // the card grows with the page: a middle that stretches between two rounded ends
  const slabM = paint(C.white, 0.5)
  const mid = box(W + PAD * 2, 1, 0.26, slabM, 0.02), topCap = box(W + PAD * 2, 0.3, 0.26, slabM, 0.1), lowCap = box(W + PAD * 2, 0.3, 0.26, slabM, 0.1)
  fit.add(mid, topCap, lowCap)
  let rows: Row[] = [], first = true, height = 0, scale = 1, dragging: Row | null = null, wantH = 1
  const hOf = (id: string) => (id === 'opening' ? 1.3 : ROW)

  const make = (id: PartId | 'opening'): Row => {
    const g = new THREE.Group(), look = LOOK[id], h = hOf(id)
    g.add(box(W, h, 0.26, paint(look.color), 0.08))
    look.draw((o, px, py = 0, pz = 0) => { o.position.set(px, py, 0.17 + pz); g.add(o); return o })
    fit.add(g)
    const toy = new Toy(g, new THREE.Vector3(0, 0, 0.26), undefined, 1, true)
    const row: Row = { id, toy, g, y: 0, gone: false, h }
    toy.obj.userData.row = row
    toy.drag = 12
    toy.onTap = () => { toy.vel.z = 7 }
    if (id !== 'opening') st.toys.push(toy)
    return row
  }
  st.size = () => height * scale
  const layout = () => {
    const live = rows.filter((r) => !r.gone)
    const total = live.reduce((a, r) => a + r.h + GAP, 0) - GAP + PAD * 2
    let y = total - PAD
    for (const r of live) { r.y = y - r.h / 2; y -= r.h + GAP }
    wantH = total
  }
  st.set = (parts) => {
    const want: (PartId | 'opening')[] = ['opening', ...parts]
    for (const r of rows) if (!r.gone && !want.includes(r.id)) { r.gone = true; r.toy.vel.set(16, 3, 9); st.toys.splice(st.toys.indexOf(r.toy), 1) }
    const next = want.map((id) => rows.find((r) => r.id === id && !r.gone) ?? make(id))
    const fresh = next.filter((r) => !rows.includes(r))
    rows = [...next, ...rows.filter((r) => r.gone)]
    layout()
    for (const r of next) r.toy.home.y = first ? r.y : r.toy.home.y
    for (const r of fresh) { r.toy.home.y = r.y; if (!first) { r.toy.off.set(0, 9.5, 1.6); r.toy.rot.z = 0.25 } }
    if (first) { height = wantH; scale = Math.min(1, 6.4 / wantH) }
    first = false
    st.group.userData.wake?.()
  }

  const local = new THREE.Vector3()
  let gripY = 0
  st.group.userData.rowDrag = {
    start: (t: Toy, at: THREE.Vector3) => { dragging = t.obj.userData.row as Row; if (dragging.id === 'opening') dragging = null; else gripY = fit.worldToLocal(local.copy(at)).y - dragging.toy.home.y - dragging.toy.off.y },
    move: (world: THREE.Vector3) => {
      if (!dragging) return
      fit.worldToLocal(local.copy(world)).y -= gripY
      const live = rows.filter((r) => !r.gone && r.id !== 'opening')
      dragging.toy.off.set(THREE.MathUtils.clamp(local.x, -0.8, 0.8) * 0.3, THREE.MathUtils.clamp(local.y, 0.3, wantH - 1.6) - dragging.toy.home.y, 0.55)
      const others = live.filter((r) => r !== dragging)
      const at = others.filter((r) => r.y > local.y).length
      const order = [...others.slice(0, at), dragging, ...others.slice(at)]
      if (order.some((r, i) => r !== live[i])) {
        const y0 = dragging.toy.home.y
        rows = [rows.find((r) => r.id === 'opening')!, ...order, ...rows.filter((r) => r.gone)]
        layout()
        dragging.toy.home.y = dragging.y; dragging.toy.off.y += y0 - dragging.y
        st.onOrder?.(order.map((r) => r.id as PartId))
      }
    },
    end: () => { dragging = null },
  }

  st.update = ({ p, dt, t, near, reduced }) => {
    hinge.rotation.x = -Math.PI / 2 * 0.985 * (1 - settle(clamp01((p + 0.42) / 0.5))) - 0.06
    const e = 1 - Math.exp(-dt * 9)
    let moving = false
    height += (wantH - height) * e
    const s = Math.min(1, 6.4 / wantH); scale += (s - scale) * e
    if (Math.abs(wantH - height) > 0.003 || Math.abs(s - scale) > 0.0005) moving = true
    fit.scale.setScalar(scale)
    mid.scale.y = Math.max(0.01, height - 0.3); mid.position.y = height / 2
    lowCap.position.y = 0.15; topCap.position.y = height - 0.15
    for (const r of [...rows]) {
      if (r.gone) {
        r.toy.vel.y -= 22 * dt
        r.g.position.addScaledVector(r.toy.vel, dt); r.g.rotation.z -= dt * 2.4; r.g.rotation.x += dt * 1.5
        moving = true
        if (r.g.position.y < -14) { fit.remove(r.g); rows.splice(rows.indexOf(r), 1) }
        continue
      }
      if (Math.abs(r.y - r.toy.home.y) > 0.002) { r.toy.home.y += (r.y - r.toy.home.y) * e; moving = true } else r.toy.home.y = r.y
      if (r.id === 'opening') r.toy.update(dt)
      for (const o of r.g.children) if (o.userData.spin && !reduced) { o.rotation.y = t * o.userData.spin; if (near) moving = true }
    }
    return moving
  }
  return st
}
