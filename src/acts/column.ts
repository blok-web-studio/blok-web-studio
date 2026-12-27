/*
 * The prices as one column of glass blocks. It stands as high as the price someone looks at, on a true scale,
 * with a colour for each kind of site. Under a finger it lies on its side instead and fills from the left.
 */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import { instanced } from '../blocks/instanced'
import type { MakeAct } from '../stage'
import { feel } from '../ui/feel'

const PLACE = /* glsl */ `
  attribute vec4 aAt; attribute vec3 aMore; attribute vec3 aTone; uniform float uLevel, uTop, uSpin, uStir, uTime, uRow, uHigh; uniform vec3 uHand;
  void place(out vec3 P, out vec3 N){
    float row = aAt.w, seed = aMore.x, loose = aMore.y, side = aMore.z, k = clamp((uLevel-row)*1.34-seed*.34,0.,1.); k = k*k*(3.-2.*k);
    vec3 p = aAt.xyz; float show = k, own = fract(seed*7.31), turn = 0.;
    // crumbs circle over the top, each on a way of its own. They hang behind when the column moves, and it throws them wider
    if (loose>.5) {
      float r = length(p.xz)*(1.+.3*sin(uTime*(.5+own)+seed*40.)+uStir*(.35+.9*own)), w = atan(p.z,p.x)+uSpin*(.3+1.1*own)*(seed<.22?-1.:1.);
      p.x = cos(w)*r; p.z = sin(w)*r; p.y = max(uLevel, mix(uLevel,uTop,.35+.65*own))*uRow + aAt.y + (.5+.5*sin(uTime*(.8+1.2*own)+seed*30.))*uRow*(.35+.8*own) + uStir*uRow*1.8*own;
      // now and then one hops, and the lightest ones drift up and are gone
      p.y += pow(max(0.,sin(uTime*(.55+.5*own)+seed*60.)),18.)*uRow*2.4*step(seed,.7); show = 1.;
      if (seed>.7) { float life = fract(uTime*(.09+.07*own)+seed*9.); p.y += life*uRow*6.5; p.xz *= 1.+life*.5; show = .45*smoothstep(0.,.15,life)*smoothstep(1.,.55,life); }
      turn = uTime*(.5+1.7*own)*(own>.5?1.:-1.)+uSpin*own;
    }
    else { p.y += (1.-k)*(uHigh*.28+seed*90.); p.xz *= 1.+(1.-k)*(.5+seed); }
    vec2 d = p.xy-uHand.xy; float near = exp(-dot(d,d)/(uHand.z*uHand.z+1.))*step(1.,uHand.z); p.xz += normalize(aAt.xz+.01)*near*side*(.5+seed*1.3);
    float a = loose*(turn+seed*6.) + (1.-loose)*(1.-show)*(seed-.5)*5. + near*(seed-.5)*1.6, c = cos(a), s = sin(a); vec3 z = vec3(side)*(loose>.5?1.:.975)*smoothstep(0.,.45,show); float e = z.x*.15;
    vec3 q = corner*(z*.5-e)+position*e, n = normal; q.xz = mat2(c,-s,s,c)*q.xz; n.xz = mat2(c,-s,s,c)*n.xz; q.yz = mat2(c,-s,s,c)*q.yz*loose + q.yz*(1.-loose); P = p+q; N = n;
    vTint = aTone*(.85+.4*seed); vLow = clamp(corner.y*.5+.5,0.,1.);
  }`
const TONES: [number, number, number][] = [[0.67, 0.0135, 0.03], [0.012, 0.012, 0.015], [0.72, 0.65, 0.57], [0.67, 0.0135, 0.03]], WIDE = 5

