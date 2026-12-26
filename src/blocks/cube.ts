import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

/** A cube whose corners are kept apart from their rounding, so a block of any shape has the same round edge. */
export function cube(segments: number) {
  const g = new RoundedBoxGeometry(2, 2, 2, segments, 0.5), p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute
  const corner = new Float32Array(p.count * 3), pos = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count * 3; i++) { corner[i] = Math.sign(p.array[i]); pos[i] = n.array[i] }
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('corner', new THREE.BufferAttribute(corner, 3)); out.setAttribute('normal', new THREE.BufferAttribute(pos.slice(), 3))
  return mergeVertices(out, 1e-3)
}
/** The plain version for crumbs too small to show a round edge: a twelfth of the triangles. */
export function box() {
  const g = new THREE.BoxGeometry(2, 2, 2), p = g.attributes.position as THREE.BufferAttribute, out = new THREE.BufferGeometry()
  out.setIndex(g.index); out.setAttribute('position', p); out.setAttribute('corner', p.clone()); out.setAttribute('normal', g.attributes.normal); return out
}
/** The same numbers every time, so a resize does not deal the blocks anew. */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
