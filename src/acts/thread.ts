/*
 * One wire from the first message to the live site. It is bent into an envelope at the top of the page, runs down past every stage as someone scrolls,
 * and ends as a globe. Only the part near the screen is drawn.
 */
import * as THREE from 'three'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

type P = [number, number, number?]
const N = 4096, SEG = 520, R = 12, T = Math.PI * 2
/** Straight pieces with rounded corners. */
function bend(pts: P[], r = 0.12): THREE.Vector3[] {
  const v = pts.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), out = [v[0]]
  for (let i = 1; i < v.length - 1; i++) {
    const a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), k = Math.min(r, a.length() * 0.48, b.length() * 0.48)
    a.setLength(k).add(v[i]); b.setLength(k).add(v[i])
    for (let j = 0; j <= 12; j++) { const t = j / 12; out.push(a.clone().multiplyScalar((1 - t) ** 2).addScaledVector(v[i], 2 * t * (1 - t)).addScaledVector(b, t * t)) }
  }
  out.push(v[v.length - 1]); return out
}
const arc = (rx: number, ry: number, from: number, to: number, z = 0) => Array.from({ length: 81 }, (_, i) => { const a = from + ((to - from) * i) / 80; return new THREE.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, z) })
/** It starts inside the flap and leaves from the lower left corner. */
const LETTER = bend([[-0.93, 0.6, 0.1], [0, -0.1, 0.16], [1, 0.66, 0.05], [-1, 0.66, -0.05], [-1, -0.66], [1, -0.66], [1, 0.5], [1, 0.5]], 0.14)
const GLOBE = [...arc(0.9, 0.9, T * 0.25, T * 1.75), ...arc(0.42, 0.9, T * 0.75, T * 2, 0.02).slice(1), ...bend([[0.42, 0, 0.02], [0.9, 0]]).slice(1), ...bend([[0.9, 0], [-0.9, 0, -0.04]]).slice(1)]

