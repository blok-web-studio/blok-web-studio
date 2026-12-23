/* The marble run: one chunky rounded block with a groove, lying on the floor in gentle bends, and the marble's way along it. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const R = 0.47 // marble radius: the full stop of a wordmark 3 units tall
const INNER = 0.53, OUTER = 0.77, STEP = 0.12
/** Height of the marble's middle when the block lies on the floor. */
export const REST = 0.6
export type P = [number, number, number]
export interface Track {
  length: number; mesh: THREE.Group; pieces: { g: THREE.Group; x: number }[]
  at: (s: number, pos: THREE.Vector3) => void
  sAt: (x: number) => number
  samples: (x0: number, x1: number, high?: number) => THREE.Vector3[]
  /** The part of the block under a place on the way. */
  pieceAt: (s: number) => THREE.Group
}

export function buildTrack(before: P[], loop: { x: number; y: number; height: number; z0: number; z1: number }, after: P[], tail: P[], colorAt: (x: number) => THREE.Color, startX: number): Track {
  const pts: THREE.Vector3[] = [], ups: THREE.Vector3[] = []
  const Y = new THREE.Vector3(0, 1, 0)
  const n = 160, a = 0, raw: [number, number][] = [[0, 0]]; let th = 0
  for (let i = 1; i <= n; i++) { const t = (i - 0.5) / n; th = 2 * Math.PI * t - a * Math.sin(2 * Math.PI * t); const q = raw[i - 1]; raw.push([q[0] + Math.cos(th), q[1] + Math.sin(th)]) }
  const k = loop.height / Math.max(...raw.map((q) => q[1])), endX = raw[n][0] * k
  const lx = loop.x - endX / 2
  const run = (ps: P[], skipFirst: boolean) => {
    const c = new THREE.CatmullRomCurve3(ps.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
    c.arcLengthDivisions = ps.length * 60
    c.getSpacedPoints(Math.ceil(c.getLength() / STEP)).forEach((p, i) => { if (i || !skipFirst) { pts.push(p); ups.push(Y.clone()) } })
  }
  run([...before, [lx - 2.4, loop.y, loop.z0], [lx, loop.y, loop.z0]], false)
  const loopFrom = pts.length
  raw.slice(1).forEach(([x, y], i) => {
    const t = (i + 1) / n, ang = 2 * Math.PI * t - a * Math.sin(2 * Math.PI * t), e = t * t * (3 - 2 * t)
    pts.push(new THREE.Vector3(lx + x * k, loop.y + y * k, loop.z0 + (loop.z1 - loop.z0) * e)); ups.push(new THREE.Vector3(-Math.sin(ang), Math.cos(ang), 0))
  })
  const loopTo = pts.length
  run([[lx + endX, loop.y, loop.z1], [lx + endX + 2.4, loop.y, loop.z1], ...after], true)
  const end = pts.length, start = pts.findIndex((p) => p.x >= startX)
  run([after[after.length - 1], ...tail], true)

  const s: number[] = [0]
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + pts[i].distanceTo(pts[i - 1]))
  const length = s[s.length - 1]

  // cross-section: flat sides, round corners, round rims and the groove. Each point has its normal, so every edge is soft
  const sec: [number, number, number, number][] = [], mid = (INNER + OUTER) / 2, half = (OUTER - INNER) / 2, foot = 0.1, F = -REST + 0.002
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, steps: number, sign = 1) => { for (let i = 0; i <= steps; i++) { const q = a0 + ((a1 - a0) * i) / steps; sec.push([cx + Math.cos(q) * r, cy + Math.sin(q) * r, Math.cos(q) * sign, Math.sin(q) * sign]) } }
  arc(-OUTER + foot, F + foot, foot, Math.PI, Math.PI * 1.5, 3); arc(OUTER - foot, F + foot, foot, -Math.PI / 2, 0, 3)
  arc(mid, 0, half, 0, Math.PI, 7); arc(0, 0, INNER, 0, -Math.PI, 14, -1); arc(-mid, 0, half, 0, Math.PI, 7)
  const m = sec.length, faces = THREE.ShapeUtils.triangulateShape(sec.map((q) => new THREE.Vector2(q[0], q[1])), [])
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3 })
  const T = new THREE.Vector3(), B = new THREE.Vector3(), U = new THREE.Vector3(), v = new THREE.Vector3()
  const frame = (i: number) => {
    T.subVectors(pts[Math.min(i + 1, end - 1)], pts[Math.max(i - 1, 0)]).normalize()
    B.crossVectors(T, ups[i]).normalize(); U.crossVectors(B, T)
  }
  const channel = (from: number, to: number, capA: boolean, capB: boolean) => {
    const pos: number[] = [], nor: number[] = [], col: number[] = [], idx: number[] = []
    // straighter stretches need fewer rings than the loop
    const step = from >= loopFrom - 40 && to <= loopTo + 40 ? 1 : 2, rings: number[] = []
    for (let i = from; i < to; i += step) rings.push(i)
    rings.push(to)
    for (const i of rings) {
      frame(i); const c = colorAt(pts[i].x)
      for (const q of sec) {
        v.copy(pts[i]).addScaledVector(B, q[0]).addScaledVector(U, q[1]); pos.push(v.x, v.y, v.z)
        v.set(0, 0, 0).addScaledVector(B, q[2]).addScaledVector(U, q[3]); nor.push(v.x, v.y, v.z)
        // the groove sits in its own shade
        const d = q[2] * q[0] + q[3] * q[1] < 0 ? 0.78 + 0.22 * THREE.MathUtils.clamp(1 + q[1] / INNER, 0, 1) : 1
        col.push(c.r * d, c.g * d, c.b * d)
      }
    }
    for (let r = 0; r < rings.length - 1; r++) for (let j = 0; j < m; j++) {
      const p = r * m + j, q = r * m + ((j + 1) % m); idx.push(p, p + m, q, q, p + m, q + m)
    }
    // the ends are closed with a flat face
    for (const [on, i, dir] of [[capA, from, -1], [capB, to, 1]] as const) if (on) {
      frame(i); const c = colorAt(pts[i].x), base = pos.length / 3
      for (const q of sec) { v.copy(pts[i]).addScaledVector(B, q[0]).addScaledVector(U, q[1]); pos.push(v.x, v.y, v.z); nor.push(T.x * dir, T.y * dir, T.z * dir); col.push(c.r, c.g, c.b) }
      for (const [p, q, r] of faces) if (dir > 0) idx.push(base + p, base + q, base + r); else idx.push(base + p, base + r, base + q)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
    return g
  }
  /** A plain round column, only where the track comes down from the plinth. */
  const post = (i: number) => {
    const p = pts[i], h = p.y - 0.57, q = pts[i + 1], o = pts[i - 1], run = Math.hypot(q.x - o.x, q.z - o.z), up = (q.y - o.y) / run ** 2
    if (h < 0.9) return null
    const g = new THREE.CylinderGeometry(0.34, 0.34, h, 32), c = colorAt(p.x)
    g.deleteAttribute('uv'); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: g.getAttribute('position').count * 3 }, (_, j) => [c.r, c.g, c.b][j % 3] * 0.88), 3))
    // its top follows the slope, so it ends inside the block and never in the groove
    const v = g.getAttribute('position'); for (let j = 0; j < v.count; j++) if (v.getY(j) > 0) v.setY(j, v.getY(j) + up * (v.getX(j) * (q.x - o.x) + v.getZ(j) * (q.z - o.z)))
    g.translate(p.x, h / 2, p.z)
    return g
  }
  const mesh = new THREE.Group(), pieces: Track['pieces'] = [], per = 48
  // the first post stands well away from the bridge, out of the opening picture
  let nextPost = start + 80
  for (let i = start; i < end - 1; i += per) {
    const to = Math.min(end - 1, i + per), gs = [channel(i, to, i === start, to === end - 1)]
    for (; nextPost < to; nextPost += 38) if (nextPost < loopFrom - 60) { const q = post(nextPost); if (q) gs.push(q) }
    const g = new THREE.Group(), x = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs)! : gs[0], mat)
    x.receiveShadow = true; g.add(x)
    // the first stretch is high up beside the bridge: its shadow would lie behind the arches like something standing there
    x.castShadow = i >= start + per * 2; mesh.add(g); pieces.push({ g, x: pts[Math.floor((i + to) / 2)].x })
  }

  const below = (q: number) => { let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const c = (lo + hi) >> 1; if (s[c] <= q) lo = c; else hi = c } return lo }
  const at = (d: number, out: THREE.Vector3) => {
    const q = Math.min(length, Math.max(0, d)), lo = below(q), hi = lo + 1
    out.lerpVectors(pts[lo], pts[hi], s[hi] > s[lo] ? (q - s[lo]) / (s[hi] - s[lo]) : 0)
  }
  const sAt = (x: number) => {
    const i = pts.findIndex((p) => p.x >= x)
    if (i < 0) return length; if (i === 0) return 0
    return s[i] - (s[i] - s[i - 1]) * ((pts[i].x - x) / Math.max(1e-6, pts[i].x - pts[i - 1].x))
  }
  const samples = (x0: number, x1: number, high = 2.6) => {
    const out: THREE.Vector3[] = []; let last = -9
    for (let i = start; i < end; i++) if (pts[i].x >= x0 && pts[i].x <= x1 && pts[i].y < high && s[i] - last > 0.95) { out.push(pts[i]); last = s[i] }
    return out
  }
  const pieceAt = (d: number) => pieces[THREE.MathUtils.clamp(Math.floor((below(d) - start) / per), 0, pieces.length - 1)].g
  return { length, at, sAt, samples, pieceAt, mesh, pieces }
}
