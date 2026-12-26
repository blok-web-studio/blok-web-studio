/* The arrangements the blocks take. Each one fills a box of w by h pixels around 0, 0 and uses at most `n` blocks. */
import * as THREE from 'three'
import type { PartId } from '../../site/config'
import { FLOW, type Block } from './field'
import { GLYPHS } from './glyphs'

export const INK = '#17171a', IVORY = '#f2ede7', RED = '#d61f30', SMOKE = '#2c2c31', SAND = '#d9d0c4'
const col = (() => { const kept = new Map<string, THREE.Color>(); return (c: string) => { let v = kept.get(c); if (!v) kept.set(c, (v = new THREE.Color(c))); return v } })()
/** The same numbers every time, so a resize does not deal the blocks anew. */
export function dice(seed: number) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

export interface Box { x: number; y: number; w: number; h: number }
export interface Ask { w: number; h: number; n: number; phone: boolean; view: { w: number; h: number }; kids: Box[]; parts: PartId[]; step: number }
export interface Shape { blocks: Block[]; /** strength of a wave or a bob */ amp?: number; loop?: number; /** how the whole leans */ tilt?: [number, number, number]; round?: number; loose?: number; push?: number }
type Form = (a: Ask) => Shape

const put = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, more: Partial<Block> = {}): Block => ({ x, y, z, s: [w, h, d], c: col(c), ...more })
/** Fills a box with square blocks. y runs up. */
function fill(out: Block[], b: Box, cell: number, z: number, depth: number, color: string | ((u: number, v: number) => string), more: Partial<Block> = {}, gap = 0.96) {
  const nx = Math.max(1, Math.round(b.w / cell)), ny = Math.max(1, Math.round(b.h / cell)), cw = b.w / nx, ch = b.h / ny
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) / nx, v = (j + 0.5) / ny
    out.push(put(b.x - b.w / 2 + cw * (i + 0.5), b.y - b.h / 2 + ch * (j + 0.5), z + depth / 2, cw * gap, ch * gap, depth, typeof color === 'string' ? color : color(u, v), more))
  }
}
const noise = (x: number, y: number) => Math.sin(x * 1.7 + Math.sin(y * 1.3) * 1.4) * Math.cos(y * 1.9 - Math.sin(x * 0.7)) * 0.5 + 0.5

/** What the wall is made of: most of it, its lighter blocks, the vein and the sparks. The home page first, then one for each project. */
const WALLS = [[INK, SMOKE, RED, IVORY], ['#1a1c1a', '#333733', '#cdf02a', IVORY], ['#12382a', '#1f5a44', '#8fe0b4', '#b79af0'], ['#7a4c2b', '#55331d', '#c2562d', '#f3e6cd']]

/** The opening: a wall of blocks of four sizes, never quite still. */
const wall: Form = ({ w: W, h: H, n, step }) => {
  const [base, light, vein, spark] = WALLS[step] ?? WALLS[0]
  // the front of the wall stands nearer than the page, so it is built a little smaller to fill the same box
  const w = W * 0.945, h = H * 0.95
  const r = dice(11), cell = Math.sqrt((w * h * 1.0) / (n * 2.1)), nx = Math.round(w / cell), ny = Math.round(h / cell), cw = w / nx, ch = h / ny
  const used = new Uint8Array(nx * ny), blocks: Block[] = []
  const free = (x: number, y: number, k: number) => { if (x + k > nx || y + k > ny) return false; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) if (used[(y + j) * nx + x + i]) return false; return true }
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    if (used[y * nx + x]) continue
    const p = r(); let k = p < 0.018 ? 6 : p < 0.06 ? 4 : p < 0.15 ? 3 : p < 0.42 ? 2 : 1
    while (!free(x, y, k)) k--
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) used[(y + j) * nx + x + i] = 1
    const u = (x + k / 2) / nx, v = (y + k / 2) / ny, q = r(), course = 0.5 + 0.3 * Math.sin(u * 5.2 - 0.9) * (0.5 + u * 0.7), off = Math.abs(v - course) / (0.09 + u * 0.13)
    // one red vein that widens to the right, ivory sparks along its edge
    const c = off < 0.72 + q * 0.42 ? (q > 0.95 ? spark : vein) : off < 1.5 && q < 0.2 ? (q < 0.09 ? spark : vein) : q > 0.93 ? light : q < 0.007 ? vein : q < 0.02 ? spark : base
    const lift = noise(u * 5 + 3, v * 3 + 1) * 46 + Math.max(0, 1 - off) * 46 + r() * 34 + (k > 2 ? r() * 40 : 0), d = 130 + lift
    blocks.push(put((u - 0.5) * w, (v - 0.5) * h, lift - d / 2, cw * k * 0.965, ch * k * 0.965, d, c, { flow: FLOW.wave }))
  }
  return { blocks, amp: 26, round: 0.13, loose: 1 }
}

