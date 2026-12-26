import * as THREE from 'three'
import { mood } from '../ui/mood'
import { box, cube } from './cube'

/** Many copies of the rounded block. `place` is GLSL that defines `void place(out vec3 P, out vec3 N)` and sets vTint, and vLow from 0 at the foot to 1 at the top. */
export function instanced(env: THREE.Texture, uniforms: Record<string, THREE.IUniform>, place: string, roughness = 0.28, { glass = false, plain = false } = {}) {
  const hook = (shadow: boolean) => (s: { vertexShader: string; fragmentShader: string; uniforms: object }) => {
    Object.assign(s.uniforms, uniforms, { uMood: mood })
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 corner; varying vec3 vTint; varying float vLow;\n' + place).replace('#include <begin_vertex>', shadow ? 'vec3 bP,bN; place(bP,bN); vec3 transformed = bP;' : 'vec3 transformed = bP;')
    if (shadow) return
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 bP,bN; place(bP,bN); vec3 objectNormal = bN;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uMood; varying vec3 vTint; varying float vLow;').replace('#include <color_fragment>', glass ? 'diffuseColor.rgb = vTint*.42;' : 'diffuseColor.rgb = vTint*mix(.35,1.,smoothstep(.1,.95,vLow));')
    // glass that is cheap to draw: light from the room, bent through the block and coloured by it, and bright where one looks along its edge
    if (glass) s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      { vec3 V = normalize(vViewPosition); float f = 1.-max(dot(normal,V),0.); vec3 r = transformDirectionByInverseViewMatrix(refract(-V,normal,.7), viewMatrix); r.y = -r.y;
        vec3 through = textureLod(envMap, r, roughnessToMip(.22)).rgb, body = pow(vTint+.004, vec3(.82)); totalEmissiveRadiance += body*through*(.5+.75*vLow) + (vTint*.5+.05)*f*f*f*through*1.6;
        // one looks through the faces and not through the edges. Light pools at the foot, as it does in a cast block
        diffuseColor.a = clamp(.5+.5*f*1.5+.18*(1.-vLow), 0., 1.); totalEmissiveRadiance += body*pow(1.-vLow,3.)*.7;
        // in the dark, northern lights run along the edges
        vec3 au = mix(vec3(.05,.95,.62), vec3(.42,.16,1.), smoothstep(-.6,.7,sin(vViewPosition.x*.0042+vViewPosition.y*.003+r.x*1.6))); totalEmissiveRadiance += uMood*au*(f*f*1.15+.035+.16*pow(1.-vLow,2.)); }`)
  }
  const mat = new THREE.MeshStandardMaterial({ roughness, envMap: env, transparent: glass }), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  mat.onBeforeCompile = hook(false); depth.onBeforeCompile = hook(true)
  // two kinds of block would otherwise share one compiled program
  mat.customProgramCacheKey = depth.customProgramCacheKey = () => place + glass + plain
  const base = plain ? box() : cube(1), geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) geo.setAttribute(k, base.attributes[k])
  const mesh = new THREE.Mesh(geo, mat); mesh.customDepthMaterial = depth; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true
  return {
    mesh,
    fill(lists: Record<string, [values: number[], size: number]>) {
      let n = 0
      for (const [name, [v, size]] of Object.entries(lists)) { geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(v), size)); n = v.length / size }
      geo.instanceCount = n
    },
  }
}
