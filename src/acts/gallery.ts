/* The work as one long strip of pictures, curved round whoever looks at it. Drag it, or let it drift. */
import * as THREE from 'three'
import type { MakeAct } from '../stage'

interface Tile { src: string; id: string; mesh: THREE.Mesh; u: { t: THREE.IUniform; size: THREE.IUniform; at: THREE.IUniform; R: THREE.IUniform; on: THREE.IUniform; pull: THREE.IUniform; hot: THREE.IUniform }; heat: number }
const VERT = `uniform vec2 size; uniform float at,R,pull; varying vec2 vUv; varying float vA;
  void main(){ vUv = uv; float s = at + position.x*size.x, a = s/R; vA = a; vec3 p = vec3(sin(a)*R, position.y*size.y*1., R*(1.-cos(a)));
    p.z += -abs(pull)*40.*cos(position.y*3.14159); p.x += pull*26.*cos(position.y*3.14159); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`
const FRAG = `uniform sampler2D t; uniform vec2 size; uniform float on,pull,hot; varying vec2 vUv; varying float vA;
  void main(){ vec2 q = abs((vUv-.5)*size)-size*.5+22.; float d = length(max(q,0.))+min(max(q.x,q.y),0.)-22.; float w = fwidth(d), a = 1.-smoothstep(-w,w*.5,d);
    vec2 uv = (vUv-.5)*(1.-.05*hot-.03)+.5; uv.x += vA*.05; float s = pull*.008;
    vec3 c = vec3(texture2D(t,uv+vec2(s,0.)).r, texture2D(t,uv).g, texture2D(t,uv-vec2(s,0.)).b);
    c *= mix(.86,1.,hot); gl_FragColor = vec4(c, a*on); if (gl_FragColor.a<.004) discard;
    #include <colorspace_fragment>
  }`

const gallery: MakeAct = async ({ el, load, wake, phone }) => {
  const group = new THREE.Group(), list = JSON.parse(el.dataset.pictures!) as [id: string, src: string][]
  const geo = new THREE.PlaneGeometry(1, 1, 24, 8)
  const tiles: Tile[] = list.map(([id, src]) => {
    const u = { t: { value: null }, size: { value: new THREE.Vector2(1, 1) }, at: { value: 0 }, R: { value: 1000 }, on: { value: 0 }, pull: { value: 0 }, hot: { value: 0 } }
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false })); mesh.frustumCulled = false; group.add(mesh)
    load(src).then((t) => { u.t.value = t as never; (mesh.userData as { ready: boolean }).ready = true; wake() }, () => {})
    return { src, id, mesh, u, heat: 0 }
  })
  let W = 1, H = 1, x = 0, v = 0, hold: { x: number; moved: number; from: number } | null = null, span = 1, wTile = 1, now = '', idle = 9, aim: number | null = null
  const places: number[] = []
  const tellPage = (id: string) => { if (id !== now) { now = id; el.dispatchEvent(new CustomEvent('front', { detail: id, bubbles: true })) } }
  const wrap = (s: number) => { const m = ((s + span / 2) % span + span) % span; return m - span / 2 }
  const under = (px: number) => { const R = W * 0.95; let best: Tile | null = null, d = 1e9; for (const t of tiles) { const a = t.u.at.value as number, X = Math.sin(a / R) * R, k = 1 + (R * (1 - Math.cos(a / R))) / (H * 2.4), q = Math.abs(X * k - px); if (q < d) { d = q; best = t } } return d < wTile * 0.62 ? best : null }
  el.addEventListener('pointerdown', (e) => { if (e.button) return; hold = { x: e.clientX, moved: 0, from: e.clientX }; aim = null; idle = 0; el.classList.add('held'); wake() })
  addEventListener('pointermove', (e) => { if (!hold) return; const d = e.clientX - hold.x; hold.x = e.clientX; hold.moved += Math.abs(d); x += d * 1.15; v = v * 0.6 + d * 60 * 0.4; wake() })
  const drop = (e: PointerEvent) => {
    if (!hold) return
    const moved = hold.moved; hold = null; el.classList.remove('held'); idle = 0; wake()
    if (moved > 7 || e.type === 'pointercancel') return
    const r = el.getBoundingClientRect(), t = under(e.clientX - r.left - r.width / 2)
    if (t) document.querySelector<HTMLAnchorElement>(`[data-open="${t.id}"]`)?.click()
  }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop)
  el.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); v -= e.deltaX * 9; idle = 0; wake() } }, { passive: false })
  return {
    group,
    size(w, h) {
      const was = span; W = w; H = h; const hT = Math.min(h * 0.84, w * (phone ? 0.52 : 0.4)), gap = Math.max(14, w * 0.014); wTile = hT * 1.6; span = tiles.length * (wTile + gap); x *= span / was
      tiles.forEach((t, i) => { const small = i % 3 === 1 ? 0.78 : i % 3 === 2 ? 0.9 : 1; places[i] = i * (wTile + gap); (t.u.size.value as THREE.Vector2).set(wTile, hT * small); t.u.R.value = w * 0.95; t.mesh.position.y = (i % 3 === 1 ? 1 : i % 3 === 2 ? -1 : 0) * hT * 0.06 })
    },
    tell(what, id) { if (what !== 'show') return; let best = 1e9; tiles.forEach((t, i) => { if (t.id !== id) return; const d = wrap(places[i] + x); if (Math.abs(d) < Math.abs(best)) best = d }); if (best < 1e8) { aim = x - best; idle = 0 } },
    step({ dt, at }) {
      idle += dt
      if (hold) v *= Math.exp(-dt * 6)
      else if (aim !== null) { const d = aim - x; v = d * 5; x += v * dt; if (Math.abs(d) < 0.5) aim = null }
      else { const drift = -W * 0.022 * Math.min(1, Math.max(0, idle - 1.2)); v += (drift - v) * (1 - Math.exp(-dt * 2.4)); x += v * dt }
      const over = at && Math.abs(at.y) < H / 2 && Math.abs(at.x) < W / 2 ? under(at.x) : null; let front: Tile | null = null, d = 1e9
      for (const [i, t] of tiles.entries()) {
        const s = wrap(places[i] + x); t.u.at.value = s; t.mesh.visible = Math.abs(s) < W * 1.25; if (Math.abs(s) < d) { d = Math.abs(s); front = t }
        t.heat += ((over ? +(over === t) : 0.7) - t.heat) * (1 - Math.exp(-dt * 7)); t.u.hot.value = t.heat; t.u.pull.value = Math.max(-1, Math.min(1, v / 2600))
        if ((t.mesh.userData as { ready: boolean }).ready) t.u.on.value = Math.min(1, (t.u.on.value as number) + dt * 2)
      }
      if (front) tellPage(front.id)
      return true
    },
  }
}
export default gallery