/** A red current down the page. Its course is drawn in the shader: x is the place along it, y and z the place across. */
const stream: Form = ({ w, n, phone }) => {
  const r = dice(5), blocks: Block[] = [], fat = phone ? 30 : Math.min(74, w * 0.052), count = Math.round(n * 0.72)
  for (let i = 0; i < count; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * fat * (r() < 0.07 ? 1.9 : 1), s = (phone ? 6 : 8) + r() ** 3 * (phone ? 20 : 34), q = r()
    blocks.push(put(i / count, Math.cos(a) * d, Math.sin(a) * d - 60, s, s * (0.7 + r() * 0.6), s * (0.7 + r() * 0.6), q < 0.045 ? INK : q < 0.1 ? IVORY : q < 0.4 ? '#b81525' : RED, { flow: FLOW.stream }))
  }
  return { blocks, round: 0.16, loose: 0.7 }
}

const picture = (out: Block[], b: Box, img: number, n: number, depth = 16, seed = 3) => {
  const r = dice(seed), cell = Math.sqrt((b.w * b.h) / n), nx = Math.round(b.w / cell), ny = Math.round(b.h / cell), cw = b.w / nx, ch = b.h / ny
  // the picture covers the box and keeps its proportions
  const k = b.w / b.h / 1.6, uw = Math.min(1, k), vh = Math.min(1, 1 / k), u0 = (1 - uw) / 2, v0 = 1 - vh
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const edge = Math.min(i, j, nx - 1 - i, ny - 1 - j), z = edge < 2 && r() < 0.3 ? r() * 20 : 0
    out.push(put(b.x - b.w / 2 + cw * (i + 0.5), b.y - b.h / 2 + ch * (j + 0.5), z, cw * 1.004, ch * 1.004, depth, INK, { img, uv: [u0 + (uw * i) / nx, v0 + (vh * j) / ny, uw / nx, vh / ny] }))
  }
}
const screen: Form = ({ w, h, n, step }) => { const blocks: Block[] = []; picture(blocks, { x: 0, y: 0, w, h }, step, n * 0.98); return { blocks, round: 0.02, loose: 1.1, push: 0.75 } }
/** Two pictures side by side, in the boxes the page has for them. */
const pair: Form = ({ n, kids, step }) => { const blocks: Block[] = []; kids.forEach((k, i) => picture(blocks, k, step + i * 2, (n / kids.length) * 0.98, 16, 7 + i)); return { blocks, round: 0.02, push: 0.75 } }

