/*
 * The cube of the brief. The first two answers bring its pieces in from the side until it stands there mixed up, the last two solve it.
 * A click makes a move of its own, which is taken back after a while.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

type Turn = [axis: 0 | 1 | 2, layer: -1 | 0 | 1, way: 1 | -1]
/** How it was mixed. The third answer undoes one half from the end, the fourth the other. */
const MIX: Turn[] = [[0, 1, 1], [1, -1, 1], [2, 1, -1], [1, 1, 1], [0, -1, -1], [2, -1, 1], [0, 1, 1], [1, 1, -1], [2, 1, 1], [0, -1, 1], [1, -1, -1], [2, -1, -1]]
const FACES = ['#d61f30', '#ef9aa2', '#f4efe8', '#b7a68e', '#3b3b44', '#7d0f1c'], AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]
/** Slow to leave, a small overshoot, then still. */
const snap = (t: number) => { const s = 1.25, u = t - 1; return t < 0.35 ? 2.2 * t * t : 1 + (s + 1) * u ** 3 * 1.02 + s * u * u * 1.02 }

/** How many of the 26 pieces are there, and how many moves are still in it, after each answer. */
const THERE = [5, 15, 26, 26, 26], MIXED = [12, 12, 12, 6, 0]
const glide = (t: number) => t * t * t * (t * (t * 6 - 15) + 10)

