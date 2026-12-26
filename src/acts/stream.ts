/*
 * One thin, slow stream of blocks that runs down the home page behind the words. It passes the places marked with `data-flow="x x"`,
 * and thins out to crumbs at both ends.
 */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { instanced } from '../blocks/instanced'

type V = [number, number, number]
const TONES: [V, number][] = [[[0.67, 0.0135, 0.03], 0.86], [[0.0095, 0.0095, 0.0115], 0.09], [[0.86, 0.81, 0.75], 0.05]]
const K = 1024
const PLACE = /* glsl */ `
  attribute vec4 aAt; attribute vec4 aLook; attribute vec3 aTone;
  uniform sampler2D tPath; uniform float uLen, uFrom, uSpan, uFlow, uFat, uTime, uIn; uniform vec4 uHand;
  vec3 on(float s){ float x = clamp(s/uLen,0.,1.)*${K - 1}.; int i = int(floor(x)); return mix(texelFetch(tPath, ivec2(i,0),0).xyz, texelFetch(tPath, ivec2(min(i+1,${K - 1}),0),0).xyz, fract(x)); }
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c,-s,s,c); }
  void place(out vec3 P, out vec3 N){
    float seed = aLook.w, s = uFrom + mod(aAt.x*uSpan + uFlow*(.82+.36*seed) - uFrom, uSpan);
    vec3 c = on(s), t = normalize(on(s+9.)-on(s-9.)+vec3(1e-4,0.,0.)), n = vec3(-t.y,t.x,0.);
    // it comes out of the field above and runs out in crumbs at its end
    float end = smoothstep(uLen,uLen-640.,s), grown = smoothstep(0.,260., uIn-s);
    float a = aAt.y + s*.0026, r = aAt.z*uFat*(1.+.28*sin(s*.0031+1.))*mix(2.1,1.,end);
    vec3 p = c + n*cos(a)*r + vec3(0.,0.,1.)*(sin(a)*r - 90.);
    vec2 d = p.xy-uHand.xy; float push = exp(-dot(d,d)/(uHand.z*uHand.z))*uHand.w; p.xy += normalize(d+.01)*push*uHand.z*(.35+.5*seed); p.z += push*70.*seed;
    float side = aAt.w*mix(.42,1.,end)*smoothstep(0.,.12,end)*grown; vec3 z = aLook.xyz*side; float e = min(z.x,min(z.y,z.z))*.17;
    vec3 q = corner*(z*.5-e)+position*e, m = normal; float w = (sin(uTime*.35+seed*30.)*.7+seed*6.283+s*.002) + push*2.;
    q.yz = rot(w)*q.yz; m.yz = rot(w)*m.yz; q.xz = rot(w*.6)*q.xz; m.xz = rot(w*.6)*m.xz;
    float h = atan(t.y,t.x); mat2 g = mat2(cos(h),sin(h),-sin(h),cos(h)); q.xy = g*q.xy; m.xy = g*m.xy;
    P = p+q; N = m; vTint = aTone*(.8+.4*seed); vLow = 1.;
  }`

export interface Stream { group: THREE.Object3D; lay: (w: number, h: number) => void; /** Where it begins, in pixels from the left and the top of the page. */ mouth: () => [number, number]; step: (s: { dt: number; time: number; scroll: number; speed: number; at: { x: number; y: number } | null }) => boolean }

