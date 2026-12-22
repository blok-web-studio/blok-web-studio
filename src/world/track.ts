/* The marble run: a thin rounded channel that leans into its curves, on turned posts, and the marble's way along it. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const R = 0.47 // marble radius: the full stop of a wordmark 3 units tall
const INNER = 0.53, OUTER = 0.63, STEP = 0.12
export type P = [number, number, number]
export interface Track {
  length: number; mesh: THREE.Group; pieces: { g: THREE.Group; x: number }[]
  at: (s: number, pos: THREE.Vector3) => void
  sAt: (x: number) => number
  samples: (x0: number, x1: number) => THREE.Vector3[]
}

export function buildTrack(before: P[], loop: { x: number; y: number; height: number; z0: number; z1: number }, after: P[], tail: P[], colorAt: (x: number) => THREE.Color, startX: number): Track {
  const pts: THREE.Vector3[] = [], ups: THREE.Vector3[] = []
  const Y = new THREE.Vector3(0, 1, 0)
  // the loop is a teardrop: it tightens towards the top, the way real ones do
  const n = 160, a = 0.62, raw: [number, number][] = [[0, 0]]; let th = 0
  for (let i = 1; i <= n; i++) { const t = (i - 0.5) / n; th = 2 * Math.PI * t - a * Math.sin(2 * Math.PI * t); const q = raw[i - 1]; raw.push([q[0] + Math.cos(th), q[1] + Math.sin(th)]) }
  const k = loop.height / Math.max(...raw.map((q) => q[1])), endX = raw[n][0] * k
  const lx = loop.x - endX / 2
  const run = (ps: P[], skipFirst: boolean) => {
    const c = new THREE.CatmullRomCurve3(ps.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
    c.arcLengthDivisions = ps.length * 60
    const from = pts.length
    c.getSpacedPoints(Math.ceil(c.getLength() / STEP)).forEach((p, i) => { if (i || !skipFirst) { pts.push(p); ups.push(Y.clone()) } })
    // lean into the curve: sideways turn over a stretch, eased in and out
    const w = 14, turn: number[] = []
    for (let i = from; i < pts.length; i++) {
      const p = pts[Math.max(from, i - w)], q = pts[i], r = pts[Math.min(pts.length - 1, i + w)]
      const h1 = Math.atan2(q.z - p.z, q.x - p.x), h2 = Math.atan2(r.z - q.z, r.x - q.x)
      turn.push(i - from < w || pts.length - i < w ? 0 : (h2 - h1) / (w * STEP))
    }
    for (let i = from; i < pts.length; i++) {
      let s = 0; for (let j = -16; j <= 16; j++) s += turn[i - from + j] ?? 0
      const lean = THREE.MathUtils.clamp((s / 33) * 2.6, -0.5, 0.5)
      ups[i].set(0, Math.cos(lean), Math.sin(lean))
    }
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

  // cross-section: outer shell, round rim, inner groove, round rim. With its normals, so every edge is smooth
  const sec: [number, number, number, number][] = [], lip = 0.06, mid = (INNER + OUTER) / 2, half = (OUTER - INNER) / 2
  const A0 = -Math.PI + lip, A1 = -lip
  for (let i = 0; i <= 14; i++) { const q = A0 + ((A1 - A0) * i) / 14; sec.push([Math.cos(q) * OUTER, Math.sin(q) * OUTER, Math.cos(q), Math.sin(q)]) }
  for (let i = 1; i <= 5; i++) { const q = (Math.PI * i) / 6; sec.push([Math.cos(A1) * mid + Math.cos(q) * half, Math.sin(A1) * mid + Math.sin(q) * half, Math.cos(q), Math.sin(q)]) }
  for (let i = 0; i <= 14; i++) { const q = A1 + ((A0 - A1) * i) / 14; sec.push([Math.cos(q) * INNER, Math.sin(q) * INNER, -Math.cos(q), -Math.sin(q)]) }
  for (let i = 1; i <= 5; i++) { const q = (Math.PI * i) / 6; sec.push([Math.cos(A0) * mid + Math.cos(q) * half, Math.sin(A0) * mid + Math.sin(q) * half, Math.cos(q), Math.sin(q)]) }
  const m = sec.length
  const mat = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2 })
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
        const d = q[2] * q[0] + q[3] * q[1] < 0 ? 0.62 + 0.38 * THREE.MathUtils.clamp(1 + q[1] / INNER, 0, 1) : 1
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
      for (let j = 0; j < 14; j++) { const o1 = base + j, o2 = base + j + 1, i1 = base + 34 - j, i2 = base + 33 - j; if (dir < 0) idx.push(o1, o2, i1, o2, i2, i1); else idx.push(o1, i1, o2, o2, i1, i2) }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx)
    return g
  }
  const lathe = (p: number[][]) => new THREE.LatheGeometry(p.map((q) => new THREE.Vector2(q[0], q[1])), 28)
  const post = (i: number) => {
    const p = pts[i], h = p.y - OUTER - 0.05
    if (h < 0.1) return null
    const foot = 0.13, stem = Math.max(0.02, h - foot - 0.2)
    const parts = [lathe([[0, 0], [0.4, 0], [0.43, 0.03], [0.42, 0.08], [0.3, 0.11], [0.14, foot + 0.02], [0.12, foot + 0.05]])]
    const top = foot + stem
    parts.push(lathe([[0.12, foot + 0.02], [0.105, foot + stem * 0.5], [0.12, top - 0.02], [0.19, top], [0.2, top + 0.04], [0.13, top + 0.07], [0.17, top + 0.13], [0.3, top + 0.24], [0, top + 0.24]]))
    const g = mergeGeometries(parts.map((q) => { q.deleteAttribute('uv'); return q }))!, c = colorAt(p.x), nn = g.getAttribute('position').count
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: nn * 3 }, (_, j) => [c.r, c.g, c.b][j % 3] * 0.82), 3))
    g.translate(p.x, 0, p.z)
    return g
  }
  const mesh = new THREE.Group(), pieces: Track['pieces'] = [], per = 48
  let nextPost = start + 14
  for (let i = start; i < end - 1; i += per) {
    const to = Math.min(end - 1, i + per), gs = [channel(i, to, i === start, to === end - 1)]
    for (; nextPost < to; nextPost += 38) if (nextPost < loopFrom - 6 || nextPost > loopTo + 6) { const q = post(nextPost); if (q) gs.push(q) }
    const g = new THREE.Group(), x = new THREE.Mesh(gs.length > 1 ? mergeGeometries(gs)! : gs[0], mat)
    x.castShadow = x.receiveShadow = true; g.add(x); mesh.add(g); pieces.push({ g, x: pts[Math.floor((i + to) / 2)].x })
  }

  const at = (d: number, out: THREE.Vector3) => {
    const q = Math.min(length, Math.max(0, d))
    let lo = 0, hi = s.length - 1
    while (hi - lo > 1) { const c = (lo + hi) >> 1; if (s[c] <= q) lo = c; else hi = c }
    out.lerpVectors(pts[lo], pts[hi], s[hi] > s[lo] ? (q - s[lo]) / (s[hi] - s[lo]) : 0)
  }
  const sAt = (x: number) => {
    const i = pts.findIndex((p) => p.x >= x)
    if (i < 0) return length; if (i === 0) return 0
    return s[i] - (s[i] - s[i - 1]) * ((pts[i].x - x) / Math.max(1e-6, pts[i].x - pts[i - 1].x))
  }
  const samples = (x0: number, x1: number) => {
    const out: THREE.Vector3[] = []; let last = -9
    for (let i = start; i < end; i++) if (pts[i].x >= x0 && pts[i].x <= x1 && pts[i].y < 2.6 && s[i] - last > 0.95) { out.push(pts[i]); last = s[i] }
    return out
  }
  return { length, at, sAt, samples, mesh, pieces }
}
