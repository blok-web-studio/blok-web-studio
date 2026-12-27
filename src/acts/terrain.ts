/*
 * The opening: a field of blocks with something large and slow moving about under it. It comes to the pointer.
 * As the page scrolls, the blocks leave it one after another, run together and swim on as the stream. They are the same blocks all the way down.
 * The field has no border. Towards its rim the blocks split into four, then into sixteen, and fewer of them are left, until there are none.
 */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { waves } from '../blocks/waves'
import { feel } from '../ui/feel'
import { K, course } from './stream'

const LEAN = -1.02, VERT = /* glsl */ `
  attribute vec4 aAt; attribute vec2 aMore;
  uniform float uTime, uIn, uHigh, uFar; uniform vec3 uBall, uTail; uniform vec4 uRing[4]; uniform float uPour, uPull, uTiny;
  uniform sampler2D tPath; uniform float uLen, uFrom, uSpan, uFlow, uFat, uRush, uLift; uniform vec2 uOff; uniform mat3 uTilt; uniform vec4 uHand;
  vec2 on(float s){ float x = clamp(s/uLen,0.,1.)*${K - 1}.; int i = int(floor(x)); return mix(texelFetch(tPath, ivec2(i,0),0).xy, texelFetch(tPath, ivec2(min(i+1,${K - 1}),0),0).xy, fract(x)); }
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c,-s,s,c); }
  /** A block's place in the stream, s pixels from where it begins. */
  vec3 swim(float s, float a0, float wide, float seed){
    vec2 c = on(s), t = normalize(on(s+12.)-on(s-12.)+vec2(1e-4,0.)); float end = smoothstep(uLen,uLen-640.,s), a = a0 + s*.0026, r = wide*uFat*(1.+.28*sin(s*.0031+1.))*mix(2.1,1.,end);
    vec3 p = vec3(c + vec2(-t.y,t.x)*cos(a)*r, sin(a)*r-90.);
    // scrolling drags at it: the blocks trail behind, each by its own weight, and the whole stream swings
    p.y -= uRush*(10.+58.*seed); p.xy += vec2(-t.y,t.x)*sin(s*.0052-uTime*2.2)*uRush*34.; p.xy += uOff;
    vec2 d = p.xy-uHand.xy; float push = exp(-dot(d,d)/(uHand.z*uHand.z))*uHand.w; p.xy += normalize(d+.01)*push*uHand.z*(.3+.45*seed); p.z += push*60.*seed; return p; }
  float hill(vec2 p, vec3 b){ float d = length(p-b.xy)/b.z; return exp(-d*d*1.35); }
  float rise(vec2 p){
    float swell = sin(p.x*.0052+uTime*.5)*cos(p.y*.0071-uTime*.38) + .5*sin((p.x-p.y)*.0093+uTime*.6);
    float ring = 0.; for (int i=0;i<4;i++) if (uRing[i].w>.001) ring += exp(-pow((length(p-uRing[i].xy)-uRing[i].z*620.)/70.,2.))*uRing[i].w; ring = min(ring,1.3);
    return swell*13. + uHigh*max(hill(p,uBall), hill(p,uTail)*.72) + ring*46.;
  }
  void place(out vec3 P, out vec3 N){
    vec2 at = aAt.xy; float side = aAt.z, seed = aAt.w, in0 = aMore.x, rim = max(in0,0.);
    float up = rise(at), k = up/uHigh;
    // each block follows a little sooner or later than its neighbour, which is what makes them read as blocks
    up += (seed-.5)*(16.+26.*smoothstep(.1,.6,k)) + uPull*(.25+1.1*seed);
    float in1 = clamp(uIn*1.7 - length(at)*.00085 - seed*.25, 0., 1.); in1 = 1.-pow(1.-in1,3.);
    // out at the rim they come loose, hang a little higher and turn lazily
    float loose = smoothstep(.35,1.,rim);
    // the slab thins out before it breaks up, so its front is no wall
    float deep = mix(130.+max(up,0.), side, smoothstep(-1.5,-.4,in0)), z = up - deep*.5 + loose*(24.+60.*seed + sin(uTime*.6+seed*40.)*9.) - (1.-in1)*140.;
    vec3 size = vec3(side,side,deep)*mix(.985,.8,rim)*smoothstep(0.,.5,in1);
    float e = min(size.x,size.z)*.17, a = loose*(sin(uTime*.35+seed*30.)*.5+seed-.5), c = cos(a), s = sin(a);
    vec3 q = corner*(size*.5-e)+position*e; vec3 n = normal;
    q.xz = mat2(c,-s,s,c)*q.xz; n.xz = mat2(c,-s,s,c)*n.xz;
    q = uTilt*q; n = uTilt*n; vec3 home = uTilt*vec3(at,z); home.y += uLift; float run = 0.;
    float go = uPour*2.1 - length(at*vec2(.55,1.)-vec2(0.,-uFar))/(uFar*2.4)*.5 - seed*.14;
    if (go > 0.) {
      // its place among the others down there, and how long the way to it is: over the edge of the field, then along the stream
      float slot = uFrom + mod(fract(seed*61.7)*uSpan + uFlow*(.82+.36*seed) - uFrom, uSpan), a0 = fract(seed*17.3)*6.283, wide = sqrt(fract(seed*37.1))*mix(1.,1.9,uTiny); go = min(1., go/1.1); go = go*go*(3.-2.*go);
      vec3 in_ = swim(0.,a0,wide,seed); float fall = distance(home,in_)*1.08, way = go*(fall+slot-0.); run = smoothstep(0.,1.,way/(fall+90.)); vec3 to;
      if (way < fall) { float f = way/fall; vec3 bend = vec3(mix(in_.x,home.x,.3), mix(in_.y,home.y,.42), 40.+120.*seed); to = mix(mix(home,bend,f), mix(bend,in_,f), f); } else to = swim(way-fall,a0,wide,seed);
      float s = max(0.,way-fall), small = mix(5.+seed*seed*seed*21., 2.4+seed*3.6, uTiny)*mix(.42,1.,smoothstep(uLen,uLen-640.,s))*smoothstep(uLen,uLen-70.,s)*mix(1.,smoothstep(0.,520.,s+seed*160.),smoothstep(.82,1.,uPour)); vec3 sq = vec3(small)*vec3(1.,.75+.5*fract(seed*3.),.75+.5*fract(seed*5.)); float se = small*.15, w = run*(seed*6.283*2. + s*.002 + sin(uTime*.35+seed*30.)*.7);
      q = mix(q, corner*(sq*.5-se)+position*se, run); q.yz = rot(w)*q.yz; n.yz = rot(w)*n.yz; q.xy = rot(w*.6)*q.xy; n.xy = rot(w*.6)*n.xy; home = to;
    }
    P = q + home; N = n;
    vec3 ink = vec3(.0085,.0085,.0105), red = vec3(.67,.0135,.03), ivory = vec3(.88,.83,.77);
    float heat = smoothstep(.2,.62, k + (seed-.5)*.22);
    vTint = mix(ink*(1.+seed*1.6), red, heat);
    vTint = mix(vTint, ivory, step(.955,aMore.y)*smoothstep(.1,.5,k) + step(.985,aMore.y)*(1.-smoothstep(.1,.5,k)));
    vTint = mix(vTint, aMore.y>.95 ? ivory : seed>.12 ? red*(.8+.4*seed) : ink, smoothstep(.15,.95,run));
    vLow = clamp((position.z*e + corner.z*(size.z*.5-e))/max(size.z,1.)+.5,0.,1.);
  }`

