/*
 * The page itself: behind a fast pointer the paper lifts a little in tiles and lies down again. It is drawn before everything else, as light and shade only,
 * so it lies under every model and suits any colour. Nothing is drawn while it rests.
 */
import * as THREE from 'three'
import { box } from '../blocks/cube'
import { feel } from '../ui/feel'

const N = 18
export function wake(phone: boolean) {
  const scene = new THREE.Scene(), u = { uTrail: { value: Array.from({ length: N }, () => new THREE.Vector3()) }, uCell: { value: 50 } }
  const base = box(), geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) geo.setAttribute(k, base.attributes[k])
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: /* glsl */ `
    attribute vec2 aAt; attribute vec3 corner; uniform vec3 uTrail[${N}]; uniform float uCell; varying float vH; varying vec3 vN; varying vec2 vQ;
    void main(){ float h = 0.; for (int i=0;i<${N};i++){ vec2 d = aAt-uTrail[i].xy; h += uTrail[i].z*exp(-dot(d,d)/(uCell*uCell*7.)); }
      h = (1.-exp(-h))*(.7+.6*fract(sin(dot(aAt,vec2(12.98,78.23)))*43758.5)); vH = h; vN = normal; vQ = corner.xy*.5;
      vec3 p = vec3(aAt,0.) + corner*vec3(uCell*.49,uCell*.49,uCell*.3) + vec3(0.,0.,h*uCell*.85-uCell*.3-200.); gl_Position = h<.01 ? vec4(2.,2.,2.,1.) : projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: /* glsl */ `varying float vH; varying vec3 vN; varying vec2 vQ;
    void main(){ float up = smoothstep(.01,.9,vH), side = 1.-step(.5,vN.z); gl_FragColor = side>.5 ? vec4(0.,0.,0.,.13*up) : vec4(vec3(step(0.,vQ.y+vQ.x*.4)), (.02+.075*abs(vQ.y+vQ.x*.4))*up); }` })
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; scene.add(mesh)
  const trail = u.uTrail.value, goal = new Float32Array(N); let next = 0, lx = 0, ly = 0, has = false, gone = 0, alive = false
  return {
    scene, get alive() { return alive },
    size(w: number, h: number) { const c = phone ? 44 : Math.max(48, w / 27), at: number[] = [], nx = Math.ceil((w * 1.14) / c / 2), ny = Math.ceil((h * 1.14) / c / 2); u.uCell.value = c; for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) at.push(i * c, j * c); geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 2)); geo.instanceCount = at.length / 2 },
    /** Lifts the tiles at one place, and a moment later those around it. */
    tap(x: number, y: number, k: number) { for (let i = 0; i < 7; i++) { const a = (i / 6) * Math.PI * 2, d = i ? u.uCell.value * 2.1 : 0; trail[next].set(x + Math.cos(a) * d, y + Math.sin(a) * d, i ? -0.12 : 0); goal[next] = i ? k * 0.4 : k; next = (next + 1) % N } },
    step(dt: number, at: { x: number; y: number } | null) {
      // each touch swells before it fades, so nothing jumps
      let most = 0; trail.forEach((t, i) => { goal[i] *= Math.exp(-dt * 1.7); t.z += (goal[i] - t.z) * (1 - Math.exp(-dt * 5.5)); if (goal[i] < 0.004 && t.z < 0.004) t.z = goal[i] = 0; most = Math.max(most, t.z, goal[i]) })
      if (at) {
        const x = at.x * 1.115, y = at.y * 1.115, d = Math.hypot(x - lx, y - ly), fast = d / Math.max(dt, 0.008); gone += d
        if (has && fast > 1300 && gone > u.uCell.value) { trail[next].set(x, y, 0); goal[next] = Math.min(0.75, (fast - 1000) / 5200); next = (next + 1) % N; gone = 0; most = 1; feel.play('tiles', 1, (at.x / innerWidth) * 1.4, { fast: Math.min(1, (fast - 1000) / 5200), high: 0.5 + at.y / innerHeight }) }
        lx = x; ly = y; has = true
      } else has = false
      return (alive = most > 0)
    },
  }
}
