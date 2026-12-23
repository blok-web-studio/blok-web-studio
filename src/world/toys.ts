/*
 * Toys. Each one stands in its place until someone picks it up. Then it is a loose body that tumbles, hits
 * other toys and stays where it lands. Held near its own place it is pulled in, and let go there it locks.
 */
import * as CANNON from 'cannon-es'
import * as THREE from 'three'
import { clamp01, smooth, type Station } from './kit'

export interface ToyOptions {
  shape?: 'box' | 'ball' | 'cylinder'
  /** Several boxes for something hollow: centre and half size, in the toy's own space. */
  boxes?: [number, number, number, number, number, number][]
  /** What it stands on. Take that away and this comes loose too. */
  on?: Toy
  fixed?: boolean
  /** When it drops in, 0 first and 1 last. */
  order?: number
  /** Floats up and down on its own. */
  bob?: number
  phase?: number
  /** Pops up in its own place instead of falling in from above. */
  pops?: boolean
  tap?: (t: Toy) => void
  /** Goes over at a touch, away from what touched it. */
  domino?: boolean
  /** Breaks when it hits something hard, or is hit. */
  brittle?: boolean
}
const tmp = new THREE.Vector3(), tq = new THREE.Quaternion(), te = new THREE.Euler()

export class Toy {
  state: 'home' | 'held' | 'free' | 'back' = 'home'
  home = new THREE.Vector3()
  homeQ = new THREE.Quaternion()
  /** Small springy movement while it stands in its place. */
  off = new THREE.Vector3(); vel = new THREE.Vector3(); rot = new THREE.Vector3(); rvel = new THREE.Vector3()
  /** Size while it appears or goes, 0 to 1, and while the whole row changes size. */
  grow = 1; fit = 1; pops: boolean
  /** Something stands on it. */
  bears = false
  hot = false; lift = 0; click = 0; phase = 0
  /** Seconds it has been out of the picture. */
  away = 0
  /** Where physics last put it. */
  pos = new THREE.Vector3(); turn = new THREE.Quaternion()
  half = new THREE.Vector3(); mid = new THREE.Vector3(); bounds = new THREE.Box3()
  body: CANNON.Body | null = null
  order: number; on?: Toy; fixed: boolean; bob: number; shape: NonNullable<ToyOptions['shape']>; boxes?: ToyOptions['boxes']
  onTap?: (t: Toy) => void; onGrab?: () => void; onBreak?: () => void
  domino: boolean; brittle: boolean
  size: number
  scale0: THREE.Vector3
  constructor(public obj: THREE.Object3D, o: ToyOptions = {}) {
    this.home.copy(obj.position); this.homeQ.copy(obj.quaternion); this.scale0 = obj.scale.clone(); this.phase = o.phase ?? 0
    obj.updateMatrixWorld(true)
    const inv = obj.matrixWorld.clone().invert(), b = new THREE.Box3()
    obj.traverse((c) => { const m = c as THREE.Mesh; if (!m.isMesh || m.userData.noBounds) return; m.geometry.computeBoundingBox(); b.copy(m.geometry.boundingBox!).applyMatrix4(tmpM.multiplyMatrices(inv, m.matrixWorld)); this.bounds.union(b) })
    this.bounds.getSize(this.half).multiply(obj.scale).multiplyScalar(0.5); this.bounds.getCenter(this.mid).multiply(obj.scale)
    this.size = Math.max(this.half.x, this.half.y, this.half.z)
    this.order = o.order ?? 0.5; this.on = o.on; if (o.on) o.on.bears = true; this.fixed = !!o.fixed; this.pops = !!o.pops; this.bob = o.bob ?? 0; this.shape = o.shape ?? 'box'; this.boxes = o.boxes; this.onTap = o.tap; this.domino = !!o.domino; this.brittle = !!o.brittle
    obj.userData.toy = this
  }
  hop(v = 4.5, spin: 'x' | 'y' | 'z' | '' = '', dir = 1) {
    this.vel.y = Math.max(this.vel.y, v)
    if (spin) this.rot[spin] -= Math.PI * 2 * dir
    this.rvel.z += (Math.random() - 0.5) * 1.4
  }
  /** Loose means physics decides where it is. */
  get loose() { return this.state !== 'home' }

