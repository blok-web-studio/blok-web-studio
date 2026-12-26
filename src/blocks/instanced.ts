import * as THREE from 'three'
import { cube } from './cube'

/** Many copies of the rounded block. `place` is GLSL that defines `void place(out vec3 P, out vec3 N)` and sets vTint, and vLow from 0 at the foot to 1 at the top. */
export function instanced(env: THREE.Texture, uniforms: Record<string, THREE.IUniform>, place: string, roughness = 0.28) {
  const hook = (shadow: boolean) => (s: { vertexShader: string; fragmentShader: string; uniforms: object }) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 corner; varying vec3 vTint; varying float vLow;\n' + place).replace('#include <begin_vertex>', shadow ? 'vec3 bP,bN; place(bP,bN); vec3 transformed = bP;' : 'vec3 transformed = bP;')
    if (shadow) return
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 bP,bN; place(bP,bN); vec3 objectNormal = bN;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTint; varying float vLow;').replace('#include <color_fragment>', 'diffuseColor.rgb = vTint*mix(.35,1.,smoothstep(.1,.95,vLow));')
  }
  const mat = new THREE.MeshStandardMaterial({ roughness, envMap: env }), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking })
  mat.onBeforeCompile = hook(false); depth.onBeforeCompile = hook(true)
  // two kinds of block would otherwise share one compiled program
  mat.customProgramCacheKey = depth.customProgramCacheKey = () => place
  const base = cube(1), geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const k in base.attributes) geo.setAttribute(k, base.attributes[k])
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