const thread: MakeAct = ({ env, el, phone }) => {
  const group = new THREE.Group(), path = new Float32Array(N * 4), tex = new THREE.DataTexture(path, N, 1, THREE.RGBAFormat, THREE.FloatType)
  const u = { tPath: { value: tex }, uTail: { value: 0 }, uHead: { value: 0 }, uFat: { value: 10 }, uTime: { value: 0 }, uLean: { value: new THREE.Vector2() }, uLetter: { value: new THREE.Vector4() }, uPluck: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 9, 1)) }, uSwing: { value: [0, 1, 2].map(() => new THREE.Vector3()) } }
  const LINE = /* glsl */ `
    uniform sampler2D tPath; uniform float uTail,uHead,uFat,uTime; uniform vec2 uLean; uniform vec4 uLetter, uPluck[3]; uniform vec3 uSwing[3];
    vec3 on(float t){ float x = clamp(t,0.,1.)*${N - 1}.; int i = int(floor(x)); return mix(texelFetch(tPath, ivec2(i,0),0).xyz, texelFetch(tPath, ivec2(min(i+1,${N - 1}),0),0).xyz, fract(x)); }
    vec3 at(float t){ float s = mix(uTail,uHead,t); vec3 p = (on(s-.0004)+on(s)+on(s+.0004))/3.;
      // the envelope leans with the pointer, the line below it breathes a little
      float k = 1.-smoothstep(uLetter.w*.8,uLetter.w,s); vec3 d = p-uLetter.xyz; d.z += (d.x*uLean.x+d.y*uLean.y)*.5; d.x *= 1.-abs(uLean.x)*.12; p = mix(p, uLetter.xyz+d, k);
      p.x += sin(uTime*.7+p.y*.004)*uFat*.35*(1.-k);
      // a string that was plucked swings where it was hit, and the swing runs along it as it dies away
      for (int i=0;i<3;i++) if (uPluck[i].z<2.4) { vec4 q = uPluck[i]; float o = (s-q.x)/q.w; p.xy += uSwing[i].xy*q.y*exp(-o*o*.5/(1.+q.z*3.))*cos(o*2.2)*sin(q.z*34.)*exp(-q.z*2.6); } return p; }
    void tube(out vec3 P, out vec3 Q){
      float t = position.x, e = 1./640.; vec3 a = at(t), d = normalize(at(min(1.,t+e))-at(max(0.,t-e))+vec3(0.,1e-4,0.));
      vec3 side = normalize(cross(d, vec3(0.,0.,1.)+d.yzx*.05)), up = cross(side,d); float w = position.y;
      Q = normalize(side*cos(w)+up*sin(w)+d*position.z); P = a + (side*cos(w)+up*sin(w))*uFat*sqrt(max(0.,1.-position.z*position.z)) + d*position.z*uFat; }`
  const pos: number[] = [], idx: number[] = [], rows: [number, number][] = []
  for (let k = 5; k > 0; k--) rows.push([0, -Math.sin((k / 5) * Math.PI / 2)])
  for (let i = 0; i <= SEG; i++) rows.push([i / SEG, 0])
  for (let k = 1; k <= 5; k++) rows.push([1, Math.sin((k / 5) * Math.PI / 2)])
  rows.forEach(([t, z], i) => { for (let j = 0; j <= R; j++) { pos.push(t, (j / R) * T, z); if (i && j) { const a = (i - 1) * (R + 1) + j, b = i * (R + 1) + j; idx.push(a - 1, b - 1, a, a, b - 1, b) } } })
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx)
  const mat = new THREE.MeshPhysicalMaterial({ color: '#f6f1ea', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.04, envMap: env })
  mat.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + LINE).replace('#include <beginnormal_vertex>', 'vec3 wP,wN; tube(wP,wN); vec3 objectNormal = wN;').replace('#include <begin_vertex>', 'vec3 transformed = wP;') }
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; group.add(mesh)
  let H = 1, first = 0, head = 0, wx = NaN, wy = 0, long = 1
  function lay(w: number, h: number) {
    H = h; const box = el.getBoundingClientRect(), vh = innerHeight, all: THREE.Vector3[] = []
    const px = (x: number, y: number, z = 0) => new THREE.Vector3((x - 0.5) * w, h / 2 - y, z)
    const stacked = w < 860 && !(vh <= 500 && w > vh) // a phone on its side has room beside the title
    const S = stacked ? w * 0.26 : Math.min(w * 0.15, vh * 0.27), cx = stacked ? 0.5 : 0.71, cy = stacked ? vh * 0.7 : vh * 0.56, c = px(cx, cy)
    for (const p of LETTER) all.push(p.clone().multiplyScalar(S).add(c))
    const n0 = all.length, route = [all[n0 - 2].clone(), all[n0 - 1].clone().add(new THREE.Vector3(S * 0.04, S * 0.24, 0))]
    route.push(px(cx + (S / w) * 1.75, cy - S * 0.5), px(cx + (S / w) * 1.9, cy + S * 0.7))
    if (matchMedia('(hover: none)').matches) {
      // down one side past the first half of the steps, then across to the other, once, and down to the globe
      const legs = [...document.querySelectorAll<HTMLElement>('[data-thread]')], edge = w < 860 ? 0.972 : 0.977
      for (const [i, a] of legs.entries()) {
        const r = a.getBoundingClientRect(), top = r.top - box.top, x = i < legs.length / 2 ? edge : 1 - edge
        route.push(px(x, top + r.height * 0.1), px(x, top + r.height * 0.9))
      }
    } else {
      // past the heading of the first part, between its title and the line beside it
      const head_ = document.querySelector('.journey .chapter p')?.getBoundingClientRect(); if (head_ && w >= 860) { const x = (head_.left - box.left - 34) / w; route.push(px(x + 0.02, head_.top - box.top - vh * 0.16), px(x, head_.bottom - box.top)) }
      // at every step it runs between the words and the picture, which stand on the other side each time, and in between it swings out behind the next picture
      for (const [i, a] of [...document.querySelectorAll<HTMLElement>('[data-thread]')].entries()) {
        const r = a.getBoundingClientRect(), top = r.top - box.top
        if (w < 860) { route.push(px(0.972, top), px(0.972, top + r.height)); continue }
  const gut = i % 2 ? 0.545 : 0.448; route.push(px(i % 2 ? 0.2 : 0.8, top - vh * 0.1), px(gut, top + r.height * 0.4), px(gut, top + r.height * 0.86))
      }
    }
    const g = document.querySelector('[data-globe]')?.getBoundingClientRect(), G = g ? Math.min(g.width, g.height) * 0.46 : 1, gc = g ? px((g.left - box.left + g.width / 2) / w, g.top - box.top + g.height / 2) : px(0.5, h)
    const globe = GLOBE.map((p) => p.clone().multiplyScalar(G).add(gc)); route.push(globe[0].clone().add(new THREE.Vector3(-G * 0.9, G * 0.34, 0)), globe[0])
    all.pop(); all.push(...new THREE.CatmullRomCurve3(route, false, 'centripetal').getPoints(route.length * 26).slice(1), ...globe.slice(1))
    const dist = [0]; for (let i = 1; i < all.length; i++) dist.push(dist[i - 1] + all[i].distanceTo(all[i - 1]))
    const len = long = dist[dist.length - 1]; let k = 0; first = dist[n0 - 2] / len
    for (let i = 0; i < N; i++) { const d = (i / (N - 1)) * len; while (k < dist.length - 2 && dist[k + 1] < d) k++; const p = all[k].clone().lerp(all[k + 1], Math.min(1, (d - dist[k]) / Math.max(1e-6, dist[k + 1] - dist[k]))); path.set([p.x, p.y, p.z, 1], i * 4) }
    tex.needsUpdate = true; u.uFat.value = Math.max(phone ? 4 : 7, S * 0.046); u.uLetter.value.set(c.x, c.y, 0, first)
  }
  return {
    group, size: lay,
    step({ dt, time, look, at }) {
      const vh = innerHeight, top = -el.getBoundingClientRect().top, yOf = (i: number) => H / 2 - path[i * 4 + 1], line = top + vh * 0.66
      let last = 0, a = N - 1, b = 0
      for (let i = 0; i < N; i += 4) { const y = yOf(i); if (y <= line) last = i; if (y > top - 160 && y < top + vh + 160) { if (i < a) a = i; b = i } }
      // it is drawn to where one is reading, and a little behind
      const goal = Math.max(first, last / (N - 1)); head += (goal - head) * (1 - Math.exp(-dt * 3.4)); if (Math.abs(goal - head) < 1e-5) head = goal
      const to = Math.min(head, (b + 4) / (N - 1)), from = Math.max(0, (a - 4) / (N - 1)); group.visible = to > from
      u.uTail.value = from; u.uHead.value = Math.max(from + 1e-4, to); u.uTime.value = time; u.uLean.value.set(look.x * 0.5, look.y * 0.4)
      const swings = u.uPluck.value; for (const q of swings) q.z += dt
      if (at && !Number.isNaN(wx)) {
        // has the pointer crossed it since the last frame?
        const dx = at.x - wx, dy = at.y - wy, far = Math.hypot(dx, dy), i0 = Math.max(0, a - 4), i1 = Math.min(N - 9, Math.floor(head * (N - 1)) - 8, b + 4)
        if (far > 1.5 && far < 700) for (let i = i0; i < i1; i += 8) {
          const x = path[i * 4], y = path[i * 4 + 1], ex = path[i * 4 + 32] - x, ey = path[i * 4 + 33] - y, d = dx * ey - dy * ex; if (Math.abs(d) < 1e-6) continue
          const q = ((x - wx) * ey - (y - wy) * ex) / d, r = ((x - wx) * dy - (y - wy) * dx) / d; if (q < 0 || q > 1 || r < 0 || r > 1) continue
          const fast = Math.min(1, far / Math.max(0.008, dt) / 2600); { const n = swings.reduce((a, q, k) => (q.z > swings[a].z ? k : a), 0); if (swings[n].z > 0.8) { swings[n].set(i / (N - 1), 9 + fast * 26, 0, 150 / long); u.uSwing.value[n].set(dx / far, dy / far, 0) } }
          feel.play('pluck', 1, (at.x / innerWidth) * 1.4, { fast, high: 1 - (yOf(i) - top) / vh }); break
        }
      }
      if (at) { wx = at.x; wy = at.y } else wx = NaN
      return true
    },
  }
}
export default thread
