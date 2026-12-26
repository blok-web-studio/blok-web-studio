/* BLOK, set in small ivory blocks that step aside for the pointer. The red full stop lands when a brief has been sent. */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { GLYPHS, standing } from '../blocks/glyphs'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const PLACE = /* glsl */ `
  attribute vec4 aAt; attribute vec2 aMore; uniform float uIn, uTime, uStop, uWide; uniform vec3 uHand, uWake; uniform vec4 uRing; uniform float uBurst;
  void place(out vec3 P, out vec3 N){
    vec2 at = aAt.xy; float side = aAt.z, seed = aAt.w, dot_ = aMore.x, rim = aMore.y;
    float k = clamp(uIn*2.1-(at.x/uWide+.5)*.8-seed*.3,0.,1.); k = 1.-pow(1.-k,3.); if (dot_>.5){ k = clamp(uStop*1.5-seed*.4,0.,1.); k = k*k; }
    vec2 d = at-uHand.xy, d2 = at-uWake.xy; float n = max(exp(-dot(d,d)/(uHand.z*uHand.z+1.))*step(1.,uHand.z), exp(-dot(d2,d2)/(uWake.z*uWake.z+1.))*step(1.,uWake.z)*.8);
    float far = length(at-uRing.xy), ring = exp(-pow((far-uRing.z)/(uRing.w*70.+30.),2.))*uRing.w; n += ring*.9;
    vec3 p = vec3(at, sin(at.x*.011+uTime*.7)*3.5+(seed-.5)*side*.5);
    p.z += n*side*(1.+5.*seed); p.xy += normalize(d+.01)*n*side*(.3+1.9*seed); p.y += dot_>.5 ? (1.-k)*620. : 0.; p.z -= dot_>.5 ? 0. : (1.-k)*130.;
    // a click blows it apart, and it falls back together
    float b = uBurst*(.45+.55*seed); vec2 away = normalize(at-uRing.xy+.01); p.xy += away*b*uWide*(.1+.22*fract(seed*9.))*exp(-far/(uWide*.55)); p.z += b*uWide*.22*fract(seed*5.)*exp(-far/(uWide*.5)); p.y -= b*b*30.; n += b*1.4*exp(-far/(uWide*.55));
    float a = n*(seed-.5)*3.2 + rim*sin(uTime*.5+seed*20.)*.25, c = cos(a), s = sin(a), z = side*mix(.94,.82,rim)*(dot_>.5?step(.001,k):smoothstep(0.,.4,k)), e = z*.17;
    vec3 q = corner*(z*.5-e)+position*e, m = normal; q.xy = mat2(c,-s,s,c)*q.xy; m.xy = mat2(c,-s,s,c)*m.xy; q.yz = mat2(c,-s,s,c)*q.yz; m.yz = mat2(c,-s,s,c)*m.yz; P = p+q; N = m;
    vTint = dot_>.5 ? vec3(.67,.0135,.03) : mix(vec3(.86,.81,.75), vec3(.67,.0135,.03), step(.988,seed)); vLow = 1.;
  }`
