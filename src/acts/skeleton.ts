/*
 * The skeleton of a site as one piece of furniture: panels in a frame, with modules that dock into them.
 * It is drawn from distances and not from models, so a module can slide anywhere and the panel around it makes way with a round notch.
 */
import * as THREE from 'three'
import type { MakeAct } from '../stage'
import { LAYOUTS, Places, own, type Layout, type Module } from './layouts'
import { feel } from '../ui/feel'

const P = 8, D = 6, B = 26
const FRAG = /* glsl */ `
  #define P ${P}
  #define D ${D}
  #define B ${B}
  uniform vec4 uFrame; uniform vec4 uP[P], uD[D], uB[B]; uniform vec4 uPc[P], uDc[D], uBc[B]; uniform vec3 uFrameC;
  uniform vec4 uBall; uniform vec2 uLook, uAt, uHalf; uniform float uGap, uTime, uPx, uOpen, uNight;
  varying vec2 vP;
  float box(vec2 p, vec4 b, float r){ r = min(r, min(b.z,b.w)); vec2 q = abs(p-b.xy)-b.zw+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  float smax(float a, float b, float k){ float h = max(k-abs(a-b),0.)/k; return max(a,b)+h*h*k*.25; }
  float cover(float d){ return 1.-smoothstep(-uPx*.75,uPx*.75,d); }
  /** Light from the upper left on the round edge of a plate. */
  vec3 plate(vec3 under, vec3 c, float d, float soft, float alpha, float gloss){
    float a = cover(d)*alpha; if (a <= 0.) return under;
    vec2 g = vec2(dFdx(d),dFdy(d)); g /= max(length(g),1e-5);
    float e = exp(d/soft), l = dot(g, normalize(vec2(-.6,.8)));
    vec3 k = c*(1.+e*l*.42) + e*max(l,0.)*gloss*(.35+.65*c);
    return mix(under, k, a);
  }
  void main(){
    vec2 p = vP; vec4 f = uFrame; float R = f.w*.075;
    vec2 far = uLook*vec2(9.,9.);
    float d0 = box(p, f, R), sh = box(p-vec2(26.,-40.), f, R*1.4);
    float shade = exp(-max(sh,0.)*max(sh,0.)/2600.)*mix(.24,.5,uNight)*uOpen*smoothstep(0.,90.,uHalf.x-abs(p.x))*smoothstep(0.,90.,uHalf.y-abs(p.y));
    vec3 col = vec3(0.); float a = shade;
    // a slow band of light from a window lies over everything
    float band = smoothstep(.0,.5,sin((p.x*.8+p.y)*.0036 + uLook.x*.9 + .5)); band = band*band;
    vec3 c = plate(vec3(0.), uFrameC, d0, 5., 1., .22);
    if (d0 < 1.) {
      for (int i=0;i<P;i++){ vec4 b = uP[i]; if (b.z*uPc[i].a < .5) continue;
        float r = f.w*.05, d = box(p-far*.35, b, r);
        for (int j=0;j<D;j++){ if (uD[j].z*uDc[j].a < .5) continue; d = smax(d, uGap*uDc[j].a - box(p-far*.35, uD[j], f.w*.055), f.w*.07); }
        d = max(d, d0+uGap*.6);
        c = plate(c, uPc[i].rgb, d, 4., uPc[i].a, .3); }
      for (int i=0;i<D;i++){ vec4 b = uD[i]; if (b.z*uDc[i].a < .5) continue; c = plate(c, uDc[i].rgb, box(p-far*.35, b, f.w*.05), 4., uDc[i].a, .3); }
      for (int i=0;i<B;i++){ vec4 b = uB[i]; if (b.z*uBc[i].a < .5) continue;
        vec2 q = p-far*.8; float r = b.w; r = min(r, abs(uBc[i].a) > 1.5 ? f.w*.03 : r);
        float al = min(uBc[i].a,1.), s = box(q-vec2(3.,-5.), b, r); c *= 1.-.26*exp(-max(s,0.)*.22)*al*step(-60.,-s);
        c = plate(c, uBc[i].rgb, box(q, b, r), 3., al, .3); }
      c *= .93+.17*band; c += band*.016;
      // the plate under the pointer catches some of its light
      c += .05*exp(-dot(p-uAt,p-uAt)/16000.)*(.4+c);
    }
    float a0 = cover(d0); col = c*a0; a = a0 + shade*(1.-a0);
    if (uBall.w > .5){
      vec2 m = uBall.xy+far*2.2, q = (p-m)/uBall.w; float d = length(q);
      float s = length((p-m-vec2(uBall.w*.36,-uBall.w*.5))/vec2(uBall.w*1.02)); float bs = .5*(1.-smoothstep(.45,1.25,s))*a0; col *= 1.-bs;
      float am = 1.-smoothstep(1.-uPx*1.5/uBall.w,1.,d);
      if (am > 0.){
        vec3 n = vec3(q, sqrt(max(0.,1.-d*d))); float t = uTime*.35+uLook.x*1.4; vec3 o = n; float C=cos(t),S=sin(t); o.xz = mat2(C,-S,S,C)*o.xz; C=cos(.5); S=sin(.5); o.xy = mat2(C,-S,S,C)*o.xy;
        float w = fwidth(o.y)*1.2, cut = smoothstep(-w,w,abs(o.y)-.13), cap = smoothstep(-w,w,o.y-.13);
        vec3 k = mix(vec3(.86,.81,.75), mix(vec3(.0105,.0105,.013), vec3(.64,.014,.03), cap), cut);
        vec3 l = normalize(vec3(-.5,.75,.62)); float df = max(0.,dot(n,l))*.85+.32; vec3 h = normalize(l+vec3(0.,0.,1.)); float sp = pow(max(0.,dot(n,h)),90.)*1.1; float fr = pow(1.-n.z,3.)*.3;
        vec3 rf = reflect(vec3(0.,0.,-1.),n); float soft = smoothstep(.55,.62,rf.y)*smoothstep(.5,.35,abs(rf.x+.15))*.32;
        k = k*df+sp+fr*vec3(1.,.97,.93)+soft; col = mix(col, k, am); a = max(a, am);
      }
    }
    gl_FragColor = vec4(col, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor.rgb *= uOpen; gl_FragColor.a *= uOpen;
  }`

