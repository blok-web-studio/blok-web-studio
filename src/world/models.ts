/* Loads the Blender models: one file and one occlusion picture per stop, one mesh per toy. */
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { toyMaterial } from './look'

const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader().setWorkerLimit(2))
const pics = new THREE.TextureLoader()
export interface Model { parts: Map<string, THREE.Mesh>; order: string[]; ao: THREE.Texture }
/** Hears how much of each model has arrived, 0 to 1. */
export const flow = { hear: (_name: string, _share: number) => {} }
const cache = new Map<string, Promise<Model>>()

export function loadModel(name: string, coat?: number): Promise<Model> {
  let p = cache.get(name)
  if (!p) cache.set(name, (p = (async () => {
    const [g, ao] = await Promise.all([loader.loadAsync(`/models/${name}.glb`, (e) => flow.hear(name, e.lengthComputable && e.total ? Math.min(1, e.loaded / e.total) : 0.5)), pics.loadAsync(`/models/${name}.webp`)])
    flow.hear(name, 1)
    ao.flipY = false; ao.anisotropy = 4
    const mat = toyMaterial({ ao, coat }), parts = new Map<string, THREE.Mesh>(), order: string[] = []
    g.scene.updateMatrixWorld(true)
    g.scene.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const geo = m.geometry
      if (geo.getAttribute('color') && !geo.getAttribute('col')) { geo.setAttribute('col', geo.getAttribute('color')); geo.deleteAttribute('color') }
      m.material = mat; m.castShadow = m.receiveShadow = true
      const named = m.name || m.parent!.name
      parts.set(named, m); order.push(named)
    })
    for (const m of parts.values()) { m.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.removeFromParent() }
    return { parts, order, ao }
  })()))
  return p
}
