/* Light and surfaces: the studio everything reflects, toy plastic with baked occlusion, and glass. */
import * as THREE from 'three'

/** A photo studio: dim walls, one large soft box above, two strips at the sides and a low bounce. */
export function studio(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene()
  const lamp = (w: number, h: number, power: number, at: [number, number, number], color = '#ffffff') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(...at); m.lookAt(0, 0, 0); s.add(m)
  }
  const room = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 d; void main(){ float y=normalize(d).y; vec3 c=mix(vec3(.3,.29,.28), vec3(.62,.63,.66), smoothstep(-.25,.7,y)); gl_FragColor=vec4(c,1.); }',
  }))
  s.add(room)
  lamp(9, 6, 9, [-5, 10, 6], '#fff6ea'); lamp(2.2, 10, 7, [-12, 3, 4]); lamp(1.6, 9, 5, [12, 4, 3], '#eaf3ff'); lamp(12, 1.6, 2.4, [0, 2.5, -13]); lamp(10, 3, 0.9, [0, -6, 10], '#fff1df')
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.012).texture
  pm.dispose()
  return t
}

/** Values every surface shares: the floor's height for contact shade. */
export const shared = { ground: { value: 0 } }

const CONTACT = /* glsl */ `
  float contact = mix(.62, 1., smoothstep(0., .42, vW.y - ground + .02));`

export interface ToyLook { ao?: THREE.Texture; coat?: number; tint?: string }
/** Toy plastic. Colour, glow, roughness and metalness come from the model, so one material covers a whole stop. */
export function toyMaterial({ ao, coat = 0.55, tint = '#ffffff' }: ToyLook = {}) {
  const glow = { value: 1 }
  const m = new THREE.MeshPhysicalMaterial({ color: tint, vertexColors: true, roughness: 0.4, clearcoat: coat, clearcoatRoughness: 0.22 })
  m.onBeforeCompile = (sh) => {
    sh.uniforms.occl = { value: ao ?? null }; sh.uniforms.glowK = glow; sh.uniforms.ground = shared.ground
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 col; attribute vec2 uv1; varying vec2 vAo; varying vec2 vMr; varying float vGlow; varying vec3 vW;')
      .replace('#include <color_vertex>', 'vColor = vec4(1.); vColor.rgb = col.rgb;\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb *= instanceColor.rgb;\n#endif\nvGlow = 1. - col.a; vAo = uv; vMr = uv1;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D occl; uniform float ground, glowK; varying vec2 vAo; varying vec2 vMr; varying float vGlow; varying vec3 vW;')
      .replace('#include <color_fragment>', `${CONTACT}
        float occ = texture2D(occl, vAo).r; occ *= mix(1., contact, .8);
        vec3 base = vColor.rgb * diffuse;
        // shade inside corners keeps the colour of the plastic instead of going grey
        diffuseColor.rgb = base * mix(pow(max(base, vec3(.02)), vec3(.55)) * .42, vec3(1.), occ);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vMr.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 1. - vMr.y;')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = base * vGlow * 1.6 * glowK;')
      .replace('#include <aomap_fragment>', `reflectedLight.indirectDiffuse *= occ; reflectedLight.indirectSpecular *= occ * occ;
        #ifdef USE_CLEARCOAT
          clearcoatSpecularIndirect *= occ * occ;
        #endif`)
  }
  m.userData.glow = glow
  return m
}

/** Plain plastic for shapes made in code, with the same contact shade. */
const plain = new Map<string, THREE.MeshPhysicalMaterial>()
export function plastic(color: string, rough = 0.36, coat = 0.55) {
  const k = color + rough + coat
  let m = plain.get(k)
  if (m) return m
  m = new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: coat, clearcoatRoughness: 0.22 })
  grounded(m); plain.set(k, m)
  return m
}
export function grounded(m: THREE.MeshStandardMaterial) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.ground = shared.ground
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;')
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float ground; varying vec3 vW;').replace('#include <color_fragment>', `#include <color_fragment>\n${CONTACT}\ndiffuseColor.rgb *= mix(1., contact, .7);`)
  }
}

/** Glass you see through in one pass: real reflections, clear in the middle, dense at the edge where a wall is thick. */
export function glass(tint: string, body = 0.1, rough = 0.04) {
  const m = new THREE.MeshPhysicalMaterial({ color: tint, roughness: rough, metalness: 0, clearcoat: 1, clearcoatRoughness: rough * 0.6, envMapIntensity: 1.5, transparent: true, depthWrite: false })
  m.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
      float fr = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.6);
      float shine = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b) - max(max(totalDiffuse.r, totalDiffuse.g), totalDiffuse.b);
      diffuseColor.a = clamp(${body.toFixed(3)} + fr * .62 + max(shine, 0.) * .85, 0., 1.);
      #include <opaque_fragment>`)
  }
  // the body is written into the shader, so each value is its own program
  m.customProgramCacheKey = () => 'glass' + body
  return m
}
