/*
 * The course of the stream on the home page: through the places marked with `data-flow="x x"`, from the field of blocks down to the end.
 * The blocks that swim in it are the ones of the field itself, see terrain.ts.
 */
import * as THREE from 'three'

export const K = 1024
export function course(phone: boolean) {
  const stops = [...document.querySelectorAll<HTMLElement>('[data-flow]')], path = new Float32Array(K * 4), tex = new THREE.DataTexture(path, K, 1, THREE.RGBAFormat, THREE.FloatType)
  const u = { tPath: { value: tex }, uLen: { value: 1 }, uFrom: { value: 0 }, uSpan: { value: 1 } }
  let H = 1
  /** First and last place on it that can be on the screen at this scroll position. */
  const seen = (scroll: number) => { let a = -1, b = 0; for (let i = 0; i < K; i++) { const y = -path[i * 4 + 1] - scroll; if (y > -220 && y < H + 220) { if (a < 0) a = i; b = i } } return a < 0 ? null : [(a / (K - 1)) * u.uLen.value, (b / (K - 1)) * u.uLen.value] }
  return {
    u, seen, there: stops.length > 1,
    lay(w: number, h: number) {
      H = h; const pts: THREE.Vector3[] = [], top = (el: HTMLElement) => { let y = 0; for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop; return y }
      for (const el of stops) { const t = top(el), x = el.dataset.flow!.split(' ').map(Number); if (!pts.length) pts.push(new THREE.Vector3((x[0] - 0.5) * w, h * 0.16 - t, 0)); x.forEach((v, i) => pts.push(new THREE.Vector3(((phone && pts.length > 1 ? 1.03 : v) - 0.5) * w, -(t + (el.offsetHeight * (i + 0.5)) / x.length), 0))) }
      if (pts.length < 2) return
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 600; const p = new THREE.Vector3(); let x = new Float32Array(K), y = new Float32Array(K); const len = curve.getLength()
      for (let i = 0; i < K; i++) { curve.getPointAt(i / (K - 1), p); x[i] = p.x; y[i] = p.y }
      // water does not turn on the spot: every bend is averaged with the way before and after it
      const r = Math.max(2, Math.round((Math.min(w, 1500) * 0.2 / len) * K)), soft = (a: Float32Array) => { const out = new Float32Array(K); for (let i = 0; i < K; i++) { const q = Math.min(r, i, K - 1 - i); let s = 0; for (let j = -q; j <= q; j++) s += a[i + j]; out[i] = s / (2 * q + 1) } return out }
      for (let k = 0; k < 3; k++) { x = soft(x); y = soft(y) }
      const d = [0]; for (let i = 1; i < K; i++) d.push(d[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1])); let k = 0
      for (let i = 0; i < K; i++) { const s = (i / (K - 1)) * d[K - 1]; while (k < K - 2 && d[k + 1] < s) k++; const f = (s - d[k]) / Math.max(1e-6, d[k + 1] - d[k]); path.set([x[k] + (x[k + 1] - x[k]) * f, y[k] + (y[k + 1] - y[k]) * f, 0, 1], i * 4) }
      tex.needsUpdate = true; u.uLen.value = d[K - 1]
      let span = 0; for (let s = -h; s < -pts[pts.length - 1].y; s += h * 0.25) { const q = seen(s); if (q) span = Math.max(span, q[1] - q[0]) } u.uSpan.value = Math.max(400, span)
    },
  }
}
