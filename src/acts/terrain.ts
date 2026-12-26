/*
 * The opening: a field of blocks with something large and slow moving about under it. It comes to the pointer.
 * As the page scrolls, all of it runs together and pours into the stream below.
 * The field has no border. Towards its rim the blocks split into four, then into sixteen, and fewer of them are left, until there are none.
 */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const LEAN = -1.02, VERT = /* glsl */ `
  attribute vec4 aAt; attribute vec2 aMore;
  uniform float uTime, uIn, uHigh, uFar; uniform vec3 uBall, uTail; uniform vec4 uRing; uniform float uPour; uniform vec3 uMouth;
  float hill(vec2 p, vec3 b){ float d = length(p-b.xy)/b.z; return exp(-d*d*1.35); }
  float rise(vec2 p){
    float swell = sin(p.x*.0052+uTime*.5)*cos(p.y*.0071-uTime*.38) + .5*sin((p.x-p.y)*.0093+uTime*.6);
    float d = length(p-uRing.xy), ring = exp(-pow((d-uRing.z)/70.,2.))*uRing.w;
    return swell*13. + uHigh*max(hill(p,uBall), hill(p,uTail)*.72) + ring*46.;
  }
  void place(out vec3 P, out vec3 N){
    vec2 at = aAt.xy; float side = aAt.z, seed = aAt.w, in0 = aMore.x, rim = max(in0,0.);
    float up = rise(at), k = up/uHigh;
    // each block follows a little sooner or later than its neighbour, which is what makes them read as blocks
    up += (seed-.5)*(16.+26.*smoothstep(.1,.6,k)) ;
    float in1 = clamp(uIn*1.7 - length(at)*.00085 - seed*.25, 0., 1.); in1 = 1.-pow(1.-in1,3.);
    // out at the rim they come loose, hang a little higher and turn lazily
    float loose = smoothstep(.35,1.,rim);
    // the slab thins out before it breaks up, so its front is no wall
    float deep = mix(130.+max(up,0.), side, smoothstep(-1.5,-.4,in0)), z = up - deep*.5 + loose*(24.+60.*seed + sin(uTime*.6+seed*40.)*9.) - (1.-in1)*140.;
    vec3 size = vec3(side,side,deep)*mix(.985,.8,rim)*smoothstep(0.,.5,in1);
    float e = min(size.x,size.z)*.17, a = loose*(sin(uTime*.35+seed*30.)*.5+seed-.5), c = cos(a), s = sin(a);
    vec3 q = corner*(size*.5-e)+position*e; vec3 n = normal;
    q.xz = mat2(c,-s,s,c)*q.xz; n.xz = mat2(c,-s,s,c)*n.xz;
    // the way to the stream: the nearest leave first, each along its own bend, down to the size of what swims there
    float run = clamp(uPour*2.05 - length(at-uMouth.xy)*uFar - seed*.22, 0., 1.), go = run*run*(3.-2.*run); vec3 home = vec3(at,z);
    if (run > 0.) {
      float small = 6. + seed*seed*seed*22.; vec3 sq = vec3(small); float se = small*.17, turn_ = go*(5.+7.*seed); vec3 q2 = corner*(sq*.5-se)+position*se;
      q = mix(q, q2, smoothstep(0.,.55,go)); float tc = cos(turn_), ts = sin(turn_); mat2 T = mat2(tc,-ts,ts,tc); q.yz = T*q.yz; n.yz = T*n.yz; q.xy = T*q.xy; n.xy = T*n.xy; q *= 1.-smoothstep(.93,1.,run);
      vec3 bend = mix(home,uMouth,.5) + vec3((seed-.5)*260., 60.*(seed-.5), 150.+160.*seed), a1 = mix(home,bend,go); home = mix(a1, mix(bend, uMouth+vec3((seed-.5)*44.,0.,(fract(seed*7.)-.5)*44.), go), go);
    }
    P = q + home; N = n;
    vec3 ink = vec3(.0085,.0085,.0105), red = vec3(.67,.0135,.03), ivory = vec3(.88,.83,.77);
    float heat = smoothstep(.2,.62, k + (seed-.5)*.22);
    vTint = mix(ink*(1.+seed*1.6), red, heat);
    vTint = mix(vTint, ivory, step(.955,aMore.y)*smoothstep(.1,.5,k) + step(.985,aMore.y)*(1.-smoothstep(.1,.5,k)));
    vTint = mix(vTint, seed>.14 ? red : ink, smoothstep(.1,.7,run));
    vLow = clamp((position.z*e + corner.z*(size.z*.5-e))/max(size.z,1.)+.5,0.,1.);
  }`

