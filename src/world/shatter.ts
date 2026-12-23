/* Glass that breaks: the shell flies apart in pieces, the cap rolls off, and what was inside runs out over the floor. */
import * as THREE from 'three'
import type { Station } from './kit'
import { glass, grounded } from './look'
import { Toy, type Physics } from './toys'

interface Shard { o: THREE.Mesh; v: THREE.Vector3; spin: THREE.Vector3; normal: THREE.Vector3; thick: number; down: boolean; flat: THREE.Quaternion }
export interface Vessel { toy: Toy; shell: THREE.Mesh; cap: THREE.Mesh; tint: string; color: string; spill: number }
export interface Floor { stones: { x: number; z: number; r: number }[]; top: number; z0: number; z1: number }
const V = () => new THREE.Vector3(), tmp = V(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), rnd = (a: number, b: number) => a + Math.random() * (b - a)

type P = number[]
/** What is left of a polygon on the near side of a plane. A point is x y z and its normal. */
function clip(poly: P[], nx: number, ny: number, nz: number, d: number) {
  const out: P[] = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], r = poly[(i + 1) % poly.length], a = p[0] * nx + p[1] * ny + p[2] * nz - d, b = r[0] * nx + r[1] * ny + r[2] * nz - d
    if (a <= 0) out.push(p)
    if (a < 0 !== b < 0 && a !== b) { const t = a / (a - b); out.push(p.map((v, k) => v + (r[k] - v) * t)) }
  }
  return out
}
/** Splits a shell into about `n` curved pieces with clean straight breaks, each around its own middle. */
function pieces(g: THREE.BufferGeometry, n: number) {
  const p = g.getAttribute('position'), nor = g.getAttribute('normal'), ix = g.index!, seeds: THREE.Vector3[] = []
  const pick = () => { const i = Math.floor(Math.random() * (ix.count / 3)) * 3, a = Math.random(), b = Math.random() * (1 - a), v = V(); [a, b, 1 - a - b].forEach((w, k) => v.addScaledVector(tmp.fromBufferAttribute(p, ix.getX(i + k)), w)); return v }
  while (seeds.length < n) { let best = pick(), far = -1; for (let i = 0; i < 12; i++) { const c = pick(), d = seeds.length ? Math.min(...seeds.map((s) => s.distanceToSquared(c))) : 1; if (d > far) { far = d; best = c } } seeds.push(best) }
  const cells: P[][] = seeds.map(() => [])
  for (let i = 0; i < ix.count; i += 3) {
    const tri = [0, 1, 2].map((k) => { const j = ix.getX(i + k); return [p.getX(j), p.getY(j), p.getZ(j), nor.getX(j), nor.getY(j), nor.getZ(j)] })
    seeds.forEach((s, c) => {
      let poly: P[] = tri
      for (const o of seeds) { if (o === s) continue; const x = o.x - s.x, y = o.y - s.y, z = o.z - s.z; poly = clip(poly, x, y, z, (o.lengthSq() - s.lengthSq()) / 2); if (poly.length < 3) return }
      for (let k = 1; k + 1 < poly.length; k++) cells[c].push(poly[0], poly[k], poly[k + 1])
    })
  }
  return cells.filter((c) => c.length > 2).map((c) => {
    const mid = V(), normal = V(); for (const v of c) { mid.add(tmp.set(v[0], v[1], v[2])); normal.add(tmp.set(v[3], v[4], v[5])) }
    mid.divideScalar(c.length); if (normal.lengthSq() < 1e-4) normal.copy(mid).setY(0.01); normal.normalize()
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(c.flatMap((v) => [v[0] - mid.x, v[1] - mid.y, v[2] - mid.z]), 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(c.flatMap((v) => v.slice(3)), 3))
    return { geo, mid, normal, thick: Math.max(...c.map((v) => Math.abs((v[0] - mid.x) * normal.x + (v[1] - mid.y) * normal.y + (v[2] - mid.z) * normal.z))) }
  })
}
/** A pool with an uneven rim, thickest in the middle, one unit across. */
function pool() {
  const g = new THREE.SphereGeometry(1, 56, 8, 0, Math.PI * 2, 0, Math.PI / 2), p = g.getAttribute('position'), a = rnd(0, 6), b = rnd(0, 6)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = Math.atan2(z, x), k = 1 + 0.13 * Math.sin(3 * t + a) + 0.08 * Math.sin(5 * t + b); p.setXYZ(i, x * k, p.getY(i), z * k) }
  g.computeVertexNormals()
  return g
}

