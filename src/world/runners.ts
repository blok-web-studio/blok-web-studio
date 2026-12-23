/* The other marbles on the run. Each stop has a few lying in the groove. The marble rolls into the first, that one rolls into the next, and the last one runs on, hops off the track at the end of the stop and rolls away. */
import * as THREE from 'three'
import { R, type Track } from './track'

/** Where they lie at a stop: distance from its middle, and how many touch each other there. */
export type Row = [x: number, n: number]
export interface RunnerStop { id: string; x: number; run: [number, number]; rows: Row[]; colors: string[]; /** Marbles come back only while the big one is still before them. */ oneWay?: boolean }
export interface Runner { id: number; s: number; v: number; spot: number; group: Group; gone: boolean; ahead: boolean; /** Its speed once it has left the track. */ off: THREE.Vector3 | null; pos: THREE.Vector3; turn: THREE.Quaternion; a: THREE.Color }
interface Group { id: string; from: number; to: number; all: Runner[]; oneWay: boolean; touched: boolean }

/** From middle to middle when two touch. */
const GAP = R * 2 * 1.006
const HARD = 0.93, SOFT = 0.55, G = 26 * (5 / 7), FRICTION = 1.5, KICK = 5.2, MAX = 46, CREAM = '#fff3df'

function skin() {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 })
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 oN;').replace('#include <project_vertex>', '#include <project_vertex>\noN = position;')
    // three ribbons twisting from pole to pole
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 oN;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 op = normalize(oN); float rib = sin(3. * atan(op.z, op.x) + op.y * 4.2), rw = fwidth(rib) + .02;
        rib = smoothstep(.45 - rw, .45 + rw, rib) * smoothstep(1., .93, abs(op.y));
        diffuseColor.rgb = mix(diffuseColor.rgb, ${(() => { const c = new THREE.Color(CREAM); return `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})` })()}, rib);`)
  }
  return m
}

export function runners(track: Track, stops: RunnerStop[]) {
  const groups: Group[] = [], all: Runner[] = []
  for (const st of stops) {
    const g: Group = { id: st.id, from: track.sAt(st.x + st.run[0] - 5), to: track.sAt(st.x + st.run[1] + 4), all: [], oneWay: !!st.oneWay, touched: false }
    for (const [x, n] of st.rows) for (let i = 0; i < n; i++) {
      const spot = track.sAt(st.x + x) + i * GAP
      const r: Runner = { id: all.length, s: spot, v: 0, spot, group: g, gone: false, ahead: true, off: null, pos: new THREE.Vector3(), turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(all.length * 1.7, all.length * 2.3, all.length)), a: new THREE.Color(st.colors[g.all.length % st.colors.length]) }
      track.at(spot, r.pos); g.all.push(r); all.push(r)
    }
    groups.push(g)
  }
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(R, 40, 26), skin(), all.length)
  mesh.castShadow = true; mesh.frustumCulled = false
  for (let i = 0; i < all.length; i++) { mesh.setColorAt(i, all[i].a); mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(all[i].pos)) }

  /** Everything on the track in order, without the marble itself. */
  let line: Runner[] = [], last = NaN
  const sort = () => { line = all.filter((r) => !r.gone && !r.off).sort((a, b) => a.s - b.s) }
  const put = (g: Group, hero: number) => {
    g.touched = false
    for (const r of g.all) {
      r.s = r.spot; r.v = 0; r.off = null; r.ahead = r.s > hero; track.at(r.s, r.pos)
      r.gone = Math.abs(r.s - hero) < GAP || (g.oneWay && !r.ahead); if (r.gone) g.touched = true
    }
  }
  const reset = (hero: number) => { last = hero; for (const g of groups) put(g, hero); sort() }

  const a3 = new THREE.Vector3(), b3 = new THREE.Vector3(), axis = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), UP = new THREE.Vector3(0, 1, 0)
  const slope = (s: number) => { track.at(s - 0.12, a3); track.at(s + 0.12, b3); return (b3.y - a3.y) / 0.24 }

  /** Over the front rim, down to the floor and on towards the viewer, so it never runs into the row at the next stop. */
  const leave = (r: Runner) => { track.at(r.s - 0.12, a3); track.at(r.s + 0.12, b3); r.off = b3.sub(a3).normalize().multiplyScalar(THREE.MathUtils.clamp(r.v, -16, 16)).clone(); r.off.y = 7.5; r.off.z = Math.max(0, r.off.z) }
  const fall = (r: Runner, dt: number) => {
    const o = r.off!; o.y -= 26 * dt; if (o.z < 7) o.z += 30 * dt
    a3.copy(o).multiplyScalar(dt); r.pos.add(a3)
    if (r.pos.y < R) { r.pos.y = R; o.y = o.y < -2 ? -o.y * 0.4 : 0 }
    a3.y = 0; const d = a3.length(); if (d > 1e-5) r.turn.premultiply(q.setFromAxisAngle(axis.crossVectors(UP, a3).normalize(), d / R))
  }

  /** Two marbles of one weight: what one brings, the other takes away. */
  const meet = (l: Runner, r: Runner) => {
    if (r.s - l.s >= GAP) return
    const rel = l.v - r.v
    if (rel > 0) { const mid = (l.v + r.v) / 2, k = (rel > 0.5 ? HARD : 0) * rel / 2; l.v = mid - k; r.v = mid + k; l.group.touched = r.group.touched = true }
  }
  /** The big one follows the page, so nothing slows it down. */
  const shove = (r: Runner, h: number, hv: number, dir: 1 | -1) => {
    if ((r.s - h) * dir >= GAP) return
    r.s = h + GAP * dir; r.group.touched = true
    const rel = (hv - r.v) * dir
    if (rel <= 0) return
    let out = hv * dir + SOFT * rel
    // even a slow touch is worth a proper push, except uphill, where the big one carries it
    if (hv * dir > 0.4 && Math.abs(slope(r.s)) < 0.05) out = Math.max(out, KICK)
    r.v = Math.min(MAX, out) * dir
  }

  return {
    mesh, reset,
    /** `s` is where the marble is on its way, `inView` tells whether a place can be seen. Returns true while anything rolls. */
    step(dt: number, s: number, inView: (p: THREE.Vector3) => boolean): boolean {
      if (!(Math.abs(s - last) < 25)) reset(s)
      const from = last, hv = (s - from) / dt; last = s
      let moving = line.some((r) => r.v !== 0)
      if (moving || s !== from) {
        const n = Math.min(16, Math.ceil(Math.max(dt * 120, Math.abs(s - from) / 0.25, 1))), h = dt / n, cut = line.findIndex((r) => r.ahead), k = cut < 0 ? line.length : cut
        for (let i = 1; i <= n; i++) {
          const at = from + ((s - from) * i) / n
          for (const r of line) {
            if (r.v === 0) continue
            const up = slope(r.s), flat = Math.abs(up) < 0.02
            if (r.s > r.group.from && r.s < r.group.to || !flat) {
              r.v -= up * G * h
              const f = (FRICTION + Math.abs(r.v) * 0.1) * h
              r.v = Math.abs(r.v) <= f && flat ? 0 : r.v - Math.sign(r.v) * Math.min(f, Math.abs(r.v))
            }
            r.s += r.v * h
          }
          for (let pass = 0; pass < 4; pass++) {
            if (k < line.length) shove(line[k], at, hv, 1)
            for (let j = k; j + 1 < line.length; j++) meet(line[j], line[j + 1])
            if (k > 0) shove(line[k - 1], at, hv, -1)
            for (let j = k - 2; j >= 0; j--) meet(line[j], line[j + 1])
          }
          // nothing is ever inside anything, counted outwards from the big one
          for (let j = k; j < line.length; j++) line[j].s = Math.max(line[j].s, (j === k ? at : line[j - 1].s) + GAP)
          for (let j = k - 1; j >= 0; j--) line[j].s = Math.min(line[j].s, (j === k - 1 ? at : line[j + 1].s) - GAP)
        }
        for (const r of line) {
          a3.copy(r.pos); track.at(r.s, r.pos); a3.subVectors(r.pos, a3); const d = a3.length()
          if (d < 1e-5) continue
          // round the loop it keeps turning about the same axis
          if (Math.abs(a3.y) < d * 0.1) axis.crossVectors(UP, a3).normalize(); else axis.set(0, 0, r.v < 0 ? 1 : -1)
          r.turn.premultiply(q.setFromAxisAngle(axis, d / R))
        }
        moving = line.some((r) => r.v !== 0)
      }
      let changed = false
      for (const r of line) if (r.s < r.group.from || r.s > r.group.to) { if (!r.v) r.v = r.ahead ? 6 : -6; leave(r); r.group.touched = changed = true }
      for (const r of all) if (r.off && !r.gone) { fall(r, dt); moving = true; if (!inView(r.pos)) { r.gone = true; r.v = 0 } }
      // a row lies in its place again before anyone comes back
      for (const g of groups) {
        if (!g.touched || (g.oneWay && s > g.all[0].spot)) continue
        if (g.all.some((r) => (!r.gone && inView(r.pos)) || (track.at(r.spot, b3), inView(b3)))) continue
        const lo = g.all[0].spot - GAP * 1.5, hi = g.all[g.all.length - 1].spot + GAP * 1.5
        if (s > lo && s < hi || line.some((r) => !r.gone && r.group !== g && r.s > lo && r.s < hi)) continue
        put(g, s); changed = true
      }
      if (changed) { sort(); moving ||= line.some((r) => r.v !== 0) }
      return moving
    },
    /** Writes what can be seen. `drop` is how far the track under a marble has gone down. */
    draw(drop: (s: number) => number, inView: (p: THREE.Vector3) => boolean) {
      let n = 0
      for (const r of all) if (!r.gone && inView(r.pos)) {
        a3.copy(r.pos); a3.y += r.off ? 0 : drop(r.s)
        mesh.setMatrixAt(n, m4.compose(a3, r.turn, one)); mesh.setColorAt(n++, r.a)
      }
      mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true
    },
    /** Those lying at one stop, for the toys to bump into. */
    at: (id: string) => groups.find((g) => g.id === id)?.all ?? [],
    /** The nearest one a ray meets. */
    hit(ray: THREE.Ray, reach: number): { r: Runner; d: number } | null {
      let best: { r: Runner; d: number } | null = null
      for (const r of line) if (ray.distanceSqToPoint(r.pos) < (R * reach) ** 2) { const d = ray.origin.distanceTo(r.pos) - R; if (!best || d < best.d) best = { r, d } }
      return best
    },
    /** A tap or a toy sends one off. */
    push(r: Runner, v: number) { if (!r.gone) { r.v = THREE.MathUtils.clamp(r.v + v, -MAX, MAX); r.group.touched = true } },
    line: () => line,
  }
}