const terrain: MakeAct = ({ env, phone }) => {
  const group = new THREE.Group(), tilt = new THREE.Group(); group.add(tilt)
  const u = { uTime: { value: 0 }, uIn: { value: 0 }, uHigh: { value: 150 }, uBall: { value: new THREE.Vector3(0, 0, 200) }, uTail: { value: new THREE.Vector3(0, 0, 150) }, uRing: { value: new THREE.Vector4(0, 0, 0, 0) }, uPour: { value: 0 }, uFar: { value: 0.001 }, uMouth: { value: new THREE.Vector3() } }
  const field = instanced(env, u, VERT, 0.1, { glass: true }), crumbs = instanced(env, u, VERT, 0.12, { glass: true, plain: true }); crumbs.mesh.castShadow = false
  // the shadow comes from plain blocks standing in the same places, which nobody sees
  const shade = instanced(env, u, VERT, 0.5, { plain: true }); field.mesh.castShadow = false; (shade.mesh.material as THREE.Material).colorWrite = false; (shade.mesh.material as THREE.Material).depthWrite = false; shade.mesh.receiveShadow = false; tilt.add(field.mesh, crumbs.mesh, shade.mesh)
  const mouth = new THREE.Vector3(0, -600, -90)

  let W = 1, H = 1, bx = 0, by = 0, qx = 0, qy = 0, ringOn = 0, inn = 0, over = -1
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
    field.fill({ aAt: [at, 4], aMore: [more, 2] }); shade.fill({ aAt: [at, 4], aMore: [more, 2] }); crumbs.fill({ aAt: [at2, 4], aMore: [more2, 2] }); u.uFar.value = 1 / Math.hypot(w * 0.6, h)
  }
  const plane = new THREE.Plane(), ray = new THREE.Ray(), hit = new THREE.Vector3(), inv = new THREE.Matrix4()
  /** Where on the field a point of the screen is. */
  const onField = (x: number, y: number) => { plane.setFromNormalAndCoplanarPoint(hit.set(0, 0, 1).applyEuler(tilt.rotation), tilt.position); ray.origin.set(x, y, 900); ray.direction.set(0, 0, -1); const p = ray.intersectPlane(plane, hit); return p ? p.applyMatrix4(inv.copy(tilt.matrix).invert()) : null }
  return {
    group,
    size(w, h) { W = w; H = h / Math.cos(LEAN) * 0.93; deal(W, H); u.uHigh.value = Math.min(190, Math.max(96, h * 0.34)); u.uBall.value.z = Math.max(130, w * 0.15); u.uTail.value.z = u.uBall.value.z * 0.8; tilt.position.y = -h * 0.06 },
    shadow: () => Math.max(W, 700) * 0.62,
    tell(what, v) { if (what === 'mouth') mouth.copy(v as THREE.Vector3) },
    press(x, y) { const p = onField(x, y); if (p) { u.uRing.value.set(p.x, p.y, 0, 1); ringOn = 1; feel.play('drop', 1, x / W) } },
    step({ dt, time, at, look }) {
      const goal = Math.min(1, Math.max(0, (scrollY / innerHeight - 0.05) / 0.85)), was = u.uPour.value; u.uPour.value += (goal - was) * (1 - Math.exp(-dt * 6)); if (Math.abs(goal - u.uPour.value) < 0.0005) u.uPour.value = goal
      group.visible = u.uPour.value < 0.999
      u.uTime.value = time; inn = Math.min(1, inn + dt / 2.2); u.uIn.value = inn
      tilt.rotation.set(LEAN - look.y * 0.05, 0, look.x * 0.045)
      tilt.updateMatrix(); u.uMouth.value.copy(mouth).applyMatrix4(inv.copy(tilt.matrix).invert())
      const p = at && Math.abs(at.x) < W * 0.5 && Math.abs(at.y) < H * 0.32 ? onField(at.x, at.y) : null
      if (p && u.uPour.value < 0.4) { const c = Math.floor(p.x / 40) + Math.floor(p.y / 40) * 1000; if (c !== over) { if (over !== -1) feel.play('block', Math.min(1, 0.25 + 0.75 * Math.max(0, u.uHigh.value ? Math.exp(-((p.x - bx) ** 2 + (p.y - by) ** 2) / 40000) : 0)), at!.x / W); over = c } } else over = -1
      const gx = p ? p.x : Math.sin(time * 0.23) * W * 0.27, gy = p ? p.y : Math.sin(time * 0.31 + 1) * H * 0.17, k = 1 - Math.exp(-dt * (p ? 2.6 : 0.9)), q = 1 - Math.exp(-dt * 1.5)
      bx += (gx - bx) * k; by += (gy - by) * k; qx += (bx - qx) * q; qy += (by - qy) * q
      u.uBall.value.x = bx; u.uBall.value.y = by; u.uTail.value.x = qx; u.uTail.value.y = qy
      if (ringOn > 0) { ringOn = Math.max(0, ringOn - dt / 1.5); u.uRing.value.z += dt * 620; u.uRing.value.w = ringOn * ringOn }
      return true
    },
  }
}
export default terrain
