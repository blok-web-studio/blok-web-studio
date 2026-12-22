/* Shared shapes, paints and motion for everything in the world. */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { GLYPHS } from './glyphs'

export const C = {
  red: '#d62839', redDeep: '#c8202f', ivory: '#f2ede7', white: '#fffcf6', ink: '#202020', cyan: '#12a9cf', green: '#a7c957',
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (x: number, a = 0, b = 1) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const lerp = THREE.MathUtils.lerp
/** 0 to 1 with a small overshoot, for things that stand up or land. */
export const settle = (x: number) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3) * Math.cos(t * Math.PI * 1.4) }

const paints = new Map<string, THREE.MeshStandardMaterial>()
export function paint(color: string, rough = 0.42) {
  const k = color + rough
  let m = paints.get(k)
  if (!m) paints.set(k, (m = new THREE.MeshStandardMaterial({ color, roughness: rough })))
  return m
}

/** Clear glass without a second render pass: a bright rim, a softbox highlight and the room's colour at the edge. */
export function glassPaint(tint = '#ffffff', body = 0.07) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { world: { value: new THREE.Color(tint) }, tint: { value: new THREE.Color(tint) }, body: { value: body } },
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 w=modelMatrix*vec4(position,1.); n=normalize(mat3(modelMatrix)*normal); v=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform vec3 world; uniform vec3 tint; uniform float body; varying vec3 n; varying vec3 v;
      float soft(vec3 r, vec3 d, float a, float b){ return smoothstep(a,b,dot(r,normalize(d))); }
      void main(){ vec3 N=normalize(n), V=normalize(v), r=reflect(-V,N); float f=1.-max(dot(N,V),0.);
        float rim=pow(f,2.4), key=soft(r,vec3(-.55,1.,.75),.955,.975)+soft(r,vec3(-.9,.25,.7),.97,.985)*.5, low=soft(r,vec3(.7,-.35,.6),.86,1.)*.3, sky=smoothstep(.1,.9,r.y)*.16;
        vec3 c=mix(world*.55, tint, .35+.4*smoothstep(-.3,.8,N.y));
        float a=clamp(body+rim*.72+sky+low,0.,.92);
        gl_FragColor=vec4(mix(c,vec3(1.),min(key,1.)),max(a,key*.96));
        #include <colorspace_fragment>
      }`,
  })
}

const geos = new Map<string, THREE.BufferGeometry>()
function cached(k: string, make: () => THREE.BufferGeometry) {
  let g = geos.get(k)
  if (!g) geos.set(k, (g = make()))
  return g
}
function mesh(g: THREE.BufferGeometry, m: THREE.Material) {
  const o = new THREE.Mesh(g, m)
  o.castShadow = o.receiveShadow = true
  return o
}
export const box = (w: number, h: number, d: number, m: THREE.Material, r = 0.06) =>
  mesh(cached(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), m)
export const ball = (r: number, m: THREE.Material) => mesh(cached(`s${r}`, () => new THREE.SphereGeometry(r, 32, 20)), m)

/** A lathe-turned disc with softened edges, axis along y. */
export const disc = (r: number, h: number, m: THREE.Material, bevel = 0.05) =>
  mesh(cached(`d${r},${h},${bevel}`, () => {
    const b = Math.min(bevel, h / 2.1, r / 2.1), pts: THREE.Vector2[] = [new THREE.Vector2(0, -h / 2)]
    for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.sin(a) * b, -h / 2 + b - Math.cos(a) * b)) }
    for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI / 2; pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h / 2 - b + Math.sin(a) * b)) }
    pts.push(new THREE.Vector2(0, h / 2))
    return new THREE.LatheGeometry(pts, 48)
  }), m)
/** The same disc facing the viewer, like the O of the wordmark. */
export function coin(r: number, h: number, m: THREE.Material) { const o = disc(r, h, m); o.rotation.x = Math.PI / 2; const g = new THREE.Group(); g.add(o); return g }

export function lathe(key: string, pts: [number, number][], m: THREE.Material) {
  return mesh(cached('l' + key, () => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 40)), m)
}

function glyphShape(ch: string) {
  const s = new THREE.Shape()
  for (const [c, ...n] of GLYPHS[ch].d) {
    if (c === 'M') s.moveTo(n[0], n[1])
    else if (c === 'L') s.lineTo(n[0], n[1])
    else if (c === 'C') s.bezierCurveTo(n[0], n[1], n[2], n[3], n[4], n[5])
  }
  return s
}
/** A Lot glyph as a solid block. The origin is the bottom centre of its outline, at mid depth. */
export function glyph(ch: string, size: number, depth: number, m: THREE.Material) {
  const b = 0.018
  return mesh(cached(`g${ch}${size},${depth}`, () => {
    const g = new THREE.ExtrudeGeometry(glyphShape(ch), { depth: depth / size - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 3, curveSegments: 22 })
    const [x1, y1, x2] = GLYPHS[ch].b
    g.translate(-(x1 + x2) / 2, -y1, -(depth / size) / 2 + b)
    g.scale(size, size, size)
    return g
  }), m)
}
export const glyphBox = (ch: string, size: number) => GLYPHS[ch].b.map((v) => v * size)

/** A flat panel with a rectangular hole, for frames. */
export function frame(w: number, h: number, bar: number, d: number, m: THREE.Material) {
  return mesh(cached(`f${w},${h},${bar},${d}`, () => {
    const rr = (s: THREE.Shape | THREE.Path, W: number, H: number, r: number) => {
      const x = W / 2, y = H / 2
      s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y)
      s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y)
    }
    const s = new THREE.Shape(); rr(s, w - 0.08, h - 0.08, 0.12)
    const hole = new THREE.Path(); rr(hole, w - bar * 2 + 0.08, h - bar * 2 + 0.08, 0.1); s.holes.push(hole)
    const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.08, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 3, curveSegments: 8 })
    g.translate(0, 0, -d / 2 + 0.04)
    return g
  }), m)
}

const tmp = new THREE.Vector3()
/**
 * Something you can pick up. Springs back home, tilts with its own movement,
 * and bounces on whatever it stands on.
 */
export class Toy {
  off = new THREE.Vector3()
  vel = new THREE.Vector3()
  rot = new THREE.Vector3()
  rvel = new THREE.Vector3()
  held = false
  hover = 0
  hot = false
  /** Neighbours it can shove, set by the station. */
  half = 0
  /** Height of the point it turns around, and how quickly its movement dies down. */
  pivot = 0
  drag = 5.2
  onTap?: () => void
  constructor(public obj: THREE.Object3D, public home = obj.position.clone(), public baseRot = obj.rotation.clone(), public loose = 1, public light = false) {
    obj.userData.toy = this
  }
  hop(v = 5, spin: 'x' | 'y' | 'z' | '' = '', dir = 1) {
    this.vel.y = Math.max(this.vel.y, v)
    if (spin) this.rot[spin] -= Math.PI * 2 * dir
    this.rvel.z += (Math.random() - 0.5) * 1.6
  }
  /** Returns true while it still moves. */
  update(dt: number) {
    const { off, vel, rot, rvel } = this
    if (!this.held) {
      const k = 46 * this.loose, d = Math.exp(-this.drag * dt)
      vel.x -= off.x * k * dt; vel.z -= off.z * k * dt
      if (this.light) vel.y -= off.y * k * dt
      else vel.y -= 26 * dt
      vel.x *= d; vel.z *= d
      if (this.light) vel.y *= d
      off.addScaledVector(vel, dt)
      if (!this.light && off.y < 0) { off.y = 0; vel.y = vel.y < -1.6 ? -vel.y * 0.34 : 0 }
    }
    const lean = this.held ? 0.05 : 0.014
    rvel.x += (-rot.x * 34 + vel.z * lean * 34) * dt
    rvel.y += -rot.y * 26 * dt
    rvel.z += (-rot.z * 34 - vel.x * lean * 34) * dt
    rvel.multiplyScalar(Math.exp(-6 * dt))
    rot.addScaledVector(rvel, dt)
    this.hover += ((this.hot || this.held ? 1 : 0) - this.hover) * (1 - Math.exp(-dt * 10))
    const live = this.held || off.lengthSq() > 1e-6 || vel.lengthSq() > 1e-3 || rot.lengthSq() > 1e-6 || rvel.lengthSq() > 1e-4 || Math.abs((this.hot ? 1 : 0) - this.hover) > 0.01
    if (!live) { off.set(0, 0, 0); vel.set(0, 0, 0); rot.set(0, 0, 0); rvel.set(0, 0, 0) }
    this.place()
    return live
  }
  place() {
    const { off, rot } = this
    this.obj.position.copy(this.home).add(off)
    this.obj.rotation.set(this.baseRot.x + rot.x, this.baseRot.y + rot.y, this.baseRot.z + rot.z)
    if (this.pivot) this.obj.position.sub(tmp.set(0, this.pivot, 0).applyEuler(this.obj.rotation)).add(tmp.set(0, this.pivot, 0))
  }
}

export interface Tick { dt: number; t: number; p: number; near: boolean; pointer: THREE.Vector2; reduced: boolean }
export interface Station {
  id: string
  group: THREE.Group
  toys: Toy[]
  /** p runs 0 to 1 across the stop, below 0 on the way in and above 1 on the way out. Returns true while moving on its own. */
  update?: (k: Tick) => boolean
}
export function station(id: string, x: number, z = 0): Station {
  const group = new THREE.Group()
  group.position.set(x, 0, z)
  return { id, group, toys: [] }
}