const rubik: MakeAct = ({ env }) => {
  const group = new THREE.Group(), turn = new THREE.Group(); group.add(turn)
  const body = new RoundedBoxGeometry(0.97, 0.97, 0.97, 3, 0.11), tile = new RoundedBoxGeometry(0.8, 0.8, 0.06, 3, 0.03)
  const black = new THREE.MeshStandardMaterial({ color: '#141417', roughness: 0.32, envMap: env }), paints = FACES.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env }))
  interface Piece { g: THREE.Group; at: THREE.Vector3; q: THREE.Quaternion; seed: number; n: number; k: number; wait: number; in: boolean }
  const pieces: Piece[] = []
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue
    const g = new THREE.Group(), m = new THREE.Mesh(body, black); m.castShadow = m.receiveShadow = true; g.add(m)
    ;[x, y, z].forEach((v, a) => { if (!v) return; const t = new THREE.Mesh(tile, paints[a * 2 + (v > 0 ? 0 : 1)]); t.position.setComponent(a, v * 0.49); if (a === 0) t.rotation.y = Math.PI / 2; if (a === 1) t.rotation.x = Math.PI / 2; g.add(t) })
    pieces.push({ g, at: new THREE.Vector3(x, y, z), q: new THREE.Quaternion(), seed: ((pieces.length + 1) * 0.618) % 1, n: 0, k: 0, wait: 0, in: false }); turn.add(g)
  }
  const spin = new THREE.Quaternion(), away = new THREE.Vector3(), mid = new THREE.Vector3(), undo = new THREE.Quaternion()
  const apply = ([a, l, w]: Turn) => { spin.setFromAxisAngle(AXES[a], (w * Math.PI) / 2); for (const p of pieces) if (Math.round(p.at.getComponent(a)) === l) { p.at.applyQuaternion(spin).round(); p.q.premultiply(spin) } }
  const made: Turn[] = []; for (const t of MIX) { apply(t); made.push(t) }
  // it is built from the bottom up and from the inside out, as anyone would
  ;[...pieces].sort((a, b) => a.at.y - b.at.y + (a.at.lengthSq() - b.at.lengthSq()) * 0.25 + (a.seed - b.seed) * 0.5).forEach((p, i) => { p.n = i })
  let S = 1, W = 1, H = 1, answers = 0, now: Turn | null = null, taking = false, k = 1, own = 0, done = false, hop = 0, ry = 0.6, kick = 0, nudge = 0
  /** Lets pieces in or sends them back, one shortly after the other. */
  const call = () => { const want = done ? 26 : THERE[answers]; let i = 0; for (const p of [...pieces].sort((a, b) => a.n - b.n)) { const go = p.n < want; if (go !== p.in) { p.in = go; p.wait = i++ * 0.075 } } }
  call()
  return {
    group,
    size(w, h) { W = w; H = h; S = Math.min(w * 0.19, h * 0.2) },
    shadow: () => S * 4.2,
    tell(what, v) { if (what === 'step') { answers = Math.min(4, v as number); call() } if (what === 'finish') { if (v && !done) hop = 1; done = !!v; call() } },
    press(x, y) {
      kick = 1; if (now || pieces.some((p) => p.k < 1)) { nudge = 1; feel.play('block', 0.8, 0.4); return }
      // the row or the column that was touched turns
      const row = Math.max(-1, Math.min(1, Math.round(y / (S * 1.05)))) as -1 | 0 | 1, col = Math.max(-1, Math.min(1, Math.round(x / (S * 1.05)))) as -1 | 0 | 1, flat = Math.abs(x) > Math.abs(y)
      now = flat ? [1, row, x > 0 ? 1 : -1] : [col && Math.random() < 0.5 ? 0 : 2, col, y > 0 ? -1 : 1]; made.push(now); taking = false; k = 0; own = 2.6; feel.play('turn', 1)
    },
    step({ dt, time, look }) {
      const built = pieces.every((p) => p.k >= 1), want = done ? 0 : MIXED[answers]; own = Math.max(0, own - dt)
      if (built && !now && !own) {
        // forwards the mix is undone from its end, backwards it is made again
        if (made.length > want) { const [a, l, w] = made.pop()!; now = [a, l, -w as 1 | -1]; taking = true; k = 0; feel.play('turn', 0.75) }
        else if (made.length < want) { now = MIX[made.length]; made.push(now); taking = false; k = 0; feel.play('turn', 0.6) }
      }
      let ang = 0
      if (now) { k = Math.min(1, k + dt / (taking && made.length - want > 1 ? 0.36 : 0.52)); ang = (snap(k) * now[2] * Math.PI) / 2; if (k >= 1) { apply(now); now = null; if (taking && !made.length && answers === 4) { hop = 1; feel.play('done', 1) } } }
      kick *= Math.exp(-dt * 3); nudge *= Math.exp(-dt * 5); hop = Math.max(0, hop - dt / 1.6); const j = hop > 0 ? Math.sin((1 - hop) * Math.PI) : 0; ry += dt * (0.16 + j * 5 + kick * 0.7)
      turn.scale.setScalar(S * (1 + j * 0.08 - nudge * 0.05)); turn.position.y = Math.sin(time * 0.8) * S * 0.07 + j * H * 0.1; turn.rotation.set(0.5 - look.y * 0.35, ry + look.x * 0.7, 0)
      undo.setFromEuler(turn.rotation).invert()
      for (const p of pieces) {
        if (p.wait > 0) p.wait -= dt; else { const was = p.k; p.k = Math.min(1, Math.max(0, p.k + (p.in ? dt / 1.35 : -dt / 0.8))); if (was < 0.86 && p.k >= 0.86) feel.play('block', 0.75, 0.4) }
        p.g.visible = p.k > 0; if (!p.g.visible) continue
        p.g.quaternion.copy(p.q); p.g.position.copy(p.at)
        if (now && Math.round(p.at.getComponent(now[0])) === now[1]) { spin.setFromAxisAngle(AXES[now[0]], ang); p.g.position.applyQuaternion(spin); p.g.quaternion.premultiply(spin) }
        if (p.k < 1) {
          // in from the right edge of the screen on a wide bend, turning slower and slower, whichever way the cube faces just then
          const e = glide(p.k), f = 1 - e; away.set((W * 0.62) / S + 1.5 + p.seed * 2, (p.seed - 0.5) * 7, 1.5 - p.seed * 4).applyQuaternion(undo); mid.set(3.4 + p.seed, 2.6 - p.seed * 4.6, 3.2).applyQuaternion(undo)
          p.g.position.multiplyScalar(e * e).addScaledVector(mid, 2 * e * f).addScaledVector(away, f * f); p.g.rotateY(f * f * (4 + 3 * p.seed)); p.g.rotateX(f * f * 5 * (p.seed - 0.3)); p.g.scale.setScalar(Math.min(1, 0.35 + p.k * 1.2))
        } else p.g.scale.setScalar(1)
      }
      return true
    },
  }
}
export default rubik
