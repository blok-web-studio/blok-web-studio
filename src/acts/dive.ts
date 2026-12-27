/*
 * The flight through the work. The screens of every site hang in space as large sheets of glass. Flying towards a site, its screens turn to face you,
 * the first one glides into place and lies perfectly flat; the others swing in after it one by one and leave past the camera.
 * Then the last one opens in the middle and one flies through it to the next site.
 */
import * as THREE from 'three'
import { dice } from '../blocks/cube'
import type { MakeAct } from '../stage'
import { DIVE, whereAt } from '../../site/dive'
import { feel } from '../ui/feel'

/** Space, and the colour of the light in it, around each site. The first is the page itself. */
const SPACE = ['#121214', '#0b0f08', '#e7dac2', '#08201a'], LIGHT = ['#d61f30', '#c9f23d', '#b5522d', '#a184ff']
/** Where a screen is, by how many come before it: -1 has gone by, 0 stands in front, the others wait. Shares of the width, the height and the depth of the view, then how it is turned. */
const POSES: [number, number, number, number, number, number][] = [[-0.98, 0.16, 0.42, 1.35, -0.1, 0.12], [0, 0, 0, 0, 0, 0], [-0.44, 0.56, -0.7, 0.62, 0.3, -0.12], [0.1, -0.76, -0.95, -0.12, -0.62, 0.08], [0.36, 0.72, -1.35, -0.5, 0.42, 0.1], [-0.78, -0.42, -1.6, 0.85, -0.3, 0.16]]
/** Around the site in the middle they keep to the sides, since its words stand below. */
const SIDES: typeof POSES = [[0, 0.95, 0.36, 0, -0.9, 0], POSES[1], [0.62, 0.06, -0.6, -0.8, 0.06, 0.05], [-0.64, 0.1, -0.75, 0.8, -0.05, -0.05], [0.7, 0.42, -1.5, -0.7, 0.3, 0.1], [-0.74, 0.44, -1.7, 0.75, 0.3, -0.1]]
const mix = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (t: number) => { const x = clamp(t); return x * x * (3 - 2 * x) }

const VERT = /* glsl */ `uniform vec2 uSize; uniform float uBend, uWave, uTime; varying vec2 vUv; varying float vSlope;
  void main(){ vUv = uv; vec3 p = vec3(position.xy*uSize, 0.); float a = position.x*uBend; if (abs(uBend) > .001) { float R = uSize.x/uBend; p.x = sin(a)*R; p.z = R*(1.-cos(a)); }
    float w = sin(position.y*5. + position.x*2.4 - uTime*2.6); p.z += w*uWave*uSize.y*.09; vSlope = a + cos(position.y*5. + position.x*2.4 - uTime*2.6)*uWave*.5; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }`
const FRAG = /* glsl */ `uniform sampler2D uPic; uniform vec2 uSize; uniform float uOn, uShift, uHole, uTurn; uniform vec3 uFog, uLight; uniform float uFar; varying vec2 vUv; varying float vSlope;
  float card(vec2 p, vec2 s, float r){ vec2 q = abs(p)-s+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
  void main(){ vec2 p = (vUv-.5)*uSize; float d = card(p, uSize*.5, uSize.x*.018), w = max(fwidth(d),.0001), a = 1.-smoothstep(-w,w*.4,d);
    vec2 s = vec2(uShift,0.); vec3 c = vec3(texture2D(uPic,vUv+s).r, texture2D(uPic,vUv).g, texture2D(uPic,vUv-s).b);
    // glass: a band of light that wanders over it as it turns, and a bright cut edge. Both are gone once it faces you
    float t = uTurn + vSlope, sheen = smoothstep(.0,.5,sin(t*3.+vUv.x*2.2+vUv.y*.9))*smoothstep(.04,.5,abs(t)); c += sheen*.13*mix(vec3(1.),uLight,.35); c += smoothstep(-6.*w-uSize.x*.004,0.,d)*smoothstep(.02,.35,abs(t))*mix(vec3(.5),uLight,.5)*.8;
    c = mix(c, uFog, uFar);
    if (uHole > 0.) { float r = length(p/uSize.y), ring = r-uHole*1.35; a *= smoothstep(0.,.05,ring); c = mix(uLight, c, smoothstep(.02,.16,ring)); }
    gl_FragColor = vec4(c, a*uOn); if (gl_FragColor.a < .003) discard;
    #include <colorspace_fragment>
  }`