  /** Springs and hover for a toy in its place. Returns true while it still moves. */
  rest(dt: number) {
    const { off, vel, rot, rvel } = this, floats = this.bob > 0 || !!this.on
    vel.x -= off.x * 46 * dt; vel.z -= off.z * 46 * dt
    if (floats) vel.y -= off.y * 46 * dt; else vel.y -= 26 * dt
    vel.multiplyScalar(Math.exp(-5.2 * dt)); off.addScaledVector(vel, dt)
    if (!floats && off.y < 0) { off.y = 0; vel.y = vel.y < -1.6 ? -vel.y * 0.34 : 0 }
    rvel.addScaledVector(rot, -34 * dt).multiplyScalar(Math.exp(-6 * dt)); rot.addScaledVector(rvel, dt)
    const up = this.hot && !this.fixed ? 1 : 0
    this.lift += (up - this.lift) * (1 - Math.exp(-dt * 12)); this.click = Math.max(0, this.click - dt * 3.4)
    const live = this.click > 0 || off.lengthSq() + rot.lengthSq() > 1e-6 || vel.lengthSq() > 1e-3 || rvel.lengthSq() > 1e-4 || Math.abs(up - this.lift) > 0.01
    if (!live) { off.set(0, 0, 0); vel.set(0, 0, 0); rot.set(0, 0, 0); rvel.set(0, 0, 0); this.lift = up }
    return live
  }
  /** How far this one is, with the stop at `k`. What stands on something else comes once that has landed. */
  private share(k: number): number {
    if (this.pops && this.on) { const from = this.on.lands(); return clamp01((k - from - (1 - from) * 0.55 * this.order) / ((1 - from) * 0.45)) }
    return clamp01(k * this.pace() - this.order * 0.62)
  }
  private pace() { return this.bears && !this.pops ? 2.3 : 1.62 }
  private lands(): number { return this.pops && this.on ? 1 : Math.min(1, ((this.pops ? 1 : 0.72) + this.order * 0.62) / this.pace()) }
  /** Writes the transform. `k` is how far the stop is built: 0 is taken apart, 1 is standing. */
  place(k: number, t: number) {
    const o = this.obj
    if (this.state === 'home') {
      o.position.copy(this.home).add(this.off); if (this.bob) o.position.y += Math.sin(t * 0.9 + this.phase) * this.bob
      o.quaternion.copy(this.homeQ)
      if (this.rot.lengthSq() > 0) o.quaternion.premultiply(tq.setFromEuler(te.set(this.rot.x, this.rot.y, this.rot.z)))
      const s = 1 + this.lift * 0.035 + Math.sin(this.click * Math.PI) * 0.09
      o.scale.copy(this.scale0).multiplyScalar(s * this.fit * Math.max(0.001, this.grow)); o.position.z += (1 - this.grow) * 0.5
    } else { o.position.copy(this.pos); o.quaternion.copy(this.turn); o.scale.copy(this.scale0) }
    const a = k >= 1 ? 1 : this.share(k)
    o.visible = a > 0 && this.grow > 0.01
    if (this.pops && a > 0 && a < 1) {
      // a little past its size, then back, unless it would grow into what it stands on
      const q = a - 1, s = this.on ? 1 + q * q * q : 1 + 2.4 * q * q * q + 1.4 * q * q
      o.scale.multiplyScalar(Math.max(0.001, s)); o.position.z += (1 - smooth(a, 0, 0.7)) * 0.5
    } else if (a > 0 && a < 1) {
      // falls into place, then one small bounce
      const still = !!this.on || this.bears || this.domino
      const fall = a < 0.72 ? 1 - (a / 0.72) ** 2 : 0, bounce = a > 0.72 && !still ? Math.sin(((a - 0.72) / 0.28) * Math.PI) * 0.045 : 0
      o.position.y += (fall + bounce) * (9 + this.order * 4)
      if (!still) o.quaternion.multiply(tq.setFromEuler(te.set(fall * (0.5 - this.order) * 0.9, fall * (this.order - 0.3) * 1.6, fall * 0.35)))
      o.scale.copy(this.scale0).multiplyScalar(smooth(a, 0, 0.16))
    }
  }
}
const tmpM = new THREE.Matrix4()

