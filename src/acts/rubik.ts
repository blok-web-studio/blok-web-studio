/*
 * The cube of the brief. Its 27 pieces come together mixed up, and every answered question turns it a few moves closer.
 * Once the brief is sent the last moves run and it is solved.
 */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

type Turn = [axis: 0 | 1 | 2, layer: -1 | 0 | 1, way: 1 | -1]
/** How it was mixed. Undone from the end, two moves for each answer and the last four on sending. */
const MIX: Turn[] = [[0, 1, 1], [1, -1, 1], [2, 1, -1], [1, 1, 1], [0, -1, -1], [2, -1, 1], [0, 1, 1], [1, 1, -1], [2, 1, 1], [0, -1, 1], [1, -1, -1], [2, -1, -1]]
const FACES = ['#d61f30', '#ef9aa2', '#f4efe8', '#b7a68e', '#3b3b44', '#7d0f1c'], AXES = [new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1)]
/** Slow to leave, a small overshoot, then still. */
const snap = (t: number) => { const s = 1.25, u = t - 1; return t < 0.35 ? 2.2 * t * t : 1 + (s + 1) * u ** 3 * 1.02 + s * u * u * 1.02 }

const rubik: MakeAct = ({ env }) => {
  const group = new THREE.Group(), turn = new THREE.Group(); group.add(turn)
  const body = new RoundedBoxGeometry(0.97, 0.97, 0.97, 3, 0.11), tile = new RoundedBoxGeometry(0.8, 0.8, 0.06, 3, 0.03)
  const black = new THREE.MeshStandardMaterial({ color: '#141417', roughness: 0.32, envMap: env }), paints = FACES.map((c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env }))
  const pieces: { g: THREE.Group; at: THREE.Vector3; q: THREE.Quaternion; from: THREE.Vector3; seed: number }[] = []
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    if (!x && !y && !z) continue
    const g = new THREE.Group(), m = new THREE.Mesh(body, black); m.castShadow = m.receiveShadow = true; g.add(m)
    ;[x, y, z].forEach((v, a) => { if (!v) return; const t = new THREE.Mesh(tile, paints[a * 2 + (v > 0 ? 0 : 1)]); t.position.setComponent(a, v * 0.49); if (a === 0) t.rotation.y = Math.PI / 2; if (a === 1) t.rotation.x = Math.PI / 2; g.add(t) })
    const n = pieces.length, h = n * 2.399; pieces.push({ g, at: new THREE.Vector3(x, y, z), q: new THREE.Quaternion(), from: new THREE.Vector3(Math.cos(h) * (4 + (n % 3)), Math.sin(h * 1.7) * 4.5, Math.sin(h) * 4 + 3), seed: (n * 0.618) % 1 }); turn.add(g)
  }
  const spin = new THREE.Quaternion()
  const apply = ([a, l, w]: Turn) => { spin.setFromAxisAngle(AXES[a], (w * Math.PI) / 2); for (const p of pieces) if (Math.round(p.at.getComponent(a)) === l) { p.at.applyQuaternion(spin).round(); p.q.premultiply(spin) } }
  MIX.forEach(apply)
  let S = 1, H = 1, built = 0, left = MIX.length, want = MIX.length, k = 1, now: Turn | null = null, done = false, hop = 0, ry = 0.6, landed = 0
  return {
    group,
    size(w, h) { H = h; S = Math.min(w * 0.19, h * 0.2) },
    shadow: () => S * 4.2,
    tell(what, v) { if (what === 'step') { if (!done) want = MIX.length - (v as number) * 2 } if (what === 'finish') { done = !!v; want = v ? 0 : MIX.length; } },
    press() { ry += 0.9; feel.play('turn', 0.5) },
    step({ dt, time, look }) {
      built = Math.min(1, built + dt / 2.1)
      if (built >= 1 && !now && left !== want) {
        // forwards it undoes the mix, backwards it repeats it
        if (left > want) { const [a, l, w] = MIX[left - 1]; now = [a, l, -w as 1 | -1]; left-- } else { now = MIX[left]; left++ }
        k = 0; feel.play('turn', 0.8)
      }
      let ang = 0
      if (now) { k = Math.min(1, k + dt / (Math.abs(left - want) > 2 ? 0.3 : 0.46)); ang = snap(k) * now[2] * Math.PI / 2; if (k >= 1) { apply(now); now = null; if (done && !left) { hop = 1; feel.play('done', 1) } } }
      let there = 0
      for (const p of pieces) {
        const b = Math.min(1, Math.max(0, built * 1.7 - p.seed * 0.7)), e = 1 - (1 - b) ** 4; if (b > 0.62) there++
        p.g.quaternion.copy(p.q); p.g.position.copy(p.at)
        if (now && Math.round(p.at.getComponent(now[0])) === now[1]) { spin.setFromAxisAngle(AXES[now[0]], ang); p.g.position.applyQuaternion(spin); p.g.quaternion.premultiply(spin) }
        if (e < 1) { p.g.position.addScaledVector(p.from, 1 - e); p.g.rotateY((1 - e) * 5 * (p.seed - 0.4)); p.g.rotateX((1 - e) * 4 * p.seed) }
        p.g.scale.setScalar(Math.min(1, b * 3))
      }
      if (there > landed) { landed = there; if (there % 2) feel.play('block', 0.7) }
      hop = Math.max(0, hop - dt / 1.6); const j = hop > 0 ? Math.sin((1 - hop) * Math.PI) : 0; ry += dt * (0.16 + j * 5)
      turn.scale.setScalar(S * (1 + j * 0.08)); turn.position.y = Math.sin(time * 0.8) * S * 0.07 + j * H * 0.1; turn.rotation.set(0.5 - look.y * 0.35, ry + look.x * 0.7, 0)
      return true
    },
  }
}
export default rubik
