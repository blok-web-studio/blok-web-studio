/*
 * BLOK at the foot of every page, in the glass of the opening. The letters are never quite still: slow currents run through them, the pointer lifts them,
 * and along every edge they come apart, first into quarters, then into crumbs that drift off into the dark. The red full stop falls in last.
 */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { GLYPHS, standing } from '../blocks/glyphs'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const PLACE = /* glsl */ `
  attribute vec4 aAt; attribute vec2 aMore; uniform float uIn, uTime, uStop, uWide; uniform vec3 uHand; uniform vec4 uRing; uniform float uBurst, uInk;
  void place(out vec3 P, out vec3 N){
    vec2 at = aAt.xy; float side = aAt.z, seed = aAt.w, dot_ = aMore.x, rim = aMore.y;
    float k = clamp(uIn*2.1-(at.x/uWide+.5)*.8-seed*.3,0.,1.); k = 1.-pow(1.-k,3.); if (dot_>.5){ k = clamp(uStop*1.5-seed*.4,0.,1.); k = k*k; }
    vec2 d = at-uHand.xy; float n = exp(-dot(d,d)/(uHand.z*uHand.z+1.))*step(1.,uHand.z)*.8;
    float far = length(at-uRing.xy), ring = exp(-pow((far-uRing.z)/(uRing.w*70.+30.),2.))*uRing.w; n += ring*.9;
    // slow water runs through all of it, a little at the heart of a letter and a lot where it comes apart
    float t = uTime*.42; vec2 w = at/uWide*9.; vec2 cur = vec2(sin(w.y*1.7+t*1.9+sin(w.x*.9-t)), cos(w.x*1.3-t*1.6+sin(w.y*1.4+t*1.2))); float lift = sin(w.x*.8-uTime*.9+sin(w.y*1.1+uTime*.5));
    vec3 p = vec3(at + cur*side*(.07+rim*(.5+1.6*seed)), lift*side*(.75+.5*rim) + (seed-.5)*side*(.5+2.2*rim));
    p.y -= rim*rim*side*.9*(.5+.5*sin(uTime*.35+seed*40.)); p.x += rim*side*.7*sin(uTime*.27+seed*30.);
    p.z += n*side*(.7+2.6*seed); vec2 swirl = vec2(-d.y,d.x)/(uHand.z+1.); p.xy += (normalize(d+.01)*(.25+1.3*seed)+swirl*1.1)*n*side; p.y += dot_>.5 ? (1.-k)*620. : 0.; p.z -= dot_>.5 ? 0. : (1.-k)*130.;
    // a click blows it apart, and it falls back together
    float b = uBurst*(.45+.55*seed); vec2 away = normalize(at-uRing.xy+.01); p.xy += away*b*uWide*(.1+.22*fract(seed*9.))*exp(-far/(uWide*.55)); p.z += b*uWide*.22*fract(seed*5.)*exp(-far/(uWide*.5)); p.y -= b*b*30.; n += b*1.4*exp(-far/(uWide*.55));
    float a = n*(seed-.5)*2.2 + lift*.06 + rim*(sin(uTime*.4+seed*20.)*.8+seed*3.), c = cos(a), s = sin(a), z = side*mix(.95,.86,rim)*(dot_>.5?step(.001,k):smoothstep(0.,.4,k)), e = z*.17;
    vec3 q = corner*(z*.5-e)+position*e, m = normal; q.xy = mat2(c,-s,s,c)*q.xy; m.xy = mat2(c,-s,s,c)*m.xy; q.yz = mat2(c,-s,s,c)*q.yz; m.yz = mat2(c,-s,s,c)*m.yz; P = p+q; N = m;
    // the letters are plain ivory. Only where they come apart the pieces take on red, more of it the further out they are, like embers
    float ember = clamp(smoothstep(.04,.6,rim)+(seed-.5)*.35*step(.01,rim),0.,1.); vTint = dot_>.5 ? vec3(.67,.0135,.03) : mix(mix(vec3(2.5,2.36,2.16), vec3(.0095,.0095,.0115), uInk), vec3(.9,.02,.045), ember); vLow = mix(.3+.3*corner.y, 1., uInk);
  }`
