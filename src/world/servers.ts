/* One server for each plan after the first year: a small box, a tower with three drives, and a cabinet with gold edges. Models: models/care.py */
import * as THREE from 'three'
import { smooth, station } from './kit'
import { toyMaterial } from './look'
import { loadModel } from './models'
import { add, bundle } from './stations'
import type { Toy } from './toys'

interface Slide { o: THREE.Object3D; z: number; far: number; wait: number }
interface Server { toy: Toy; lamps: { glow: { value: number }; wait: number; beat: number }[]; slides: Slide[]; fans: { o: THREE.Object3D; speed: number }[]; run: number; power: number }

export const servers = (x: number) => station('care', x, async (st) => {
  const m = await loadModel('care'), all: Server[] = []
  const piece = (n: string, up = 0, mat?: THREE.Material) => { const o = m.parts.get(n)!.clone(); o.position.y += up; if (mat) o.material = mat; return o }
  const make = (at: number, z: number, order: number, fill: (s: Omit<Server, 'toy'>) => THREE.Object3D[]) => {
    const s = { lamps: [], slides: [], fans: [], run: 9, power: 0 } as Omit<Server, 'toy'>, parts = fill(s), g = bundle(parts, [at, 0, z])
    for (const q of s.slides) q.z = q.o.position.z
    // a tap wakes it: drives and blades slide out one after another and the fan speeds up
    const toy = add(st, g, { order, tap: (t) => { t.vel.y = 2.6; t.rvel.z += 0.5; (all.find((v) => v.toy === t)!).run = 0; st.group.userData.wake?.() } })
    all.push(Object.assign(s, { toy }))
  }
  const lamp = (s: Omit<Server, 'toy'>, wait: number, beat: number) => { const mat = toyMaterial({ ao: m.ao }); s.lamps.push({ glow: mat.userData.glow, wait, beat }); return mat }
  const drawer = (s: Omit<Server, 'toy'>, o: THREE.Object3D, far: number, wait: number) => { s.slides.push({ o, z: 0, far, wait }); return o }

  make(-3.6, 0.35, 0, (s) => [piece('mini'), piece('mini_led', 0, lamp(s, 0, 1.6))])
  make(-0.75, 0.15, 0.35, (s) => {
    const fan = piece('tower_fan'); s.fans.push({ o: fan, speed: 1.6 })
    return [piece('tower'), fan, ...[0, 1, 2].flatMap((i) => { const y = 0.92 + (1 - i) * 0.335, w = i * 0.12; return [drawer(s, piece('drive', y), 0.34, w), drawer(s, piece('drive_led', y, lamp(s, w, 2.3 + i * 0.9)), 0.34, w)] })]
  })
  make(2.6, 0, 0.7, (s) => {
    const fan = piece('rack_fan'); s.fans.push({ o: fan, speed: 2.6 })
    return [piece('rack'), fan, piece('rack_ring', 0, lamp(s, 0.45, 0.8)), piece('rack_top', 0, lamp(s, 0.6, 0.8)), ...[0, 1, 2, 3].flatMap((i) => { const y = 1.62 + (1.5 - i) * 0.58, w = (3 - i) * 0.1; return [drawer(s, piece('blade', y), 0.46, w), drawer(s, piece('blade_led', y, lamp(s, w, 1.7 + i * 0.5)), 0.46, w)] })]
  })
  st.update = ({ dt, t, near }) => {
    all.forEach((s, n) => {
      s.run = Math.min(9, s.run + dt)
      // they are switched on one after another, the best one last
      const to = smooth(st.made, 0.55 + n * 0.12, 0.75 + n * 0.12); s.power += (to - s.power) * (1 - Math.exp(-dt * 6))
      const hot = Math.max(s.toy.hot ? 0.5 : 0, 1 - smooth(s.run, 0.5, 2.4))
      s.lamps.forEach((l) => { const flash = s.run > l.wait && s.run < l.wait + 0.5 ? 1 - (s.run - l.wait) / 0.5 : 0; l.glow.value = s.power * (0.72 + 0.28 * Math.sin(t * l.beat * 2 + l.wait * 9) + flash * 1.1 + hot * 0.2) })
      for (const q of s.slides) { const p = s.run - q.wait; q.o.position.z = q.z + q.far * smooth(p, 0, 0.18) * (1 - smooth(p, 0.5, 0.78)) }
      for (const f of s.fans) f.o.rotation.z -= dt * s.power * f.speed * (1 + hot * 5)
    })
    return near
  }
})
