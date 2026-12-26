/*
 * The arrangements of the site skeleton. A module keeps its number from one arrangement to the next, so it slides to its new place.
 * Positions are shares of the frame, x to the right and y down.
 */
import type { PartId } from '../../site/config'

/** paper, ink, red, soft, line, white */
export type Tone = 0 | 1 | 2 | 3 | 4 | 5
export interface Module { x: number; y: number; w: number; h: number; tone: Tone; /** Corner, in shares of the frame's height. */ r?: number }
export interface Layout {
  /** Width of the frame for a height of 1. */
  wide: number
  tone: Tone
  /** The large panels, at most 8. */
  panels: (Module | null)[]
  /** Modules that dock into the panels and push a rounded notch out of them, at most 6. */
  docks: (Module | null)[]
  /** What lies on top: words, buttons, dots. At most 26. */
  bits: (Module | null)[]
  /** Something round that has come out of the page: middle and radius. */
  ball?: [x: number, y: number, r: number]
}
const m = (x: number, y: number, w: number, h: number, tone: Tone, r?: number): Module => ({ x, y, w, h, tone, r })
/** Lines of text as bars. */
const lines = (x: number, y: number, h: number, gap: number, tone: Tone, ...w: number[]) => w.map((v, i) => m(x, y + i * (h + gap), v, h, tone, 1))
const row = (n: number, x: number, y: number, w: number, h: number, gap: number, tone: Tone, r = 1) => Array.from({ length: n }, (_, i) => m(x + i * (w + gap), y, w, h, tone, r))