export function stream(env: THREE.Texture, phone: boolean, stops: HTMLElement[]): Stream {
  const path = new Float32Array(K * 4), tex = new THREE.DataTexture(path, K, 1, THREE.RGBAFormat, THREE.FloatType)
  const u = { tPath: { value: tex }, uLen: { value: 1 }, uFrom: { value: 0 }, uSpan: { value: 1 }, uFlow: { value: 0 }, uFat: { value: 30 }, uTime: { value: 0 }, uIn: { value: 0 }, uHand: { value: new THREE.Vector4(0, 0, 1, 0) } }
  const set = instanced(env, u, PLACE, 0.12, { glass: true }), group = new THREE.Group(); group.add(set.mesh); set.mesh.castShadow = set.mesh.receiveShadow = false
  let W = 1, H = 1, len = 1, dealt = 0, poured = 0, start: [number, number] = [0, 0]
  /** First and last place on the stream that can be on the screen at this scroll position. */
  const window_ = (scroll: number) => { let a = -1, b = 0; for (let i = 0; i < K; i++) { const y = -path[i * 4 + 1] - scroll; if (y > -170 && y < H + 170) { if (a < 0) a = i; b = i } } return a < 0 ? null : [(a / (K - 1)) * len, (b / (K - 1)) * len] }
  return {
    group,
    lay(w, h) {
      W = w; H = h
      const pts: THREE.Vector3[] = []
      for (const el of stops) { const r = el.getBoundingClientRect(), top = r.top + scrollY, x = el.dataset.flow!.split(' ').map(Number); if (!pts.length) { start = [x[0] * w, top - 30]; pts.push(new THREE.Vector3((x[0] - 0.5) * w, 30 - top, 0)) } x.forEach((v, i) => pts.push(new THREE.Vector3(((phone && pts.length > 1 ? 1.03 : v) - 0.5) * w, -(top + (r.height * (i + 0.5)) / x.length), 0))) }
      if (pts.length < 2) return
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 600; len = curve.getLength()
      const p = new THREE.Vector3(); for (let i = 0; i < K; i++) { curve.getPointAt(i / (K - 1), p); path.set([p.x, p.y, 0, 1], i * 4) } tex.needsUpdate = true
      let span = 0; const last = -pts[pts.length - 1].y; for (let y = -h; y < last; y += h * 0.25) { const q = window_(y); if (q) span = Math.max(span, q[1] - q[0]) }
      u.uLen.value = len; u.uSpan.value = Math.max(400, span); u.uFat.value = Math.max(11, w * 0.02)
      const n = Math.min(phone ? 260 : 620, Math.round(u.uSpan.value / (phone ? 8 : 6.5))); if (n === dealt) return; dealt = n
      const r = dice(11), at: number[] = [], look: number[] = [], tone: number[] = [], small = phone ? 0.68 : Math.min(1.15, Math.max(0.8, w / 1440))
      for (let i = 0; i < n; i++) {
        at.push(i / n, r() * 6.283, Math.sqrt(r()) * (r() < 0.06 ? 2.1 : 1), (6 + r() ** 3 * 22) * small); look.push(1, 0.7 + r() * 0.6, 0.7 + r() * 0.6, r())
        let c = r(), j = 0; while (j < TONES.length - 1 && c > TONES[j][1]) c -= TONES[j++][1]; tone.push(...TONES[j][0])
      }
      set.fill({ aAt: [at, 4], aLook: [look, 4], aTone: [tone, 3] })
    },
    mouth: () => start,
    step({ dt, time, scroll, speed, at }) {
      const q = window_(scroll); group.visible = !!q && dealt > 0; group.position.y = scroll + H / 2; if (!q) return false
      const goal = Math.min(1, Math.max(0, (scroll / H - 0.18) / 0.72)); poured += (goal - poured) * (1 - Math.exp(-dt * 5)); u.uIn.value = poured > 0.985 ? 1e6 : poured * poured * (H * 1.9 + W * 0.9); u.uTime.value = time; u.uFlow.value += dt * (34 + Math.min(260, Math.abs(speed) * 5)); u.uFrom.value = q[0]
      const v = u.uHand.value; if (at) { v.x += (at.x - v.x) * (1 - Math.exp(-dt * 10)); v.y = v.y + (at.y - scroll - H / 2 - v.y) * (1 - Math.exp(-dt * 14)) } v.z = Math.min(150, W * 0.16); v.w += ((at ? 1 : 0) - v.w) * (1 - Math.exp(-dt * 4))
      return true
    },
  }
}