/* ---------- a web page out of blocks ---------- */
type Look = { paper: string; top: string; line: string; a: string; b: string; c: string }
const LOOK: Look = { paper: IVORY, top: RED, line: SAND, a: INK, b: RED, c: '#ffffff' }
/** z is how far a part stands out. */
function page(out: Block[], b: Box, cell: number, look: Look, z = 0, pop = 1) {
  const at = (x: number, y: number, w: number, h: number): Box => ({ x: b.x - b.w / 2 + (x + w / 2) * b.w, y: b.y + b.h / 2 - (y + h / 2) * b.h, w: w * b.w, h: h * b.h })
  fill(out, b, cell * 2.1, z - 14, 14, look.paper)
  fill(out, at(0.06, 0.05, 0.88, 0.3), cell, z, 14 * pop, look.top)
  fill(out, at(0.12, 0.12, 0.4, 0.05), cell * 0.8, z + 14 * pop, 8 * pop, look.c); fill(out, at(0.12, 0.2, 0.26, 0.035), cell * 0.8, z + 14 * pop, 8 * pop, look.c)
  for (const [i, c] of [look.a, look.b, look.a].entries()) fill(out, at(0.06 + i * 0.305, 0.4, 0.27, 0.2), cell, z, (12 + i * 6) * pop, c)
  for (const [i, w] of [0.88, 0.8, 0.56].entries()) fill(out, at(0.06, 0.66 + i * 0.06, w, 0.03), cell * 0.8, z, 7 * pop, look.line)
  fill(out, at(0.06, 0.87, 0.88, 0.08), cell, z, 10 * pop, look.a)
}
const service: Form = ({ w, h, n, step }) => {
  const blocks: Block[] = [], m = Math.min(w * (step === 1 ? 0.86 : 1), h * 1.05)
  if (step === 0) { const b = { x: 0, y: 0, w: m * 0.62, h: m * 0.86 }; page(blocks, b, Math.sqrt((b.w * b.h) / (n * 0.62)), LOOK, 0, 1.6); return { blocks, tilt: [-0.12, -0.5, 0.02], round: 0.16 } }
  if (step === 1) {
    const s = m * 0.37
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * m * 0.105 - m * 0.03, b = { x, y: (i - 2.5) * m * 0.03, w: s, h: s * 1.4 }; const inks = i % 2; page(blocks, b, Math.sqrt((s * s * 1.4) / (n * 0.105)), inks ? { paper: INK, top: IVORY, line: SMOKE, a: RED, b: IVORY, c: INK } : LOOK, (2 - i) * m * 0.12 - m * 0.06, 1) }
    return { blocks, tilt: [-0.16, -0.62, 0], round: 0.16 }
  }
  if (step === 2) {
    // a window, and something round that has come out of it
    const W = m * 0.86, H = m * 0.62, c = Math.sqrt((W * H) / (n * 0.3)); fill(blocks, { x: 0, y: 0, w: W, h: H }, c, -60, 20, (_u, v) => (v > 0.9 ? INK : IVORY)); for (let i = 0; i < 3; i++) blocks.push(put(-W / 2 + 26 + i * 24, H / 2 - H * 0.05, -28, 13, 13, 13, i ? IVORY : RED))
    const R = m * 0.235, r = dice(21), k = Math.floor(n * 0.55)
    for (let i = 0; i < k; i++) { const y = 1 - (2 * (i + 0.5)) / k, a = i * 2.39996, q = Math.sqrt(1 - y * y), s = R * 0.082 * (0.7 + r() * 0.9), l = R * (1 + r() * 0.12), band = Math.sin(y * 7 + Math.sin(a) * 1.2); blocks.push(put(Math.cos(a) * q * l + m * 0.06, y * l, Math.sin(a) * q * l + R * 0.95, s, s, s, band > 0.1 ? RED : band > -0.35 ? IVORY : INK, { flow: FLOW.float })) }
    return { blocks, tilt: [-0.1, -0.48, 0], amp: 3, round: 0.2 }
  }
  // shelves with goods on them, and a chart
  const W = m * 0.6, H = m * 0.84, X = -m * 0.16, r = dice(8), goods = [RED, INK, IVORY]
  fill(blocks, { x: X, y: 0, w: W, h: H }, W / 15, -46, 12, SAND)
  for (let j = 0; j <= 3; j++) fill(blocks, { x: X, y: -H / 2 + (H * j) / 3, w: W * 1.04, h: 14 }, 14, -34, 76, j === 3 ? RED : INK)
  const unit = W / 27
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const bx = X - W / 3 + (W / 3) * i, by = -H / 2 + (H * j) / 3 + 8, kx = 4 + Math.floor(r() * 2), ky = 4 + Math.floor(r() * 4), c = goods[(i + j * 2) % 3]
    for (let a = 0; a < kx; a++) for (let b = 0; b < ky; b++) for (let d = 0; d < 3; d++) if (!((a === 0 || a === kx - 1) && b === ky - 1)) blocks.push(put(bx + (a - (kx - 1) / 2) * unit, by + (b + 0.5) * unit, -20 + d * unit, unit * 0.95, unit * 0.95, unit * 0.95, b === Math.floor(ky / 2) ? (c === RED ? IVORY : RED) : c))
  }
  const cx = m * 0.32, cw = m * 0.28, ch = m * 0.42; fill(blocks, { x: cx, y: -H / 2 + ch / 2, w: cw, h: ch }, cw / 11, 40, 14, INK)
  for (const [i, v] of [0.35, 0.55, 0.45, 0.8].entries()) fill(blocks, { x: cx - cw * 0.31 + i * cw * 0.205, y: -H / 2 + ch * 0.1 + (ch * v * 0.8) / 2, w: cw * 0.14, h: ch * v * 0.8 }, cw * 0.07, 54, 16, i === 3 ? RED : IVORY)
  return { blocks, tilt: [-0.12, -0.42, 0], round: 0.16 }
}

