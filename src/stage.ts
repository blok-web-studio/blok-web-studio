/*
 * The canvas behind the page. It follows boxes in the HTML: every element with `data-form` names an arrangement of the blocks,
 * and while the page scrolls from one of them to the next, the blocks move over.
 */
import * as THREE from 'three'
import type { PartId } from '../site/config'
import { makeField, SHOT } from './blocks/field'
import { FORMS, IVORY, deal, type FormName, type Shape } from './blocks/formations'
import { makePage, studio } from './blocks/look'
import { makeTouch } from './blocks/touch'

interface Key { el: HTMLElement; name: FormName; step: number; layer: number; a: number; b: number; dark: boolean; paper: THREE.Color; pinned: boolean; shape: Shape; w: number; h: number }
const FOV = 26
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (x: number, a = 0, b = 1) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

export interface Stage {
  measure: () => void
  parts: (p: PartId[]) => void
  /** The full stop, once a brief is in. */
  finish: (done: boolean) => void
  flip: (project: number, on: boolean) => void
  /** Which step of a pinned section is showing. */
  onStep: (f: (el: HTMLElement, step: number) => void) => void
  onDark: (f: (dark: boolean) => void) => void
  start: (intro: boolean) => void
  /** For the checks: milliseconds a frame takes, and what is drawn. */
  stats: () => { ms: number; dpr: number; blocks: number; drawn: number; u: number }
}