/** One page: a tall opening, three cards, a footer. */
const single: Layout = {
  wide: 0.8, tone: 5,
  panels: [m(0.03, 0.024, 0.94, 0.46, 2), m(0.03, 0.508, 0.297, 0.21, 1), m(0.351, 0.508, 0.297, 0.21, 3), m(0.673, 0.508, 0.297, 0.21, 1), m(0.03, 0.742, 0.94, 0.234, 1), null, null, null],
  docks: [m(0.62, 0.024, 0.35, 0.062, 1, 1), m(0.03, 0.395, 0.34, 0.089, 1, 1), null, null, null, null],
  bits: [...row(3, 0.665, 0.047, 0.075, 0.016, 0.02, 0), ...lines(0.09, 0.13, 0.05, 0.017, 0, 0.58, 0.46, 0.3), m(0.075, 0.425, 0.17, 0.028, 0, 1), m(0.29, 0.419, 0.05, 0.04, 2, 1), m(0.7, 0.4, 0.2, 0.012, 0, 1), m(0.7, 0.425, 0.13, 0.012, 0, 1),
    m(0.055, 0.665, 0.16, 0.022, 0, 1), m(0.377, 0.665, 0.16, 0.022, 1, 1), m(0.7, 0.665, 0.16, 0.022, 0, 1), ...lines(0.09, 0.79, 0.034, 0.014, 0, 0.44, 0.33), m(0.09, 0.915, 0.18, 0.012, 3, 1), m(0.66, 0.83, 0.24, 0.06, 2, 1)],
}
/** Six pages: the open one in front, the others as tabs beside it. */
const pages: Layout = {
  wide: 1.34, tone: 5,
  panels: [m(0.018, 0.024, 0.69, 0.6, 1), m(0.018, 0.648, 0.335, 0.328, 3), m(0.371, 0.648, 0.337, 0.328, 2), m(0.726, 0.024, 0.256, 0.172, 3), m(0.726, 0.219, 0.256, 0.172, 1), m(0.726, 0.414, 0.256, 0.172, 3), m(0.726, 0.609, 0.256, 0.172, 2), m(0.726, 0.804, 0.256, 0.172, 1)],
  docks: [m(0.018, 0.024, 0.32, 0.088, 0, 1), m(0.53, 0.536, 0.178, 0.088, 2, 1), null, null, null, null],
  bits: [...row(4, 0.04, 0.057, 0.055, 0.022, 0.012, 1), ...lines(0.055, 0.26, 0.066, 0.022, 0, 0.42, 0.34, 0.2), m(0.055, 0.55, 0.1, 0.018, 3, 1), m(0.572, 0.569, 0.094, 0.022, 0, 1),
    m(0.745, 0.06, 0.12, 0.024, 1, 1), m(0.745, 0.255, 0.15, 0.024, 0, 1), m(0.745, 0.45, 0.1, 0.024, 1, 1), m(0.745, 0.645, 0.14, 0.024, 0, 1), m(0.745, 0.84, 0.11, 0.024, 0, 1), ...lines(0.05, 0.7, 0.034, 0.016, 1, 0.2, 0.14), m(0.05, 0.89, 0.12, 0.016, 1, 1), ...lines(0.403, 0.7, 0.034, 0.016, 0, 0.21, 0.13)],
}
/** One thing to turn, with its controls docked around it. */
const turning: Layout = {
  wide: 1.34, tone: 1,
  panels: [m(0.018, 0.024, 0.964, 0.952, 0), null, null, null, null, null, null, null],
  docks: [m(0.018, 0.024, 0.26, 0.09, 1, 1), m(0.8, 0.024, 0.182, 0.09, 2, 1), m(0.018, 0.62, 0.2, 0.356, 1), m(0.62, 0.862, 0.362, 0.114, 1, 1), m(0.926, 0.33, 0.056, 0.34, 1, 1), null],
  bits: [...row(3, 0.045, 0.058, 0.055, 0.022, 0.014, 0), m(0.835, 0.057, 0.112, 0.024, 0, 1), ...lines(0.065, 0.21, 0.066, 0.022, 1, 0.31, 0.25), m(0.065, 0.42, 0.18, 0.014, 4, 1), m(0.065, 0.45, 0.13, 0.014, 4, 1),
    m(0.044, 0.66, 0.063, 0.085, 2, 1), m(0.128, 0.66, 0.063, 0.085, 0, 1), m(0.044, 0.77, 0.063, 0.085, 3, 1), m(0.128, 0.77, 0.063, 0.085, 5, 1), m(0.044, 0.905, 0.12, 0.022, 0, 1), m(0.655, 0.911, 0.21, 0.016, 4, 1), m(0.75, 0.892, 0.04, 0.054, 2, 1), m(0.9, 0.9, 0.05, 0.038, 0, 1), m(0.942, 0.38, 0.024, 0.032, 0, 1), m(0.942, 0.48, 0.024, 0.032, 2, 1), m(0.942, 0.58, 0.024, 0.032, 0, 1)],
  ball: [0.56, 0.47, 0.29],
}
/** A shop: goods, a bag docked into the page, and the numbers behind it. */
const shop: Layout = {
  wide: 1.34, tone: 5,
  panels: [m(0.018, 0.024, 0.632, 0.3, 1), m(0.018, 0.348, 0.198, 0.302, 3), m(0.235, 0.348, 0.198, 0.302, 2), m(0.452, 0.348, 0.198, 0.302, 3), m(0.018, 0.674, 0.198, 0.302, 1), m(0.235, 0.674, 0.198, 0.302, 3), m(0.452, 0.674, 0.198, 0.302, 1), m(0.668, 0.024, 0.314, 0.952, 1)],
  docks: [m(0.452, 0.024, 0.198, 0.09, 0, 1), m(0.668, 0.884, 0.314, 0.092, 2, 1), m(0.9, 0.024, 0.082, 0.11, 2, 1), null, null, null],
  bits: [...lines(0.05, 0.1, 0.05, 0.02, 0, 0.27, 0.19), m(0.05, 0.27, 0.09, 0.016, 3, 1), m(0.48, 0.058, 0.142, 0.022, 1, 1), m(0.038, 0.59, 0.1, 0.022, 1, 1), m(0.255, 0.59, 0.12, 0.022, 0, 1), m(0.472, 0.59, 0.09, 0.022, 1, 1), m(0.038, 0.916, 0.12, 0.022, 0, 1), m(0.255, 0.916, 0.1, 0.022, 1, 1), m(0.472, 0.916, 0.11, 0.022, 0, 1),
    m(0.7, 0.075, 0.13, 0.03, 0, 1), m(0.7, 0.49, 0.036, 0.15, 3), m(0.752, 0.42, 0.036, 0.22, 3), m(0.804, 0.455, 0.036, 0.185, 3), m(0.856, 0.33, 0.036, 0.31, 2), m(0.908, 0.38, 0.036, 0.26, 3), m(0.7, 0.7, 0.244, 0.012, 4, 1), m(0.7, 0.74, 0.17, 0.02, 0, 1), m(0.7, 0.79, 0.21, 0.02, 3, 1), m(0.75, 0.919, 0.15, 0.024, 0, 1), m(0.926, 0.062, 0.03, 0.036, 0, 1),
    m(0.087, 0.42, 0.06, 0.08, 1, 1), m(0.304, 0.42, 0.06, 0.08, 0, 0.012), m(0.521, 0.42, 0.06, 0.08, 2, 0.012), m(0.087, 0.746, 0.06, 0.08, 2, 0.012), m(0.304, 0.746, 0.06, 0.08, 1, 0.012), m(0.521, 0.746, 0.06, 0.08, 0, 1)],
}

