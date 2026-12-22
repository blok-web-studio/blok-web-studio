/* The channel the marble runs in, and the marble's position along it. */
import * as THREE from 'three'

export const R = 0.47 // marble radius: the full stop of a wordmark 3 units tall
const GROOVE = 0.52
export const REST = 0.7 // marble centre height when the channel lies on the floor
const STEP = 0.12

export interface Track { length: number; at: (s: number, pos: THREE.Vector3) => void; sAt: (x: number) => number; mesh: THREE.Group; end: number }
type P = [number, number, number]

export function buildTrack(before: P[], loop: { x: number; r: number; z0: number; z1: number }, after: P[], tail: P[], colorAt: (x: number) => THREE.Color, startX: number): Track {
  const pts: THREE.Vector3[] = [], ups: THREE.Vector3[] = []
  const Y = new THREE.Vector3(0, 1, 0)
  const run = (ps: P[], skipFirst: boolean) => {
    const c = new THREE.CatmullRomCurve3(ps.map((p) => new THREE.Vector3(...p)), false, 'centripetal')
    const n = Math.ceil(c.getLength() / STEP)
    c.getSpacedPoints(n).forEach((p, i) => { if (i || !skipFirst) { pts.push(p); ups.push(Y.clone()) } })
  }
  run([...before, [loop.x - 1.2, REST, loop.z0], [loop.x, REST, loop.z0]], false)
  const n = Math.ceil((Math.PI * 2 * loop.r) / STEP)
  for (let i = 1; i <= n; i++) {
    const a = (i / n) * Math.PI * 2, k = i / n
    pts.push(new THREE.Vector3(loop.x + Math.sin(a) * loop.r, REST + (1 - Math.cos(a)) * loop.r, loop.z0 + (loop.z1 - loop.z0) * k * k * (3 - 2 * k)))
    ups.push(new THREE.Vector3(-Math.sin(a), Math.cos(a), 0))
  }
  run([[loop.x, REST, loop.z1], [loop.x + 1.2, REST, loop.z1], ...after], true)
  const channelEnd = pts.length, channelStart = pts.findIndex((p) => p.x >= startX)
  run([after[after.length - 1], ...tail], true)

  const s: number[] = [0]
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + pts[i].distanceTo(pts[i - 1]))
  const length = s[s.length - 1]

  // cross-section around the marble centre, clockwise from the outer left rim
  const sec: [number, number][] = [[-0.66, 0.02], [-0.66, -REST + 0.002], [0.66, -REST + 0.002], [0.66, 0.02], [GROOVE, 0.02]]
  for (let i = 1; i < 10; i++) { const a = -(i / 10) * Math.PI; sec.push([Math.cos(a) * GROOVE, Math.sin(a) * GROOVE + 0.02]) }
  sec.push([-GROOVE, 0.02])
  const m = sec.length
  const pos: number[] = [], col: number[] = [], idx: number[] = []
  const T = new THREE.Vector3(), B = new THREE.Vector3(), U = new THREE.Vector3(), v = new THREE.Vector3()
  for (let i = 0; i < channelEnd; i++) {
    T.subVectors(pts[Math.min(i + 1, channelEnd - 1)], pts[Math.max(i - 1, 0)]).normalize()
    B.crossVectors(T, ups[i]).normalize(); U.crossVectors(B, T)
    const c = colorAt(pts[i].x)
    // each edge owns its two vertices, so corners stay crisp and the groove is smoothed by its own normals
    for (let j = 0; j < m; j++) for (const q of [sec[j], sec[(j + 1) % m]]) {
      v.copy(pts[i]).addScaledVector(B, q[0]).addScaledVector(U, q[1])
      pos.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b)
    }
  }
  const row = m * 2
  for (let i = 0; i < channelEnd - 1; i++) for (let j = 0; j < m; j++) {
    const a = i * row + j * 2, b = a + 1, c = a + row, d = b + row
    idx.push(a, c, b, b, c, d)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  geo.setIndex(idx); geo.computeVertexNormals()
  const mesh = new THREE.Group()
  // cut into pieces so the ones out of view are skipped
  const per = 90 * m * 6
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, side: THREE.DoubleSide })
  for (let o = channelStart * m * 6; o < idx.length; o += per) {
    const g = new THREE.BufferGeometry()
    for (const k of ['position', 'color', 'normal']) g.setAttribute(k, geo.getAttribute(k))
    g.setIndex(idx.slice(o, o + per))
    const bb = new THREE.Box3()
    for (const q of [o / (m * 6), Math.min(channelEnd - 1, o / (m * 6) + 45), Math.min(channelEnd - 1, o / (m * 6) + 90)]) bb.expandByPoint(pts[Math.floor(q)])
    g.boundingSphere = bb.expandByScalar(6).getBoundingSphere(new THREE.Sphere())
    const x = new THREE.Mesh(g, mat); x.castShadow = x.receiveShadow = true
    mesh.add(x)
  }

  const at = (d: number, out: THREE.Vector3) => {
    const q = Math.min(length, Math.max(0, d))
    let lo = 0, hi = s.length - 1
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (s[mid] <= q) lo = mid; else hi = mid }
    out.lerpVectors(pts[lo], pts[hi], s[hi] > s[lo] ? (q - s[lo]) / (s[hi] - s[lo]) : 0)
  }
  const sAt = (x: number) => { const i = pts.findIndex((p) => p.x >= x); return i < 0 ? length : s[i] }
  return { length, at, sAt, mesh, end: s[channelEnd - 1] }
}