interface Sheet { mesh: THREE.Mesh; u: Record<string, THREE.IUniform>; k: number; j: number; ready: boolean }
const dive: MakeAct = async ({ el, load, wake, phone }) => {
  const group = new THREE.Group(), world = new THREE.Group(), section = el.closest<HTMLElement>('[data-pin]')!, frames = [...section.querySelectorAll<HTMLElement>('.window')]
  const fog = new THREE.Color(SPACE[0]), light = new THREE.Color(LIGHT[0]), geo = new THREE.PlaneGeometry(1, 1, 40, 26), space = SPACE.map((c) => new THREE.Color(c)), lights = LIGHT.map((c) => new THREE.Color(c))
  // the space itself: a colour with a glow in the direction one flies
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { uFog: { value: fog }, uLight: { value: light }, uRush: { value: 0 }, uAt: { value: new THREE.Vector2() }, uAsp: { value: 1.7 }, uEnd: { value: -2 } }, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = position.xy; gl_Position = vec4(position.xy,0.,1.); }',
    fragmentShader: `uniform vec3 uFog,uLight; uniform float uRush,uAsp,uEnd; uniform vec2 uAt; varying vec2 v; void main(){ if (v.y < uEnd) discard; vec2 p = (v-uAt)*vec2(uAsp,1.); float r = length(p), a = atan(p.y,p.x); vec3 c = uFog; c = mix(c, uLight, (.05+.2*uRush)*exp(-r*r*2.4)); c = mix(c, uLight, uRush*.13*smoothstep(.1,1.4,r)*pow(.5+.5*sin(a*46.+sin(a*17.)*3.),7.)); gl_FragColor = vec4(c,1.);
      #include <colorspace_fragment>
    }` })); sky.frustumCulled = false; sky.renderOrder = -1000; group.add(sky, world)

  // what flies by: short strokes that grow long with the speed
  const N = phone ? 130 : 300, r = dice(41), at: number[] = []; for (let i = 0; i < N; i++) { const a = r() * 6.283, d = 0.42 + r() * 1.5; at.push(Math.cos(a) * d, Math.sin(a) * d * 0.72, r(), 0.4 + r()) }
  const dustGeo = new THREE.InstancedBufferGeometry(); dustGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 0, 1, -1, 0, 1], 3)); dustGeo.setIndex([0, 1, 2, 0, 2, 3]); dustGeo.setAttribute('aAt', new THREE.InstancedBufferAttribute(new Float32Array(at), 4)); dustGeo.instanceCount = N
  const du = { uWay: { value: 0 }, uRush: { value: 0 }, uW: { value: 1 }, uD: { value: 1 }, uLight: { value: light }, uEnd: { value: -2 } }
  const dust = new THREE.Mesh(dustGeo, new THREE.ShaderMaterial({ uniforms: du, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 aAt; uniform float uWay,uRush,uW,uD; varying float vA; varying float vT; varying float vY; void main(){ float z = fract(aAt.z + uWay*.42)*6.5 - 5.6; vec3 p = vec3(aAt.xy*uW, (z - position.z*(.03+uRush*.95))*uD); vec2 side = normalize(vec2(-aAt.y,aAt.x)); p.xy += side*position.x*aAt.w*uW*.0017; vT = position.z; vA = smoothstep(-5.6,-3.4,z)*smoothstep(.9,.55,z); gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); vY = gl_Position.y/gl_Position.w; }`,
    fragmentShader: `uniform vec3 uLight; uniform float uRush,uEnd; varying float vA; varying float vT; varying float vY; void main(){ if (vY < uEnd) discard; gl_FragColor = vec4(uLight, vA*(1.-vT)*(.65+.35*uRush));
      #include <colorspace_fragment>
    }` })); dust.frustumCulled = false; dust.renderOrder = -900; world.add(dust)

  /** The name of a site as a wall of letters one flies towards. */
  const names = DIVE.map(({ id }, k) => {
    const cv = document.createElement('canvas'), c = cv.getContext('2d')!, word = section.querySelector<HTMLElement>(`[data-stop="${k}"]`)?.dataset.name || id; cv.width = 2048; cv.height = 620
    c.font = '500 400px "Host Grotesk Variable", sans-serif'; if ('letterSpacing' in c) c.letterSpacing = '-24px'; const wide = c.measureText(word).width, s = Math.min(1, 1980 / wide); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.translate(1024, 320); c.scale(s, s); c.fillText(word, 12, 0)
    const t = new THREE.CanvasTexture(cv); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4
    const u = { uPic: { value: t }, uOn: { value: 0 }, uLight: { value: lights[k + 1] } }, m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.3027), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D uPic; uniform float uOn; uniform vec3 uLight; varying vec2 vUv; void main(){ gl_FragColor = vec4(uLight, texture2D(uPic,vUv).a*uOn);
      #include <colorspace_fragment>
    }` })); m.frustumCulled = false; world.add(m); return { m, u }
  })
  const sheets: Sheet[] = DIVE.flatMap(({ id, shots }, k) => Array.from({ length: shots }, (_, j) => {
    const u: Sheet['u'] = { uPic: { value: null }, uSize: { value: new THREE.Vector2(1, 1) }, uBend: { value: 0 }, uWave: { value: 0 }, uTime: { value: 0 }, uOn: { value: 0 }, uShift: { value: 0 }, uHole: { value: 0 }, uTurn: { value: 0 }, uFar: { value: 0 }, uFog: { value: fog }, uLight: { value: light } }
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })); mesh.frustumCulled = false; world.add(mesh)
    const s: Sheet = { mesh, u, k, j, ready: false }; void load(`/shots/${id}-${j}.webp`).then((t) => { u.uPic.value = t; s.ready = true; wake() }, () => {}); return s
  }))

  /** Where each site has its screen come to rest, and how wide it is there. */
  const rest = DIVE.map(() => ({ m: 1, x: 0, y: 0 }))
  let W = 1, H = 1, D = 1, cx = 0, cy = 0, s = -1, v = 0, rush = 0, lx = 0, ly = 0, told = '', dark = true
  const was = document.documentElement.classList.contains('dark')
  return {
    group,
    size(w, h, view) {
      W = w; H = h; D = view.h / (2 * Math.tan((26 * Math.PI) / 360)); du.uW.value = Math.max(w, h * 0.9); du.uD.value = D; (sky.material as THREE.ShaderMaterial).uniforms.uAsp.value = w / h
      // the page says where a screen comes to rest
      frames.forEach((f, k) => { let x = 0, y = 0; for (let n: HTMLElement | null = f; n && n !== el.parentElement; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop } rest[k] = { m: f.offsetWidth, x: x + f.offsetWidth / 2 - w / 2, y: h / 2 - y - f.offsetHeight / 2 } })
    },
    step({ dt, time, look, speed }) {
      const box = section.getBoundingClientRect(), goal = clamp(-box.top / innerHeight, 0, (box.height - innerHeight) / innerHeight)
      if (s < 0) s = goal
      // a heavy, critically damped camera: it never jerks, whatever the wheel does
      const w0 = 6.4, x = s - goal, e = Math.exp(-w0 * dt), q = (v + w0 * x) * dt; s = goal + (x + q) * e; v = (v - w0 * q) * e
      const at = whereAt(s), z0 = at.way, near = Math.round(clamp(z0, 0, DIVE.length - 1)), fly = 1 - soft(1 - Math.min(1, Math.abs(z0 - Math.round(z0)) * 2.4)) * (z0 > -0.5 ? 1 : 0)
      const here = rest[near]; cx += (here.x - cx) * (1 - Math.exp(-dt * 3)); cy += (here.y - cy) * (1 - Math.exp(-dt * 3))
      rush += (clamp(Math.abs(v) * (fly > 0.02 ? 0.85 : 0.2), 0, 1.4) - rush) * (1 - Math.exp(-dt * 6)); lx += (look.x - lx) * (1 - Math.exp(-dt * 3)); ly += (look.y - ly) * (1 - Math.exp(-dt * 3))
      // colours change on the way
      const c = clamp(z0 + 1, 0, DIVE.length), i = Math.min(DIVE.length - 1, Math.floor(c)), f = soft((c - i - 0.32) / 0.5); fog.lerpColors(space[i], space[i + 1], f); light.lerpColors(lights[i], lights[i + 1], f)
      const isDark = fog.r + fog.g + fog.b < 1.1; if (isDark !== dark && was) { dark = isDark; document.documentElement.classList.toggle('dark', dark) }
      const su = (sky.material as THREE.ShaderMaterial).uniforms; su.uRush.value = Math.min(1, rush); su.uEnd.value = du.uEnd.value = 1 - (box.bottom / innerHeight) * 2; su.uAt.value.set(lx * 0.12 + (cx / W) * 2 * (1 - fly), ly * 0.1 + (cy / H) * 2 * (1 - fly)); du.uWay.value = z0 * 1.5 + time * 0.006; du.uRush.value = Math.min(1.2, rush)
      // steering: free on the way, calm in front of a picture
      const free = 0.35 + 0.65 * fly; world.rotation.set(-ly * 0.1 * free, lx * 0.15 * free, clamp(v * 0.02, -0.05, 0.05) * fly - lx * 0.03 * fly); const first = soft((-z0 - 0.3) / 0.44); world.position.set(-lx * W * 0.05 * fly + first * W * (phone ? 0 : 0.42), -ly * H * 0.05 * fly + first * H * (phone ? 0.5 : 0.36), 0)
      for (const p of sheets) {
        // every second site is the mirror image of the one before
        const { m: M, x: px, y: py } = rest[p.k], side = p.k % 2 ? -1 : 1
        const deep = (z0 - p.k) * 4.6 * D, off = p.j - (p.k === at.stop && z0 >= p.k - 0.0001 ? at.shot : z0 > p.k ? DIVE[p.k].shots - 1 : 0), seen = deep > -7.5 * D && deep < D * 1.05 && off > -1 && p.ready; p.mesh.visible = seen; if (!seen) continue
        // between two places it takes a bend towards the viewer
        const n = clamp(off + 1, 0, POSES.length - 1.001), set = p.k === 2 && !phone ? SIDES : POSES, a = set[Math.floor(n)], b = set[Math.floor(n) + 1], t = n - Math.floor(n), g = Math.floor(n) === 1 ? Math.sin(t * Math.PI) : 0, gone = soft(deep / (D * 0.5)), away = soft(-deep / (D * 1.6)), front = clamp(1 - Math.abs(off))
        const home = 1 - gone, sway = Math.sin(time * 0.5 + p.j * 2.1) * (1 - front) * 0.02, ps = phone ? 0.75 : 1
        const X = px * home * (1 - away * 0.75) + side * mix(a[0], b[0], t) * W * ps + away * front * W * 0.2 * (p.k % 2 ? -1 : 1), Y = py * home * (1 - away) + (mix(a[1], b[1], t) + sway) * H - away * front * H * 0.1, Z = deep + (mix(a[2], b[2], t) + g * 0.16) * D
        p.mesh.position.set(X, Y, Z)
        const ry = side * mix(a[3], b[3], t) + away * front * (p.k % 2 ? 0.85 : -0.85) + front * (1 - away) * lx * 0.05, rx = mix(a[4], b[4], t) - front * (1 - away) * ly * 0.04; p.mesh.rotation.set(rx, ry, side * mix(a[5], b[5], t) + away * front * 0.1)
        const flat = front * front * (1 - away) * (1 - gone), u = p.u; u.uSize.value.set(M, M / 1.6); u.uBend.value = (1 - flat) * 0.85 * (ry < 0 ? -1 : 1); u.uWave.value = clamp(Math.abs(speed) / 160 + rush * 0.5, 0, 1) * (1 - flat * 0.94); u.uTime.value = time; u.uShift.value = (1 - flat) * clamp(v * 0.004, -0.006, 0.006)
        u.uTurn.value = ry + lx * 0.15 * free * (1 - flat); u.uHole.value = front > 0.5 ? clamp((deep / D - 0.08) / 0.5) : 0; u.uFar.value = clamp((-Z / D - 1.2) / 8 + (off > 0.5 ? 0.3 * (1 - fly) : 0)) * 0.9; u.uOn.value = smooth(Z, D) * (off < 0 ? 1 - soft((-off - 0.55) / 0.45) : 1) * (off > 0 && deep > 0 ? 1 - gone : 1) * (phone ? mix(1, fly, p.k === near ? clamp(off) : 1) : 1); p.mesh.renderOrder = Z / D * 10
      }
      names.forEach(({ m, u }, k) => { const deep = (z0 - k) * 4.6 * D - D * 1.5; m.visible = deep > -8 * D && deep < D * 0.9; const size = Math.max(W, H * 0.8) * (phone ? 1.5 : 2.05); m.scale.set(size, size, 1); m.position.set(rest[k].x * 1.2, H * 0.5 * soft((deep / D + 3) / 1.4), deep); m.renderOrder = (deep / D) * 10; u.uOn.value = clamp((deep / D + 6.5) / 2) * 0.95 * (1 - soft((deep / D + 2.15) / 0.6)) * (phone ? fly : 1) })
      const shot = Math.round(at.shot), say = `${at.held ? near : -1}/${shot}/${z0 > -0.72 ? 1 : 0}`
      if (say !== told) { const [s0, p0] = told.split('/').map(Number), way = v >= 0 ? 1 : -1, name = DIVE[near].id; if (told && at.held) { if (s0 < 0) feel.play('arrive', 1, 0, { name, way }); else feel.play('slide', 1, 0, { name, n: shot, way: shot > p0 ? 1 : -1 }) } else if (told && s0 >= 0) feel.play('fly', 1, 0, { way, fast: Math.min(1, rush) }); told = say; section.dispatchEvent(new CustomEvent('dive', { detail: { stop: at.held ? near : -1, shot, off: z0 > -0.72, light: !isDark } })) }
      return true
    },
  }
}
/** Nothing pops: sheets come out of the distance and fade before they touch the camera. */
const smooth = (z: number, d: number) => clamp((z / d + 7) / 2.2) * (1 - soft((z / d - 0.62) / 0.3))
export default dive