export const LAYOUTS: Record<string, Layout> = { single, pages, turning, shop }

/* ---------- the layout a visitor puts together ---------- */
const TALL: Record<PartId, number> = { about: 1, menu: 1.1, gallery: 1.35, reviews: 0.95, map: 1.2, contact: 0.95, booking: 1.1, shop: 1.4, scene: 1.5, pages: 0.7 }
/** What each part looks like stays the same wherever it goes. */
const LOOKS: Record<PartId, Tone> = { about: 1, menu: 3, gallery: 1, reviews: 3, map: 3, contact: 2, booking: 1, shop: 1, scene: 0, pages: 3 }
/** Which panels and bits belong to which part, so that a card can be followed when its place changes. */
export class Places {
  private panels = new Map<string, number>(); private bits = new Map<string, number>()
  private used = new Set<string>()
  begin() { this.used.clear() }
  private take(all: Map<string, number>, key: string, from: number, to: number) { this.used.add(key); let n = all.get(key); if (n === undefined) { const taken = new Set(all.values()); n = from; while (n < to && taken.has(n)) n++; if (n >= to) return -1; all.set(key, n) } return n }
  panel(key: string) { return this.take(this.panels, 'p' + key, 1, 8) }
  bit(key: string) { return this.take(this.bits, 'b' + key, 5, 26) }
  /** Gives back what nobody asked for this time. */
  end() { for (const all of [this.panels, this.bits]) for (const k of [...all.keys()]) if (!this.used.has(k)) all.delete(k) }
}
export function own(parts: PartId[], places: Places): Layout {
  const out: Layout = { wide: 0.78, tone: 5, panels: Array(8).fill(null), docks: Array(6).fill(null), bits: Array(26).fill(null) }
  const sum = 1.7 + parts.reduce((a, p) => a + TALL[p], 0), gap = 0.016, unit = (1 - 0.044 - gap * parts.length) / sum
  let y = 0.022, part: PartId = 'about', nth = 0
  const add = (b: Module) => { const i = places.bit(part + nth++); if (i >= 0) out.bits[i] = b }, H0 = 1.7 * unit
  out.panels[0] = m(0.03, y, 0.94, H0, 2); out.docks[0] = m(0.64, y, 0.33, Math.min(0.06, H0 * 0.24), 1, 1)
  out.bits[0] = m(0.085, y + H0 * 0.34, 0.5, H0 * 0.15, 0, 1); out.bits[1] = m(0.085, y + H0 * 0.55, 0.36, H0 * 0.15, 0, 1); out.bits[2] = m(0.085, y + H0 * 0.8, 0.16, H0 * 0.08, 1, 1); out.bits[3] = m(0.69, y + Math.min(0.06, H0 * 0.24) * 0.38, 0.1, 0.012, 0, 1); out.bits[4] = m(0.82, y + Math.min(0.06, H0 * 0.24) * 0.38, 0.1, 0.012, 0, 1)
  y += H0 + gap
  // parts that are gone give their panels back before new ones ask
  places.begin(); for (const p of parts) places.panel(p); places.end(); places.begin()
  const slots = 7 - parts.length // panels to spare for parts that have several
  let spare = Math.max(0, slots)
  for (const p of parts) {
    part = p; nth = 0
    const h = TALL[p] * unit, tone = LOOKS[p], on: Tone = tone === 1 || tone === 2 ? 0 : 1
    const many = p === 'gallery' || p === 'reviews' ? 2 : 1
    const own_ = places.panel(p), more = many === 2 && spare > 0 ? places.panel(p + 2) : -1
    if (own_ >= 0 && more >= 0) { spare--; out.panels[own_] = m(0.03, y, p === 'gallery' ? 0.56 : 0.46, h, tone); out.panels[more] = m(p === 'gallery' ? 0.612 : 0.512, y, p === 'gallery' ? 0.358 : 0.458, h, tone === 1 ? 3 : 1) }
    else if (own_ >= 0) out.panels[own_] = m(0.03, y, 0.94, h, tone)
    if (p === 'about') { add(m(0.085, y + h * 0.26, 0.3, h * 0.17, on, 1)); add(m(0.5, y + h * 0.28, 0.4, h * 0.08, on, 1)); add(m(0.5, y + h * 0.48, 0.33, h * 0.08, on, 1)) }
    else if (p === 'gallery') { add(m(0.085, y + h * 0.78, 0.16, h * 0.09, on, 1)) }
    else if (p === 'menu') for (let i = 0; i < 3; i++) add(m(0.085, y + h * (0.2 + i * 0.24), 0.72 - i * 0.13, h * 0.11, on, 1))
    else if (p === 'reviews') { add(m(0.085, y + h * 0.3, 0.27, h * 0.14, on, 1)); add(m(0.565, y + h * 0.3, 0.24, h * 0.14, on === 0 ? 1 : 0, 1)) }
    else if (p === 'map') { add(m(0.62, y + h * 0.3, 0.07, h * 0.28, 2, 1)); add(m(0.085, y + h * 0.3, 0.24, h * 0.12, on, 1)) }
    else if (p === 'contact') { add(m(0.085, y + h * 0.25, 0.44, h * 0.2, 0, 1)); add(m(0.66, y + h * 0.36, 0.25, h * 0.3, 1, 1)) }
    else if (p === 'booking') for (let i = 0; i < 5; i++) add(m(0.085 + i * 0.17, y + h * 0.25, 0.13, h * 0.5, i === 3 ? 2 : on, 0.012))
    else if (p === 'shop') for (let i = 0; i < 4; i++) add(m(0.085 + i * 0.215, y + h * 0.18, 0.17, h * 0.64, i === 1 ? 2 : on, 0.016))
    else if (p === 'scene') { add(m(0.085, y + h * 0.32, 0.26, h * 0.13, 1, 1)); add(m(0.085, y + h * 0.54, 0.17, h * 0.08, 4, 1)); out.ball = [0.71, y + h * 0.48, h * 0.4] }
    else for (let i = 0; i < 4; i++) add(m(0.085 + i * 0.215, y + h * 0.3, 0.17, h * 0.4, i === 0 ? 2 : on, 1))
    y += h + gap
  }
  places.end()
  return out
}
