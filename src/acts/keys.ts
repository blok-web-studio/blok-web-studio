/* A small row of glass keys that stands among the words of the large sentence. They ripple by themselves, and go down under the pointer like those of a keyboard. */
import * as THREE from 'three'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const NX = 6, NY = 2, N = NX * NY
const PLACE = /* glsl */ `
  attribute vec3 aAt; uniform float uDown[${N}], uSize;
  void place(out vec3 P, out vec3 N){ int i = int(aAt.z); float d = uDown[i], h = uSize*(.95-.72*max(d,-.4)), e = uSize*.13; vec3 z = vec3(uSize*.93,uSize*.93,h); P = corner*(z*.5-e)+position*e + vec3(aAt.xy*uSize, h*.5); N = normal;
    vTint = i==2||i==7||i==11 ? vec3(.67,.0135,.03) : vec3(.0095,.0095,.0115); vLow = .5+.5*corner.z; }`
const keys: MakeAct = ({ env }) => {
  const group = new THREE.Group(), turn = new THREE.Group(), down = new Float32Array(N), speed = new Float32Array(N), u = { uDown: { value: down }, uSize: { value: 10 } }
  const set = instanced(env, u, PLACE, 0.09, { glass: true, round: 3 }), at: number[] = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) at.push(i - (NX - 1) / 2, (NY - 1) / 2 - j, j * NX + i)
  set.fill({ aAt: [at, 3] }); set.mesh.castShadow = set.mesh.receiveShadow = false; turn.add(set.mesh); group.add(turn); turn.rotation.set(-0.72, 0, 0)
  let W = 1, held = -1, hit = 0
  return {
    group,
    size(w, h) { W = w; u.uSize.value = Math.max(0.01, Math.min(w / (NX + 0.35), h * 0.4)) },
    press() { hit = 1; feel.play('drop', 0.9, 0.2) },
    step({ dt, time, at: hand, look }) {
      const s = u.uSize.value, on = hand && Math.abs(hand.x) < W / 2 && Math.abs(hand.y) < s * 1.3, i = on ? Math.min(NX - 1, Math.max(0, Math.floor(hand.x / s + NX / 2))) + (hand.y < 0 ? NX : 0) : -1
      if (i !== held) { if (i >= 0) feel.play('block', 0.9, 0.2); held = i }
      hit = Math.max(0, hit - dt * 1.6); turn.rotation.y = look.x * 0.16; turn.rotation.x = -0.72 + look.y * 0.1
      const h = Math.min(dt, 0.034) / 2
      for (let k = 0; k < N; k++) { const wave = Math.max(0, Math.sin(time * 1.9 - (k % NX) * 0.75 - Math.floor(k / NX) * 0.4)) ** 6 * 0.34, goal = k === held ? 1 : hit * (0.5 + 0.5 * Math.sin(k * 2.1 + hit * 9)) + (held < 0 ? wave : 0); for (let q = 0; q < 2; q++) { speed[k] += ((goal - down[k]) * 420 - speed[k] * 19) * h; down[k] += speed[k] * h } }
      return true
    },
  }
}
export default keys
