/* The red full stop of the wordmark, in four pieces. Every answered question brings one home, and sending the brief closes it. */
import * as THREE from 'three'
import type { MakeAct } from '../stage'

const dot: MakeAct = ({ env }) => {
  const group = new THREE.Group(), turn = new THREE.Group(); group.add(turn)
  const skin = new THREE.MeshPhysicalMaterial({ color: '#d61f30', roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, envMap: env }), flesh = new THREE.MeshStandardMaterial({ color: '#efe6da', roughness: 0.42, envMap: env, side: THREE.DoubleSide }), pip = new THREE.MeshStandardMaterial({ color: '#17171a', roughness: 0.2, envMap: env })
  // four quarters like those of an orange, cut and rounded a little so that the light catches their edges
  const shell = new THREE.SphereGeometry(1, 64, 64, 0.022, Math.PI / 2 - 0.044), half = new THREE.CircleGeometry(0.992, 64, -Math.PI / 2, Math.PI), seed = new THREE.SphereGeometry(0.2, 40, 40)
  const parts = [0, 1, 2, 3].map((i) => {
    const g = new THREE.Group(), s = new THREE.Mesh(shell, skin), a = new THREE.Mesh(half, flesh), b = new THREE.Mesh(half, flesh); a.rotation.y = -Math.PI + 0.022; b.rotation.y = -Math.PI / 2 - 0.022 - Math.PI
    for (const m of [s, a, b]) { m.castShadow = m.receiveShadow = true; g.add(m) }
    g.rotation.y = (i * Math.PI) / 2; const mid = i * (Math.PI / 2) + Math.PI / 4, hold = new THREE.Group(); hold.add(g); turn.add(hold)
    return { hold, out: new THREE.Vector3(-Math.cos(mid), [0.34, -0.3, 0.22, -0.42][i], Math.sin(mid)), k: 1, v: 0 }
  })
  const core = new THREE.Mesh(seed, pip); turn.add(core)
  let S = 1, H = 1, home = 0, whole = false, spin = 0, inn = 0, hop = 0, fast = 0
  return {
    group,
    size(w, h) { H = h; S = Math.min(w * 0.31, h * 0.31) },
    shadow: () => S * 2.6,
    tell(what, v) { if (what === 'step') { if ((v as number) > home) fast = 1; home = v as number } if (what === 'finish') { if (v && !whole) hop = 1; whole = !!v } },
    press() { fast = 1.4 },
    step({ dt, time, look }) {
      inn = Math.min(1, inn + dt / 1.6); const grown = 1 - (1 - inn) ** 4; hop = Math.max(0, hop - dt / 1.5); fast *= Math.exp(-dt * 1.7); spin += dt * (0.16 + fast * 1.3)
      parts.forEach((p, i) => {
        const goal = whole || i < home ? 0 : 1; p.v += ((goal - p.k) * 120 - p.v * 13) * dt; p.k += p.v * dt
        p.hold.position.copy(p.out).multiplyScalar(Math.max(0, p.k) * (0.42 + 0.05 * Math.sin(time * 0.9 + i * 1.7))); p.hold.rotation.set(p.k * 0.32 * Math.sin(time * 0.5 + i), 0, p.k * 0.26 * Math.cos(time * 0.43 + i * 2))
      })
      core.scale.setScalar(1 + 0.06 * Math.sin(time * 1.4)); const j = Math.sin((1 - hop) * Math.PI) * (hop > 0 ? 1 : 0)
      turn.scale.set(S * grown * (1 - j * 0.06), S * grown * (1 + j * 0.1), S * grown); turn.position.y = Math.sin(time * 0.8) * S * 0.035 + j * H * 0.16
      turn.rotation.set(0.42 - look.y * 0.3, spin + look.x * 0.7, 0.16)
      return true
    },
  }
}
export default dot
