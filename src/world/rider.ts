/*
 * The marble outside the scene. The form lies over the 3D canvas, so to sit in the form the marble is drawn on a small canvas of its own,
 * by the same renderer: once into a corner of the big canvas, copied from there, and the scene is drawn over it.
 */
import * as THREE from 'three'
import { R } from './track'

/** Where the page wants the marble, in pixels on screen. */
export interface Slot { x: number; y: number; r: number; held: boolean }
const BOX = 96, LAYER = 1

export function rider(renderer: THREE.WebGLRenderer, scene: THREE.Scene, main: THREE.PerspectiveCamera, ball: THREE.Mesh, lights: THREE.Object3D[]) {
  const home = document.querySelector<HTMLElement>('.brief .stop-in')!, el = document.createElement('canvas'), g = el.getContext('2d')!
  el.className = 'rider'; el.setAttribute('aria-hidden', 'true'); el.hidden = true; home.append(el)
  const cam = new THREE.PerspectiveCamera(10, 1, 0.1, 200), at = new THREE.Vector3()
  cam.layers.set(LAYER); for (const l of lights) l.layers.enable(LAYER)
  let out = false
  return {
    /** Takes the marble out of the scene, or gives it back. */
    show(on: boolean) { if (on === out) return; out = on; el.hidden = !on; ball.layers.set(on ? LAYER : 0) },
    /** Draws the marble at a place on screen. Comes before the scene is drawn. */
    draw(x: number, y: number, r: number, squash: number, vw: number, vh: number) {
      ball.getWorldPosition(at)
      const d = main.position.distanceTo(at), b = home.getBoundingClientRect()
      cam.position.copy(main.position); cam.up.set(0, 1, 0).applyQuaternion(main.quaternion); cam.lookAt(at)
      // a touch closer than its outline, so the round edge of the canvas is the edge of the marble
      cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.asin(R / d)) * 0.985)); cam.near = Math.max(0.1, d - R * 2); cam.far = d + R * 2; cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      const px = Math.floor(BOX * renderer.getPixelRatio()), shadows = renderer.shadowMap.autoUpdate
      if (el.width !== px) el.width = el.height = px
      renderer.shadowMap.autoUpdate = false
      renderer.setViewport(0, 0, BOX, BOX); renderer.setScissor(0, 0, BOX, BOX); renderer.setScissorTest(true)
      renderer.render(scene, cam)
      g.drawImage(renderer.domElement, 0, renderer.domElement.height - px, px, px, 0, 0, px, px)
      renderer.setScissorTest(false); renderer.setViewport(0, 0, vw, vh); renderer.shadowMap.autoUpdate = shadows
      const k = (r * 2) / 100
      el.style.transform = `translate(${(x - b.left - 50).toFixed(2)}px, ${(y - b.top - 50 - squash * r).toFixed(2)}px) scale(${(k * (1 - squash * 0.6)).toFixed(4)}, ${(k * (1 + squash)).toFixed(4)})`
    },
  }
}