const word: MakeAct = ({ env, phone, el }) => {
  const group = new THREE.Group(), u = { uIn: { value: 0 }, uTime: { value: 0 }, uStop: { value: 0 }, uWide: { value: 1 }, uHand: { value: new THREE.Vector3() }, uWake: { value: new THREE.Vector3() }, uRing: { value: new THREE.Vector4() }, uBurst: { value: 0 } }, set = instanced(env, u, PLACE, 0.3); group.add(set.mesh)
  let W = 1, H = 1, burst = 0, inn = 0, over = 0, sent = 'full' in el.dataset
  return {
    group,
    tell(what, v) { if (what === 'finish') sent = !!v },
    size(w, h) {
      W = w; H = h; const text = 'BLOK.', wide = [...text].reduce((a, ch) => a + GLYPHS[ch].w, 0), S = Math.min((w * 0.97) / wide, h * 0.8), cell = Math.max(phone ? 5 : 7, S / (phone ? 20 : 30)), k = 4
      // the letters as pixels, a few for each block
      const cv = document.createElement('canvas'), c2 = cv.getContext('2d', { willReadFrequently: true })!; cv.width = Math.ceil(((wide * S) / cell) * k); cv.height = Math.ceil((S * 1.1 / cell) * k)
      const at: number[] = [], more: number[] = [], r = dice(9); let x0 = 0; const px = (S / cell) * k
      for (const ch of text) {
        const g = GLYPHS[ch], f = standing(ch); c2.clearRect(0, 0, cv.width, cv.height); c2.beginPath()
        for (const [op, ...n] of g.d) { const q = n.map((v, i) => (i % 2 ? cv.height - (v * f.k + f.y) * px - 1 : (v * f.k + f.x + x0) * px)); if (op === 'M') c2.moveTo(q[0], q[1]); else if (op === 'L') c2.lineTo(q[0], q[1]); else if (op === 'Q') c2.quadraticCurveTo(q[0], q[1], q[2], q[3]); else if (op === 'C') c2.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]); else c2.closePath() }
        c2.fill('evenodd'); const im = c2.getImageData(0, 0, cv.width, cv.height).data, full = (X: number, Y: number) => X >= 0 && Y >= 0 && X < cv.width && Y < cv.height && im[(Math.floor(Y) * cv.width + Math.floor(X)) * 4 + 3] > 120
        const put = (X: number, Y: number, s: number, rim: number) => { at.push((X / k) * cell - (wide * S) / 2, S / 2 - ((Y - (cv.height - px)) / k) * cell, s, r()); more.push(ch === '.' ? 1 : 0, rim) }
        for (let j = 0; j < cv.height / k; j++) for (let i = 0; i < cv.width / k; i++) {
          let n = 0; for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) n += +full(i * k + a + 0.5, j * k + b + 0.5)
          if (n >= 14) put((i + 0.5) * k, (j + 0.5) * k, cell, 0)
          else if (n > 1) for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (full(i * k + a * 2 + 1, j * k + b * 2 + 1)) put((i + 0.25 + a * 0.5) * k, (j + 0.25 + b * 0.5) * k, cell * 0.5, 1)
        }
        x0 += g.w
      }
      u.uWide.value = wide * S; set.fill({ aAt: [at, 4], aMore: [more, 2] })
    },
    shadow: () => W * 0.56,
    press(x, y) { u.uRing.value.set(x, y, 0, 1); burst = 1; feel.play('drop', 1, x / W) },
    step({ dt, time, at, look, pass }) {
      if (pass > 0.12) inn = Math.min(1, inn + dt / 2.2); u.uIn.value = inn; u.uTime.value = time; u.uStop.value = Math.max(0, Math.min(1, u.uStop.value + (sent && inn > 0.7 ? dt / 1.1 : -dt * 2)))
      group.rotation.set(-0.05 - look.y * 0.08, look.x * 0.09, 0); const on = at && Math.abs(at.x) < W / 2 && Math.abs(at.y) < H / 2, a = u.uHand.value, b = u.uWake.value, big = H * 0.24
      // out at once, back slowly
      burst = Math.max(0, burst - dt / 1.9); const q = 1 - burst; u.uBurst.value = burst ? (q < 0.16 ? Math.sin((q / 0.16) * Math.PI / 2) : (1 - (q - 0.16) / 0.84) ** 2.4) : 0
      if (on && at) { const c = Math.floor(at.x / 26) + Math.floor(at.y / 26) * 999; if (c !== over) { over = c; feel.play('block', 0.5, at.x / W) } }
      const g = u.uRing.value; if (g.w > 0) { g.z += dt * W * 0.62; g.w = Math.max(0, g.w - dt / 1.7) }
      if (at) { const k = 1 - Math.exp(-dt * 12); a.x += (at.x - a.x) * k; a.y += (at.y - a.y) * k } const k = 1 - Math.exp(-dt * 2.6); b.x += (a.x - b.x) * k; b.y += (a.y - b.y) * k; a.z += ((on ? big : 0) - a.z) * (1 - Math.exp(-dt * 5)); b.z = a.z * 0.8
      return true
    },
  }
}
export default word
