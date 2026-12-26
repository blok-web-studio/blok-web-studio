/*
 * Draws one arrangement of the blocks on its own, to be saved as a picture. Only for making files, never part of the site.
 * `npm run dev`, open /scripts/stills/?name=hero at the size the picture should have, and take a screenshot once the title says "ready".
 */
import { createStage } from '../../src/stage'
import { FORMS, INK, IVORY, RED, dice, type Shape } from '../../src/blocks/formations'
import * as THREE from 'three'

/* ---------- arrangements only the error pages use ---------- */
const DIGITS: Record<string, string[]> = { 4: ['1..1.', '1..1.', '1..1.', '11111', '...1.', '...1.', '...1.'], 0: ['.111.', '1...1', '1...1', '1...1', '1...1', '1...1', '.111.'], 5: ['11111', '1....', '1111.', '....1', '....1', '1...1', '.111.'] }
const FINE = 4
type Put = { x: number; y: number; z: number; s: [number, number, number]; c: THREE.Color }
const color = (c: string) => new THREE.Color(c)
function number(text: string, w: number, h: number, look: (digit: number, x: number, y: number, r: number) => string | null): Shape {
  const u = Math.min(w / (text.length * 6 - 1), h / 7) / FINE, r = dice(9), blocks: Put[] = [], W = (text.length * 6 - 1) * FINE
  ;[...text].forEach((ch, d) => DIGITS[ch].forEach((row, j) => [...row].forEach((on, i) => {
    if (on !== '1') return
    for (let b = 0; b < FINE; b++) for (let a = 0; a < FINE; a++) {
      const x = i * FINE + a, y = (6 - j) * FINE + b, c = look(d, x / (5 * FINE), y / (7 * FINE), r())
      if (c) { const deep = u * (3 + r() * 3); blocks.push({ x: (d * 6 * FINE + x + 0.5 - W / 2) * u, y: (y + 0.5 - 3.5 * FINE) * u, z: deep / 2, s: [u * 0.96, u * 0.96, deep], c: color(c) }) }
    }
  })))
  return { blocks, tilt: [0.06, -0.26, 0], round: 0.15 }
}
/** Loose blocks on a floor at the bottom of the box. */
function heap(s: Shape, n: number, x: number, wide: number, h: number, u: number, c: (r: number) => string) {
  const r = dice(40)
  for (let i = 0; i < n; i++) { const a = (r() + r() + r()) / 3 - 0.5, up = Math.max(0, 1 - Math.abs(a) * 3.2); s.blocks.push({ x: x + a * wide * 2, y: -h / 2 + u * (0.5 + Math.floor(r() * up * 7)), z: (r() - 0.3) * u * 9, s: [u * 0.95, u * 0.95, u * 0.95], c: color(c(r())) }) }
}
const more = {
  lost: ({ w, h }: { w: number; h: number }) => { const s = number('404', w, h, (d, x, y, r) => (d === 1 ? (x + y * 0.6 > 1.12 && r < 0.86 ? null : RED) : r < 0.03 ? IVORY : INK)); heap(s, 90, w * 0.1, w * 0.16, h, Math.min(w / 17, h / 7) / FINE, (r) => (r < 0.85 ? RED : INK)); return s },
  down: ({ w, h }: { w: number; h: number }) => { const s = number('500', w, h, (d, _x, y, r) => (d === 2 ? (y > 0.34 + r * 0.2 ? null : RED) : r < 0.03 ? RED : INK)); heap(s, 230, w * 0.3, w * 0.24, h, Math.min(w / 17, h / 7) / FINE, (r) => (r < 0.92 ? RED : IVORY)); return s },
  offline: ({ w, h }: { w: number; h: number }) => {
    const s: Shape = { blocks: [], tilt: [0.16, -0.34, 0], round: 0.15 }, u = w / 74, r = dice(12)
    for (let x = 0; x < 74; x++) for (let y = 0; y < 9; y++) { const gap = Math.abs(x - 37) - 7 + Math.sin(y * 1.9) * 2; if (gap < 0) continue; const loose = gap < 5 && r() < 0.35; if (loose && r() < 0.5) continue; const d = u * (4 + r() * 3); s.blocks.push({ x: (x - 36.5) * u, y: (y - 4) * u + (loose ? (r() - 0.5) * u * 3 : 0), z: d / 2, s: [u * 0.95, u * 0.95, loose ? u : d], c: color(gap < 4 ? RED : r() < 0.04 ? IVORY : INK) }) }
    heap(s, 34, 0, w * 0.1, h * 0.52, u, () => RED); return s
  },
}
Object.assign(FORMS, more)

/** Name of the file: arrangement, share of the width and height it fills, page colour. */
const STILLS: Record<string, [form: string, w: number, h: number, paper?: string, dark?: boolean]> = {
  hero: ['wall:0', 1.02, 1.02], 'w-glyphix': ['wall:1', 1.02, 1.02, '#0b0c0b', true], 'w-dewen': ['wall:2', 1.02, 1.02, '#0a1c15', true], 'w-wrenfield': ['wall:3', 1.02, 1.02, '#e4d6bd'],
  stream: ['stream', 1, 1.1], services: ['service:0', 0.8, 0.86], 's-business': ['service:1', 0.86, 0.86], 's-interactive': ['service:2', 0.86, 0.86], 's-custom': ['service:3', 0.86, 0.86],
  craft: ['craft:2', 0.86, 0.8, undefined, true], process: ['stairs', 0.8, 0.86], build: ['build', 0.8, 0.9], care: ['stacks', 0.86, 0.86], brief: ['word', 0.8, 0.5, undefined, true], og: ['word', 0.8, 0.5, undefined, true],
  lost: ['lost', 0.66, 0.74], down: ['down', 0.66, 0.74], offline: ['offline', 0.74, 0.74],
}
const name = new URLSearchParams(location.search).get('name') ?? 'hero', [form, w, h, paper, dark] = STILLS[name]
const box = document.createElement('div'); box.dataset.form = form
if (paper) box.dataset.paper = paper
if (dark) box.dataset.dark = ''
box.style.cssText = `position:absolute;left:${(innerWidth * (1 - w)) / 2}px;top:${(innerHeight * (1 - h)) / 2}px;width:${innerWidth * w}px;height:${innerHeight * h}px`
document.getElementById('main')!.append(box)
const stage = await createStage(document.getElementById('world')!, [])
stage.parts(['about', 'gallery', 'reviews', 'contact']); if (name === 'og') stage.finish(true)
stage.measure(); stage.start(false)
setTimeout(() => { document.title = 'ready' }, 500)