const column: MakeAct = ({ el, env }) => {
  const flat = matchMedia('(hover: none)').matches, group = new THREE.Group(), turn = new THREE.Group(), lay = new THREE.Group(), values = (el.dataset.values ?? '400,1000,1800,3000').split(',').map(Number), most = Math.max(...values)
  const u = { uLevel: { value: 0 }, uTop: { value: 0 }, uSpin: { value: 0 }, uStir: { value: 0 }, uTime: { value: 0 }, uRow: { value: 20 }, uHigh: { value: 500 }, uHand: { value: new THREE.Vector3() } }, set = instanced(env, u, PLACE, 0.1, { glass: true }); lay.rotation.z = flat ? -Math.PI / 2 : 0; lay.add(set.mesh); turn.add(lay); group.add(turn)
  const rows = [...document.querySelectorAll<HTMLElement>('[data-level]')], touch = matchMedia('(hover: none)').matches
  // as many blocks along it as the room is long
  let ROWS = 27, price = most, W = 1, H = 1, on = -1, goal = 0, speed = 0, wait = 0.5, steps = 0, last = 0
  const pick = (i: number) => { if (i === on) return; on = i; price = values[i] ?? most; goal = (price / most) * ROWS; rows.forEach((r, k) => r.classList.toggle('on', k === i)) }
  rows.forEach((r, i) => { r.addEventListener('pointerenter', () => { steps = 99; pick(i) }); r.addEventListener('focusin', () => { steps = 99; pick(i) }) })
  return {
    group,
    size(w, h) {
      W = w; H = h
      // lying down it gets as many blocks along it as the room is long, standing it has its own 27
      const s = flat ? Math.min((w * 0.83) / 27, h / (WIDE * 1.7)) : Math.min((h * 0.8) / 27, w / (WIDE * 2.1)), was = ROWS
      ROWS = flat ? Math.min(110, Math.max(27, Math.floor((w * 0.83) / s))) : 27; goal = on < 0 ? 0 : (price / most) * ROWS; u.uLevel.value *= ROWS / was; u.uTop.value *= ROWS / was
      const foot = flat ? -w * 0.45 : -h * 0.46, r = dice(4), at: number[] = [], more: number[] = [], tone: number[] = []
      const band = (row: number) => { const v = ((row + 0.5) / ROWS) * most; return TONES[Math.max(0, values.findIndex((x) => v < x)) % TONES.length] }
      // from the back to the front, because one sees through them
      for (let z = 0; z < WIDE; z++) for (let y = 0; y < ROWS; y++) for (let x = 0; x < WIDE; x++) {
        if (x && z && x < WIDE - 1 && z < WIDE - 1 && y % 3) continue
        at.push((x - (WIDE - 1) / 2) * s, (y + 0.5) * s, (z - (WIDE - 1) / 2) * s, y); more.push(r(), 0, s); tone.push(...(r() < 0.025 ? [0.86, 0.81, 0.75] : band(y)))
      }
      for (let i = 0; i < 54; i++) { const e = r(); at.push((r() - 0.5) * WIDE * s * (1.15 + e * 0.5), (0.5 + e * e * 4.2) * s, (r() - 0.5) * WIDE * s, -1); more.push(r(), 1, s * (0.42 - e * 0.26)); tone.push(...TONES[i % 4]) }
      set.fill({ aAt: [at, 4], aMore: [more, 3], aTone: [tone, 3] }); u.uRow.value = s; u.uHigh.value = flat ? w : h; lay.position.set(flat ? foot : 0, flat ? 0 : foot, 0)
    },
    shadow: () => Math.max(W, H) * 0.6,
    // a push from above: it gives a little and springs back
    press(x) { speed = Math.max(-ROWS * 1.7, speed - ROWS * 1.26); feel.play('bounce', 1, x / W + 0.2, { big: u.uLevel.value / ROWS }) },
    step({ dt, time, at, look }) {
      // it shows the prices one after another once, and then waits for a pointer. On a phone it follows the row in the middle of the screen
      if (steps < values.length) { wait -= dt; if (wait <= 0) { pick(steps++); wait = 0.62 } }
      else if (touch) { let best = 0, d = 1e9; rows.forEach((r, i) => { const b = r.getBoundingClientRect(), q = Math.abs(b.top + b.height / 2 - innerHeight * 0.62); if (q < d) { d = q; best = i } }); pick(best) }
      const h = Math.min(dt, 0.034) / 2; for (let i = 0; i < 2; i++) { speed += ((goal - u.uLevel.value) * 24 - speed * 8.6) * h; u.uLevel.value += speed * h }
      u.uStir.value += (Math.min(1, Math.abs(speed) / ROWS) - u.uStir.value) * (1 - Math.exp(-dt * (Math.abs(speed) > ROWS / 4.5 ? 7 : 1.6))); u.uTop.value += (u.uLevel.value - u.uTop.value) * (1 - Math.exp(-dt * 2.6)); u.uSpin.value += dt * (0.55 + u.uStir.value * 3.2)
      const now = Math.floor((u.uLevel.value / ROWS) * 13.5); if (now !== last) { feel.play('stack', 1, 0.4, { big: u.uLevel.value / ROWS, way: now > last ? 1 : -1 }); last = now }
      u.uTime.value = time; const inside = at && Math.abs(at.x) < W / 2 && Math.abs(at.y) < H / 2; if (at) { u.uHand.value.x = flat ? -at.y : at.x; u.uHand.value.y = flat ? at.x - lay.position.x : at.y - lay.position.y } u.uHand.value.z += ((inside ? H * (flat ? 0.3 : 0.1) : 0) - u.uHand.value.z) * (1 - Math.exp(-dt * 5))
      if (flat) turn.rotation.set(0.52 - look.y * 0.06, -0.14 + look.x * 0.08 + Math.sin(time * 0.25) * 0.03, 0)
      else turn.rotation.set(0.16 - look.y * 0.05, 0.62 + look.x * 0.22 + Math.sin(time * 0.25) * 0.08, 0)
      return true
    },
  }
}
export default column