/** The night city. The buildings stand the same in all four steps, only the page in the middle is built further. */
const craft: Form = ({ view, w, h, n, phone, step }) => {
  const r = dice(77), blocks: Block[] = [], L = 5200, count = Math.floor(n * 0.56), wide = Math.max(view.w, 900)
  for (let made = 0; made < count;) {
    const side = r() < 0.5 ? -1 : 1, floor = r() < 0.2, z = -r() * L, tall = 3 + Math.floor(r() ** 2 * 13), u = 46 + r() * 58
    const x = side * (wide * (phone ? 0.62 : 0.6) + r() * wide * 1.1), lit = r()
    if (floor) { blocks.push(put((r() - 0.5) * wide * 2.6, -view.h * 0.62, z, u * 1.6, 14, u * 2.4, r() < 0.1 ? RED : '#26262b', { flow: FLOW.run })); made++; continue }
    for (let k = 0; k < tall && made < count; k++, made++) { const q = r(); blocks.push(put(x + (r() - 0.5) * 8, -view.h * 0.62 + (k + 0.5) * u, z, u * 0.96, u * 0.96, u * (0.96 + (q > 0.8 ? 0.5 : 0)), q < 0.09 ? RED : q < 0.15 && lit > 0.4 ? IVORY : q < 0.5 ? '#34343b' : '#222227', { flow: FLOW.run })) }
  }
  const m = n - blocks.length, S = Math.min(w, h * 1.5)
  if (step === 0) {
    // words only: lines of the same grey, in the right order
    const b = { x: 0, y: 0, w: S * 0.8, h: S * 0.5 }, lines = [[0.62, 0.09], [0.48, 0.09], [0, 0.05], [0.9, 0.035], [0.84, 0.035], [0.66, 0.035], [0, 0.05], [0.3, 0.05], [0, 0.04], [0.88, 0.035], [0.74, 0.035]]
    let y = b.h / 2; const total = lines.reduce((a, l) => a + l[1] + 0.035, 0), k = b.h / total / b.h
    for (const [lw, lh] of lines) { const hh = lh * k * b.h; if (lw) fill(blocks, { x: -b.w / 2 + (lw * b.w) / 2, y: y - hh / 2, w: lw * b.w, h: hh }, Math.max(6, S / 78), 0, 10, IVORY); y -= hh + 0.035 * k * b.h }
    return { blocks, amp: 0, loop: L, tilt: [0, 0, 0], round: 0.13, loose: 0.55 }
  }
  const tallPage = step === 3, b = tallPage ? { x: 0, y: 0, w: S * 0.27, h: S * 0.54 } : { x: 0, y: 0, w: S * 0.82, h: S * 0.52 }, cell = Math.sqrt((b.w * b.h) / (m * 0.42))
  page(blocks, b, cell, { ...LOOK, top: RED }, 0, step === 1 ? 0.5 : 1.2)
  if (step >= 2) {
    const R = b.w * (tallPage ? 0.17 : 0.105), k = Math.floor(m * 0.22)
    for (let i = 0; i < k; i++) { const y = 1 - (2 * (i + 0.5)) / k, a = i * 2.39996, q = Math.sqrt(1 - y * y), s = R * 0.15; blocks.push(put(Math.cos(a) * q * R + b.w * 0.26, y * R + b.h * 0.3, Math.sin(a) * q * R + 90, s, s, s, y > 0.25 ? IVORY : y > -0.2 ? RED : INK, { flow: FLOW.float })) }
  }
  return { blocks: blocks.slice(0, n), amp: 5, loop: L, tilt: step === 2 ? [-0.1, -0.42, 0] : step === 3 ? [-0.04, 0.3, 0] : [0, 0, 0], round: 0.15, loose: 0.55 }
}