const terrain: MakeAct = ({ env, phone, el }) => {
  const group = new THREE.Group(), tilt = new THREE.Group(); group.add(tilt)
  const touch = matchMedia('(hover: none)').matches, way = course(phone), rings = waves(4, 1.5), u = { uTime: { value: 0 }, uIn: { value: 0 }, uHigh: { value: 150 }, uBall: { value: new THREE.Vector3(0, 0, 200) }, uTail: { value: new THREE.Vector3(0, 0, 150) }, uRing: rings, uPour: { value: 0 }, uFar: { value: 500 }, uPull: { value: 0 }, uFlow: { value: 0 }, uFat: { value: 24 }, uRush: { value: 0 }, uLift: { value: 0 }, uOff: { value: new THREE.Vector2() }, uTilt: { value: new THREE.Matrix3() }, uHand: { value: new THREE.Vector4(0, 0, 1, 0) }, ...way.u }
  const field = instanced(env, { ...u, uTiny: { value: 0 } }, VERT, 0.1, { glass: true }), crumbs = instanced(env, { ...u, uTiny: { value: 1 } }, VERT, 0.12, { glass: true, plain: true }); crumbs.mesh.castShadow = false
  // the shadow comes from plain blocks standing in the same places, which nobody sees
  const shade = instanced(env, { ...u, uTiny: { value: 0 } }, VERT, 0.5, { plain: true }); field.mesh.castShadow = false; (shade.mesh.material as THREE.Material).colorWrite = false; (shade.mesh.material as THREE.Material).depthWrite = false; shade.mesh.receiveShadow = false; group.add(field.mesh, crumbs.mesh, shade.mesh)
  /** Everything that depends on where things stand on the page. */
  const settle = () => { if (!way.there) return; way.lay(innerWidth, innerHeight); const b = el.getBoundingClientRect(); u.uOff.value.set(innerWidth / 2 - b.left - b.width / 2, b.top + scrollY - feel.pull + b.height / 2); u.uFat.value = Math.max(12, innerWidth * 0.021) }

  let W = 1, H = 1, bx = 0, by = 0, qx = 0, qy = 0, inn = 0, over = -1, px = 0, py = 0, pt = 0
  function deal(w: number, h: number) {
    const r = dice(17), at: number[] = [], more: number[] = [], at2: number[] = [], more2: number[] = [], cell = phone ? 32 : Math.max(32, w / 46), nx = Math.ceil((w * 1.3) / cell / 2), ny = Math.ceil((h * 1.35) / cell / 2)
    // 1 in the middle, 0 at the rim, with a rim that is nowhere straight
    const depthAt = (x: number, y: number) => { const X = x / (w * 0.5), Y = y / (h * 0.5), a = Math.atan2(Y, X); return 1 - Math.pow(Math.pow(Math.abs(X), 2.5) + Math.pow(Math.abs(Y), 2.5), 0.4) + 0.075 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2.4) + 0.035 * Math.sin(a * 13) }
    const put = (x: number, y: number, s: number, rim: number) => { const tiny = s < cell * 0.4; (tiny ? at2 : at).push(x, y, s, r()); (tiny ? more2 : more).push(rim, r()) }
    for (let j = ny; j >= -ny; j--) for (let i = -nx; i <= nx; i++) {
      const x = i * cell, y = j * cell, d = depthAt(x, y) + (r() - 0.5) * 0.09
      if (d > 0.3) { put(x, y, cell, Math.max(-2, (0.3 - d) / 0.42)); continue }
      if (d < -0.16) continue
      const split = d > 0.13 ? 2 : 4, s = cell / split
      for (let b = 0; b < split; b++) for (let a = 0; a < split; a++) {
        const X = x + (a - (split - 1) / 2) * s, Y = y + (b - (split - 1) / 2) * s, e = depthAt(X, Y), stay = split === 2 ? 0.5 + (e - 0.1) * 2.5 : Math.pow(Math.max(0, (e + 0.14) / 0.3), 1.7) * 0.5
        if (r() < stay) put(X, Y, s * (split === 4 ? 0.7 + r() * 0.5 : 1), Math.min(1, Math.max(0, (0.3 - e) / 0.42)))
      }
    }
    field.fill({ aAt: [at, 4], aMore: [more, 2] }); shade.fill({ aAt: [at, 4], aMore: [more, 2] }); crumbs.fill({ aAt: [at2, 4], aMore: [more2, 2] }); u.uFar.value = h / 2
  }
  const plane = new THREE.Plane(), ray = new THREE.Ray(), hit = new THREE.Vector3(), inv = new THREE.Matrix4()
  /** Where on the field a point of the screen is. */
  const onField = (x: number, y: number) => { plane.setFromNormalAndCoplanarPoint(hit.set(0, 0, 1).applyEuler(tilt.rotation), tilt.position); ray.origin.set(x, y, 900); ray.direction.set(0, 0, -1); const p = ray.intersectPlane(plane, hit); return p ? p.applyMatrix4(inv.copy(tilt.matrix).invert()) : null }
  return {
    group,
    size(w, h) { W = w; H = h / Math.cos(LEAN) * 0.93; deal(W, H); u.uHigh.value = Math.min(190, Math.max(96, h * 0.34)); u.uBall.value.z = Math.max(130, w * 0.15); u.uTail.value.z = u.uBall.value.z * 0.8; tilt.position.y = -h * 0.06; u.uLift.value = tilt.position.y; settle() },
    settle, always: way.there,
    shadow: () => (u.uPour.value < 0.75 ? Math.max(W, 700) * 0.62 : 0),
    press(x, y) { if (touch) return; const p = onField(x, y); if (p) { rings.add(p.x, p.y); feel.play('wave', 1, x / W, { high: 0.5 + y / H }) } },
    step({ dt, time, at: hand, look: seen, speed }) {
      const at = touch ? null : hand, look = touch ? { x: 0, y: 0 } : seen
      // it takes a good screen and a half of scrolling, and never less than two seconds, however fast the page goes by. Far below it is simply done
      const deep = scrollY / innerHeight, goal = Math.min(1, Math.max(0, (deep - 0.04) / 1.55)), was = u.uPour.value, most = dt * (deep > 3.2 || deep < 0.02 ? 1.6 : 0.5); u.uPour.value += Math.max(-most * 1.6, Math.min(most, (goal - was) * (1 - Math.exp(-dt * 3.2)))); if (Math.abs(goal - u.uPour.value) < 0.0005) u.uPour.value = goal
      if (!way.there) u.uPour.value = 0
      if (inn >= 1 && was < 0.12 && u.uPour.value >= 0.12) feel.play('pour', 1, 0, { way: 1 }); else if (was > 0.8 && u.uPour.value <= 0.8) feel.play('pour', 0.8, 0, { way: -1 })
      const q0 = way.seen(scrollY); group.visible = u.uPour.value < 0.999 || !!q0; if (q0) u.uFrom.value = q0[0]
      // the page carries the stream along: it runs faster with the scroll and is held back against it
      u.uFlow.value += dt * 38 + speed * 0.55; u.uRush.value += (Math.max(-1.6, Math.min(1.6, speed / 26)) - u.uRush.value) * (1 - Math.exp(-dt * 5)); u.uPull.value = Math.max(0, feel.pull)
      const hv = u.uHand.value; if (at) { hv.x += (at.x - hv.x) * (1 - Math.exp(-dt * 10)); hv.y += (at.y - hv.y) * (1 - Math.exp(-dt * 14)) } hv.z = Math.min(150, W * 0.16); hv.w += ((at ? 1 : 0) - hv.w) * (1 - Math.exp(-dt * 4))
      u.uTime.value = time; inn = Math.min(1, inn + dt / 2.2); u.uIn.value = inn
      tilt.rotation.set(LEAN - look.y * 0.05, 0, look.x * 0.045)
      tilt.updateMatrix(); u.uTilt.value.setFromMatrix4(tilt.matrix)
      const p = at && Math.abs(at.x) < W * 0.5 && Math.abs(at.y) < H * 0.32 ? onField(at.x, at.y) : null
      if (p && u.uPour.value < 0.4) { const c = Math.floor(p.x / 40) + Math.floor(p.y / 40) * 1000; if (c !== over) { if (over !== -1) { const now = performance.now(), v = Math.min(1, Math.hypot(p.x - px, p.y - py) / Math.max(8, now - pt) / 3); feel.play('cube', 1, at!.x / W, { high: 0.5 + p.y / H, big: Math.exp(-((p.x - bx) ** 2 + (p.y - by) ** 2) / 40000), fast: v }); px = p.x; py = p.y; pt = now }; over = c } } else over = -1
      const gx = p ? p.x : Math.sin(time * 0.23) * W * 0.27, gy = p ? p.y : Math.sin(time * 0.31 + 1) * H * 0.17, k = 1 - Math.exp(-dt * (p ? 2.6 : 0.9)), q = 1 - Math.exp(-dt * 1.5)
      bx += (gx - bx) * k; by += (gy - by) * k; qx += (bx - qx) * q; qy += (by - qy) * q
      u.uBall.value.x = bx; u.uBall.value.y = by; u.uTail.value.x = qx; u.uTail.value.y = qy
      rings.step(dt)
      return true
    },
  }
}
export default terrain