/** `apart` keeps the blocks inside their boxes, for pages that are mostly text. */
export async function createStage(host: HTMLElement, pictures: string[], apart = false): Promise<Stage> {
  const phone = Math.min(innerWidth, innerHeight) < 560 || matchMedia('(pointer: coarse)').matches && innerWidth < 900
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = THREE.NeutralToneMapping
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
  host.append(renderer.domElement)
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 10, 9000)
  const MAX = phone ? 2200 : 6000
  const els = [...document.querySelectorAll<HTMLElement>('[data-form]')], forms = els.flatMap((el) => el.dataset.form!.split(' ').map((f) => ({ el, f })))
  const field = makeField(MAX, forms.length + 1, studio(renderer)), page = makePage(), touch = makeTouch(renderer), u = field.u
  u.uApart.value = Number(apart)
  scene.add(page.mesh, field.mesh)
  const sun = new THREE.DirectionalLight('#fff3e6', 2.5), fill = new THREE.HemisphereLight('#ffffff', '#cfc4b8', 0.5)
  sun.castShadow = true; sun.shadow.mapSize.setScalar(phone ? 1024 : 2048); sun.shadow.radius = 4; sun.shadow.bias = -0.0012; sun.shadow.normalBias = 1.2
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ opacity: 0.17, depthWrite: false })); paper.receiveShadow = true; paper.position.z = -150
  scene.add(sun, sun.target, fill, paper)

  /* ---------- pictures ---------- */
  const pw = phone ? SHOT.w / 2 : SHOT.w, ph = phone ? SHOT.h / 2 : SHOT.h
  const pics = new THREE.DataArrayTexture(new Uint8Array(pw * ph * 4 * Math.max(1, pictures.length)).fill(24), pw, ph, Math.max(1, pictures.length))
  pics.colorSpace = THREE.SRGBColorSpace; pics.minFilter = THREE.LinearFilter; pics.magFilter = THREE.LinearFilter; pics.needsUpdate = true
  u.tPics.value = pics
  const loadPictures = async () => {
    const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph
    const g = cv.getContext('2d', { willReadFrequently: true })!
    for (const [i, src] of pictures.entries()) {
      const img = new Image(); img.src = src
      try { await img.decode() } catch { continue }
      g.setTransform(1, 0, 0, -1, 0, ph); g.drawImage(img, 0, 0, pw, ph)
      ;(pics.image.data as Uint8Array).set(g.getImageData(0, 0, pw, ph).data, i * pw * ph * 4)
      pics.addLayerUpdate(i); pics.needsUpdate = true; wake()
      await new Promise((r) => setTimeout(r, 30))
    }
  }

  /* ---------- where each arrangement belongs ---------- */
  let vw = 1, vh = 1, dpr = 1, keys: Key[] = [], count = MAX, chosen: PartId[] = [], done = false, sized = ''
  const ask = (k: { el: HTMLElement; step: number }, w: number, h: number) => {
    const b = k.el.getBoundingClientRect()
    return { w, h, n: count, phone, view: { w: vw, h: vh }, parts: chosen, step: k.step, kids: [...k.el.querySelectorAll<HTMLElement>('[data-kid]')].map((c) => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2 - b.left - b.width / 2, y: b.top + b.height / 2 - r.top - r.height / 2, w: r.width, h: r.height } }) }
  }
  const write = (k: Key) => { k.shape = deal(FORMS[k.name](ask(k, k.w, k.h)), 90 + k.layer); field.set(k.layer, k.shape.blocks); field.behind(k.layer, (i) => i + 1) }
  function measure() {
    vw = host.clientWidth; vh = host.clientHeight
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh)
    camera.aspect = vw / vh; camera.position.z = vh / (2 * Math.tan((FOV * Math.PI) / 360)); camera.updateProjectionMatrix()
    field.base.value = camera.position.z
    u.uView.value.set(vw, vh); page.u.view.value.set(vw, vh); page.u.dpr.value = dpr; page.u.cell.value = phone ? 26 : 34
    paper.scale.set(vw * 1.5, vh * 1.5, 1)
    const S = Math.max(vw, vh) * 0.62, c = sun.shadow.camera
    c.left = -S * 1.05; c.right = S * 1.05; c.top = S; c.bottom = -S; c.near = 10; c.far = 3200; c.updateProjectionMatrix()
    sun.position.set(-520, 760, 1150)
    const y = scrollY, stamp = `${vw}x${count}`
    const old = keys
    keys = forms.map(({ el, f }, layer) => {
      const [name, step] = f.split(':'), r = el.getBoundingClientRect(), top = r.top + y, list = el.dataset.form!.split(' '), i = list.indexOf(f), was = old[layer]
      const pin = list.length > 1 ? el.closest<HTMLElement>('[data-pin]') : null
      let a: number, b: number
      if (pin) { const p = pin.getBoundingClientRect(), t = p.top + y, len = Math.max(1, p.height - vh), part = len / list.length, ease = Math.min(part * 0.24, vh * 0.22); a = t + part * i + (i ? ease : -vh * 0.12); b = t + part * (i + 1) - (i < list.length - 1 ? ease : -vh * 0.1) }
      else { const m = Math.min(r.height, vh * 0.7) / 2; a = top + m - vh * 0.62; b = top + r.height - m - vh * 0.4 }
      const k: Key = { el, name: name as FormName, step: name === 'word' ? Number(done) : Number(step ?? 0), layer, a, b, dark: 'dark' in el.dataset, paper: was?.paper ?? new THREE.Color(el.dataset.paper ?? ('dark' in el.dataset ? '#0e0e10' : IVORY)), pinned: !!pin, w: r.width, h: r.height, shape: was?.shape ?? { blocks: [] } }
      if (!was || sized !== stamp || Math.abs(was.w - k.w) > 2 || Math.abs(was.h - k.h) > 24 || was.step !== k.step) write(k)
      return k
    })
    sized = stamp
    keys[0].a = -1e6; keys[keys.length - 1].b = 1e9
    for (let i = 0; i < keys.length - 1; i++) { const p = keys[i], q = keys[i + 1], least = vh * 0.34
      // over a long stretch of text the blocks stay where they are until the next box is near
      if (q.a - p.b > vh * 1.6) p.b = q.a - vh * 0.85
      if (q.a - p.b < least) { const m = (q.a + p.b) / 2; p.b = Math.max(p.a, m - least / 2); q.a = Math.max(p.b + least * 0.8, m + least / 2); q.b = Math.max(q.b, q.a) } }
    wake()
  }
  const place = (y: number) => { for (let i = 0; i < keys.length; i++) { if (y <= keys[i].b) return i; const n = keys[i + 1]; if (n && y < n.a) return i + (y - keys[i].b) / (n.a - keys[i].b) } return keys.length - 1 }

  /* ---------- pointer ---------- */
  type Spot = { x: number; y: number }
  let at: Spot | null = null, was: Spot | null = null, lookX = 0, lookY = 0, tx = 0, ty = 0
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch' && !e.isPrimary) return; at = { x: e.clientX / vw, y: 1 - e.clientY / vh }; if (e.pointerType !== 'touch') { tx = at.x * 2 - 1; ty = at.y * 2 - 1 } wake() }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => { at = was = null })
  addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') at = was = null })
  addEventListener('pointercancel', () => { at = was = null })
  let burst = 0
  addEventListener('pointerdown', (e) => { at = { x: e.clientX / vw, y: 1 - e.clientY / vh }; if (e.pointerType === 'touch') was = null; burst = 1; wake() }, { passive: true })

  /* ---------- drawing ---------- */
  const cNow = new THREE.Color()
  let shown = -1, lastY = scrollY, running = false, on = false, prev = 0, night = 0, wasDark = false, slow = 0, ms = 16, drawn = 0, introT = 1
  const flips = [0, 0, 0], turned = [0, 0, 0], told = new Map<HTMLElement, number>()
  let stepCb: (el: HTMLElement, s: number) => void = () => {}, darkCb: (d: boolean) => void = () => {}
  const anchor = (k: Key, o: THREE.Vector4, tilt: THREE.Vector3, d: THREE.Vector4) => {
    const r = k.el.getBoundingClientRect(), t = k.shape.tilt, lean = k.name === 'wall' || k.name === 'stream' || k.name === 'screen' || k.name === 'pair' ? 0.035 : 0.13
    o.set(r.left + r.width / 2 - vw / 2, vh / 2 - r.top - r.height / 2, 0, 1)
    tilt.set((t?.[0] ?? 0) * -1 - lookY * lean * 0.7, (t?.[1] ?? 0) + lookX * lean, t?.[2] ?? 0)
    if (k.name === 'stream' || k.name === 'pair') tilt.set(0, 0, 0)
    d.set(k.w, k.h, k.shape.amp ?? 0, k.shape.loop ?? 1)
    return r.bottom > -vh * 0.4 && r.top < vh * 1.4
  }
  function wake() { if (on && !running && !document.hidden) { running = true; prev = performance.now(); requestAnimationFrame(frame) } }
  function frame(now: number) {
    if (document.hidden) { running = false; return }
    // the first frame after a wait can carry a time from before it was asked for
    const gap = Math.max(0, now - prev), dt = Math.min(0.05, gap / 1000), y = scrollY, dy = y - lastY; prev = now; lastY = y
    const want = place(y); if (shown < 0) shown = want
    shown += (want - shown) * (1 - Math.exp(-dt * (Math.abs(want - shown) > 1.5 ? 14 : 8))); if (Math.abs(want - shown) < 0.0008) shown = want
    const i = Math.min(keys.length - 1, Math.floor(shown + 1e-6)), t = clamp(shown - i), A = keys[i], B = keys[Math.min(keys.length - 1, i + 1)]
    lookX += (tx - lookX) * (1 - Math.exp(-dt * 4)); lookY += (ty - lookY) * (1 - Math.exp(-dt * 4))
    u.uLa.value = A.layer; u.uLb.value = B.layer; u.uT.value = t
    let near = anchor(A, u.uA.value, u.uTa.value, u.uDa.value); near = anchor(B, u.uB.value, u.uTb.value, u.uDb.value) && t > 0 || near
    const mixIn = <K extends 'round' | 'loose' | 'push'>(k: K, d: number) => (A.shape[k] ?? d) + ((B.shape[k] ?? d) - (A.shape[k] ?? d)) * t
    u.uRound.value = mixIn('round', 0.16); u.uPush.value = mixIn('push', 1); u.uLoose.value = B.shape.loose ?? 1
    u.uRun.value = y; u.uTime.value += dt
    const turn = smooth(t, 0.25, 0.75); night = turn * (Number(B.dark) - Number(A.dark)) + Number(A.dark)
    cNow.copy(A.paper).lerp(B.paper, turn); page.u.c.value.copy(cNow); page.u.on.value = 1 - night * 0.6; page.u.y.value = y; u.uFog.value.copy(cNow); u.uFogOn.value = night
    paper.visible = night < 0.98; (paper.material as THREE.ShadowMaterial).opacity = 0.17 * (1 - night); sun.intensity = 2.5 - night * 0.5; fill.intensity = 0.5 - night * 0.25; field.mesh.material.envMapIntensity = 0.95 - night * 0.35
    if (night > 0.5 !== wasDark) { wasDark = night > 0.5; darkCb(wasDark) }
    let turning = false
    for (let k = 0; k < 3; k++) { const d = turned[k] - flips[k]; if (Math.abs(d) > 0.001) { flips[k] += clamp(d, -dt * 1.25, dt * 1.25); turning = true } else flips[k] = turned[k] } u.uFlip.value.set(flips[0], flips[1], flips[2])
    if (introT < 1) { introT = Math.min(1, introT + dt / 2.3); u.uIntro.value = introT }
    // steps are told by the scroll and not by the smoothed position, so the words never lag
    for (const k of keys) if (k.pinned && y > k.a - vh * 0.4 && y <= k.b + vh * 0.2) { const list = k.el.dataset.form!.split(' '), mine = keys.filter((q) => q.el === k.el), s = mine.findIndex((q, n) => y < (n < mine.length - 1 ? (q.b + mine[n + 1].a) / 2 : 1e9)); if (told.get(k.el) !== s && s < list.length) { told.set(k.el, s); stepCb(k.el, s) } }
    touch.step(dt, vw / vh, at, was ?? at, dy / vh, 1 + burst * 0.6); burst = 0; was = at
    u.tTouch.value = touch.texture; page.u.tTouch.value = touch.texture
    field.mesh.visible = near || introT < 1
    renderer.render(scene, camera); drawn++
    // a machine that cannot keep up gets fewer pixels first, then fewer blocks
    if (gap < 200) { ms += (gap - ms) * 0.05; slow = ms > 21 ? slow + 1 : Math.max(0, slow - 2); if (slow > 70) { slow = 0; ms = 16; if (dpr > 1.01) { dpr = Math.max(1, dpr - 0.25); measure() } else if (count > MAX * 0.55) { count = Math.round(count * 0.75); measure() } else if (dpr > 0.8) { dpr = 0.75; measure() } } }
    const moves = near && (A.shape.blocks[0]?.flow || B.shape.blocks[0]?.flow || A.shape.amp || t > 0)
    const still = !moves && !turning && introT >= 1 && shown === want && dy === 0 && !touch.alive && Math.abs(tx - lookX) + Math.abs(ty - lookY) < 0.004
    if (still) { running = false; return }
    requestAnimationFrame(frame)
  }
  document.addEventListener('visibilitychange', wake); addEventListener('scroll', wake, { passive: true })
  renderer.domElement.addEventListener('webglcontextlost', () => { document.documentElement.classList.add('lost') })

  dpr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 1.5)
  measure()
  await renderer.compileAsync(scene, camera)
  return {
    measure,
    parts(p) { chosen = p; const k = keys.find((q) => q.name === 'build'); if (k) { write(k); wake() } },
    finish(d) { done = d; const k = keys.find((q) => q.name === 'word'); if (k && k.step !== Number(d)) { k.step = Number(d); write(k); wake() } },
    flip(p, v) { turned[p] = Number(v); wake() },
    onStep(f) { stepCb = f }, onDark(f) { darkCb = f },
    start(intro) { on = true; if (intro) { introT = 0; u.uIntro.value = 0 } wake(); void loadPictures() },
    stats: () => ({ ms, dpr, blocks: count, drawn, u: shown }),
  }
}