/** Everything broken at one stop. `update` returns true while something still moves. */
export function shatter(st: Station, phys: Physics, floor: Floor) {
  const shards: Shard[] = [], pools: { o: THREE.Mesh; r: number; t: number; wait: number }[] = []
  const sprays: { o: THREE.InstancedMesh; p: THREE.Vector3[]; v: THREE.Vector3[]; r: number[]; down: boolean[] }[] = []
  const under = (x: number, z: number) => (floor.stones.some((s) => (x - s.x) ** 2 + (z - s.z) ** 2 < s.r * s.r) ? floor.top : 0)
  const m4 = new THREE.Matrix4(), one = new THREE.Quaternion()
  const smash = (w: Vessel) => {
    const { toy } = w, at = st.group.position, was = toy.body ? new THREE.Vector3(toy.body.velocity.x, toy.body.velocity.y, toy.body.velocity.z) : V()
    toy.obj.updateMatrixWorld(true)
    const mid = toy.obj.getWorldPosition(V()).sub(at), scale = toy.scale0.x
    phys.forget(toy); st.toys.splice(st.toys.indexOf(toy), 1)
    // the shell in pieces
    const mat = glass(w.tint, 0.38); mat.side = THREE.DoubleSide
    w.shell.getWorldQuaternion(q)
    for (const c of pieces(w.shell.geometry, 24)) {
      const o = new THREE.Mesh(c.geo, mat); o.position.copy(c.mid).applyMatrix4(w.shell.matrixWorld).sub(at); o.quaternion.copy(q); o.scale.setScalar(scale); o.renderOrder = 2
      const v = o.position.clone().sub(mid).multiplyScalar(2.4).addScaledVector(was, 0.35).add(tmp.set(rnd(-1, 1), rnd(1.5, 4), rnd(-1, 1)))
      const flip = c.normal.clone().multiplyScalar(c.normal.y < 0 ? -1 : 1)
      shards.push({ o, v, spin: new THREE.Vector3(rnd(-7, 7), rnd(-7, 7), rnd(-7, 7)), normal: c.normal, thick: c.thick * scale + 0.015, down: false, flat: new THREE.Quaternion().setFromUnitVectors(flip, UP) }); st.group.add(o)
    }
    // the cap is a toy of its own from now on, with no place to go back to
    const cap = w.cap; cap.updateMatrixWorld(true); st.group.attach(cap)
    const t = new Toy(cap, { shape: 'cylinder' }); st.toys.push(t); phys.add(t); phys.release(t); t.home.set(0, -99, 0)
    t.body!.velocity.set(was.x * 0.4 + rnd(-1, 1), 3, was.z * 0.4 + rnd(0, 1.5)); t.body!.angularVelocity.set(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4))
    toy.obj.visible = false; st.group.remove(toy.obj)
    // and the liquid: drops at once, then a pool that keeps spreading
    const wet = new THREE.MeshPhysicalMaterial({ color: w.color, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.05 }); grounded(wet)
    const n = 18, o = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), wet, n); o.frustumCulled = false; o.castShadow = true; st.group.add(o)
    const p = Array.from({ length: n }, () => mid.clone().add(tmp.set(rnd(-0.3, 0.3), rnd(-0.4, 0.4), rnd(-0.3, 0.3))))
    sprays.push({ o, p, v: p.map(() => new THREE.Vector3(rnd(-3.4, 3.4) + was.x * 0.2, rnd(1, 5), rnd(-2.6, 2.6) + was.z * 0.2)), r: p.map(() => rnd(0.05, 0.13)), down: p.map(() => false) })
    const z = THREE.MathUtils.clamp(mid.z, floor.z0 + w.spill * 0.7, floor.z1 - w.spill * 0.7)
    for (const [dx, dz, r, wait] of [[0, 0, w.spill, 0.12], [rnd(-1, 1) > 0 ? w.spill * 0.8 : -w.spill * 0.8, rnd(0.1, 0.5), w.spill * 0.5, 0.5]]) {
      const pl = new THREE.Mesh(pool(), wet); pl.position.set(mid.x + dx, 0.004, Math.min(floor.z1 - r, z + dz)); pl.visible = false; pl.receiveShadow = true; st.group.add(pl); pools.push({ o: pl, r, t: 0, wait: wait + Math.max(0, mid.y) * 0.06 })
    }
    st.group.userData.wake?.()
  }
  const update = (dt: number) => {
    let moving = false
    for (const s of shards) {
      if (s.down && s.o.quaternion.angleTo(s.flat) < 0.01) continue
      moving = true
      const o = s.o, ground = under(o.position.x, o.position.z) + s.thick
      s.v.y -= 26 * dt; o.position.addScaledVector(s.v, dt)
      if (o.position.z > floor.z1) { o.position.z = floor.z1; s.v.z *= -0.3 } if (o.position.z < floor.z0) { o.position.z = floor.z0; s.v.z *= -0.3 }
      if (o.position.y < ground) { o.position.y = ground; s.v.y = s.v.y < -2.5 ? -s.v.y * 0.26 : 0; s.v.x *= 0.62; s.v.z *= 0.62; s.spin.multiplyScalar(0.4); s.down = true }
      if (s.down) { o.quaternion.slerp(s.flat, 1 - Math.exp(-dt * 9)); if (s.v.y === 0 && s.v.lengthSq() < 0.02) s.v.set(0, 0, 0) } else { const a = s.spin.length(); o.quaternion.premultiply(q.setFromAxisAngle(tmp.copy(s.spin).divideScalar(a), a * dt)) }
    }
    for (const d of sprays) {
      if (d.down.every(Boolean)) continue
      moving = true
      d.p.forEach((p, i) => {
        if (!d.down[i]) { d.v[i].y -= 26 * dt; p.addScaledVector(d.v[i], dt); p.z = THREE.MathUtils.clamp(p.z, floor.z0, floor.z1); const g = under(p.x, p.z); if (p.y < g) { p.y = g + 0.004; d.down[i] = true } }
        const r = d.r[i]; d.o.setMatrixAt(i, m4.compose(p, one, d.down[i] ? tmp.set(r * 2.1, r * 0.16, r * 1.9) : tmp.set(r, r * 1.25, r)))
      })
      d.o.instanceMatrix.needsUpdate = true
    }
    for (const p of pools) {
      if (p.t >= 1) continue
      moving = true
      if (p.wait > 0) { p.wait -= dt; continue }
      p.t = Math.min(1, p.t + dt / 2.4); const k = 1 - (1 - p.t) ** 3; p.o.visible = true; p.o.scale.set(p.r * k, 0.05 * Math.min(1, k * 1.4), p.r * k * 0.82)
    }
    return moving
  }
  return { smash, update }
}
