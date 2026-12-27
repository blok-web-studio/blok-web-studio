/*
 * The mark a touch leaves behind: a few crumbs, strokes of a pencil, slips of paper, coins, drops, or the outline of a button moving outwards.
 * Small, over in half a second, and drawn on one sheet over the page that is only there while something moves.
 */
import { raw } from './era'
import { reduced } from './glide'

export type Mark = 'crumbs' | 'strokes' | 'slips' | 'coins' | 'drops' | 'bubbles' | 'dots' | 'stars' | 'ping' | 'frame' | 'hand' | 'ring' | 'stamp' | 'away' | 'gather'
const INK = '#17171a', RED = '#d61f30', IVORY = '#f2ede7', SAND = '#cfc6ba'
interface Bit { kind: Mark | 'line'; x: number; y: number; vx: number; vy: number; fall: number; size: number; turn: number; spin: number; t: number; life: number; wait: number; ink: string; box?: { w: number; h: number; r: number } }

let bits: Bit[] = [], sheet: HTMLCanvasElement | null = null, c: CanvasRenderingContext2D, dpr = 1, raf = false, was = 0, old: [number, number, number, number] | null = null
const rnd = (a: number, b: number) => a + Math.random() * (b - a)

function draw(now: number) {
  const dt = Math.min(0.034, (now - was) / 1000); was = now
  if (old) c.clearRect(...old)
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9
  bits = bits.filter((b) => {
    if ((b.wait -= dt) > 0) return true
    b.t += dt / b.life; if (b.t >= 1) return false
    b.vy += b.fall * dt; const drag = Math.exp(-dt * 3.2); b.vx *= drag; b.vy *= drag; b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt
    const out = 1 - (1 - b.t) ** 3, gone = 1 - b.t ** 3, s = b.size, far = b.box ? Math.max(b.box.w, b.box.h) / 2 + 40 : s * 3 + 8
    x0 = Math.min(x0, b.x - far); y0 = Math.min(y0, b.y - far); x1 = Math.max(x1, b.x + far); y1 = Math.max(y1, b.y + far)
    c.save(); c.translate(b.x, b.y); c.globalAlpha = Math.min(1, gone * 1.2); c.fillStyle = c.strokeStyle = b.ink; c.lineCap = 'round'
    if (b.kind === 'crumbs') { c.rotate(b.turn); const q = s * gone; c.beginPath(); c.roundRect(-q / 2, -q / 2, q, q, q * 0.18); c.fill() }
    // paper and coins turn over as they fly
    else if (b.kind === 'slips') { c.rotate(b.turn * 0.4); c.scale(1, Math.cos(b.turn * 1.6)); c.beginPath(); c.roundRect(-s * 0.5, -s * 0.68, s, s * 1.36, 2); c.fill() }
    else if (b.kind === 'coins') { c.scale(Math.max(0.08, Math.abs(Math.cos(b.turn * 1.5))), 1); c.beginPath(); c.arc(0, 0, s * 0.55, 0, 7); c.fill(); c.globalAlpha *= 0.5; c.strokeStyle = IVORY; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, s * 0.33, 0, 7); c.stroke() }
    else if (b.kind === 'drops') { const v = Math.hypot(b.vx, b.vy), l = 1 + Math.min(0.7, v / 420); c.rotate(Math.atan2(b.vy, b.vx)); c.beginPath(); c.ellipse(0, 0, s * 0.5 * l * gone, (s * 0.5 * gone) / l, 0, 0, 7); c.fill() }
    else if (b.kind === 'bubbles') { c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, s * (0.3 + out * 0.4), 0, 7); c.stroke() }
    else if (b.kind === 'dots') { c.beginPath(); c.arc(0, 0, s * 0.35 * Math.sin(b.t * Math.PI), 0, 7); c.fill() }
    else if (b.kind === 'stars') { c.rotate(b.turn * 0.4); const q = s * 0.62 * Math.sin(Math.min(1, b.t * 1.4) * Math.PI * 0.72 + 0.1); c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? q * 0.42 : q; c.lineTo(Math.cos(a) * r, Math.sin(a) * r) } c.closePath(); c.fill() }
    else if (b.kind === 'ping') { c.lineWidth = 2 * gone; c.beginPath(); c.arc(0, 0, 5 + out * s, 0, 7); c.stroke() }
    else if (b.kind === 'line') { c.rotate(b.turn); c.lineWidth = 2; const a = s * out, e = s * Math.max(0, b.t * 1.6 - 0.6); c.beginPath(); c.moveTo(e, 0); c.lineTo(a, 0); c.stroke() }
    else if (b.kind === 'hand') { c.lineWidth = 2; c.beginPath(); c.arc(0, 0, s, -Math.PI / 2, -Math.PI / 2 + out * Math.PI * 2); c.stroke(); c.rotate(out * Math.PI * 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -s * 0.66); c.stroke() }
    else if (b.kind === 'frame') { const w = s * (1.25 - out * 0.35), q = w * 0.34; c.lineWidth = 2; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { c.beginPath(); c.moveTo(i * w, j * (w * 0.72 - q)); c.lineTo(i * w, j * w * 0.72); c.lineTo(i * (w - q), j * w * 0.72); c.stroke() } }
    else if (b.kind === 'ring' && b.box) { const g = out * s, { w, h, r } = b.box; c.globalAlpha = (1 - b.t) ** 1.6; c.lineWidth = 2; c.beginPath(); c.roundRect(-w / 2 - g, -h / 2 - g, w + g * 2, h + g * 2, r + g); c.stroke() }
    c.restore(); return true
  })
  old = bits.length ? [x0, y0, x1 - x0, y1 - y0] : null
  if (bits.length) raw.frame(draw); else { raf = false; c.clearRect(0, 0, innerWidth, innerHeight); sheet!.remove() }
}

