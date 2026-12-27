/*
 * One sound for every thing on the site that can be touched. Each is made of the material the thing is made of, and is shaped by how it was touched:
 * where, how fast, which one of its neighbours, going up or coming down. Notes are always taken from the chord the music is on.
 */
import type { How } from './feel'

type Play = (t: number, k: number, pan: number, h: How, r: number) => void
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))

/** `chord` gives the steps from D that sound good right now, from low to high inside one octave. */
export function voices(c: BaseAudioContext, dry: AudioNode, room: AudioNode, chord: () => number[]) {
  const hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); { const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1 }
  let live = 0
  const rnd = (a: number, b: number) => a + Math.random() * (b - a), any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]
  /** Everything is played this much lower than it is written. Notes step down inside the chord instead, so that they stay in tune. */
  const DEEP = 0.78
  /** The i-th note of the chord, as it has to be written. */
  const note = (i: number, oct = 2) => { const s = chord(), n = Math.round(i) - 2, k = ((n % s.length) + s.length) % s.length; return 146.83 * 2 ** ((s[k] + 12 * (Math.floor(n / s.length) + oct)) / 12) / DEEP }

  /* ---------- the parts every sound is made of ---------- */
  function out(src: AudioScheduledSourceNode, g: GainNode, end: number, pan: number, wet: number) {
    const p = c.createStereoPanner(); p.pan.value = clamp(pan, -0.9, 0.9); g.connect(p); p.connect(dry)
    if (wet) { const w = c.createGain(); w.gain.value = wet * 1.6; p.connect(w); w.connect(room) }
    live++; src.onended = () => { live--; p.disconnect() }; src.stop(end)
  }
  const env = (g: GainNode, t: number, up: number, peak: number, down: number) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down) }
  const full = () => live > 72
  function tone(type: OscillatorType, from: number, to: number, t: number, up: number, peak: number, down: number, pan = 0, wet = 0) {
    if (full() || peak < 0.0008) return
    const o = c.createOscillator(), g = c.createGain(); from *= DEEP; to *= DEEP; o.type = type; o.frequency.setValueAtTime(from, t); if (from !== to) o.frequency.exponentialRampToValueAtTime(to, t + up + down); env(g, t, up, peak, down); o.connect(g); o.start(t); out(o, g, t + up + down + 0.02, pan, wet)
  }
  function noise(type: BiquadFilterType, from: number, to: number, q: number, t: number, up: number, peak: number, down: number, pan = 0, wet = 0) {
    if (full() || peak < 0.0008) return
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); from *= DEEP; to *= DEEP; s.buffer = hiss; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + up + down); env(g, t, up, peak, down); s.connect(f).connect(g); s.start(t, Math.random() * 0.9); out(s, g, t + up + down + 0.02, pan, wet)
  }

  /* ---------- materials ---------- */
  /** A key with a deep, soft bottom: a short knock, the body below it, and a breath of the cap on top. */
  function thock(t: number, k: number, pan: number, low = 1) {
    const p = low * rnd(0.94, 1.06)
    noise('bandpass', 1150 * p, 620 * p, 2.4, t, 0.001, 0.5 * k, 0.034, pan); tone('sine', 236 * p, 118 * p, t, 0.002, 0.62 * k, 0.085, pan, 0.05); tone('triangle', 430 * p, 300 * p, t, 0.001, 0.13 * k, 0.03, pan); noise('highpass', 5200, 4200, 0.7, t, 0.0008, 0.035 * k, 0.012, pan)
  }
  /** Glass that was touched. `hard` 0 is a fingertip, 1 a knock. */
  function glass(t: number, f: number, k: number, pan: number, ring = 0.22, hard = 0.5) {
    const d = rnd(0.995, 1.005); tone('sine', f * d, f * d, t, 0.0015, 0.2 * k, ring, pan, 0.28); tone('sine', f * 2.76 * d, f * 2.76 * d, t, 0.001, 0.085 * k * (0.35 + hard), ring * 0.42, pan, 0.2); if (hard > 0.3) tone('sine', f * 5.4, f * 5.4, t, 0.0008, 0.03 * k * hard, ring * 0.16, pan)
    noise('bandpass', 5200 * d, 3600, 1.6, t, 0.0006, 0.09 * k * hard, 0.009, pan)
  }
  function wood(t: number, f: number, k: number, pan: number, dull = 0.4) {
    const d = rnd(0.98, 1.02) * f; tone('sine', d, d * 0.94, t, 0.0012, 0.3 * k, 0.055 + dull * 0.05, pan, 0.08); tone('sine', d * 2.57, d * 2.4, t, 0.001, 0.12 * k, 0.026, pan); noise('bandpass', d * 3.1, d * 2, 2.2, t, 0.0008, 0.24 * k, 0.014, pan)
  }
  /** A drop: the smaller it is, the higher it sings. */
  function drop(t: number, f: number, k: number, pan: number, long = 0.07, up = 1.9) { tone('sine', f, f * up, t, 0.004, 0.24 * k, long, pan, 0.25); tone('sine', f * 2.02, f * up * 1.7, t, 0.003, 0.045 * k, long * 0.5, pan) }
  function wire(t: number, f: number, k: number, pan: number, long = 0.7) { tone('triangle', f * 1.012, f, t, 0.0015, 0.17 * k, long, pan, 0.35); tone('sawtooth', f * 2.003, f * 2, t, 0.001, 0.02 * k, long * 0.3, pan, 0.2); tone('sine', f * 3.01, f * 3, t, 0.001, 0.05 * k, long * 0.42, pan, 0.2); noise('bandpass', f * 6, f * 3, 1.5, t, 0.0008, 0.07 * k, 0.012, pan) }
  /** A sheet that is lifted or laid down: a few soft crackles inside a breath. */
  function paper(t: number, k: number, pan: number, long = 0.12, bright = 1, way = 1) {
    noise('bandpass', (way > 0 ? 1500 : 3200) * bright, (way > 0 ? 3400 : 1300) * bright, 0.8, t, long * 0.35, 0.16 * k, long * 0.65, pan, 0.1)
    for (let i = 0, n = 2 + Math.round(long * 14); i < n; i++) noise('bandpass', rnd(2400, 5600) * bright, rnd(1800, 3600) * bright, 2.5, t + Math.random() * long * 0.85, 0.0012, rnd(0.08, 0.26) * k, rnd(0.006, 0.02), pan + rnd(-0.12, 0.12))
  }
  /** Graphite on paper, in as many strokes as the way is long. */
  function pencil(t: number, k: number, pan: number, long: number, way = 1) {
    const n = Math.max(1, Math.round(long / 0.075)); for (let i = 0; i < n; i++) { const up = (i % 2 ? -1 : 1) * way > 0; noise('bandpass', (up ? 2300 : 3300) * rnd(0.92, 1.08), (up ? 3500 : 2100) * rnd(0.92, 1.08), 3.4, t + (i * long) / n, 0.014, 0.3 * k * rnd(0.75, 1), (long / n) * 0.72, pan + (i / n - 0.5) * 0.35 * way) }
  }
  function coin(t: number, k: number, pan: number, f = 2350) { const d = rnd(0.985, 1.015) * f; tone('sine', d, d, t, 0.001, 0.09 * k, 0.24, pan, 0.25); tone('sine', d * 1.504, d * 1.504, t, 0.001, 0.07 * k, 0.17, pan, 0.2); tone('sine', d * 2.61, d * 2.61, t, 0.0008, 0.028 * k, 0.07, pan); noise('highpass', 6000, 5200, 0.8, t, 0.0006, 0.05 * k, 0.008, pan) }
  /** A small switch of plastic. */
  function click(t: number, k: number, pan: number, f = 2300) { noise('bandpass', f * rnd(0.93, 1.07), f * 0.62, 4, t, 0.0007, 0.62 * k, 0.014, pan); tone('square', f * 0.31, f * 0.24, t, 0.0007, 0.05 * k, 0.012, pan) }
  function rubber(t: number, k: number, pan: number, f = 150, way = 1) { tone('sine', way > 0 ? f : f * 1.55, way > 0 ? f * 1.55 : f, t, 0.012, 0.3 * k, 0.14, pan, 0.1); tone('triangle', way > 0 ? f * 2 : f * 3, way > 0 ? f * 3 : f * 2, t, 0.01, 0.055 * k, 0.09, pan) }
  /** Air that is pushed aside. */
  function air(t: number, k: number, pan: number, from: number, to: number, up = 0.12, down = 0.22, wet = 0.2) { noise('bandpass', from, to, 0.9, t, up, 0.16 * k, down, pan, wet) }
  function run(n: number, gap: number, f: (i: number, at: number) => void, t: number, loose = 0.15) { for (let i = 0; i < n; i++) f(i, t + i * gap + rnd(0, gap * loose)) }

  /* ---------- the ten parts someone can put into a site, each with a word of its own ---------- */
  const PARTS: Record<string, (t: number, k: number, p: number, more: boolean) => void> = {
    // a person clears their throat: two warm vowels
    about: (t, k, p, m) => { tone('triangle', note(1, 1), note(1, 1) * 1.02, t, 0.02, 0.2 * k, 0.13, p, 0.2); if (m) tone('triangle', note(3, 1), note(3, 1) * 0.99, t + 0.13, 0.02, 0.2 * k, 0.2, p, 0.25) },
    // a fork against a glass
    menu: (t, k, p, m) => { coin(t, 0.9 * k, p, 2900); if (m) glass(t + 0.075, note(4, 3), 0.8 * k, p, 0.5, 0.7) },
    // the shutter of a camera
    gallery: (t, k, p, m) => { click(t, 0.9 * k, p, 3100); if (m) { noise('bandpass', 1900, 900, 1.6, t + 0.028, 0.004, 0.16 * k, 0.05, p); click(t + 0.092, 1.1 * k, p, 2100) } },
    // five stars, one after the other
    reviews: (t, k, p, m) => run(m ? 5 : 2, 0.062, (i, at) => glass(at, note(i * 1 + 2, 3), (0.5 + i * 0.07) * k, p + (i - 2) * 0.09, 0.2, 0.3), t, 0),
    // a ping that finds the place
    map: (t, k, p, m) => { tone('sine', note(3, 3), note(3, 3), t, 0.002, 0.15 * k, 0.4, p, 0.6); if (m) tone('sine', note(3, 3), note(3, 3) * 0.995, t + 0.27, 0.002, 0.055 * k, 0.45, p + 0.3, 0.9) },
    // two keys of a telephone
    contact: (t, k, p, m) => run(m ? 2 : 1, 0.105, (i, at) => { tone('sine', [770, 852][i], [770, 852][i], at, 0.004, 0.09 * k, 0.07, p); tone('sine', [1336, 1477][i], [1336, 1477][i], at, 0.004, 0.08 * k, 0.07, p) }, t, 0),
    // tick, tock
    booking: (t, k, p, m) => { wood(t, 1500, 0.7 * k, p, 0); if (m) wood(t + 0.15, 1120, 0.7 * k, p, 0.1) },
    // the drawer of a till
    shop: (t, k, p, m) => { coin(t, 0.8 * k, p, 2100); if (m) { coin(t + 0.05, 0.7 * k, p + 0.1, 2700); noise('bandpass', 480, 900, 1.2, t + 0.07, 0.03, 0.2 * k, 0.09, p); thock(t + 0.17, 0.3 * k, p, 0.95) } },
    // something turns in the light
    scene: (t, k, p, m) => run(m ? 6 : 2, 0.042, (i, at) => glass(at, note(2 + i * 1.5, 2), (0.65 - i * 0.05) * k, p + Math.sin(i * 1.3) * 0.4, 0.34, 0.15), t, 0.1),
    // sheets on a pile
    pages: (t, k, p, m) => run(m ? 3 : 1, 0.085, (i, at) => paper(at, (1.5 - i * 0.2) * k, p + i * 0.08, 0.07, 1 - i * 0.08), t),
  }
  /** The kinds of project in the brief. */
  const KINDS: Record<string, (t: number, k: number, p: number, more: boolean) => void> = {
    'one-page': (t, k, p) => paper(t, 1.7 * k, p, 0.15, 0.95),
    business: (t, k, p, m) => run(m ? 3 : 1, 0.07, (i, at) => wood(at, 330 + i * 95, 0.8 * k, p + i * 0.07, 0.6), t),
    interactive: (t, k, p, m) => PARTS.scene(t, k, p, m),
    custom: (t, k, p, m) => run(m ? 4 : 1, 0.055, (i, at) => { click(at, 0.6 * k, p, 1700 + (i % 2) * 700); if (i === 3) wire(at, note(4, 1), 0.7 * k, p, 0.4) }, t),
    redesign: (t, k, p, m) => { pencil(t, 1.3 * k, p, m ? 0.2 : 0.07, -1); if (m) thock(t + 0.21, 0.45 * k, p, 1.05) },
    other: (t, k, p, m) => { drop(t, note(1, 1), 0.8 * k, p, 0.09, 1.1); if (m) drop(t + 0.13, note(3, 1), 0.9 * k, p + 0.1, 0.16, 1.45) },
  }
  /** Where a page leads: three notes and a material of its own. */
  const PAGES: Record<string, [number[], (t: number, f: number, k: number, p: number) => void]> = {
    home: [[0, 2, 4], (t, f, k, p) => glass(t, f, k, p, 0.5, 0.5)], services: [[0, 1, 2], (t, f, k, p) => { thock(t, 0.5 * k, p, f / 900); glass(t, f, 0.5 * k, p, 0.3, 0.2) }],
    work: [[4, 2, 3], (t, f, k, p) => { paper(t, 0.8 * k, p, 0.08); glass(t, f, 0.6 * k, p, 0.4, 0.2) }], process: [[0, 3, 5], (t, f, k, p) => wire(t, f / 2, 1.1 * k, p, 0.8)],
    build: [[0, 0, 3], (t, f, k, p) => wood(t, f, 1.1 * k, p, 0.4)], pricing: [[2, 3, 5], (t, f, k, p) => coin(t, 1.1 * k, p, f * 2.2)],
    brief: [[0, 2, 5], (t, f, k, p) => { pencil(t, 0.8 * k, p, 0.07); tone('triangle', f, f, t, 0.006, 0.12 * k, 0.4, p, 0.4) }], guides: [[1, 2, 1], (t, f, k, p) => { paper(t, 1.1 * k, p, 0.07, 0.8); wood(t, f * 0.6, 0.6 * k, p, 0.8) }],
    glyphix: [[0, 4, 5], (t, f, k, p) => tone('square', f, f, t, 0.003, 0.03 * k, 0.12, p, 0.4)], wrenfield: [[0, 1, 3], (t, f, k, p) => wood(t, f * 0.7, 1.2 * k, p, 0.8)], dewen: [[5, 3, 4], (t, f, k, p) => drop(t, f, k, p, 0.12, 1.25)],
  }
  /** A site of ours, touched: dots of light, a wooden blind, wet glass. */
  function site(name: string, t: number, k: number, p: number, h: How) {
    if (name === 'glyphix') run(4, 0.032, (i, at) => tone('square', note(i + (h.y ?? 0) * 3, 2), note(i + (h.y ?? 0) * 3, 2), at, 0.002, 0.024 * k, 0.05, p + i * 0.08, 0.25), t, 0)
    else if (name === 'wrenfield') run(4, 0.034, (i, at) => wood(at, (520 + i * 60) * (1 + (h.y ?? 0) * 0.18), 0.55 * k, p + i * 0.09 * (h.way ?? 1), 0.3), t)
    else if (name === 'dewen') run(3, 0.055, (i, at) => drop(at, note(any([0, 2, 3]) + i + (h.y ?? 0) * 2, 2), 0.6 * k, p + rnd(-0.2, 0.2), rnd(0.05, 0.11), rnd(1.4, 2.1)), t, 0.6)
    else paper(t, 1.2 * k, p, 0.12)
  }
  /** Where a key lies on a keyboard: its row from the top and its place from left to right. */
  const ROWS = ['1234567890-=', 'qwertyuıiopğü', 'asdfghjklşi,', 'zxcvbnmöç.'], keyAt = (ch: string) => { const l = ch.toLowerCase(); for (const [row, s] of ROWS.entries()) { const i = s.indexOf(l); if (i >= 0) return [row, i / (s.length - 1)] } return [1.5, Math.random()] }

  /* ---------- the sounds ---------- */
  const over = (h: How) => h.phase === 'over'
  const V = {
    /* the frame of every page */
    // the pointer runs over the letters of the wordmark, and each is a block of its own size
    logo: (t, k, p, h) => { const n = h.n ?? 0; if (over(h)) { if (n > 3) drop(t, note(5, 2), 0.55 * k, p, 0.09); else glass(t, note(n + 1, 2), 0.5 * k, p + n * 0.06, 0.2, 0.35) } else run(5, 0.045, (i, at) => (i === 4 ? drop(at + 0.03, note(5, 2), 0.9 * k, p + 0.3, 0.12) : thock(at, (0.55 - i * 0.05) * k, p + i * 0.07, 1.15 - i * 0.07)), t) },
    // a rubber lip: it gives under the pointer and springs back
    menu: (t, k, p, h) => rubber(t, (over(h) ? 0.3 : 0.7) * k, p, 190 + (h.x ?? 0) * 30, h.phase === 'out' ? -1 : 1),
    menuOpen: (t, k, _p, h, r) => { rubber(t, 0.8 * k, 0.5, 128); air(t, 1 * k, 0.3, 330, 1700 + r * 200, 0.2, 0.26); run(h.of ?? 6, 0.052, (i, at) => glass(at + 0.24, note((h.of ?? 6) - i, 1), 0.24 * k, 0.45 - i * 0.05, 0.16, 0.1), t); thock(t + 0.46, 0.5 * k, 0.35, 0.78) },
    menuShut: (t, k, _p, h) => { air(t, 0.8 * k, 0.4, 1500, 330, 0.09, 0.24); rubber(t + 0.02, 0.55 * k, 0.5, 150, -1); run(3, 0.05, (i, at) => glass(at, note(2 - i + (h.n ?? 0), 1), 0.16 * k, 0.4, 0.09, 0.1), t); thock(t + 0.27, 0.42 * k, 0.55, 1.02) },
    // the entries stand on a scale, the first on top, each in the voice of its page
    menuItem: (t, k, p, h) => { const [m, f] = PAGES[h.name ?? 'home'] ?? PAGES.home, base = (h.of ?? 6) - (h.n ?? 0); if (over(h)) f(t, note(base, 2), 0.42 * k, p); else run(2, 0.075, (i, at) => f(at, note(base + (i ? m[1] : 0), 2), 0.75 * k, p), t, 0) },
    // two languages, two vowels
    lang: (t, k, p, h) => { const tr = h.name === 'tr'; tone('triangle', note(tr ? 3 : 1, 1), note(tr ? 4 : 0, 1), t, 0.012, (over(h) ? 0.09 : 0.2) * k, 0.12, p, 0.2); if (!over(h)) tone('triangle', note(tr ? 1 : 3, 1), note(tr ? 2 : 4, 1), t + 0.12, 0.012, 0.18 * k, 0.17, p, 0.3) },
    mail: (t, k, p, h) => { if (over(h)) paper(t, 0.8 * k, p, 0.1, 1.05); else { paper(t, 1.6 * k, p, 0.13, 0.9); pencil(t + 0.12, 0.8 * k, p, 0.1); thock(t + 0.27, 0.3 * k, p, 1.25) } },
    // two bubbles of a chat
    chat: (t, k, p, h) => { drop(t, note(1 + (h.x ?? 0), 2), (over(h) ? 0.4 : 0.8) * k, p - 0.08, 0.06, 1.6); if (!over(h)) drop(t + 0.11, note(3, 2), 0.95 * k, p + 0.12, 0.08, 1.75) },
    // away from here: a door with the street behind it
    away: (t, k, p, h) => { if (h.name === 'instagram') { PARTS.gallery(t, (over(h) ? 0.4 : 1) * k, p, !over(h)); return } if (h.name === 'fiverr') { coin(t, (over(h) ? 0.45 : 0.9) * k, p); if (!over(h)) coin(t + 0.07, 0.8 * k, p + 0.1, 2850); return } if (over(h)) air(t, 0.35 * k, p, 900, 1900, 0.03, 0.08); else { click(t, 0.9 * k, p, 1500); air(t + 0.02, 1 * k, p, 500, 3200, 0.16, 0.4, 0.6); glass(t + 0.14, note(4, 2), 0.4 * k, p + 0.4, 0.5, 0.1) } },
    // a pencil is picked up along the whole button. Pressed, the paper gets a stamp
    brief: (t, k, p, h) => { if (over(h)) pencil(t, 0.75 * k, p, 0.09 + (h.big ?? 0.3) * 0.22, (h.x ?? -1) > 0 ? -1 : 1); else if (h.phase === 'up') { noise('bandpass', 900, 1700, 1.4, t, 0.008, 0.08 * k, 0.04, p); paper(t, 0.6 * k, p, 0.05) } else { thock(t, 0.95 * k, p, 0.7); noise('lowpass', 900, 300, 0.8, t, 0.002, 0.24 * k, 0.07, p); tone('triangle', note(0, 1), note(0, 1), t + 0.01, 0.004, 0.1 * k, 0.3, p, 0.4) } },
    // the letters of the running line go by under the pointer like sleepers under a train
    rail: (t, k, p, h) => { if (over(h)) wood(t, 210 + 60 * ((h.n ?? 0) % 2) + (h.fast ?? 0) * 90, 0.5 * k, p, 0.8); else { run(6, 0.05, (i, at) => wood(at, 230 + 50 * (i % 2), (0.8 - i * 0.1) * k, p + i * 0.1, 0.7), t); pencil(t + 0.1, k, p, 0.25) } },
    // colour floods in from the place the pointer came from, and runs out again
    flood: (t, k, p, h) => { const f = note(1 + (h.x ?? 0) * 1.5, 1); if (over(h)) { noise('lowpass', 260, 1500 + (h.fast ?? 0) * 900, 1.4, t, 0.09, 0.16 * k, 0.2, p + (h.x ?? 0) * 0.2, 0.15); drop(t + 0.02, f, 0.5 * k, p, 0.12, 1.5); drop(t + 0.11, f * 1.5, 0.28 * k, p - (h.x ?? 0) * 0.2, 0.07) } else if (h.phase === 'out') { noise('lowpass', 1100, 220, 1.4, t, 0.03, 0.075 * k, 0.17, p); drop(t + 0.05, f, 0.2 * k, p, 0.1, 0.6) } else if (h.phase === 'down') { drop(t, f * 0.5, 1.25 * k, p, 0.15, 0.55); thock(t, 0.5 * k, p, 0.8); run(3, 0.05, (_, at) => drop(at + 0.07, note(rnd(3, 7), 2), 0.32 * k, p + rnd(-0.3, 0.3), 0.05), t, 0.8) } else drop(t, f, 0.45 * k, p, 0.07, 2.2) },
    // all the work at once: a hand of cards
    fan: (t, k, p, h) => run(over(h) ? 4 : 7, over(h) ? 0.034 : 0.026, (i, at) => { paper(at, (over(h) ? 0.6 : 1) * k, p + (i - 2) * 0.12, 0.03, 0.85 + i * 0.06); if (!over(h) && i === 6) thock(at, 0.6 * k, p, 0.85) }, t),
    // a window that opens on to something
    pane: (t, k, p, h) => { const f = note(2 + (h.x ?? 0) * 2, 2); if (over(h)) { glass(t, f, 0.3 * k, p, 0.15, 0.15); noise('bandpass', 700, 1300, 1.6, t, 0.03, 0.05 * k, 0.05, p) } else if (h.phase === 'up') glass(t, f * 1.5, 0.35 * k, p, 0.3, 0.2); else { thock(t, 0.6 * k, p, 1); glass(t + 0.012, f, 0.55 * k, p, 0.32, 0.5) } },
    // the large words that lead to another page, each in the voice of what waits there
    way: (t, k, p, h) => { const [m, f] = PAGES[h.name ?? 'services'] ?? PAGES.services; if (over(h)) { air(t, 0.35 * k, p, 420, 900 + (h.fast ?? 0) * 700, 0.05, 0.12); run(3, 0.07, (i, at) => f(at, note(m[i], 2), (0.42 - i * 0.05) * k, p + (i - 1) * 0.12), t, 0) } else run(3, 0.055, (i, at) => f(at, note(m[2 - i], 2), 0.8 * k, p), t, 0) },
    // a row of the guides: a page that is turned up by its corner
    leaf: (t, k, p, h) => { const b = 0.75 + ((h.n ?? 0) % 7) * 0.07; if (over(h)) paper(t, 0.95 * k, p, 0.09 + (h.big ?? 0.4) * 0.05, b, (h.way ?? 1) > 0 ? 1 : -1); else { paper(t, 1.7 * k, p, 0.2, b); wood(t + 0.03, 190, 0.6 * k, p, 1) } },
    // a link inside a sentence is underlined, and the line is as long as the words
    under: (t, k, p, h) => { if (over(h)) pencil(t, 0.5 * k, p, 0.06 + (h.big ?? 0.2) * 0.3, (h.x ?? -1) > 0 ? -1 : 1); else { click(t, 0.5 * k, p, 1900); pencil(t + 0.01, 0.9 * k, p, 0.07) } },
    // the lists at the foot of the page are small stones, higher the higher they stand
    pebble: (t, k, p, h) => { const f = note((h.of ?? 6) - (h.n ?? 0), 2); if (over(h)) glass(t, f, 0.34 * k, p, 0.12, 0.6); else { glass(t, f, 0.8 * k, p, 0.3, 0.9); thock(t, 0.4 * k, p, 1.1) } },
    // the last page pulls itself in from below
    onward: (t, k, p, h) => (over(h) ? air(t, 0.5 * k, p, 300, 800, 0.08, 0.16) : (thock(t, 0.8 * k, p, 0.7), air(t, k, p, 300, 1600, 0.2, 0.2))),
    any: (t, k, p, h) => (over(h) ? click(t, 0.35 * k, p, 1700 + (h.x ?? 0) * 200) : h.phase === 'up' ? thock(t, 0.22 * k, p, 1.45) : thock(t, 0.6 * k, p, 0.9)),

    /* moving through the site */
    go: (t, k, _p, h) => { const [m, f] = PAGES[h.name ?? 'home'] ?? PAGES.home; noise('lowpass', 220, 2100, 0.8, t, 0.4, 0.2 * k, 0.4, 0, 0.4); tone('sine', 74, 147, t, 0.3, 0.2 * k, 0.45, 0, 0.3); run(3, 0.13, (i, at) => f(at + 0.24, note(m[i], 2), 0.55 * k, (i - 1) * 0.3), t, 0) },
    land: (t, k, _p, h) => { const [m, f] = PAGES[h.name ?? 'home'] ?? PAGES.home; noise('lowpass', 1500, 180, 0.8, t, 0.03, 0.12 * k, 0.4, 0, 0.3); thock(t + 0.05, 0.5 * k, 0, 0.62); f(t + 0.1, note(m[2], 1), 0.35 * k, 0) },
    back: (t, k) => { noise('lowpass', 1700, 240, 0.8, t, 0.05, 0.14 * k, 0.32, -0.3, 0.3); run(3, 0.07, (i, at) => glass(at, note(4 - i * 2, 1), 0.35 * k, 0.2 - i * 0.25, 0.2, 0.2), t, 0) },
    // pulled past its top the page is a membrane, past its end a spring that is wound up notch by notch
    pull: (t, k, _p, h) => (h.way! > 0 ? (tone('sine', 150, 92, t, 0.05, 0.16 * k, 0.24, 0, 0.2), rubber(t, 0.35 * k, 0, 96, -1)) : (noise('bandpass', 260, 420, 2, t, 0.05, 0.12 * k, 0.16), rubber(t, 0.4 * k, 0, 88))),
    notch: (t, k, _p, h) => { const f = h.big ?? 0; wood(t, 260 + f * 520, (0.35 + f * 0.5) * k, (f - 0.5) * 0.7, 0.6 - f * 0.5); if (f > 0.55) glass(t, note(f * 8, 2), (f - 0.4) * 0.5 * k, (f - 0.5) * 0.7, 0.14, 0.2) },
    slack: (t, k) => { rubber(t, 0.5 * k, 0, 105, -1); run(4, 0.06, (i, at) => wood(at, 420 - i * 60, (0.35 - i * 0.07) * k, 0.2 - i * 0.12, 0.6), t) },
    // a jump to a place on the same page, up or down
    jump: (t, k, _p, h) => { const up = (h.way ?? -1) > 0; air(t, 0.7 * k, 0, up ? 420 : 1600, up ? 1700 : 380, 0.12, 0.3); run(3, 0.08, (i, at) => glass(at + 0.05, note(up ? i * 2 : 4 - i * 2, 2), 0.28 * k, 0, 0.2, 0.2), t, 0) },
    // nothing is there but the paper itself, or the dark stone of the footer
    ground: (t, k, p, h) => { if (h.name === 'stone') { wood(t, 150 + (h.high ?? 0.5) * 60, 0.7 * k, p, 1); noise('bandpass', 1700, 900, 2, t, 0.001, 0.08 * k, 0.03, p, 0.3) } else if (h.name === 'red') { rubber(t, 0.45 * k, p, 120 + (h.high ?? 0.5) * 60); } else { tone('sine', 118 + (h.high ?? 0.5) * 55, 84, t, 0.003, 0.3 * k, 0.09, p, 0.1); paper(t, 0.6 * k, p, 0.04, 0.7) } },
    // the paper lifts in tiles behind a fast pointer
    tiles: (t, k, p, h) => noise('bandpass', 500 + (h.high ?? 0.5) * 500, 340, 1.6, t, 0.006, 0.09 * k * (0.3 + (h.fast ?? 0.5)), 0.03, p),
    mark: (t, k, p, h) => noise('bandpass', 1500, 2100 + (h.big ?? 0) * 700, 1.2, t, 0.05 + (h.big ?? 0) * 0.1, 0.1 * k, 0.05, p),
    copy: (t, k, p) => { click(t, 0.7 * k, p, 2600); paper(t + 0.05, 0.9 * k, p, 0.05); click(t + 0.1, 0.8 * k, p, 1900) },

    /* numbers and letters that turn */
    drum: (t, k, p, h, r) => { noise('bandpass', 1900 + (h.big ?? 0.5) * 900 + r * 220, 1400, 5, t, 0.0008, 0.09 * k, 0.014, p); if ((h.big ?? 0) >= 1) wood(t, 700, 0.35 * k, p, 0.3) },
    count: (t, k, p, h) => { coin(t, 0.28 * k, p, 1500 + (h.big ?? 0.5) * 1700); if ((h.big ?? 0) >= 1 && h.phase === 'up') { coin(t + 0.02, 0.6 * k, p, 2100); coin(t + 0.09, 0.5 * k, p, 2800) } },
    letter: (t, k, p, h) => noise('bandpass', 1500 + (h.big ?? 0.5) * 1800, 1300, 6, t, 0.0008, 0.1 * k, 0.012, p + ((h.big ?? 0.5) - 0.5) * 0.3),

    /* the builder */
    chip: (t, k, p, h) => { const part = PARTS[h.name ?? 'about'] ?? PARTS.about; if (over(h)) part(t, 0.42 * k, p, false); else if (h.phase === 'down') click(t, 0.7 * k, p, 1500); else if ((h.way ?? 1) > 0) { part(t, 0.85 * k, p, true); thock(t + 0.2, 0.75 * k, 0.4, 0.95 - (h.n ?? 0) * 0.03) } else { rubber(t, 0.6 * k, p, 230, -1); part(t + 0.04, 0.28 * k, p, false); air(t + 0.03, 0.6 * k, 0.3, 1400, 420, 0.03, 0.14) } },
    // a plate moves up or down in its rail, higher rows sound higher
    shift: (t, k, p, h) => { const up = (h.way ?? 1) > 0, row = (h.of ?? 3) - (h.n ?? 0), f = 280 + row * 45; if (over(h)) { click(t, 0.35 * k, p, up ? 2300 : 1500); return } if (h.phase === 'down') { click(t, 0.7 * k, p, up ? 2100 : 1500); return } run(4, 0.026, (i, at) => click(at, 0.45 * k, p, up ? 1300 + i * 260 : 2100 - i * 260), t); wood(t + 0.13, up ? f * 1.2 : f * 0.9, 0.9 * k, p, 0.6); thock(t + 0.15, 0.45 * k, 0.3, up ? 1.05 : 0.85) },
    // as many plates are shuffled as there are
    shuffle: (t, k, p, h) => { const n = (h.of ?? 3) * 2; if (over(h)) { run(3, 0.03, (i, at) => wood(at, 520 + i * 60, 0.28 * k, p, 0.2), t); return } run(n, 0.3 / n, (i, at) => wood(at, 380 + ((i * 7) % 5) * 85, (0.45 + (i / n) * 0.2) * k, p + ((i % 2) - 0.5) * 0.7, 0.3), t, 0.7); run(h.of ?? 3, 0.045, (i, at) => thock(at + 0.36, (0.5 - i * 0.03) * k, 0.3, 1.1 - i * 0.05), t) },
    carry: (t, k, p, h) => { if (over(h)) run(3, 0.045, (i, at) => wood(at, 300 + i * 70, 0.3 * k, p, 0.6), t); else { run(4, 0.045, (i, at) => thock(at, 0.55 * k, p, 1.1 - i * 0.08), t); air(t + 0.18, k, p, 400, 1900, 0.14, 0.3, 0.4) } },
    // the model of a site puts itself together from its plates
    plates: (t, k, p, h) => { air(t, 0.6 * k, p, 900, 380, 0.07, 0.16); run(Math.min(6, h.of ?? 3), 0.07, (i, at) => { thock(at + 0.27, (0.42 - i * 0.03) * k, p + (i % 2 ? 0.18 : -0.1), 0.85 + i * 0.07 + (h.n ?? 0) * 0.04); if (i > 1) glass(at + 0.34, note(i + (h.n ?? 0), 2), 0.14 * k, p, 0.12, 0.1) }, t, 0.3) },
    plate: (t, k, p, h) => { thock(t, 0.75 * k, p, 0.85 + (h.y ?? 0) * 0.25); glass(t + 0.01, note(2 + (h.y ?? 0) * 3, 1), 0.35 * k, p, 0.2, 0.2) },

    /* the brief */
    kind: (t, k, p, h) => (KINDS[h.name ?? 'other'] ?? PARTS.about)(t, (over(h) ? 0.4 : 0.95) * k, p, !over(h)),
    // the larger the budget, the more coins. Someone who is not sure lets one spin
    budget: (t, k, p, h) => { const n = (h.n ?? 0) + 1; if (h.name === 'not-sure') { if (over(h)) coin(t, 0.34 * k, p, 1900); else run(9, 0.05, (i, at) => coin(at - i * i * 0.0021, (0.62 - i * 0.055) * k, p + Math.sin(i) * 0.1, 1900 + i * 25), t, 0); return } if (over(h)) coin(t, 0.38 * k, p, 1750 + n * 190); else { run(n, 0.055, (i, at) => coin(at, (0.72 - i * 0.05) * k, p + i * 0.05, 1800 + ((i * 3) % 5) * 210), t, 0.4); thock(t + n * 0.055, (0.25 + n * 0.07) * k, p, 1.05 - n * 0.06) } },
    // B, L, O and K under the form
    step: (t, k, p, h) => { const f = note((h.n ?? 0) + 1, 2); if (over(h)) glass(t, f, 0.36 * k, p, 0.14, 0.3); else { thock(t, 0.6 * k, p, 0.85 + (h.n ?? 0) * 0.08); glass(t, f, 0.5 * k, p, 0.24, 0.5) } },
    // the next question slides in from the right, the one before from the left
    question: (t, k, _p, h) => { const w = h.way ?? 1; air(t, 0.75 * k, w * 0.35, w > 0 ? 420 : 1500, w > 0 ? 1500 : 420, 0.1, 0.2); run(3, 0.036, (i, at) => paper(at + 0.08, 0.5 * k, w * (0.3 - i * 0.15), 0.03), t); glass(t + 0.17, note((h.n ?? 0) + 1, 2), 0.38 * k, 0, 0.25, 0.2) },
    nextBtn: (t, k, p, h) => { if (over(h)) { air(t, 0.4 * k, p, 600, 1200, 0.03, 0.08); wood(t, 420 + (h.n ?? 0) * 50, 0.35 * k, p, 0.4) } else thock(t, 0.8 * k, p, 0.95) },
    backBtn: (t, k, p, h) => { if (over(h)) { air(t, 0.4 * k, p, 1200, 600, 0.03, 0.08); wood(t, 340, 0.35 * k, p, 0.4) } else thock(t, 0.65 * k, p, 0.78) },
    // each field has a paper of its own. The caret is set down on it
    field: (t, k, p, h) => { const b: Record<string, number> = { message: 0.75, name: 0.95, company: 0.85, email: 1.15, social: 1.25, code: 1.4 }, q = b[h.name ?? 'name'] ?? 1; if (over(h)) noise('bandpass', 1300 * q, 1700 * q, 1.4, t, 0.012, 0.13 * k, 0.03, p); else { click(t, 0.3 * k, p, 1700 * q); paper(t + 0.01, 0.5 * k, p, 0.05, q) } },
    // every key where it lies on the keyboard: left and right, and the upper rows a little brighter. Long keys are deeper
    key: (t, k, _p, h) => {
      const ch = h.name ?? 'a', body = h.big ?? 0.5
      if (ch === ' ') { thock(t, 0.3 * k, 0, 0.72); return }
      if (ch === 'back') { click(t, 0.3 * k, 0.45, 1300); noise('bandpass', 2100, 1100, 2, t + 0.012, 0.004, 0.08 * k, 0.03, 0.4); return }
      if (ch === 'enter') { thock(t, 0.34 * k, 0.45, 0.8); click(t + 0.05, 0.25 * k, 0.4, 1500); return }
      if (ch === 'paste') { paper(t, 0.9 * k, 0, 0.09); thock(t + 0.08, 0.4 * k, 0, 0.9); return }
      const [row, at] = keyAt(ch), up = ch !== ch.toLowerCase(); thock(t, (0.2 + body * 0.06) * k * rnd(0.85, 1.1), (at - 0.5) * 0.9, (1.32 - row * 0.09) * (up ? 0.9 : 1) + at * 0.05)
      if (/[@.!?]/.test(ch)) glass(t + 0.01, note(ch === '@' ? 4 : 2, 2), 0.16 * k, (at - 0.5) * 0.9, 0.1, 0.2)
    },
    // an answer that is complete gets its tick
    good: (t, k, p, h) => { pencil(t, 0.6 * k, p, 0.05, -1); pencil(t + 0.05, 0.9 * k, p, 0.08); glass(t + 0.09, note(3 + (h.n ?? 0), 2), 0.2 * k, p, 0.2, 0.1) },
    // no, and as often as something is missing
    no: (t, k, _p, h) => run(Math.min(3, 1 + (h.of ?? 1)), 0.1, (i, at) => { wood(at, 185 - i * 12, 0.9 * k, i % 2 ? 0.2 : -0.2, 1); tone('triangle', 147, 131, at, 0.004, 0.1 * k, 0.09, i % 2 ? 0.2 : -0.2) }, t, 0),
    ticket: (t, k, p, h) => { if (over(h)) paper(t, 0.6 * k, p, 0.05, 1.3); else run(9, 0.016, (i, at) => noise('bandpass', 2600 + i * 120, 2000, 3, at, 0.001, 0.16 * k, 0.012, p + i * 0.04), t, 0.5) },
    // the envelope is folded, closed, and off it goes
    sending: (t, k) => { paper(t, 1.6 * k, -0.2, 0.14, 0.9); paper(t + 0.15, 1.4 * k, 0.1, 0.1, 1.05, -1); thock(t + 0.27, 0.6 * k, 0, 0.85); air(t + 0.34, 1.1 * k, 0.2, 380, 2600, 0.24, 0.5, 0.7) },
    sent: (t, k) => { run(4, 0.1, (i, at) => { thock(at, (0.5 - i * 0.04) * k, (i - 1.5) * 0.3, 0.9 + i * 0.08); glass(at, note(i * 2, 2), 0.44 * k, (i - 1.5) * 0.3, 0.7, 0.3) }, t, 0); drop(t + 0.48, note(5, 1), 1.1 * k, 0.4, 0.14, 0.7); tone('triangle', note(0, 1), note(0, 1), t + 0.4, 0.02, 0.14 * k, 1.1, 0, 0.7) },
    fail: (t, k) => { air(t, 0.7 * k, 0.2, 1500, 300, 0.05, 0.3); wood(t + 0.2, 170, k, 0, 1); wood(t + 0.34, 150, 0.9 * k, 0, 1) },
    rewind: (t, k) => { run(8, 0.034, (i, at) => click(at, (0.3 + i * 0.05) * k, 0.5 - i * 0.12, 1200 + i * 190), t); paper(t + 0.3, 1.5 * k, -0.2, 0.16, 0.95, -1) },
    fresh: (t, k, p) => { paper(t, 1.5 * k, p, 0.18, 0.85, -1); paper(t + 0.19, 1.7 * k, p, 0.12, 1.1); thock(t + 0.3, 0.4 * k, 0, 1.05) },
    // a drawer for every question, the lower ones are heavier
    drawer: (t, k, p, h) => { const f = 1.25 - (h.n ?? 0) * 0.05; if (over(h)) wood(t, 420 * f, 0.34 * k, p, 0.5); else if (h.phase === 'down') wood(t, 300 * f, 0.6 * k, p, 0.7); else { const out_ = (h.way ?? 1) > 0; noise('bandpass', (out_ ? 300 : 700) * f, (out_ ? 760 : 280) * f, 1.8, t, 0.09, 0.22 * k, out_ ? 0.2 : 0.12, p, 0.1); if (out_) paper(t + 0.2, 0.7 * k, p, 0.08); else thock(t + 0.17, 0.6 * k, p, 0.8 * f) } },

    /* the scenes */
    // the blocks are the keys of a good keyboard: soft on the plain, full and deep on the red hill, and each row a little different
    cube: (t, k, p, h, r) => { const heat = h.big ?? 0; thock(t, (0.13 + heat * 0.17) * k * (1 - (h.fast ?? 0) * 0.3), p, 1.1 - heat * 0.2 + ((h.high ?? 0.5) - 0.5) * 0.22 + r * 0.05) },
    // all fingers come down at once, and the keys around them follow outwards
    wave: (t, k, p, h) => { const low = 0.92 + (h.high ?? 0.5) * 0.16; thock(t, 0.85 * k, p, 0.74); for (let i = 1; i <= 7; i++) for (const s of [-1, 1]) if (Math.abs(p + s * i * 0.18) < 1.1) thock(t + i * 0.052 * rnd(0.88, 1.12), (0.4 - i * 0.045) * k, p + s * i * 0.18, low + i * 0.035) },
    // the field lets go and becomes a stream, or comes back to stand
    pour: (t, k, _p, h) => { const down = (h.way ?? 1) > 0; noise('bandpass', down ? 420 : 900, down ? 950 : 380, 0.7, t, 0.7, 0.09 * k, 1.3, 0, 0.5); run(10, 0.12, (i, at) => thock(at, (0.2 - i * 0.012) * k, Math.sin(i * 1.7) * 0.6, down ? 1.15 - i * 0.035 : 0.8 + i * 0.03), t, 0.8); if (!down) thock(t + 1.15, 0.45 * k, 0, 0.78) },
    wet: (t, k, p, h) => (h.phase === 'over' ? (drop(t, note(1, 1), 0.7 * k, p, 0.11, 0.7), noise('lowpass', 500, 900, 1.2, t, 0.03, 0.07 * k, 0.08, p)) : h.phase === 'out' ? drop(t, note(2, 1), 0.45 * k, p, 0.09, 1.7) : drop(t, note(2 + (h.x ?? 0) * 3 + rnd(-1, 1), 2), (0.22 + (h.fast ?? 0) * 0.3) * k, p, rnd(0.035, 0.08), rnd(1.5, 2.3))),
    // a splash, deeper and wetter the more is already in motion
    splash: (t, k, p, h) => { const b = h.big ?? 0; drop(t, note(0, 1) * (1 - b * 0.3), (1 + b * 0.4) * k, p, 0.16 + b * 0.1, 0.6); noise('lowpass', 1900, 420, 0.9, t, 0.006, (0.16 + b * 0.12) * k, 0.2 + b * 0.12, p, 0.3); run(4 + Math.round(b * 5), 0.045, (_, at) => drop(at + 0.09, note(rnd(2, 9), 2), rnd(0.18, 0.42) * k, p + rnd(-0.45, 0.45), rnd(0.03, 0.08), rnd(1.5, 2.2)), t, 1) },
    // a field of strokes that all turn: reeds
    reeds: (t, k, p, h) => { const f = 1 + (h.y ?? 0) * 0.25; if (h.phase === 'down') { run(12, 0.034, (i, at) => noise('bandpass', (1500 + i * 130) * f, (2300 + i * 90) * f, 4, at, 0.006, (0.42 - i * 0.024) * k, 0.03, p + (h.x ?? 0) * 0.2 + (i % 2 ? 1 : -1) * i * 0.045), t); wire(t, note(1, 1), 0.5 * k, p, 0.5) } else noise('bandpass', (h.phase === 'over' ? 1300 : 1900 + (h.x ?? 0) * 500) * f, 2500 * f, 4.5, t, 0.007, (0.16 + (h.fast ?? 0) * 0.16) * k, 0.028, p) },
    // a piece of the large cube finds its place: the lower layer is heavier
    piece: (t, k, p, h) => { const y = h.n ?? 0; thock(t, (0.42 - y * 0.05) * k, p, 0.92 + y * 0.13); glass(t, note(3 + y * 2 + (h.of ?? 0), 1), 0.3 * k, p, 0.18, 0.4) },
    // a face turns. Which axis and which layer can be heard, and so can the way it goes
    face: (t, k, p, h) => { const a = h.n ?? 0, l = h.y ?? 0, w = h.way ?? 1, f = 1 + l * 0.12; noise('bandpass', (w > 0 ? 620 : 1300) * f, (w > 0 ? 1400 : 650) * f, 1.4 + a * 0.5, t, 0.06, 0.11 * k, 0.12, p + l * 0.15); run(3, 0.05, (i, at) => click(at + 0.02, 0.2 * k, p, (1300 + a * 330) * f + w * i * 160), t); thock(t + 0.18, 0.5 * k, p + l * 0.15, (0.8 + a * 0.09) * f); glass(t + 0.18, note(2 + a * 2 + l, 1), 0.24 * k, p, 0.16, 0.35) },
    stuck: (t, k, p) => { thock(t, 0.6 * k, p, 0.95); run(3, 0.03, (i, at) => click(at + 0.02, (0.4 - i * 0.1) * k, p, 1500), t) },
    solved: (t, k) => { run(7, 0.085, (i, at) => { thock(at, 0.32 * k, (i - 3) * 0.16, 0.95 + i * 0.06); glass(at, note(i, 2), 0.48 * k, (i - 3) * 0.16, 0.8, 0.35) }, t, 0); tone('triangle', note(0, 1), note(0, 1), t + 0.6, 0.03, 0.12 * k, 1.2, 0, 0.7) },
    // the column of prices: one row more or one row less
    stack: (t, k, p, h) => { const b = h.big ?? 0.5, up = (h.way ?? 1) > 0; glass(t, note(b * 11, 1), (up ? 0.42 : 0.26) * k, p, up ? 0.16 : 0.09, 0.4); thock(t, (up ? 0.3 : 0.14) * k, p, 0.8 + b * 0.35); if (!up) noise('bandpass', 900, 1700, 2, t, 0.01, 0.03 * k, 0.03, p) },
    bounce: (t, k, p, h) => { thock(t, 0.8 * k, p, 0.72); run(6, 0.045, (i, at) => glass(at + 0.03, note((h.big ?? 0.5) * 4 + i, 1), (0.5 - i * 0.06) * k, p, 0.2, 0.4), t) },
    tower: (t, k, p, h) => { const f = note((h.n ?? 0) * 2 + (h.y ?? 0) * 2, 1); if (h.phase === 'down') { thock(t, 0.8 * k, p, 0.72 + (h.n ?? 0) * 0.08); run(5, 0.04, (i, at) => wood(at + 0.03, 300 + (h.n ?? 0) * 70 + i * 45, (0.6 - i * 0.09) * k, p, 0.4), t) } else { wood(t, 330 + (h.n ?? 0) * 90 + (h.y ?? 0) * 60, 0.42 * k, p, 0.5); glass(t, f, 0.16 * k, p, 0.12, 0.2) } },
    // the letters at the foot of the page: each has its note, and the full stop is a drop
    glyph: (t, k, p, h) => { const n = h.n ?? 0, y = h.y ?? 0; if (h.name === 'dot') drop(t, note(4 + y * 2, 2), 0.42 * k, p, 0.08); else { glass(t, note(n * 1.5 + y * 2 + 1, 1), 0.22 * k, p, 0.16, 0.45); thock(t, 0.07 * k, p, 0.95 + n * 0.07) } },
    burst: (t, k, p, h) => { const n = h.n ?? 0; if (h.name === 'dot') { drop(t, note(4, 1), 1.2 * k, p, 0.2, 0.5); run(6, 0.05, (_, at) => drop(at + 0.06, note(rnd(3, 8), 2), 0.35 * k, p + rnd(-0.5, 0.5), 0.05), t, 1) } else { thock(t, 0.85 * k, p, 0.62 + n * 0.05); run(11, 0.036, (i, at) => glass(at + 0.02, note(n + 9 - i * 0.7 + rnd(-1, 1), 2), (0.42 - i * 0.03) * k, p + rnd(-0.12, 0.12) * i, 0.16, 0.6), t, 0.7) } run(5, 0.09, (i, at) => glass(at + 0.95, note(n + i, 1), 0.13 * k, p, 0.14, 0.2), t, 0.6) },
    // thick books are deep and tall ones speak lower. It leaves its row with a sigh of cloth and goes back with a knock
    book: (t, k, p, h) => { const f = 1.3 - (h.big ?? 0.5) * 0.55, tall = 1.1 - (h.y ?? 0.5) * 0.2; if (h.phase === 'over') { noise('bandpass', 520 * f, 1250 * f, 1.5, t, 0.05, 0.17 * k, 0.11, p, 0.1); wood(t + 0.012, 260 * f * tall, 0.5 * k, p, 1); paper(t + 0.12, 0.5 * k, p + 0.1, 0.06, 0.8) } else if (h.phase === 'out') wood(t + 0.09, 215 * f * tall, 0.42 * k, p, 1); else { thock(t, 0.6 * k, p, 0.8 * f); noise('bandpass', 340 * f, 620, 5, t + 0.03, 0.07, 0.1 * k, 0.07, p); run(6, 0.04, (i, at) => paper(at + 0.12, (0.9 - i * 0.09) * k, p + i * 0.05, 0.035, 0.8 + i * 0.05), t) } },
    // our own sites: arrived at, flown past, leafed through
    site: (t, k, p, h) => { site(h.name ?? '', t, (over(h) ? 0.6 : 1.1) * k, p, h); if (h.phase === 'down') thock(t, 0.6 * k, p, 0.9) },
    arrive: (t, k, _p, h) => { thock(t, 0.5 * k, 0, 0.7); site(h.name ?? '', t + 0.05, 1.1 * k, 0, h); const [m, f] = PAGES[h.name ?? 'home'] ?? PAGES.home; run(3, 0.1, (i, at) => f(at + 0.14, note(m[i], 2), 0.5 * k, (i - 1) * 0.3), t, 0) },
    fly: (t, k, _p, h) => { const w = h.way ?? 1, v = 0.6 + (h.fast ?? 0.4) * 0.8; noise('lowpass', w > 0 ? 240 : 1800, w > 0 ? 1900 * v : 240, 0.9, t, w > 0 ? 0.4 : 0.1, 0.2 * k * v, 0.5, 0, 0.5); tone('sine', w > 0 ? 70 : 132, w > 0 ? 132 : 70, t, 0.25, 0.16 * k, 0.4, 0, 0.3) },
    slide: (t, k, _p, h) => { const w = h.way ?? 1; noise('bandpass', 700, 1500, 1.3, t, 0.05, 0.12 * k, 0.1, 0.4 * w); click(t + 0.13, 0.6 * k, -0.1 * w, 1500 + (h.n ?? 0) * 130); site(h.name ?? '', t + 0.13, 0.42 * k, 0, h) },
    thumb: (t, k, p, h) => (over(h) ? click(t, 0.4 * k, p, 1500 + (h.n ?? 0) * 170) : (click(t, 0.8 * k, p, 1500 + (h.n ?? 0) * 170), thock(t, 0.35 * k, p, 1.1))),
    // the pictures answer in their own material wherever they are crossed
    dots: (t, k, p, h) => (h.phase === 'down' ? run(8, 0.03, (i, at) => tone('square', note(8 - i + (h.y ?? 0) * 3, 2), note(8 - i, 2), at, 0.002, 0.03 * k, 0.05, p + (i % 2 ? 1 : -1) * i * 0.07, 0.3), t, 0) : tone('square', note(3 + (h.y ?? 0) * 4 + (h.x ?? 0) * 2, 2), note(3 + (h.y ?? 0) * 4 + (h.x ?? 0) * 2, 2), t, 0.002, 0.012 * k, 0.035, p, 0.2)),
    slat: (t, k, p, h) => (h.phase === 'down' ? run(9, 0.032, (i, at) => wood(at, 640 - i * 26 + (h.y ?? 0) * 60, (0.75 - i * 0.06) * k, p + (i % 2 ? 1 : -1) * i * 0.07, 0.3), t) : wood(t, 470 + ((h.n ?? 0) % 9) * 32 + (h.y ?? 0) * 90, (0.26 + (h.fast ?? 0) * 0.16) * k, p, 0.25)),
    drops: (t, k, p, h) => (h.phase === 'down' ? V.splash(t, 0.7 * k, p, { big: 0.5 }) : drop(t, note(3 + (h.y ?? 0) * 3 + rnd(-1.5, 1.5), 2), (0.2 + (h.fast ?? 0) * 0.16) * k, p, rnd(0.04, 0.1), rnd(1.4, 2.2))),
    // a sheet that flexes: it buckles when it is crossed quickly
    sheet: (t, k, p, h) => { const w = h.x! > 0 ? -1 : 1; if (h.phase === 'over') { rubber(t, 0.24 * k, p, 86 + (h.y ?? 0) * 14, 1); site(h.name ?? '', t + 0.02, 0.34 * k, p, { ...h, way: w }) } else if (h.phase === 'out') noise('bandpass', 420, 260, 1.4, t, 0.02, 0.05 * k, 0.07, p); else { rubber(t, 0.6 * k, p, 92, -1); thock(t, 0.6 * k, p, 0.85); site(h.name ?? '', t + 0.03, 0.8 * k, p, h) } },
    // the wire on the process page is a string, tuned by where it is crossed
    pluck: (t, k, p, h) => wire(t, note((h.high ?? 0.5) * 8, 0), (0.4 + (h.fast ?? 0) * 0.55) * k, p, 0.9 + (h.high ?? 0.5) * 0.4),
    /* the loading screens */
    // the number rolls: a small wheel that runs a little higher the fuller it gets
    reel: (t, k, _p, h) => { const b = h.big ?? 0; click(t, (0.16 + b * 0.1) * k, -0.55, 1150 + b * 750) },
    // a letter of the wordmark is full: a key goes down and leaves its note
    fill: (t, k, p, h) => { const n = h.n ?? 0; thock(t, 0.6 * k, p, 0.98 - n * 0.05); glass(t + 0.012, note(n + 2, 1), 0.34 * k, p, 0.5, 0.25) },
    // the full stop closes it, on the root and deep
    full: (t, k, p) => { thock(t, 0.9 * k, p, 0.66); drop(t + 0.02, note(2, 1), 0.7 * k, p, 0.2, 0.6); run(3, 0.045, (i, at) => glass(at + 0.05, note(2 + i * 2, 1), 0.3 * k, (i - 1) * 0.3, 1, 0.2), t, 0) },
    // the cover slides up and out of the way, slow, then fast, then slow
    lift: (t, k) => { noise('bandpass', 260, 1700, 0.8, t + 0.08, 0.44, 0.2 * k, 0.42, 0, 0.4); tone('sine', 70, 150, t + 0.05, 0.42, 0.18 * k, 0.4, 0, 0.3); thock(t + 0.86, 0.32 * k, 0, 0.8) },
    // fingers on a table while the next page is on its way. The last one touches what that page is made of
    idle: (t, k, _p, h) => { const n = h.n ?? 0; thock(t, (0.2 + n * 0.035) * k, 0.24 - n * 0.16, 1.16 - n * 0.09); if (n === 3) { const [m, f] = PAGES[h.name ?? 'home'] ?? PAGES.home; f(t + 0.01, note(m[(h.of ?? 0) % 3], 1), 0.26 * k, -0.24) } },
    // steps that light up while someone scrolls
    stage: (t, k, _p, h) => { const w = h.way ?? 1; wood(t, 300 + (h.n ?? 0) * 50, 0.4 * k, w * 0.15, 0.6); wire(t + 0.02, note((h.n ?? 0) + 1, 1), 0.36 * k, w * 0.15, 0.45) },

    /* the sound button itself: a drop */
    soundOver: (t, k, p, h) => drop(t, note(2 + (h.y ?? 0) * 2, 1), 0.5 * k, p, 0.1, 1.35),
    soundOn: (t, k) => { run(5, 0.05, (i, at) => drop(at, note(i, 1), (0.4 + i * 0.09) * k, 0.8 - i * 0.12, 0.06 + i * 0.012, 1.6), t, 0.3); drop(t + 0.29, note(0, 1), 1.2 * k, 0.4, 0.2, 0.6) },
    soundOff: (t, k) => { drop(t, note(4, 1), k, 0.6, 0.2, 0.4); run(3, 0.045, (i, at) => drop(at + 0.03, note(3 - i, 1), (0.3 - i * 0.07) * k, 0.7, 0.05, 0.7), t) },
  } satisfies Record<string, Play>

  const last: Record<string, [number, number]> = {}
  return {
    /** Plays one. The random part keeps away from what it was the last time, so that nothing is heard twice in a row. */
    play(what: Sound, t: number, k = 1, pan = 0, h: How = {}) { let r = rnd(-1, 1); const was = last[what]?.[0] ?? 0; if (Math.abs(r - was) < 0.4) r = was > 0 ? r - 0.8 : r + 0.8; r = clamp(r, -1, 1); last[what] = [r, t]; (V as Record<string, Play>)[what](t, k, pan, h, r) },
    names: Object.keys(V) as Sound[], parts: Object.keys(PARTS), kinds: Object.keys(KINDS),
  }
}
export type Sound = 'logo' | 'menu' | 'menuOpen' | 'menuShut' | 'menuItem' | 'lang' | 'mail' | 'chat' | 'away' | 'brief' | 'rail' | 'flood' | 'fan' | 'pane' | 'way' | 'leaf' | 'under' | 'pebble' | 'onward' | 'any'
  | 'go' | 'land' | 'back' | 'pull' | 'notch' | 'slack' | 'jump' | 'ground' | 'tiles' | 'mark' | 'copy' | 'drum' | 'count' | 'letter'
  | 'chip' | 'shift' | 'shuffle' | 'carry' | 'plates' | 'plate' | 'kind' | 'budget' | 'step' | 'question' | 'nextBtn' | 'backBtn' | 'field' | 'key' | 'good' | 'no' | 'ticket' | 'sending' | 'sent' | 'fail' | 'rewind' | 'fresh' | 'drawer'
  | 'cube' | 'wave' | 'pour' | 'wet' | 'splash' | 'reeds' | 'piece' | 'face' | 'stuck' | 'solved' | 'stack' | 'bounce' | 'tower' | 'glyph' | 'burst' | 'book' | 'site' | 'arrive' | 'fly' | 'slide' | 'thumb' | 'dots' | 'slat' | 'drops' | 'sheet' | 'pluck' | 'stage' | 'reel' | 'fill' | 'full' | 'lift' | 'idle'
  | 'soundOver' | 'soundOn' | 'soundOff'
