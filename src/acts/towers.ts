/* Prices as towers. The heights follow the numbers in `data-values`. The top of each comes apart into smaller blocks. */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const PLACE = /* glsl */ `
  attribute vec4 aAt; attribute vec4 aMore; uniform float uIn, uTime; uniform vec3 uHand;
  void place(out vec3 P, out vec3 N){
    vec3 at = aAt.xyz; float side = aAt.w, seed = aMore.x, tone = aMore.y, loose = aMore.z, tall = aMore.w;
    float k = clamp(uIn*2.6-tall*1.25-seed*.18,0.,1.); k = 1.-pow(1.-k,3.);
    vec2 d = at.xy-uHand.xy; float near = exp(-dot(d,d)/(uHand.z*uHand.z))*step(.5,uHand.z);
    vec3 p = at; p.y += (1.-k)*170. + loose*sin(uTime*.7+seed*30.)*side*.28; p.z += near*side*(.35+1.5*seed); p.xy += normalize(d+.01)*near*side*loose*2.2;
    float a = loose*(sin(uTime*.4+seed*20.)*.6+seed*2.) , c = cos(a), s = sin(a); vec3 z = vec3(side)*mix(.965,.9,loose)*smoothstep(0.,.35,k); float e = z.x*.17;
    vec3 q = corner*(z*.5-e)+position*e, n = normal; q.xz = mat2(c,-s,s,c)*q.xz; n.xz = mat2(c,-s,s,c)*n.xz; P = p+q; N = n;
    vTint = tone<.5 ? vec3(.0095,.0095,.0115)*(1.+seed) : tone<1.5 ? vec3(.67,.0135,.03) : tone<2.5 ? vec3(.62,.56,.49) : vec3(.86,.81,.75); vLow = 1.;
  }`
const towers: MakeAct = ({ el, env, phone }) => {
  const group = new THREE.Group(), turn = new THREE.Group(), values = (el.dataset.values ?? '8,25,79').split(',').map(Number)
  const u = { uIn: { value: 0 }, uTime: { value: 0 }, uHand: { value: new THREE.Vector3(0, 0, 0) } }, set = instanced(env, u, PLACE, 0.26); turn.add(set.mesh); group.add(turn)
  let W = 1, H = 1, inn = 0, over = -1, ring = 0
  return {
    group,
    size(w, h) {
      W = w; H = h; const r = dice(5), at: number[] = [], more: number[] = [], n = values.length, most = Math.max(...values), col = w / n, across = phone ? 4 : 6, s = Math.min((col * 0.52) / across, h * 0.045), foot = -h * 0.44
      values.forEach((v, i) => {
        // a root keeps the smallest one visible
        const tall = Math.max(s * 2, h * 0.62 * Math.pow(v / most, 0.62)), rows = Math.round(tall / s), X = (i + 0.5) * col - w / 2, tone = i === n - 1 ? 1 : i % 2 ? 2 : 0
        const put = (x: number, y: number, z: number, size: number, loose: number) => { at.push(X + x, foot + y, z, size); more.push(r(), r() < 0.035 ? 3 : tone, loose, Math.min(1, y / (h * 0.8))) }
        for (let y = 0; y < rows; y++) for (let a = 0; a < across; a++) for (let b = 0; b < across; b++) {
          if (a && b && a < across - 1 && b < across - 1 && y < rows - 3) continue
          const x = (a - (across - 1) / 2) * s, z = (b - (across - 1) / 2) * s, left = rows - y, gone = left < 4 ? r() < [0, 0.62, 0.34, 0.12][left] : false
          if (!gone) put(x, (y + 0.5) * s, z, s, 0)
          else for (let q = 0; q < 4; q++) if (r() < 0.55) put(x + (r() - 0.5) * s, (y + 0.5) * s + r() * s * 1.3, z + (r() - 0.5) * s, s * 0.46, r() < 0.4 ? 0.6 : 0)
        }
        for (let q = 0; q < 34; q++) { const e = r(); put((r() - 0.5) * across * s * (1.1 + e * 0.5), rows * s + (0.3 + e * e * 3.4) * s, (r() - 0.5) * across * s, s * (0.42 - e * 0.27), 1) }
      })
      set.fill({ aAt: [at, 4], aMore: [more, 4] })
    },
    shadow: () => Math.max(W, H) * 0.62,
    press(x, y) { ring = 1; feel.play('tower', 1, x / W, { phase: 'down', n: Math.floor((x / W + 0.5) * values.length), y: y / (H / 2) }) },
    step({ dt, time, at, look, pass }) {
      if (pass > 0.16) inn = Math.min(1, inn + dt / 2.4); u.uIn.value = inn; u.uTime.value = time
      turn.rotation.set(0.2 - look.y * 0.05, -0.12 + look.x * 0.1, 0); const on = at && Math.abs(at.x) < W / 2 && Math.abs(at.y) < H / 2; ring *= Math.exp(-dt * 3.5)
      if (on && at) { const n = Math.floor((at.x / W + 0.5) * values.length), c = n * 100 + Math.floor((at.y / H + 0.5) * 9); if (c !== over) { over = c; feel.play('tower', 1, at.x / W, { phase: 'over', n, y: at.y / (H / 2) }) } } else over = -1
      if (at) u.uHand.value.set(at.x, at.y, u.uHand.value.z); u.uHand.value.z += ((on ? H * (0.17 + ring * 0.3) : 0) - u.uHand.value.z) * (1 - Math.exp(-dt * 5))
      return true
    },
  }
}
export default towers
