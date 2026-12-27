/*
 * The cube of the brief: 27 blocks of coloured glass, the same as in the opening of the home page, only much larger. Nothing is there at first: the first answer
 * brings in half of them from the side, the second the rest, their colours all mixed up. The third puts a part in order and the fourth all of it,
 * and then the colours stand in stripes from corner to corner. A click makes a move of its own, which is taken back after a while.
 */
import * as THREE from 'three'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

type Turn = [axis: 0 | 1 | 2, layer: -1 | 0 | 1, way: 1 | -1]
/** How it was mixed. The third answer undoes one half from the end, the fourth the other. */
const MIX: Turn[] = [[0, 1, 1], [1, -1, 1], [2, 1, -1], [1, 1, 1], [0, -1, -1], [2, -1, 1], [0, 1, 1], [1, 1, -1], [2, 1, 1], [0, -1, 1], [1, -1, -1], [2, -1, -1]]
/** Black, red and ivory, as every block of the site. Solved, they stand in diagonal stripes. */
const INKS: [number, number, number][] = [[0.0095, 0.0095, 0.0115], [0.67, 0.0135, 0.03], [0.88, 0.83, 0.77]], AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]
/** Slow to leave, a small overshoot, then still. */
const snap = (t: number) => { const s = 1.25, u = t - 1; return t < 0.35 ? 2.2 * t * t : 1 + (s + 1) * u ** 3 * 1.02 + s * u * u * 1.02 }

/** How many of the 27 pieces are there, and how many moves are still in it, after each answer. */
const THERE = [0, 13, 27, 27, 27], MIXED = [12, 12, 12, 6, 0]
const PLACE = /* glsl */ `
  attribute float aId; uniform vec4 uPos[27], uQuat[27], uSide[27];
  vec3 spin(vec4 q, vec3 v){ return v + 2.*cross(q.xyz, cross(q.xyz,v)+q.w*v); }
  void place(out vec3 P, out vec3 N){ int i = int(aId); float s = uPos[i].w, e = .12; vec3 q = (corner*(.47-e)+position*e)*s; P = spin(uQuat[i],q)+uPos[i].xyz; N = spin(uQuat[i],normal); vTint = uSide[i].xyz; vLow = .5+.5*corner.y; }`
const glide = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

