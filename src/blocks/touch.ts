/* Where the pointer has been: a small picture of push and lift that fades by itself. The blocks and the page read it. */
import * as THREE from 'three'

const W = 160, H = 90

export function makeTouch(renderer: THREE.WebGLRenderer) {
  const target = () => new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter })
  let a = target(), b = target()
  const u = {
    prev: { value: a.texture }, from: { value: new THREE.Vector2(-9, -9) }, to: { value: new THREE.Vector2(-9, -9) },
    vel: { value: new THREE.Vector2() }, asp: { value: 1 }, keep: { value: 1 }, r: { value: 0.09 }, add: { value: 0 },
    shift: { value: 0 },
  }
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: /* glsl */ `varying vec2 v; uniform sampler2D prev; uniform vec2 from,to,vel; uniform float asp,keep,r,add,shift;
      void main(){
        vec2 q = v - vec2(0., shift);
        vec4 p = texture2D(prev, q);
        // what was pushed drifts on a little
        p = mix(p, texture2D(prev, q - p.xy*.012), .8);
        vec2 px = 1./vec2(${W}.,${H}.);
        vec4 n = (texture2D(prev,q+vec2(px.x,0.))+texture2D(prev,q-vec2(px.x,0.))+texture2D(prev,q+vec2(0.,px.y))+texture2D(prev,q-vec2(0.,px.y)))*.25;
        p = mix(p, n, .12) * keep;
        vec2 k = vec2(asp,1.), ab=(to-from)*k, ap=(v-from)*k;
        float t = clamp(dot(ap,ab)/max(dot(ab,ab),1e-6),0.,1.);
        float d = length(ap-ab*t), g = exp(-d*d/(r*r));
        p.xy = mix(p.xy, vel, g*min(1.,add*.35));
        p.z = max(p.z, g*add);
        if (q.y<0.||q.y>1.) p*=.0;
        gl_FragColor = p; }`,
  }))
  quad.frustumCulled = false
  const scene = new THREE.Scene(), cam = new THREE.Camera(); scene.add(quad)
  let energy = 0
  return {
    get texture() { return a.texture },
    get alive() { return energy > 0.004 },
    /** Positions run 0 to 1 from the lower left. `shift` is how far the page moved, in screen heights. */
    step(dt: number, asp: number, now: { x: number; y: number } | null, was: { x: number; y: number } | null, shift: number, force = 1) {
      u.asp.value = asp; u.keep.value = Math.exp(-dt * 1.9); u.shift.value = shift
      let add = 0
      if (now && was) {
        u.from.value.set(was.x, was.y); u.to.value.set(now.x, now.y)
        const vx = ((now.x - was.x) * asp) / Math.max(dt, 0.008), vy = (now.y - was.y) / Math.max(dt, 0.008), s = Math.hypot(vx, vy), m = Math.min(1.4, s) / Math.max(s, 1e-4)
        u.vel.value.set(vx * m, vy * m)
        add = Math.min(1, 0.15 + s * 0.9) * (s > 0.004 ? 1 : 0) * force
      }
      u.add.value = add
      energy = Math.max(add, energy * u.keep.value)
      if (!add && energy <= 0.004) return
      u.prev.value = a.texture
      const old = renderer.getRenderTarget()
      renderer.setRenderTarget(b); renderer.render(scene, cam); renderer.setRenderTarget(old)
      const t = a; a = b; b = t
    },
  }
}