/** `on` is what was touched, for its outline and for the ground it lies on. `k` is how strong, `n` which one of a row. */
export function mark(kind: Mark, x: number, y: number, k = 1, on?: Element | DOMRect, n = 0) {
  if (reduced || bits.length > 90) return
  if (!sheet) { sheet = document.createElement('canvas'); sheet.className = 'marks-sheet'; sheet.setAttribute('aria-hidden', 'true'); c = sheet.getContext('2d')! }
  if (!raf) { dpr = Math.min(1.5, devicePixelRatio || 1); const w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr); if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h } sheet.style.width = innerWidth + 'px'; sheet.style.height = innerHeight + 'px'; c.setTransform(dpr, 0, 0, dpr, 0, 0); raf = true; was = performance.now(); raw.frame(draw) }
  // a page change empties the body, so the sheet is put back whenever it is needed
  if (!sheet.isConnected) document.body.append(sheet)
  const el = on instanceof Element ? on : null, dark = !!el?.closest('.foot, .making, .menu, .dark main, .p-process main'), main = dark ? IVORY : INK, red = el?.closest('.p-process main, .run, .top-brief, .pill.red') ? main : RED, few = k < 0.6
  const add = (b: Partial<Bit>) => bits.push({ kind, x, y, vx: 0, vy: 0, fall: 0, size: 8, turn: rnd(0, 6), spin: rnd(-6, 6), t: 0, life: rnd(0.45, 0.75), wait: 0, ink: main, ...b })
  /** Some of them, flying off to all sides or towards one. */
  const spray = (count: number, speed: number, more: (i: number) => Partial<Bit>, to?: number, wide = Math.PI) => { for (let i = 0; i < count; i++) { const a = to === undefined ? (i / count) * Math.PI * 2 + rnd(-0.4, 0.4) : to + rnd(-wide, wide) / 2, v = speed * rnd(0.55, 1.15); add({ vx: Math.cos(a) * v, vy: Math.sin(a) * v, ...more(i) }) } }
  const up = -Math.PI / 2, tone = (i: number) => [red, main, SAND][i % 3], box = (grow: number, ink = red) => { if (!on) return; const r = on instanceof Element ? on.getBoundingClientRect() : on, q = el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 6; add({ kind: 'ring', x: r.left + r.width / 2, y: r.top + r.height / 2, size: grow, life: 0.6, ink, box: { w: r.width, h: r.height, r: Math.min(q, r.height / 2) } }) }
  const lines = (count: number, long: number, to?: number, wide = 1) => { for (let i = 0; i < count; i++) { const a = to === undefined ? (i / count) * Math.PI * 2 + rnd(-0.15, 0.15) : to + (count > 1 ? (i / (count - 1) - 0.5) * wide : 0), d = 9; add({ kind: 'line', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, turn: a, spin: 0, size: long * rnd(0.75, 1.1), life: 0.42, ink: i % 3 ? main : red }) } }
  if (kind === 'crumbs') spray(few ? 3 : 8, few ? 90 : 210, (i) => ({ size: rnd(5, few ? 7 : 11), fall: 420, ink: tone(i) }), up, 3.4)
  else if (kind === 'slips') spray(few ? 1 : 4, few ? 90 : 230, (i) => ({ size: rnd(9, 13), fall: 260, life: 0.85, ink: [SAND, red, main, SAND][i % 4] }), up, 2.2)
  else if (kind === 'coins') spray(few ? 1 : Math.min(6, n + 1), few ? 120 : 260, (i) => ({ size: rnd(10, 13), fall: 760, life: 0.8, wait: i * 0.05, ink: i % 2 ? main : red }), up, 1.1)
  else if (kind === 'drops') spray(few ? 3 : 9, few ? 80 : 240, () => ({ size: rnd(5, 12), fall: 380, ink: red }))
  else if (kind === 'gather') { kind = 'drops'; for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, d = 34; add({ kind: 'drops', x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: -Math.cos(a) * 95, vy: -Math.sin(a) * 95, size: 6, life: 0.4, ink: '#9a948c' }) } }
  else if (kind === 'bubbles') spray(3, 70, (i) => ({ size: 9 + i * 5, fall: -190, wait: i * 0.08, life: 0.75, ink: i % 2 ? red : main }), up, 0.9)
  else if (kind === 'dots') for (let i = 0; i < 3; i++) add({ x: x + (i - 1) * 13, y: y - 24, size: 11, wait: i * 0.09, life: 0.5, ink: i === 1 ? red : main })
  else if (kind === 'stars') for (let i = 0; i < (few ? 1 : 5); i++) add({ x: x + (few ? 0 : (i - 2) * 17), y: y - 26 - (few ? 0 : (2 - Math.abs(i - 2)) * 4), size: 14, turn: 0, spin: 0.6, wait: i * 0.062, life: 0.6, ink: red })
  else if (kind === 'ping') for (let i = 0; i < (few ? 1 : 3); i++) add({ size: few ? 18 : 24 + i * 14, wait: i * 0.13, life: 0.75, ink: i ? main : red })
  else if (kind === 'hand') add({ y: y - 30, size: few ? 8 : 13, life: 0.75, ink: red })
  else if (kind === 'frame') add({ size: few ? 17 : 30, life: 0.5, ink: el?.closest('.peek, .dive, .next') ? IVORY : red })
  else if (kind === 'ring') { box(14); if (!few) box(26, main) }
  else if (kind === 'stamp') { box(12); lines(9, 17) }
  else if (kind === 'away') lines(5, 26, -Math.PI / 4, 0.8)
  else if (kind === 'strokes') { const w = el?.getBoundingClientRect(), s = el?.matches('.order button') ? (el.matches(':first-of-type') ? up : -up) : undefined; if (s !== undefined) lines(3, 18, s, 0.9); else lines(w && w.width > 500 ? 9 : 6, few ? 8 : 15) }
}
