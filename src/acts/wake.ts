/* The page itself: when the pointer moves fast, tiles of the paper lift behind it and settle again. Nothing is drawn while it rests. */
import * as THREE from 'three'
import { box } from '../blocks/cube'

const N = 16
export function wake(phone: boolean) {
  const paper = new THREE.Color(getComputedStyle(document.documentElement).backgroundColor), dark = paper.r + paper.g + paper.b < 0.6
  // the canvas is written in screen colours here, so the resting tile and the page are the same
  const u = { uTrail: { value: Array.from({ length: N }, () => new THREE.Vector3(0, 0, 0)) }, uCell: { value: 50 }, uBack: { value: paper.convertLinearToSRGB() }, uDark: { value: +dark } }
  const base = box(), geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) geo.setAttribute(k, base.attributes[k])
  const mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, vertexShader: /* glsl */ `
    attribute vec2 aAt; attribute vec3 corner; uniform vec3 uTrail[${N}]; uniform float uCell; varying float vH; varying vec3 vN; varying vec2 vQ;
    void main(){ float h = 0.; for (int i=0;i<${N};i++){ vec2 d = aAt-uTrail[i].xy; h = max(h, uTrail[i].z*exp(-dot(d,d)/(uCell*uCell*5.5))); }
      h *= .75+.5*fract(sin(dot(aAt,vec2(12.98,78.23)))*43758.5); vH = h; vN = normal; vQ = corner.xy*.5;
      vec3 p = vec3(aAt,0.) + corner*vec3(uCell*.485,uCell*.485,uCell*.5) + vec3(0.,0.,h*uCell*1.5-uCell*.5-200.); gl_Position = h<.012 ? vec4(2.,2.,2.,1.) : projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: /* glsl */ `uniform vec3 uBack; uniform float uDark; varying float vH; varying vec3 vN; varying vec2 vQ;
    void main(){ float up = smoothstep(0.,.5,vH), side = 1.-step(.5,vN.z); vec3 top = uBack + (uDark>.5 ? .075 : .03)*up*(.6+vQ.y); vec3 c = mix(top, uBack*(uDark>.5?1.7:.8+.07*vN.x-.05*vN.y), side); gl_FragColor = vec4(c, smoothstep(.012,.12,vH)); }` })
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.visible = false
  const trail = u.uTrail.value; let next = 0, lx = 0, ly = 0, has = false, gone = 0
  return {
    mesh,
    size(w: number, h: number) { const c = phone ? 40 : Math.max(44, w / 30), at: number[] = [], nx = Math.ceil((w * 1.14) / c / 2), ny = Math.ceil((h * 1.14) / c / 2); u.uCell.value = c; for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) at.push(i * c, j * c); geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 2)); geo.instanceCount = at.length / 2 },
    step(dt: number, at: { x: number; y: number } | null) {
      let most = 0; for (const t of trail) { t.z *= Math.exp(-dt * 2.1); if (t.z < 0.01) t.z = 0; most = Math.max(most, t.z) }
      if (at) {
        const x = at.x * 1.115, y = at.y * 1.115, d = Math.hypot(x - lx, y - ly), fast = d / Math.max(dt, 0.008); gone += d
        if (has && fast > 1100 && gone > u.uCell.value * 0.8) { trail[next].set(x, y, Math.min(1, (fast - 900) / 3600)); next = (next + 1) % N; gone = 0; most = 1 }
        lx = x; ly = y; has = true
      } else has = false
      mesh.visible = most > 0; return most > 0
    },
  }
}
