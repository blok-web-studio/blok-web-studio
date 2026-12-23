/* The question box: a toy with a picture of its own beside the questions. Opening a question lets something out that belongs to the answer. */
import * as THREE from 'three'
import { clamp01, lerp, smooth } from './kit'
import { studio } from './look'
import { loadModel } from './models'

const FOV = 26, TOP = 2.2, HINGE = -1.35, FLOOR = 0.27, SPRING = 1.62
export interface AnswerBox { show: (toy: string | null) => void }

export async function answerBox(host: HTMLElement, tapped: () => void): Promise<AnswerBox> {
  const model = await loadModel('faq')
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap
  r.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75))
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 1, 80)
  scene.environment = studio(r); scene.environmentIntensity = 0.72
  const sun = new THREE.DirectionalLight('#fff4e4', 2.3); sun.position.set(-5, 11, 8); sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.normalBias = 0.04; sun.shadow.bias = -0.0004
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -5, near: 1, far: 30 })
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.24 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true
  scene.add(sun, floor, new THREE.HemisphereLight('#ffffff', '#f2ede7', 0.4))

  const part = (n: string) => model.parts.get(n)!
  const all = new THREE.Group(), lid = new THREE.Group(), spring = part('spring'), rider = new THREE.Group(); scene.add(all)
  part('lid').position.z -= HINGE; lid.position.set(0, TOP, HINGE); lid.add(part('lid'))
  const coil = new THREE.Group(); coil.position.y = FLOOR; coil.add(spring)
  all.add(part('box'), lid, coil, rider)
  const toys = new Map(model.order.filter((n) => !['box', 'lid', 'spring'].includes(n)).map((n) => {
    // each stands on the spring by its underside, whatever way it leans
    const o = part(n); o.position.set(0, 0, 0); o.updateMatrixWorld(true); o.position.y = -new THREE.Box3().setFromObject(o, true).min.y
    o.visible = false; rider.add(o); return [n, o] as const
  }))

  let want: string | null = null, now: string | null = null, rise = 0, riseV = 0, flap = 0, flapV = 0, squash = 0, squashV = 0, swing = 0, swingV = 0, yaw = 0, yawV = 0, near = 0, hover = false, held = false, tilt = 0
  let raf = 0, last = 0, seen = false, w = 1, h = 1
  const REST = -0.42
  const spring1 = (x: number, v: number, to: number, k: number, d: number, dt: number): [number, number] => { v += ((to - x) * k - v * d) * dt; return [x + v * dt, v] }
  function step(dt: number) {
    // one goes back in before the next comes out, and the lid waits for it
    if (now !== want && rise < 0.06) { if (now) toys.get(now)!.visible = false; now = want; if (now) { toys.get(now)!.visible = true; if (flap > 1.6) riseV = 5 } }
    const up = now !== null && now === want && flap > 1.3 ? 1 : 0
    ;[rise, riseV] = up ? spring1(rise, riseV, 1, 150, 11, dt) : spring1(rise, riseV, 0, 420, 40, dt)
    if (rise < 0) { rise = 0; riseV = Math.max(0, riseV) }
    const open = want || rise > 0.12 ? 3.85 : hover ? 0.24 : 0
    ;[flap, flapV] = spring1(flap, flapV, open, open > 1 ? 110 : 90, open > 1 ? 12 : 15, dt)
    if (flap < 0) { flap = 0; if (flapV < -3) squashV -= 1.6; flapV *= -0.25 }
    ;[squash, squashV] = spring1(squash, squashV, 0, 320, 13, dt)
    ;[swing, swingV] = spring1(swing, swingV, -yawV * 0.035, 90, 6, dt)
    if (!held) { yawV += -yaw * 16 * dt; yawV *= Math.exp(-3.4 * dt); yaw += yawV * dt }
    near += ((want ? 1 : 0) - near) * (1 - Math.exp(-dt * 7)); tilt += ((hover && !held ? 1 : 0) - tilt) * (1 - Math.exp(-dt * 9))
  }
  function pose() {
    all.rotation.y = REST + yaw + tilt * 0.12; const s = THREE.MathUtils.clamp(squash, -0.16, 0.16); all.scale.set(1 - s * 0.5, 1 + s, 1 - s * 0.5)
    lid.rotation.x = -flap
    const seat = lerp(FLOOR + 0.3, TOP + 0.72, rise); coil.scale.y = (seat - FLOOR) / SPRING; coil.visible = now !== null
    rider.position.y = seat; rider.rotation.set(0, (1 - clamp01(rise)) * 2.4, THREE.MathUtils.clamp(swing + riseV * 0.012, -0.35, 0.35)); rider.scale.setScalar(lerp(0.72, 1.12, clamp01(rise)))
    // the picture steps back for what comes out of the box
    const tall = lerp(3.5, 5.6, smooth(near)), th = Math.tan((FOV * Math.PI) / 360), d = Math.max(tall / (2 * th), 5.3 / (2 * th * (w / h))) + 1.4, pitch = 0.24
    const mid = lerp(1.42, 2.45, smooth(near)); camera.position.set(0, mid + Math.sin(pitch) * d, Math.cos(pitch) * d); camera.lookAt(0, mid, 0)
  }
  function frame(t: number) {
    raf = 0; const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000)); last = t
    for (let i = 0, n = Math.ceil(dt / 0.008); i < n; i++) step(dt / n)
    pose(); r.render(scene, camera)
    const still = now === want && Math.abs(riseV) + Math.abs(flapV) + Math.abs(squashV) + Math.abs(swingV) + Math.abs(yawV) < 0.02 && Math.abs(yaw) < 0.004 && Math.abs((want ? 1 : 0) - near) < 0.002 && Math.abs((hover && !held ? 1 : 0) - tilt) < 0.004
    if ((!still || held) && seen && !document.hidden) raf = requestAnimationFrame(frame)
  }
  const wake = () => { if (!raf && seen && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(frame) } }
  const size = () => { const a = host.clientWidth, b = host.clientHeight; if (!a || !b || (a === w && b === h)) return; w = a; h = b; r.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); pose(); r.render(scene, camera); wake() }

  /* hand */
  let sx = 0, far = 0, id = -1
  host.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') { hover = true; wake() } })
  host.addEventListener('pointerleave', () => { hover = false; wake() })
  host.addEventListener('pointerdown', (e) => { if (e.button || !e.isPrimary) return; id = e.pointerId; sx = e.clientX; far = 0; held = true; yawV = 0; host.setPointerCapture(id); wake() })
  host.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; const dx = e.clientX - sx; sx = e.clientX; far += Math.abs(dx); yaw += dx * 0.012; yawV = lerp(yawV, dx * 0.6, 0.4) })
  const drop = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; held = false; if (e.type === 'pointerup' && far < 8) { squashV = -3.2; tapped() } wake() }
  host.addEventListener('pointerup', drop); host.addEventListener('pointercancel', drop)
  document.addEventListener('visibilitychange', wake)

  // sent to the graphics card before anyone sees it
  for (const o of toys.values()) o.visible = true
  await r.compileAsync(scene, camera).catch(() => {})
  size(); r.render(scene, camera)
  for (const o of toys.values()) o.visible = false
  pose(); r.render(scene, camera); host.append(r.domElement)
  new ResizeObserver(size).observe(host)
  new IntersectionObserver((es) => { const on = es[es.length - 1].isIntersecting; if (on && !seen) { squashV = 2.4; flapV = 4 } seen = on; wake() }, { threshold: 0.15 }).observe(host)
  return { show: (toy) => { if (toy === want) return; if (toy && !want) { squashV = 3; flapV = Math.max(flapV, 9) } want = toy; wake() } }
}
