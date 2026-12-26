/*
 * One glossy red wire, bent into a new thing at every step. It never breaks: it runs on along one track, out of one thing and into the next.
 */
import * as THREE from 'three'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

type P = [number, number, number?]
const N = 3072
/** Straight pieces with rounded corners. */
function bend(pts: P[], r = 0.12): THREE.Vector3[] {
  const v = pts.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), out = [v[0]]
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), k = Math.min(r, a.length() * 0.48, b.length() * 0.48)
    a.setLength(k).add(v[i]); b.setLength(k).add(v[i])
    for (let j = 0; j <= 10; j++) { const t = j / 10; out.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(v[i], 2 * t * (1 - t)).addScaledVector(b, t * t)) }
  }
  out.push(v[v.length - 1]); return out
}
const arc = (x: number, y: number, rx: number, ry: number, from: number, to: number, z = 0): THREE.Vector3[] => Array.from({ length: 65 }, (_, i) => { const a = from + ((to - from) * i) / 64; return new THREE.Vector3(x + Math.cos(a) * rx, y + Math.sin(a) * ry, z + Math.sin(a) * 0.001) })
const T = Math.PI * 2, c = 0.52, C: P[] = [[-c, c, -c], [c, c, -c], [c, -c, -c], [-c, -c, -c], [-c, c, c], [c, c, c], [c, -c, c], [-c, -c, c]]
const turned = (ps: P[]) => ps.map(([x, y, z = 0]): P => { const X = x * 0.8 + z * 0.6, Z = -x * 0.6 + z * 0.8; return [X, y * 0.9 - Z * 0.38, Z * 0.9 + y * 0.38] })
const SHAPES: Record<string, THREE.Vector3[]> = {
  letter: bend([[-1, 0.62], [0, -0.12, 0.12], [1, 0.62], [1, -0.66], [-1, -0.66], [-1, 0.72], [0.93, 0.72, -0.1]], 0.13),
  demo: bend([[-0.2, -0.42], [0.32, -0.1], [-0.2, 0.2], [-0.2, -0.3, 0.1], [-0.62, -0.3, 0.1], [-0.62, 0.42], [-1, 0.42], [-1, -0.74], [1, -0.74], [1, 0.78], [-1, 0.78, -0.08], [-1, 0.42, -0.1], [1, 0.42, -0.1]], 0.12),
  yes: [...bend([[-0.42, 0.02], [-0.08, -0.36], [0.62, 0.62]], 0.1), ...arc(0, 0, 0.88, 0.88, T * 0.125, T * 1.06, -0.08)],
  live: [...bend([[-0.9, 0], [0.9, 0]]), ...arc(0, 0, 0.9, 0.9, 0, T * 1.25, -0.02), ...arc(0, 0, 0.42, 0.9, T * 0.25, T * 1.25, 0.12)],
  words: (() => { const w = [0.95, 0.95, 0.66, 0.66, 0.86, 0.86], ps: THREE.Vector3[] = []; w.forEach((x, i) => { const y = 0.75 - i * 0.29, l = i % 2; const a = new THREE.Vector3(l ? x : -0.95, y, 0), b = new THREE.Vector3(l ? -0.95 : x, y, 0); ps.push(a, b); if (i < w.length - 1) { const X = l ? -0.95 : x, X2 = l ? -0.95 : w[i + 1]; for (let k = 1; k < 16; k++) { const t = k / 16, A = Math.PI * t; ps.push(new THREE.Vector3(X + (X2 - X) * t + (l ? -1 : 1) * Math.sin(A) * 0.145, y - 0.145 + Math.cos(A) * 0.145, 0)) } } }); return ps })(),
  type: [...bend([[-0.72, -0.86], [-0.5, -0.86], [-0.5, 0.86], [0.02, 0.86, 0.03]], 0.1), ...arc(0.02, 0.43, 0.46, 0.43, T / 4, -T / 4, 0.05), ...bend([[0.02, 0], [-0.3, 0, 0.08], [0.08, 0, 0.1]], 0.02).slice(1), ...arc(0.1, -0.43, 0.54, 0.43, T / 4, -T / 4, 0.1), ...bend([[0.08, -0.86, 0.1], [-0.3, -0.86, 0.13]]).slice(1)],
  cube: bend(turned([C[4], C[5], C[6], C[7], C[4], C[0], C[1], C[5], C[6], C[2], C[1], C[2], C[3], C[0], C[3], C[7]]), 0.05),
  screens: bend([[0.3, -0.52], [-1.05, -0.52], [-1.05, 0.78], [0.86, 0.78], [0.86, 0.2], [0.44, 0.2, 0.1], [0.44, -0.86, 0.1], [1.02, -0.86, 0.1], [1.02, 0.2, 0.1], [0.82, 0.2, 0.12]], 0.12),
}
/** The shapes one after another on a single track, with a wide swing from each to the next, so that the wire can run on to it like a train. */
function track(shapes: THREE.Vector3[][]) {
  const all: THREE.Vector3[] = [], marks: [from: number, to: number][] = [], dist = [0]
  const add = (p: THREE.Vector3) => { if (all.length) dist.push(dist[dist.length - 1] + p.distanceTo(all[all.length - 1])); all.push(p) }
  shapes.forEach((s, k) => {
    if (k) {
      const a = all[all.length - 1], da = a.clone().sub(all[all.length - 3]).normalize(), b = s[0], db = s[2].clone().sub(s[0]).normalize(), r = 1.15 + a.distanceTo(b) * 0.4
      const c = new THREE.CubicBezierCurve3(a, a.clone().addScaledVector(da, r).add(new THREE.Vector3(0, 0, 0.55)), b.clone().addScaledVector(db, -r).add(new THREE.Vector3(0, 0, 0.55)), b)
      for (let i = 1; i < 60; i++) add(c.getPoint(i / 60))
    }
    const from = dist[dist.length - 1]; s.forEach((p, i) => { if (!(k && !i)) add(p.clone().add(new THREE.Vector3(0, 0, (i / s.length - 0.5) * 0.12))); else add(p.clone().add(new THREE.Vector3(0, 0, -0.06))) }); marks.push([from, dist[dist.length - 1]])
  })
  const len = dist[dist.length - 1], out = new Float32Array(N * 4); let k = 0
  for (let i = 0; i < N; i++) { const d = (i / (N - 1)) * len; while (k < dist.length - 2 && dist[k + 1] < d) k++; const p = all[k].clone().lerp(all[k + 1], Math.min(1, (d - dist[k]) / Math.max(1e-6, dist[k + 1] - dist[k]))); out.set([p.x, p.y, p.z, 1], i * 4) }
  return { out, marks: marks.map(([x, y]): [number, number] => [x / len, y / len]) }
}