const weight = (t: Toy) => Math.min(6, 0.5 + t.half.x * t.half.y * t.half.z * 3)
const STEP = 1 / 90
/** A marble lying on the track. */
export interface Lying { pos: THREE.Vector3; gone: boolean; v: number }
/** How far to either side of a stop the track can be hit. */
const SIDE = 30
/** Toys slide on the walls in front and behind: friction there would let one hang in the air on something nobody can see. */
const SKIN = new CANNON.Material('toy'), GLASS = new CANNON.Material('wall')
/** One simulation, holding only the stop in view. */
export class Physics {
  world = new CANNON.World({ gravity: new CANNON.Vec3(0, -26, 0) })
  st: Station | null = null
  held: Toy | null = null
  private target = new THREE.Vector3(); private pull = 0; private acc = 0
  private walls: CANNON.Body[] = []; private rails: CANNON.Body[] = []
  private marble: CANNON.Body
  private others: CANNON.Body[] = []; private lying: Lying[] = []
  /** Called when a toy knocks a marble, with the speed it passes on. */
  onKnock?: (m: Lying, v: number) => void
  private limits = { x0: -8, x1: 8, z0: -4, z1: 5 }
  constructor(private samples: (x0: number, x1: number, high?: number) => THREE.Vector3[], radius: number) {
    const w = this.world
    w.allowSleep = true; w.defaultContactMaterial.friction = 0.42; w.defaultContactMaterial.restitution = 0.28
    w.addContactMaterial(new CANNON.ContactMaterial(SKIN, GLASS, { friction: 0, restitution: 0.3 }))
    ;(w.solver as CANNON.GSSolver).iterations = 14
    this.marble = new CANNON.Body({ type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(radius) })
    this.others = Array.from({ length: 6 }, (_, i) => {
      const b = new CANNON.Body({ type: CANNON.Body.KINEMATIC, shape: new CANNON.Sphere(radius) })
      b.addEventListener('collide', (e: { body: CANNON.Body }) => {
        const m = this.lying[i], o = e.body
        if (!m || m.gone || o.type !== CANNON.Body.DYNAMIC || !o.collisionResponse) return
        const rel = o.velocity.x - m.v
        if (Math.abs(rel) > 0.6 && Math.sign(rel) === Math.sign(b.position.x - o.position.x)) this.onKnock?.(m, rel * Math.min(1.2, 0.5 + o.mass * 0.3))
      })
      return b
    })
  }
  /** Moves the simulation to a stop. Toys left loose at the last one stay where they are. Only the depth has walls: to the sides and up there is room for everything. */
  enter(st: Station, limits: { x0: number; x1: number; z0: number; z1: number }, lying: Lying[] = []) {
    if (this.st === st) return
    const w = this.world
    for (const b of [...w.bodies]) w.removeBody(b)
    this.st = st; this.limits = limits; this.lying = lying; this.walls = []; this.rails = []
    const at = st.group.position, V = (x: number, y: number, z: number) => new CANNON.Vec3(x, y, z)
    const wall = (p: CANNON.Vec3, rx: number, ry: number) => { const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Plane(), position: p }); b.quaternion.setFromEuler(rx, ry, 0); w.addBody(b); this.walls.push(b) }
    wall(V(0, st.table ? 0 : st.ground, 0), -Math.PI / 2, 0)
    if (st.table) { const { x0, x1, z } = st.table; w.addBody(new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(V((x1 - x0) / 2, st.ground / 2, z)), position: V(at.x + (x0 + x1) / 2, st.ground / 2, 0) })) }
    wall(V(0, 0, limits.z0), 0, 0); wall(V(0, 0, limits.z1), 0, Math.PI); for (const b of this.walls.slice(1)) b.material = GLASS
    // beside the bridge the track comes down through the air
    if (st.table) for (const p of this.samples(at.x, at.x + SIDE, 9)) { const h = Math.min(0.5, p.y / 2); w.addBody(new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(V(0.55, h, 0.77)), position: V(p.x, p.y - h, p.z) })) }
    if (st.ground === 0) for (const p of this.samples(at.x - SIDE, at.x + SIDE)) {
      const b = new CANNON.Body({ type: CANNON.Body.STATIC, shape: new CANNON.Box(V(0.55, p.y / 2, 0.77)), position: V(p.x, p.y / 2, p.z) }); w.addBody(b); this.rails.push(b)
    }
    w.addBody(this.marble); lying.slice(0, this.others.length).forEach((m, i) => { const b = this.others[i]; b.position.set(m.pos.x, m.gone ? -50 : m.pos.y, m.pos.z); b.velocity.setZero(); w.addBody(b) })
    for (const t of st.toys) {
      if (!t.body) this.make(t, at)
      if (t.state === 'home') { t.body!.type = CANNON.Body.STATIC; t.body!.position.set(t.home.x + at.x, t.home.y + at.y, t.home.z + at.z); t.body!.quaternion.set(t.homeQ.x, t.homeQ.y, t.homeQ.z, t.homeQ.w); t.body!.updateMassProperties() }
      w.addBody(t.body!)
    }
  }
  forget(t: Toy) { if (t.body) this.world.removeBody(t.body); t.body = null }
  add(t: Toy) { if (this.st) { this.make(t, this.st.group.position); this.world.addBody(t.body!) } }
  /** Moves a standing toy's body after its place has changed. */
  settle(t: Toy) { const b = t.body, at = this.st?.group.position; if (b && at && t.state === 'home') b.position.set(t.home.x + at.x, t.home.y + at.y, t.home.z + at.z) }
  leave() { this.st = null }
  private make(t: Toy, at: THREE.Vector3) {
    const h = t.half, k = 0.95, b = new CANNON.Body({ mass: 1, material: SKIN, type: CANNON.Body.STATIC, linearDamping: 0.06, angularDamping: 0.22, allowSleep: true, sleepSpeedLimit: 0.22, sleepTimeLimit: 0.45 })
    const mid = new CANNON.Vec3(t.mid.x, t.mid.y, t.mid.z)
    if (t.boxes) for (const q of t.boxes) b.addShape(new CANNON.Box(new CANNON.Vec3(q[3], q[4], q[5])), new CANNON.Vec3(q[0], q[1], q[2]))
    else if (t.shape === 'ball') b.addShape(new CANNON.Sphere(Math.max(h.x, h.y) * k), mid)
    else if (t.shape === 'cylinder') b.addShape(new CANNON.Cylinder(Math.max(h.x, h.z) * k, Math.max(h.x, h.z) * k, h.y * 2 * k, 14), mid)
    else b.addShape(new CANNON.Box(new CANNON.Vec3(Math.max(0.05, h.x * k), Math.max(0.05, h.y * k), Math.max(0.05, h.z * k))), mid)
    const p = t.loose ? t.pos : t.home, q = t.loose ? t.turn : t.homeQ
    b.position.set(p.x + at.x, p.y + at.y, p.z + at.z); b.quaternion.set(q.x, q.y, q.z, q.w)
    b.addEventListener('collide', (e: { body: CANNON.Body; contact: CANNON.ContactEquation }) => {
      const hit = Math.abs(e.contact.getImpactVelocityAlongNormal()), light = Math.min(1, (e.body.mass / weight(t)) * 2.5)
      // the walls in front and behind cannot be seen, so nothing breaks on them. The first is the floor
      const unseen = this.walls.indexOf(e.body) > 0
      if (t.brittle && t.onBreak && !unseen && ((t.state === 'free' && hit > 7.5 && (e.body.type !== CANNON.Body.DYNAMIC || hit * light > 6)) || (t.state === 'home' && e.body.type === CANNON.Body.DYNAMIC && e.body.collisionResponse && hit * light > 6))) { const f = t.onBreak; t.onBreak = undefined; this.queue.push(f); return }
      if (t.domino && t.state === 'home' && e.body.type === CANNON.Body.DYNAMIC && e.body.collisionResponse && hit > (this.held ? 2 : 0.25)) {
        const dir = Math.sign(t.home.z + at.z - e.body.position.z) || 1; this.queue.push(() => { if (t.state === 'home') { this.release(t); this.tip(t, dir) } }); return
      }
      // a hard enough knock takes a standing toy with it
      if (t.state !== 'home' || t.fixed || e.body.type !== CANNON.Body.DYNAMIC || !e.body.collisionResponse) return
      if (hit * light > 3.6 + t.size * 3.2) { const v = e.body.velocity; this.queue.push(() => { this.release(t); t.body?.velocity.set(v.x * 0.35, v.y * 0.2 + 1, v.z * 0.35) }) }
    })
    t.body = b
  }
  private queue: (() => void)[] = []
  /** Frees a toy from its place, along with whatever stands on it. */
  release(t: Toy) {
    if (t.state !== 'home' || t.fixed || !t.body) return
    t.state = 'free'; t.pos.copy(t.obj.position); t.turn.copy(t.obj.quaternion)
    const b = t.body!, o = t.obj, at = this.st!.group.position
    b.type = CANNON.Body.DYNAMIC; b.mass = weight(t); b.updateMassProperties()
    b.position.set(o.position.x + at.x, o.position.y + at.y, o.position.z + at.z); b.velocity.setZero(); b.angularVelocity.setZero(); b.wakeUp()
    t.off.set(0, 0, 0); t.rot.set(0, 0, 0); t.vel.set(0, 0, 0); t.rvel.set(0, 0, 0)
    for (const q of this.st!.toys) if (q.on === t && q.state === 'home') this.release(q)
  }
  /** Sends a standing slab over, towards the viewer for `dir` 1. */
  tip(t: Toy, dir: number) { const b = t.body; if (!b || t.state !== 'free') return; const w = 1.7 * dir; b.angularVelocity.set(w, 0, 0); b.velocity.set(0, 0, w * t.half.y); b.wakeUp() }
  grab(t: Toy) { const fresh = t.state === 'home'; this.release(t); if (fresh) t.onGrab?.(); if (t.state === 'back') t.state = 'free'; if (t.state !== 'free') return false; t.state = 'held'; this.held = t; t.body!.wakeUp(); return true }
  /** Where the hand wants the held toy, in world space, and how strongly its own place pulls, 0 to 1. */
  drag(p: THREE.Vector3, pull: number) { this.target.copy(p); this.pull = pull }
  /** Front and back of the room a toy has, for its middle. */
  depth(t: Toy): [number, number] { const h = Math.min(t.half.z, 1); return [this.limits.z0 + h, this.limits.z1 - h] }
  /** Brings a toy back that has left the picture: to its own place, or in from above when it has none to go to. */
  fetch(t: Toy) {
    const b = t.body; if (!b || t.state !== 'free' || !this.st) return
    t.away = 0; b.wakeUp()
    if (this.canHome(t) && t.home.y > -50) { t.state = 'back'; return }
    const { x0, x1 } = this.limits; b.position.set((x0 + x1) / 2 + (Math.random() - 0.5) * 2, this.st.ground + 9, 1.2); b.velocity.setZero(); b.angularVelocity.setZero()
  }
  /** A toy only locks when what it stands on is in place. */
  canHome(t: Toy) { return !t.on || t.on.state === 'home' }
  drop(t: Toy, fling: THREE.Vector3) {
    this.held = null
    if (this.pull > 0.35 && this.canHome(t)) { t.state = 'back'; return }
    t.state = 'free'
    const b = t.body!, max = 20
    fling.clampLength(0, max); b.velocity.set(fling.x, fling.y, fling.z)
    b.angularVelocity.set(fling.y * -0.12 + (Math.random() - 0.5), fling.x * 0.1, fling.x * -0.22)
  }
  /** Returns true while anything is awake. */
  step(dt: number, marble: THREE.Vector3): boolean {
    const st = this.st
    if (!st) return false
    const at = st.group.position, live = st.toys.some((t) => t.loose && (t.state !== 'free' || t.body!.sleepState !== CANNON.Body.SLEEPING))
    const m = this.marble, roll = (b: CANNON.Body, x: number, y: number, z: number) => {
      b.velocity.set((x - b.position.x) / Math.max(dt, STEP), (y - b.position.y) / Math.max(dt, STEP), (z - b.position.z) / Math.max(dt, STEP))
      if (b.velocity.length() > 60) { b.position.set(x, y, z); b.velocity.setZero() }
    }
    roll(m, marble.x, marble.y, marble.z)
    this.lying.forEach((q, i) => { const b = this.others[i]; if (b) roll(b, q.pos.x, q.gone ? -50 : q.pos.y, q.pos.z) })
    if (!live) {
      // a rolling marble wakes what lies in its way
      const wakes = (b: CANNON.Body, p: THREE.Vector3) => {
        b.position.set(p.x, p.y, p.z)
        if (b.velocity.length() > 0.3) for (const t of st.toys) if (t.state === 'free' && tmp.set(t.body!.position.x, t.body!.position.y, t.body!.position.z).distanceTo(p) < t.size + 1) t.body!.wakeUp()
      }
      wakes(m, marble); this.lying.forEach((q, i) => { if (!q.gone && this.others[i]) wakes(this.others[i], q.pos) })
      return false
    }
    this.acc = Math.min(this.acc + dt, STEP * 5)
    while (this.acc >= STEP) {
      this.acc -= STEP
      for (const t of st.toys) {
        const b = t.body!
        if (t.state === 'held') {
          tmp.copy(this.target).lerp(tq2.copy(t.home).add(at), this.pull)
          const gain = 20 + this.pull * 14; b.velocity.set((tmp.x - b.position.x) * gain, (tmp.y - b.position.y) * gain, (tmp.z - b.position.z) * gain)
          const sp = b.velocity.length(); if (sp > 46) b.velocity.scale(46 / sp, b.velocity)
          this.turn(b, t.homeQ, 0.05 + this.pull * 0.2, this.pull < 0.1 ? b.velocity.x : 0)
          b.wakeUp()
        } else if (t.state === 'back') {
          tmp.copy(t.home).add(at); const dx = tmp.x - b.position.x, dy = tmp.y - b.position.y, dz = tmp.z - b.position.z
          b.velocity.set(dx * 24, dy * 24, dz * 24); const sp = b.velocity.length(); if (sp > 55) b.velocity.scale(55 / sp, b.velocity)
          this.turn(b, t.homeQ, 0.3, 0)
          if (dx * dx + dy * dy + dz * dz < 0.0016 && Math.abs(b.quaternion.x * t.homeQ.x + b.quaternion.y * t.homeQ.y + b.quaternion.z * t.homeQ.z + b.quaternion.w * t.homeQ.w) > 0.9995) {
            t.state = 'home'; t.click = 1; b.type = CANNON.Body.STATIC; b.velocity.setZero(); b.angularVelocity.setZero(); b.position.set(tmp.x, tmp.y, tmp.z); b.updateMassProperties()
          }
        }
        // toys being guided pass through the rest instead of shoving the scene around
        b.collisionResponse = !(t.state === 'back' || (t.state === 'held' && (this.pull > 0.15 || st.passes)))
      }
      this.world.step(STEP)
      this.unstick()
      for (const f of this.queue.splice(0)) f()
    }
    for (const t of st.toys) if (t.loose) {
      const b = t.body!
      if (t.state === 'free' && (b.position.y < (st.table ? 0 : st.ground) - 3 || Math.abs(b.position.x - at.x) > SIDE - 2)) this.fetch(t)
      t.pos.set(b.position.x - at.x, b.position.y - at.y, b.position.z - at.z); t.turn.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
    }
    return true
  }
  /** Something thrown so hard it ended up inside a standing toy frees that one too, so the two can part. */
  private unstick() {
    for (const c of this.world.contacts) {
      if (!c.enabled || !c.bi.collisionResponse || !c.bj.collisionResponse || c.bi.type === c.bj.type) continue
      const still = c.bi.type === CANNON.Body.STATIC ? c.bi : c.bj, t = this.st!.toys.find((q) => q.body === still)
      if (!t || t.state !== 'home' || t.fixed || weight(t) > (still === c.bi ? c.bj : c.bi).mass * 2.5) continue
      const n = c.ni, d = (c.bj.position.x + c.rj.x - c.bi.position.x - c.ri.x) * n.x + (c.bj.position.y + c.rj.y - c.bi.position.y - c.ri.y) * n.y + (c.bj.position.z + c.rj.z - c.bi.position.z - c.ri.z) * n.z
      if (d < -0.22) this.queue.push(() => this.release(t))
    }
  }
  private turn(b: CANNON.Body, to: THREE.Quaternion, k: number, swing: number) {
    tq.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w)
    tq3.copy(to).premultiply(tq4.setFromEuler(te.set(0, 0, THREE.MathUtils.clamp(-swing * 0.03, -0.6, 0.6))))
    tq.slerp(tq3, k); b.quaternion.set(tq.x, tq.y, tq.z, tq.w); b.angularVelocity.setZero()
  }
}
const tq2 = new THREE.Vector3(), tq3 = new THREE.Quaternion(), tq4 = new THREE.Quaternion()
