/* Shared maths, simple shapes and what a stop is. */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { Toy } from './toys'

export const C = {
  red: '#d62839', redDeep: '#c8202f', ivory: '#f2ede7', white: '#fffcf6', ink: '#202020', cyan: '#12a9cf', green: '#a7c957',
}
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x))
export const smooth = (x: number, a = 0, b = 1) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const lerp = THREE.MathUtils.lerp

const geos = new Map<string, THREE.BufferGeometry>()
export function cached(k: string, make: () => THREE.BufferGeometry) {
  let g = geos.get(k)
  if (!g) geos.set(k, (g = make()))
  return g
}
export function mesh(g: THREE.BufferGeometry, m: THREE.Material) {
  const o = new THREE.Mesh(g, m)
  o.castShadow = o.receiveShadow = true
  return o
}
export const box = (w: number, h: number, d: number, m: THREE.Material, r = 0.06) =>
  mesh(cached(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 5, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), m)

export interface Tick { dt: number; t: number; p: number; near: boolean }
export interface Station {
  id: string
  group: THREE.Group
  toys: Toy[]
  /** Height of what the toys stand on. */
  ground: number
  /** The top of a table with nothing beyond its edges but the floor below. */
  /** How far back a thrown toy may go, when that is further than usual. */
  back?: number
  table?: { x0: number; x1: number; z: number }
  ready: boolean
  /** The models could not be loaded. The words of the stop stand alone. */
  failed?: boolean
  /** How far it is put together, 0 to 1. Runs in time once the models are here. */
  made: number
  load: () => Promise<void>
  /** p runs 0 to 1 across the stop, below 0 on the way in and above 1 on the way out. Returns true while moving on its own. */
  /** What the toys stand on: rises with the scene and goes down with it. */
  stand?: (k: number) => void
  /** A toy in the hand goes through the others here, because they make room for it. */
  passes?: boolean
  update?: (k: Tick) => boolean
}
export function station(id: string, x: number, build: (st: Station) => Promise<void>): Station {
  const group = new THREE.Group()
  group.position.set(x, 0, 0)
  let going: Promise<void> | null = null
  const st: Station = {
    id, group, toys: [], ground: 0, ready: false, made: 0,
    load: () => (going ??= build(st).then(() => { st.ready = true; group.userData.wake?.() }).catch((e) => { going = null; st.failed = true; console.error('model for', id, e) })),
  }
  return st
}