const word: MakeAct = ({ env, phone, el }) => {
  const group = new THREE.Group(), u = { uIn: { value: 0 }, uTime: { value: 0 }, uStop: { value: 0 }, uWide: { value: 1 }, uHand: { value: new THREE.Vector3() }, uRing: { value: new THREE.Vector4() }, uBurst: { value: 0 }, uInk: { value: Number('ink' in el.dataset) } }, glass = !u.uInk.value, set = instanced(env, u, PLACE, 0.1, { glass }), crumbs = instanced(env, u, PLACE, 0.12, { glass, plain: true }); set.mesh.castShadow = set.mesh.receiveShadow = crumbs.mesh.castShadow = crumbs.mesh.receiveShadow = false; group.add(set.mesh, crumbs.mesh)
  let W = 1, H = 1, burst = 0, inn = 0, over = 0, sent = 'full' in el.dataset
  // where each letter ends, so that every one can have its own note
  let ends: number[] = [], dot = -1; const glyph = (x: number) => { const v = x + u.uWide.value / 2; return v < 0 || v > u.uWide.value ? (x < 0 ? 0 : ends.length - 1) : ends.findIndex((e) => v <= e) }
  return {
    group,
    tell(what, v) { if (what === 'finish') sent = !!v },
    size(w, h) {
      W = w; H = h; const text = el.dataset.text ?? 'BLOK.', red = Number(el.dataset.red ?? text.indexOf('.')), wide = [...text].reduce((a, ch) => a + GLYPHS[ch].w, 0), S = Math.min((w * 0.93) / wide, h * 0.72), cell = Math.max(phone ? 6 : 9, S / (phone ? 15 : 21)), k = 4
      // the letters as pixels, a few for each block
      const cv = document.createElement('canvas'), c2 = cv.getContext('2d', { willReadFrequently: true })!; cv.width = Math.ceil(((wide * S) / cell) * k); cv.height = Math.ceil((S * 1.1 / cell) * k)
      const at: number[] = [], more: number[] = [], at2: number[] = [], more2: number[] = [], r = dice(9); let x0 = 0; const px = (S / cell) * k
      for (const [spot, ch] of [...text].entries()) {
        const g = GLYPHS[ch], f = standing(ch); c2.clearRect(0, 0, cv.width, cv.height); c2.beginPath()
        for (const [op, ...n] of g.d) { const q = n.map((v, i) => (i % 2 ? cv.height - (v * f.k + f.y) * px - 1 : (v * f.k + f.x + x0) * px)); if (op === 'M') c2.moveTo(q[0], q[1]); else if (op === 'L') c2.lineTo(q[0], q[1]); else if (op === 'Q') c2.quadraticCurveTo(q[0], q[1], q[2], q[3]); else if (op === 'C') c2.bezierCurveTo(q[0], q[1], q[2], q[3], q[4], q[5]); else c2.closePath() }
        c2.fill('evenodd'); const im = c2.getImageData(0, 0, cv.width, cv.height).data, full = (X: number, Y: number) => X >= 0 && Y >= 0 && X < cv.width && Y < cv.height && im[(Math.floor(Y) * cv.width + Math.floor(X)) * 4 + 3] > 120
        const put = (X: number, Y: number, s: number, rim: number) => { const tiny = s < cell * 0.4; (tiny ? at2 : at).push((X / k) * cell - (wide * S) / 2, S / 2 - ((Y - (cv.height - px)) / k) * cell, s, r()); (tiny ? more2 : more).push(spot === red ? 1 : 0, rim) }
        // how much of the letter is around a place, which falls off softly across its edge
        const near = (X: number, Y: number, R: number) => { let n = 0; for (let q = 0; q < 12; q++) { const a = q * 2.618, d = R * Math.sqrt((q + 0.5) / 12); n += +full(X + Math.cos(a) * d, Y + Math.sin(a) * d) } return n / 12 }
        const pad = 3; for (let j = -pad; j < cv.height / k + pad; j++) for (let i = -pad; i < cv.width / k + pad; i++) {
          const X = (i + 0.5) * k, Y = (j + 0.5) * k, in_ = near(X, Y, k * 1.5) + (r() - 0.5) * 0.16
          if (in_ > 0.86) { put(X, Y, cell, 0); continue }
          if (near(X, Y, k * 3.4) < 0.04) continue
          const parts = in_ > 0.5 ? 2 : 4, s = cell / parts
          for (let b = 0; b < parts; b++) for (let a = 0; a < parts; a++) {
            const x = X + ((a + 0.5) / parts - 0.5) * k, y = Y + ((b + 0.5) / parts - 0.5) * k, e = near(x, y, k * 1.3), far = near(x, y, k * 3.2)
            const stay = parts === 2 ? 0.35 + e * 0.75 : e > 0.5 ? 0.62 : far * far * 0.42; if (r() < stay) put(x, y, s * (parts === 4 ? 0.65 + r() * 0.55 : 0.97), parts === 2 ? (1 - e) * 0.55 : Math.min(1, 0.45 + (1 - e) * 0.6))
          }
        }
        x0 += g.w
      }
      u.uWide.value = wide * S; { let e = 0; ends = [...text].map((ch) => (e += GLYPHS[ch].w * S)); dot = red } set.fill({ aAt: [at, 4], aMore: [more, 2] }); crumbs.fill({ aAt: [at2, 4], aMore: [more2, 2] })
    },
    press(x, y) { u.uRing.value.set(x, y, 0, 1); burst = 1; const g = glyph(x); feel.play('burst', 1, (x / W) * 1.4, { n: g, name: g === dot ? 'dot' : undefined }) },
    step({ dt, time, at, look, pass }) {
      if (pass > 0.12) inn = Math.min(1, inn + dt / 2.2); u.uIn.value = inn; u.uTime.value = time; u.uStop.value = Math.max(0, Math.min(1, u.uStop.value + (sent && inn > 0.7 ? dt / 1.1 : -dt * 2)))
      group.rotation.set(-0.05 - look.y * 0.08, look.x * 0.09, 0); const on = at && Math.abs(at.x) < W / 2 && Math.abs(at.y) < H / 2, a = u.uHand.value, big = H * 0.26
      // out at once, back slowly
      burst = Math.max(0, burst - dt / 1.9); const q = 1 - burst; u.uBurst.value = burst ? (q < 0.16 ? Math.sin((q / 0.16) * Math.PI / 2) : (1 - (q - 0.16) / 0.84) ** 2.4) : 0
      if (on && at) { const c = Math.floor(at.x / 26) + Math.floor(at.y / 26) * 999; if (c !== over) { over = c; const g = glyph(at.x); if (g >= 0) feel.play('glyph', 1, (at.x / W) * 1.4, { n: g, name: g === dot ? 'dot' : undefined, y: at.y / (H / 2) }) } }
      const g = u.uRing.value; if (g.w > 0) { g.z += dt * W * 0.62; g.w = Math.max(0, g.w - dt / 1.7) }
      if (at) { const k = 1 - Math.exp(-dt * 7); a.x += (at.x - a.x) * k; a.y += (at.y - a.y) * k }
      a.z += ((on ? big : 0) - a.z) * (1 - Math.exp(-dt * 5));
      return true
    },
  }
}
export default word