/** Four steps up, each with more on it. */
const stairs: Form = ({ w: W, h: H, n }) => {
  const w = W * 0.9, h = H * 0.86, blocks: Block[] = [], sw = w / 4, r = dice(14), cell = Math.max(sw / 16, Math.sqrt((w * h * 0.62) / (n * 0.34)))
  for (let i = 0; i < 4; i++) {
    const hh = h * (0.22 + i * 0.24), nx = Math.round((sw * 0.97) / cell), ny = Math.round(hh / cell), cw = (sw * 0.97) / nx, ch = hh / ny
    for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const d = 34 + i * 30 + r() ** 3 * 46, top = y === ny - 1, q = r()
      blocks.push(put(-w / 2 + sw * (i + 0.015) + cw * (x + 0.5), -h / 2 + ch * (y + 0.5), d / 2 - 40, cw * 0.96, ch * 0.96, d, i === 3 ? (q < 0.05 ? IVORY : RED) : top ? RED : q < 0.03 ? RED : [INK, SAND, IVORY][i]))
    }
  }
  return { blocks, tilt: [0.14, -0.28, 0], round: 0.15, loose: 0.6 }
}

/** What the visitor picked, one band of blocks for each part. */
const TALL: Record<PartId, number> = { about: 1, menu: 1.1, gallery: 1.5, reviews: 0.9, map: 1.3, contact: 0.8, booking: 1.1, shop: 1.5, scene: 1.6, pages: 0.9 }
const build: Form = ({ w, h, n, parts }) => {
  const blocks: Block[] = [], W = Math.min(w * 0.8, h * 0.62), H = h * 0.96, sum = 1.7 + parts.reduce((a, p) => a + TALL[p], 0) + 0.5, unit = Math.min(H / sum, H / 6.2), full = unit * sum, gap = Math.min(9, unit * 0.12), cell = Math.max(W / 34, Math.sqrt((W * full) / (n * 0.7)))
  let y = full / 2
  const band = (k: number, paint: (b: Box) => void) => { const hh = k * unit - gap; paint({ x: 0, y: y - hh / 2, w: W, h: hh }); y -= k * unit }
  const cards = (b: Box, k: number, c: (i: number) => string, d = 26) => { for (let i = 0; i < k; i++) fill(blocks, { x: b.x - b.w / 2 + (b.w / k) * (i + 0.5), y: b.y, w: b.w / k - gap, h: b.h }, cell, 0, d + (i % 2) * 14, c(i)) }
  const rows = (b: Box, k: number, c: string) => { fill(blocks, b, cell * 1.4, -4, 14, IVORY); for (let i = 0; i < k; i++) fill(blocks, { x: b.x - b.w * (0.04 + (i % 2) * 0.09), y: b.y + b.h * (0.5 - (i + 0.7) / (k + 0.4)), w: b.w * (0.78 - (i % 2) * 0.18), h: b.h * 0.1 }, cell * 0.8, 10, 12, c) }
  band(1.7, (b) => { fill(blocks, b, cell, 0, 40, RED); fill(blocks, { x: -b.w * 0.17, y: b.y + b.h * 0.1, w: b.w * 0.5, h: b.h * 0.16 }, cell * 0.8, 40, 12, IVORY) })
  for (const p of parts) band(TALL[p], (b) => {
    if (p === 'gallery') cards(b, 3, (i) => [INK, RED, INK][i], 30); else if (p === 'shop') cards(b, 4, (i) => [RED, IVORY, INK, IVORY][i], 26)
    else if (p === 'reviews') cards(b, 2, () => IVORY); else if (p === 'pages') cards(b, 5, (i) => (i % 2 ? INK : RED), 18)
    else if (p === 'map') fill(blocks, b, cell, 0, 20, (u, v) => (Math.hypot((u - 0.6) * 2.2, v - 0.55) < 0.17 ? RED : Math.abs(v - 0.3 - u * 0.3) < 0.07 || Math.abs(u - 0.35) < 0.03 ? IVORY : SAND))
    else if (p === 'booking') fill(blocks, b, W / 14, 0, 24, (u, v) => (Math.abs(u - 0.61) < 0.04 && Math.abs(v - 0.5) < 0.2 ? RED : IVORY), {}, 0.84)
    else if (p === 'contact') { fill(blocks, b, cell, 0, 24, INK); fill(blocks, { x: b.w * 0.3, y: b.y, w: b.w * 0.24, h: b.h * 0.42 }, cell * 0.8, 24, 14, RED) }
    else if (p === 'scene') { fill(blocks, b, cell, -10, 18, INK); const R = b.h * 0.42; for (let i = 0; i < 260; i++) { const yy = 1 - (2 * (i + 0.5)) / 260, a = i * 2.39996, q = Math.sqrt(1 - yy * yy); blocks.push(put(Math.cos(a) * q * R, b.y + yy * R, Math.sin(a) * q * R + 60, R * 0.16, R * 0.16, R * 0.16, yy > 0 ? RED : IVORY, { flow: FLOW.float })) } }
    else rows(b, p === 'menu' ? 4 : 3, p === 'menu' ? RED : INK)
  })
  band(0.5, (b) => fill(blocks, b, cell, 0, 22, INK))
  return { blocks, amp: 3, tilt: [-0.08, -0.4, 0], round: 0.15, loose: 0.45 }
}

