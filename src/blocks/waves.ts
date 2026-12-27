/*
 * What presses leave behind in a scene: a few rings that run out side by side. A new press never restarts one that is still to be seen,
 * so however quickly someone clicks, nothing jumps.
 */
import { Vector4 } from 'three'

/** `life` is in seconds. For the shader: x and y where it began, z its age in seconds, w how strong it is just now. */
export function waves(count: number, life: number) {
  const value = Array.from({ length: count }, () => new Vector4(0, 0, life, 0))
  return {
    value,
    add(x: number, y: number) { const w = value.reduce((a, b) => (b.z > a.z ? b : a)); if (w.z >= life * 0.72) w.set(x, y, 0, 0) },
    /** Returns whether there is still something to see. */
    step(dt: number) { let more = false; for (const w of value) { if (w.z >= life) continue; w.z = Math.min(life, w.z + dt); const a = Math.min(1, w.z / 0.09); w.w = a * a * (3 - 2 * a) * (1 - w.z / life) ** 2; more = true } return more },
  }
}
/** Pushes that open quickly and close slowly. Pressing again in the same place adds to one, up to a limit. */
export function blasts(count: number) {
  const value = Array.from({ length: count }, () => new Vector4()), v = value.map(() => 0)
  return {
    value,
    add(x: number, y: number, near: number) {
      let i = value.findIndex((b, k) => (b.z > 0.02 || v[k] > 0.5) && Math.hypot(b.x - x, b.y - y) < near)
      if (i < 0) { i = value.findIndex((b, k) => b.z < 0.02 && v[k] < 0.5); if (i >= 0) value[i].set(x, y, 0, 0) }
      if (i < 0) i = value.reduce((a, b, k) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(value[a].x - x, value[a].y - y) ? k : a), 0)
      const sum = value.reduce((a, b, k) => a + b.z + v[k] * 0.075, 0); v[i] += 13 * Math.max(0, 1 - sum / 1.2)
    },
    step(dt: number) { for (const [k, b] of value.entries()) { b.z = Math.max(0, b.z + (v[k] - b.z * 1.9) * dt); v[k] *= Math.exp(-dt * 9); if (b.z < 0.002 && v[k] < 0.01) b.z = v[k] = 0 } },
  }
}