const rubik: MakeAct = ({ env }) => {
  const group = new THREE.Group(), turn = new THREE.Group(); group.add(turn)
  const u = { uPos: { value: Array.from({ length: 27 }, () => new THREE.Vector4()) }, uQuat: { value: Array.from({ length: 27 }, () => new THREE.Vector4()) }, uSide: { value: Array.from({ length: 27 }, () => new THREE.Vector4()) } }
  const set = instanced(env, u, PLACE, 0.09, { glass: true, round: 4 }); set.fill({ aId: [Array.from({ length: 27 }, (_, i) => i), 1] }); set.mesh.castShadow = set.mesh.receiveShadow = false; turn.add(set.mesh)
  interface Piece { g: THREE.Object3D; side: THREE.Vector3; z: number; at: THREE.Vector3; q: THREE.Quaternion; seed: number; n: number; k: number; wait: number; in: boolean }
  const pieces: Piece[] = [], world = new THREE.Vector3()
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    pieces.push({ g: new THREE.Object3D(), side: new THREE.Vector3(...INKS[(x + y + z + 3) % 3]), z: 0, at: new THREE.Vector3(x, y, z), q: new THREE.Quaternion(), seed: ((pieces.length + 1) * 0.618) % 1, n: 0, k: 0, wait: 0, in: false })
  }
  const spin = new THREE.Quaternion(), away = new THREE.Vector3(), mid = new THREE.Vector3(), undo = new THREE.Quaternion()
  const apply = ([a, l, w]: Turn) => { spin.setFromAxisAngle(AXES[a], (w * Math.PI) / 2); for (const p of pieces) if (Math.round(p.at.getComponent(a)) === l) { p.at.applyQuaternion(spin).round(); p.q.premultiply(spin) } }
  const made: Turn[] = []; for (const t of MIX) { apply(t); made.push(t) }
  // it is built from the bottom up and from the inside out, as anyone would
  ;[...pieces].sort((a, b) => a.at.y - b.at.y + (a.at.lengthSq() - b.at.lengthSq()) * 0.25 + (a.seed - b.seed) * 0.5).forEach((p, i) => { p.n = i })
  const order = [...pieces]
  let S = 1, W = 1, H = 1, answers = 0, now: Turn | null = null, taking = false, k = 1, own = 0, done = false, hop = 0, ry = 0.6, kick = 0, nudge = 0, poke = 0, calm = 0
  /** Lets pieces in or sends them back, one shortly after the other. */
  const call = () => { const want = done ? 27 : THERE[answers]; let i = 0; for (const p of [...pieces].sort((a, b) => a.n - b.n)) { const go = p.n < want; if (go !== p.in) { p.in = go; p.wait = i++ * 0.075 } } }
  call()
  return {
    group,
    size(w, h) { W = w; H = h; S = Math.min(w * 0.2, h * 0.205) },
    tell(what, v) { if (what === 'step') { answers = Math.min(4, v as number); call() } if (what === 'finish') { if (v && !done) hop = 1; done = !!v; call() } },
    press(x, y) {
      kick = 1; if (now || pieces.some((p) => p.k < 1)) { poke = 1; feel.play('stuck', 1, 0.4); return }
      // the row or the column that was touched turns
      const row = Math.max(-1, Math.min(1, Math.round(y / (S * 1.05)))) as -1 | 0 | 1, col = Math.max(-1, Math.min(1, Math.round(x / (S * 1.05)))) as -1 | 0 | 1, flat = Math.abs(x) > Math.abs(y)
      now = flat ? [1, row, x > 0 ? 1 : -1] : [col && Math.random() < 0.5 ? 0 : 2, col, y > 0 ? -1 : 1]; made.push(now); taking = false; k = 0; own = 2.6; feel.play('face', 1, 0.35, { n: now[0], y: now[1], way: now[2] })
    },
    step({ dt, time, look }) {
      const built = pieces.every((p) => p.k >= 1), want = done ? 0 : MIXED[answers]; own = Math.max(0, own - dt)
      if (built && !now && !own) {
        // forwards the mix is undone from its end, backwards it is made again
        if (made.length > want) { const [a, l, w] = made.pop()!; now = [a, l, -w as 1 | -1]; taking = true; k = 0; feel.play('face', 0.8, 0.35, { n: a, y: l, way: -w }) }
        else if (made.length < want) { now = MIX[made.length]; made.push(now); taking = false; k = 0; feel.play('face', 0.65, 0.35, { n: now[0], y: now[1], way: now[2] }) }
      }
      calm += (Number(!made.length && !now && built) - calm) * (1 - Math.exp(-dt * 1.6))
      let ang = 0
      if (now) { k = Math.min(1, k + dt / (taking && made.length - want > 1 ? 0.36 : 0.52)); ang = (snap(k) * now[2] * Math.PI) / 2; if (k >= 1) { apply(now); now = null; if (taking && !made.length && answers === 4) { hop = 1; feel.play('solved') } } }
      kick *= Math.exp(-dt * 3); poke *= Math.exp(-dt * 9); nudge += (poke * 1.9 - nudge) * (1 - Math.exp(-dt * 14)); hop = Math.max(0, hop - dt / 1.6); const j = hop > 0 ? Math.sin((1 - hop) * Math.PI) : 0; ry += dt * (0.16 + j * 5 + kick * 0.7)
      turn.scale.setScalar(S * (1 + j * 0.08 - nudge * 0.05)); turn.position.y = Math.sin(time * 0.8) * S * 0.07 + j * H * 0.1; turn.rotation.set(0.5 - look.y * 0.35, ry + look.x * 0.7, 0)
      undo.setFromEuler(turn.rotation).invert()
      for (const p of pieces) {
        if (p.wait > 0) p.wait -= dt; else { const was = p.k; p.k = Math.min(1, Math.max(0, p.k + (p.in ? dt / 1.35 : -dt / 0.8))); if (was < 0.86 && p.k >= 0.86) feel.play('piece', 1, 0.35 + p.at.x * 0.12, { n: p.at.y + 1, of: Math.abs(p.at.z) }) }
                p.g.quaternion.copy(p.q); p.g.position.copy(p.at)
        if (now && Math.round(p.at.getComponent(now[0])) === now[1]) { spin.setFromAxisAngle(AXES[now[0]], ang); p.g.position.applyQuaternion(spin); p.g.quaternion.premultiply(spin) }
        if (p.k < 1) {
          // in from the right edge of the screen on a wide bend, turning slower and slower, whichever way the cube faces just then
          const e = glide(p.k), f = 1 - e; away.set((W * 0.62) / S + 1.5 + p.seed * 2, (p.seed - 0.5) * 7, 1.5 - p.seed * 4).applyQuaternion(undo); mid.set(3.4 + p.seed, 2.6 - p.seed * 4.6, 3.2).applyQuaternion(undo)
          p.g.position.multiplyScalar(e * e).addScaledVector(mid, 2 * e * f).addScaledVector(away, f * f); p.g.rotateY(f * f * (4 + 3 * p.seed)); p.g.rotateX(f * f * 5 * (p.seed - 0.3)); p.g.scale.setScalar(Math.min(1, 0.35 + p.k * 1.2))
        } else { const c = p.at.x + p.at.y + p.at.z; p.g.scale.setScalar(1 - calm * 0.17 * Math.max(0, Math.sin(time * 1.7 - c * 0.55)) ** 3) }
        p.z = world.copy(p.g.position).applyEuler(turn.rotation).z
      }
      // glass is drawn from the back to the front
      order.sort((a, b) => a.z - b.z).forEach((p, i) => { const s = p.k > 0 ? p.g.scale.x : 0; u.uPos.value[i].set(p.g.position.x, p.g.position.y, p.g.position.z, s); u.uQuat.value[i].set(p.g.quaternion.x, p.g.quaternion.y, p.g.quaternion.z, p.g.quaternion.w); u.uSide.value[i].set(p.side.x, p.side.y, p.side.z, 0) })
      group.visible = pieces.some((p) => p.k > 0)
      return true
    },
  }
}
export default rubik