const TONES = ['#f2ede7', '#19191c', '#d61f30', '#cfc6ba', '#8d867d', '#fbf9f6'].map((c) => new THREE.Color(c))
/** A value that eases to its goal without overshooting, each at its own pace. */
interface Slot { v: Float32Array; goal: Float32Array; speed: Float32Array; pace: number; wait: number; /** 1 stops without overshoot, less than that bounces. */ damp: number }
const slot = (i: number): Slot => ({ v: new Float32Array(8), goal: new Float32Array(8), speed: new Float32Array(8), pace: 8.4 - (i % 4) * 0.35, wait: 0, damp: 1 })

const skeleton: MakeAct = ({ el }) => {
  const group = new THREE.Group(), v4 = (n: number) => Array.from({ length: n }, () => new THREE.Vector4())
  const u = { uFrame: { value: new THREE.Vector4() }, uFrameC: { value: new THREE.Color() }, uP: { value: v4(P) }, uD: { value: v4(D) }, uB: { value: v4(B) }, uPc: { value: v4(P) }, uDc: { value: v4(D) }, uBc: { value: v4(B) }, uBall: { value: new THREE.Vector4() }, uLook: { value: new THREE.Vector2() }, uHalf: { value: new THREE.Vector2(1, 1) }, uAt: { value: new THREE.Vector2(9999, 9999) }, uGap: { value: 10 }, uTime: { value: 0 }, uPx: { value: 1 }, uOpen: { value: 0 }, uNight: { value: Number('night' in el.dataset) } }
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: FRAG })
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); mesh.frustumCulled = false; group.add(mesh)
  const slots = { frame: slot(2), ball: slot(3), p: Array.from({ length: P }, (_, i) => slot(i)), d: Array.from({ length: D }, (_, i) => slot(i + 2)), b: Array.from({ length: B }, (_, i) => slot(i + 1)) }
  const all = [slots.frame, slots.ball, ...slots.p, ...slots.d, ...slots.b]
  const steps = (el.dataset.steps ?? '').split(' ').filter(Boolean)
  const push = new THREE.Vector2(), tip = new THREE.Vector2()
  const places = new Places(), loose = 'own' in el.dataset
  let W = 1, H = 1, folding = 0, now: Layout = LAYOUTS[steps[0]] ?? LAYOUTS.single, first = true, open = 0, moving = true

  function aim() {
    const h = Math.min(H * 0.9, (W * 0.92) / now.wide), w = h * now.wide, f = slots.frame.goal, t = TONES[now.tone]
    f.set([0, 0, w / 2, h / 2, t.r, t.g, t.b, 1])
    const set = (s: Slot, m: Module | null | undefined, i: number) => {
      const was = s.goal[7] > 0.5
      if (!m) { if (was) { s.goal[2] = s.goal[3] = 0; s.goal[7] = 0; s.wait = 0; s.damp = 1 } return }
      const isBit = i >= 8 && slots.b.includes(s), isDock = slots.d.includes(s)
      const c = TONES[m.tone], x = (m.x + m.w / 2 - 0.5) * w, y = (0.5 - m.y - m.h / 2) * h
      // one that was not there grows where it belongs
      if (!was) { if (loose && !first) s.v.set([x, y + h * 0.13, (m.w * w) / 2.3, (m.h * h) / 2.3, c.r, c.g, c.b, 0]); else s.v.set(isBit ? [x - (m.w * w) / 2, y, 0, (m.h * h) / 2, c.r, c.g, c.b, 1] : [x, y, 0, 0, c.r, c.g, c.b, 0]); s.speed.fill(0) }
      s.goal.set([x, y, (m.w * w) / 2, (m.h * h) / 2, c.r, c.g, c.b, m.r === undefined || m.r === 1 ? 1 : 2]); s.damp = loose ? 0.62 : isBit ? 1 : 0.82
      // first the plates, then what docks into them, then the words from the top down
      s.wait = loose && !first ? (was ? (1 - m.y) * 0.05 : 0.06) : isBit ? 0.42 + m.y * 0.3 + m.x * 0.12 : isDock ? 0.3 + m.y * 0.1 : m.y * 0.1 + m.x * 0.06
    }
    slots.p.forEach((s, i) => set(s, now.panels[i], i)); slots.d.forEach((s, i) => set(s, now.docks[i], i + 4)); slots.b.forEach((s, i) => set(s, now.bits[i], i + 8))
    const b = slots.ball
    if (now.ball) { const [x, y, r] = now.ball, X = (x - 0.5) * w, Y = (0.5 - y) * h; if (b.goal[3] < 1) b.v.set([X, Y, 0, 0, 0, 0, 0, 0]); b.goal.set([X, Y, 0, r * h, 0, 0, 0, 0]); b.wait = 0.4; b.damp = 0.6 } else { b.goal[3] = 0; b.wait = 0 }
    if (first) { slots.frame.v.set(f); slots.frame.v[2] *= 0.94; slots.frame.v[3] *= 0.94 }
    first = false; moving = true
  }
  /** From one kind of site to another: the words wipe away and the docks slide back into their plates, and only then the plates move. */
  const show = (l: Layout) => {
    if (l === now) return
    now = l; folding = 0.26; moving = true; feel.play('plates', 1, 0.2, { of: l.panels.length + l.docks.length, n: Object.values(LAYOUTS).indexOf(l) })
    for (const s of slots.b) if (s.goal[7] > 0.5) { s.goal[0] = s.v[0] - s.v[2]; s.goal[2] = 0; s.goal[7] = 0; s.wait = Math.max(0, 0.07 - s.v[1] / 9000); s.damp = 1 }
    for (const s of slots.d) if (s.goal[7] > 0.5) { s.goal[2] *= 0.5; s.goal[3] = 0; s.goal[7] = 0; s.wait = 0.06; s.damp = 1 }
    slots.ball.goal[3] = 0; slots.ball.wait = 0; slots.ball.damp = 1
  }
  return {
    group,
    size(w, h) { W = w; H = h; mesh.geometry.dispose(); mesh.geometry = new THREE.PlaneGeometry(w + 260, h + 260); u.uHalf.value.set(w / 2 + 130, h / 2 + 130); aim(); for (const s of all) if (open > 0.5) s.wait = 0 },
    tell(what, value) { if (what === 'layout') show(LAYOUTS[value as string]); else if (what === 'parts') { now = own(value as never, places); aim() } },
    // it is held at its middle and tips to where it is pushed
    press(x, y) { if (Math.abs(x) > W / 2 || Math.abs(y) > H / 2) return; push.set(x / W, y / H); feel.play('plate', 1, x / W + 0.2, { y: y / (H / 2) }) },
    step({ dt, time, look, at, pin }) {
      if (steps.length > 1) show(LAYOUTS[steps[Math.min(steps.length - 1, Math.floor(pin * steps.length * 0.9999))]])
      open = Math.min(1, open + dt * 2.2); u.uOpen.value = open * open * (3 - 2 * open)
      u.uTime.value = time; u.uLook.value.set(look.x, look.y); if (at) u.uAt.value.lerp(new THREE.Vector2(at.x, at.y), 0.2)
      tip.addScaledVector(push, dt * 26); push.multiplyScalar(Math.exp(-dt * 16)); tip.multiplyScalar(Math.exp(-dt * 6)); group.rotation.set(-look.y * 0.09 - tip.y * 0.3, look.x * 0.13 + tip.x * 0.3, 0)
      if (folding > 0) { folding -= dt; if (folding <= 0) aim() }
      let left = 0
      if (moving) for (const s of all) {
        if (s.wait > 0) { s.wait -= dt; left = 1; continue }
        for (let i = 0; i < 8; i++) {
          // position and size are springs that may bounce, colour is one that may not
          const z = i < 4 ? s.damp : 1, w = s.pace * (z < 1 ? 1.35 : 1.15), x = s.v[i] - s.goal[i]
          if (z < 1) { const d = w * Math.sqrt(1 - z * z), a = Math.exp(-z * w * dt), c = Math.cos(d * dt), n = Math.sin(d * dt), v = s.speed[i], b = (v + z * w * x) / d; s.v[i] = s.goal[i] + a * (x * c + b * n); s.speed[i] = a * ((b * d - z * w * x) * c - (x * d + z * w * b) * n) }
          else { const e = Math.exp(-w * dt), t = (s.speed[i] + w * x) * dt; s.v[i] = s.goal[i] + (x + t) * e; s.speed[i] = (s.speed[i] - w * t) * e }
          left = Math.max(left, Math.abs(x) * (i < 4 ? 0.05 : 1), Math.abs(s.speed[i]) * (i < 4 ? 0.01 : 0.1))
        }
      }
      if (left < 0.002 && folding <= 0) moving = false
      const f = slots.frame.v; u.uFrame.value.set(f[0], f[1], f[2], f[3]); u.uFrameC.value.setRGB(f[4], f[5], f[6]); u.uGap.value = f[3] * 0.034
      const give = (ss: Slot[], a: THREE.Vector4[], c: THREE.Vector4[]) => ss.forEach((s, i) => { a[i].set(s.v[0], s.v[1], Math.max(0, s.v[2]), Math.max(0, s.v[3])); c[i].set(s.v[4], s.v[5], s.v[6], s.goal[7] > 1.5 ? s.v[7] : Math.min(1, s.v[7])) })
      give(slots.p, u.uP.value, u.uPc.value); give(slots.d, u.uD.value, u.uDc.value); give(slots.b, u.uB.value, u.uBc.value)
      u.uBall.value.set(slots.ball.v[0], slots.ball.v[1], 0, Math.max(0, slots.ball.v[3]))
      return moving || open < 1 || tip.lengthSq() > 1e-6 || !!now.ball
    },
  }
}
export default skeleton