const wire: MakeAct = ({ env, el }) => {
  const steps = (el.dataset.steps ?? 'letter').split(' '), group = new THREE.Group(), turn = new THREE.Group(), SEG = 560, R = 14
  const { out, marks } = track(steps.map((s) => SHAPES[s])), tex = new THREE.DataTexture(out, N, 1, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true
  const u = { tPath: { value: tex }, uTail: { value: 0 }, uHead: { value: 0 }, uSize: { value: 1 }, uFat: { value: 10 }, uTime: { value: 0 }, uRush: { value: 0 } }
  const LINE = /* glsl */ `
    uniform sampler2D tPath; uniform float uTail,uHead,uSize,uFat,uTime,uRush;
    vec3 on(float t){ float x = clamp(t,0.,1.)*${N - 1}.; int i = int(floor(x)); return mix(texelFetch(tPath, ivec2(i,0),0).xyz, texelFetch(tPath, ivec2(min(i+1,${N - 1}),0),0).xyz, fract(x)); }
    vec3 at(float t){ float s = mix(uTail,uHead,t); vec3 p = (on(s-.0006)+on(s)+on(s+.0006))/3.; p += .014*vec3(sin(uTime*.7+s*60.), cos(uTime*.6+s*52.), sin(uTime*.5+s*70.)); return p*uSize; }
    void tube(out vec3 P, out vec3 Q){
      float t = position.x, e = 1./700.; vec3 a = at(t), d = normalize(at(min(1.,t+e))-at(max(0.,t-e))+vec3(1e-5,0.,0.));
      vec3 side = normalize(cross(d, vec3(0.,0.,1.)+d.yzx*.05)), up = cross(side,d); float w = position.y, fat = uFat*(1.-uRush*.22*sin(t*3.14159));
      Q = normalize(side*cos(w)+up*sin(w)+d*position.z); P = a + (side*cos(w)+up*sin(w))*fat*sqrt(max(0.,1.-position.z*position.z)) + d*position.z*fat;
    }`
  const pos: number[] = [], idx: number[] = [], rows: [number, number][] = []
  for (let k = 5; k > 0; k--) rows.push([0, -Math.sin((k / 5) * Math.PI / 2)])
  for (let i = 0; i <= SEG; i++) rows.push([i / SEG, 0])
  for (let k = 1; k <= 5; k++) rows.push([1, Math.sin((k / 5) * Math.PI / 2)])
  rows.forEach(([t, z], i) => { for (let j = 0; j <= R; j++) { pos.push(t, (j / R) * T, z); if (i && j) { const a = (i - 1) * (R + 1) + j, b = i * (R + 1) + j; idx.push(a - 1, b - 1, a, a, b - 1, b) } } })
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx)
  const mat = new THREE.MeshPhysicalMaterial({ color: el.dataset.tone ?? '#d61f30', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env}), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking})
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LINE).replace('#include <beginnormal_vertex>', 'vec3 wP,wN; tube(wP,wN); vec3 objectNormal = wN;').replace('#include <begin_vertex>', 'vec3 transformed = wP;') }
  depth.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LINE).replace('#include <begin_vertex>', 'vec3 wP,wN; tube(wP,wN); vec3 transformed = wP;') }
  const mesh = new THREE.Mesh(geo, mat); mesh.customDepthMaterial = depth; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; turn.add(mesh)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 'night' in el.dataset ? 0.5 : 0.2 })); floor.receiveShadow = true; group.add(turn, floor)
  // head and tail are two springs, the tail a little lazier, so the wire stretches as it sets off and gathers itself as it arrives
  let S = 1, step = -1, head = 0, tail = 0, vh = 0, vt = 0, sway = 0
  return {
    group,
    size(w, h) { S = Math.min(w * 0.4, h * 0.42); u.uSize.value = S; u.uFat.value = S * 0.06; floor.scale.set(S * 6, S * 6, 1); floor.position.z = -S * 0.5 },
    shadow: () => S * 1.9,
    step({ dt, time, look, pin }) {
      u.uTime.value = time
      const goal = Math.min(steps.length - 1, Math.floor(pin * steps.length * 0.9999)); if (goal !== step) { if (step >= 0) feel.play('go', 0.35); step = goal }
      const h = Math.min(dt, 0.034) / 2, was = head; for (let i = 0; i < 2; i++) { vh += ((marks[step][1] - head) * 30 - vh * 10.4) * h; head += vh * h; vt += ((marks[step][0] - tail) * 21 - vt * 8.9) * h; tail += vt * h }
      u.uHead.value = Math.max(head, tail + 0.0015); u.uTail.value = tail; u.uRush.value += (Math.min(1, Math.abs(head - was) / Math.max(dt, 0.004) * 1.6) - u.uRush.value) * (1 - Math.exp(-dt * 6)); sway += (Math.max(-1, Math.min(1, vh * 1.5)) - sway) * (1 - Math.exp(-dt * 4))
      turn.rotation.set(-look.y * 0.22, look.x * 0.34 + Math.sin(time * 0.4) * 0.06 + sway * 0.5, sway * -0.06)
      return true
    },
  }
}
export default wire