/** Three stacks, one for each plan. */
const stacks: Form = ({ w, h, n }) => {
  const blocks: Block[] = [], s = Math.min(w / 3.9, h / 2.4), k = 6, u = s / k, levels = [3, 7, 11], r = dice(4)
  for (let i = 0; i < 3; i++) for (let y = 0; y < Math.min(levels[i], Math.floor(h / u) - 1); y++) for (let x = 0; x < k; x++) for (let z = 0; z < k; z++) {
    if (x > 0 && x < k - 1 && z > 0 && z < k - 1 && y < levels[i] - 1) continue
    if (blocks.length >= n) break
    blocks.push(put((i - 1) * s * 1.28 + (x - (k - 1) / 2) * u, -h * 0.42 + (y + 0.5) * u, (z - (k - 1) / 2) * u, u * 0.95, u * 0.95, u * 0.95, y === levels[i] - 1 ? RED : i === 1 ? IVORY : i === 2 ? (r() < 0.12 ? IVORY : INK) : SAND))
  }
  return { blocks, tilt: [0.32, -0.55, 0], round: 0.15, loose: 0.6 }
}

/** The word. Its cells come from the letters of the logo. The full stop waits until a brief is sent. */
function letters(text: string, rows: number) {
  const size = rows * 4, wide = [...text].reduce((a, ch) => a + GLYPHS[ch].w, 0), cv = document.createElement('canvas'); cv.width = Math.ceil(wide * size); cv.height = Math.ceil(size * 1.06)
  const g = cv.getContext('2d', { willReadFrequently: true })!; let x = 0
  for (const ch of text) { g.beginPath(); for (const [c, ...v] of GLYPHS[ch].d) { const p = v.map((q, i) => (i % 2 ? (1.02 - q) * size : (q + x) * size)); if (c === 'M') g.moveTo(p[0], p[1]); else if (c === 'L') g.lineTo(p[0], p[1]); else if (c === 'C') g.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5]); else if (c === 'Z') g.closePath() } g.fill('evenodd'); x += GLYPHS[ch].w }
  const d = g.getImageData(0, 0, cv.width, cv.height).data, cells: [number, number][] = [], step = 4
  for (let j = 0; j * step + 2 < cv.height; j++) for (let i = 0; i * step + 2 < cv.width; i++) if (d[((j * step + 2) * cv.width + i * step + 2) * 4 + 3] > 127) cells.push([i / rows, 1.02 - j / rows])
  return { cells, wide }
}
const spell = (rows: string[], dot: boolean): Form => ({ w, h, n }) => {
  const wideOf = (t: string) => [...t].reduce((a, ch) => a + GLYPHS[ch].w, 0), W = Math.max(...rows.map((t) => wideOf(t))), unit = Math.min(w / W, h / (rows.length * 1.06))
  const lines = Math.max(10, Math.floor(Math.sqrt((n * 0.86) / (rows.length * W * 0.74)))), blocks: Block[] = [], r = dice(31), s = unit / lines
  rows.forEach((t, k) => {
    const last = t.endsWith('.'), body = letters(last ? t.slice(0, -1) : t, lines)
    for (const [x, y] of body.cells) { const d = s * (1.6 + r() * 2.2); blocks.push(put((x - W / 2) * unit + s / 2, ((rows.length / 2 - k - 1) * 1.06 + y) * unit - s / 2, d / 2, s * 0.96, s * 0.96, d, IVORY)) }
    if (last && dot) for (const [x, y] of letters('.', lines).cells) { const d = s * (3 + r() * 2); blocks.push(put((x + body.wide - W / 2) * unit + s / 2, ((rows.length / 2 - k - 1) * 1.06 + y) * unit - s / 2, d / 2, s * 0.96, s * 0.96, d, RED)) }
  })
  return { blocks: blocks.slice(0, n), tilt: [0.05, -0.2, 0], round: 0.14 }
}
const word: Form = (a) => spell(a.w > a.h * 1.5 ? ['BLOK.'] : ['BL', 'OK.'], a.step === 1)(a)

/** Out of the way: a low row along the bottom of its box. */
const rest: Form = ({ w, h, n }) => { const blocks: Block[] = [], r = dice(2), s = Math.max(9, w / 120); for (let x = 0; x * s < w && blocks.length < n; x++) for (let y = 0; y < 1 + r() * 3.4; y++) blocks.push(put(-w / 2 + (x + 0.5) * s, -h / 2 + (y + 0.5) * s, 0, s * 0.95, s * 0.95, s * (1 + r() * 2), r() < 0.2 ? RED : r() < 0.3 ? SAND : INK)); return { blocks, round: 0.16, loose: 0.8 } }

export const FORMS = { wall, stream, screen, pair, service, craft, stairs, build, stacks, word, rest }
export type FormName = keyof typeof FORMS

/** Gives neighbours in one arrangement neighbours in the next, loosely, so a change reads as a movement and not as noise. */
export function deal(s: Shape, seed: number) {
  const r = dice(seed), key = new Map(s.blocks.map((b) => [b, b.flow === FLOW.stream ? b.x * 2 - 1 + (r() - 0.5) * 0.3 : 0]))
  let w = 1, h = 1; for (const b of s.blocks) { w = Math.max(w, Math.abs(b.x)); h = Math.max(h, Math.abs(b.y)) }
  for (const b of s.blocks) if (b.flow !== FLOW.stream) key.set(b, -b.y / h + (b.x / w) * 0.4 + (r() - 0.5) * 0.5)
  s.blocks.sort((a, b) => key.get(a)! - key.get(b)!)
  return s
}
