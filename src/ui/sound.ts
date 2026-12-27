/*
 * Everything the site can be heard doing. All of it is made here from oscillators and noise, so there is nothing to download.
 * It starts with the first click or key, as browsers ask, and the button under the menu turns it off for good.
 */
import { raw } from './era'
import { feel, type Noise } from './feel'

const KEY = 'blok-sound'
/** Four slow chords in D, as steps from the root. */
const CHORDS = [[0, 7, 14, 16, 21], [-3, 4, 12, 16, 19], [-7, 5, 9, 12, 19], [-5, 2, 11, 14, 19]], BAR = 9.6
const hz = (step: number) => 146.83 * 2 ** (step / 12)

export function setupSound() {
  let on = true, ctx: AudioContext | null = null, out: GainNode, fx: GainNode, room: ConvolverNode, hiss: AudioBuffer, music: GainNode, timer = 0, booked = 0
  try { on = localStorage.getItem(KEY) !== 'off' } catch { /* on, then */ }
  const show = () => { const b = document.querySelector('.sound-btn'); b?.setAttribute('aria-pressed', String(on)); b?.classList.toggle('playing', on && ctx?.state === 'running') }

  function build() {
    ctx = new AudioContext({ latencyHint: 'interactive' }); const c = ctx
    const limit = c.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(c.destination)
    out = c.createGain(); out.gain.value = 0; out.connect(limit)
    fx = c.createGain(); fx.gain.value = 1.9; fx.connect(out)
    hiss = c.createBuffer(1, c.sampleRate, c.sampleRate); const h = hiss.getChannelData(0); for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1
    const tail = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const d = tail.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2 }
    room = c.createConvolver(); room.buffer = tail; const wet = c.createGain(); wet.gain.value = 0.5; room.connect(wet).connect(out)
    music = c.createGain(); music.gain.value = 0.24; music.connect(out); music.connect(room)
  }
  /* ---------- the parts sounds are made of ---------- */
  const env = (g: GainNode, t: number, up: number, peak: number, down: number) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down) }
  const place = (n: AudioNode, pan: number, wet: number) => { const p = ctx!.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n.connect(p); p.connect(fx); if (wet) { const w = ctx!.createGain(); w.gain.value = wet * 1.6; p.connect(w); w.connect(room) } }
  function tone(type: OscillatorType, from: number, to: number, t: number, up: number, peak: number, down: number, pan = 0, wet = 0) {
    const o = ctx!.createOscillator(), g = ctx!.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + up + down); env(g, t, up, peak, down); o.connect(g); place(g, pan, wet); o.start(t); o.stop(t + up + down + 0.03)
  }
  function noise(type: BiquadFilterType, from: number, to: number, q: number, t: number, up: number, peak: number, down: number, pan = 0, wet = 0) {
    const s = ctx!.createBufferSource(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(); s.buffer = hiss; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + up + down); env(g, t, up, peak, down); s.connect(f).connect(g); place(g, pan, wet); s.start(t, Math.random() * 0.8); s.stop(t + up + down + 0.03)
  }
  /** A key with a deep, soft bottom: a short knock of wood, the body below it, and a breath of the cap on top. */
  function thock(t: number, k: number, pan: number, low = 1) {
    const p = (0.9 + Math.random() * 0.2) * low
    noise('bandpass', 1150 * p, 620 * p, 2.4, t, 0.001, 0.5 * k, 0.034, pan); tone('sine', 236 * p, 118 * p, t, 0.002, 0.62 * k, 0.085, pan, 0.05); tone('triangle', 430 * p, 300 * p, t, 0.001, 0.13 * k, 0.03, pan); noise('highpass', 5200, 4200, 0.7, t, 0.0008, 0.035 * k, 0.012, pan)
  }
  const last: Partial<Record<Noise, number>> = {}, REST: Partial<Record<Noise, number>> = { block: 0.042, tick: 0.03, hover: 0.05 }
  feel.play = (what, k = 1, pan = 0) => {
    if (!on || !ctx || ctx.state !== 'running' || document.hidden) return
    const t = ctx.currentTime + 0.004, clock = performance.now() / 1000; if (clock - (last[what] ?? -9) < (REST[what] ?? 0.08)) return
    // measured on the clock of the page: the audio one starts anew whenever the sound is switched on again
    last[what] = clock; feel.kick = Math.min(1, feel.kick + (what === 'tick' || what === 'hover' ? 0.25 : 0.6) * k)
    if (what === 'block') thock(t, 0.16 + 0.3 * k, pan * 1.4)
    else if (what === 'drop') { thock(t, 0.75, pan, 0.72); for (let i = 1; i < 6; i++) thock(t + i * 0.052 + Math.random() * 0.02, 0.34 - i * 0.045, pan + (Math.random() - 0.5), 1.05 + i * 0.05) }
    else if (what === 'turn') { noise('bandpass', 700, 1500, 1.2, t, 0.05, 0.09 * k, 0.12, 0.35); thock(t + 0.17, 0.55 * k, 0.35, 0.92) }
    else if (what === 'tick') noise('bandpass', 2300 + Math.random() * 500, 1500, 5, t, 0.0008, 0.13 * k, 0.016, pan)
    else if (what === 'hover') { thock(t, 0.13 * k, pan, 1.5); tone('sine', 520, 610, t, 0.004, 0.04 * k, 0.05, pan) }
    else if (what === 'press') thock(t, 0.6 * k, pan, 0.88)
    else if (what === 'open' || what === 'close') { const up = what === 'open'; noise('bandpass', up ? 380 : 1500, up ? 1700 : 340, 1.1, t, 0.12, 0.12 * k, 0.24, 0.2, 0.2); if (k > 0.6) thock(t + 0.42, 0.55, 0.4, 0.8) }
    else if (what === 'go') { noise('lowpass', 220, 2100, 0.8, t, 0.34 * k + 0.1, 0.2 * k, 0.4, 0, 0.4); tone('sine', 74, 147, t, 0.3, 0.2 * k, 0.45, 0, 0.3) }
    else if (what === 'pull') tone('sine', 150, 92, t, 0.05, 0.16 * k, 0.22, 0, 0.2)
    else if (what === 'done') [0, 4, 7, 12, 16].forEach((s, i) => { thock(t + i * 0.09, 0.35, (i - 2) * 0.2, 1 + i * 0.09); tone('triangle', hz(s + 12), hz(s + 12), t + i * 0.09, 0.01, 0.12, 0.9, (i - 2) * 0.2, 0.6) })
  }
  /* ---------- the music: chords that breathe, and a few soft keys over them ---------- */
  function bar(n: number, from: number) {
    // the bar may have begun before the page did
    const now = ctx!.currentTime + 0.02, t = from, late = (x: number) => Math.max(now, x)
    const chord = CHORDS[((n % 4) + 4) % 4]; let seed = (n * 7919 + 13) >>> 0; const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
    for (const [i, s] of chord.entries()) {
      const o = ctx!.createOscillator(), o2 = ctx!.createOscillator(), f = ctx!.createBiquadFilter(), g = ctx!.createGain(), start = now > t ? now : t, end = t + BAR + 3.2, v = i ? 0.05 : 0.1
      o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = hz(s - 12 + (i > 2 ? 12 : 0)); o2.frequency.value = o.frequency.value * 1.004; f.type = 'lowpass'; f.frequency.setValueAtTime(340, start); f.frequency.linearRampToValueAtTime(900 + r() * 500, late(t + BAR * 0.55)); f.frequency.linearRampToValueAtTime(320, end)
      g.gain.setValueAtTime(0.0001, start); g.gain.linearRampToValueAtTime(v, Math.max(start + 1.2, t + 2.8)); g.gain.setValueAtTime(v, Math.max(start + 1.4, t + BAR - 0.6)); g.gain.linearRampToValueAtTime(0.0001, end)
      o.connect(f); o2.connect(f); f.connect(g).connect(music); o.start(start); o2.start(start); o.stop(end + 0.1); o2.stop(end + 0.1)
    }
    for (let i = 0; i < 16; i++) {
      if (r() > 0.36) continue
      const at = t + (i / 16) * BAR + r() * 0.03, s = chord[Math.floor(r() * chord.length)] + 12, g = ctx!.createGain(), o = ctx!.createOscillator(), f = ctx!.createBiquadFilter(); if (at < now) continue
      o.type = 'triangle'; o.frequency.value = hz(s); f.type = 'lowpass'; f.frequency.value = 1500; env(g, at, 0.006, 0.1 + r() * 0.05, 0.75); o.connect(f).connect(g).connect(music); o.start(at); o.stop(at + 0.9)
    }
  }
  /** Bars follow the clock on the wall, so the next page carries on where this one stopped. */
  function book() { const now = Date.now() / 1000, n = Math.floor(now / BAR); for (const k of [n, n + 1]) if (k > booked) { booked = k; bar(k, ctx!.currentTime + k * BAR - now) } }
  async function start() {
    if (!on) return
    if (!ctx) build()
    if (ctx!.state !== 'running') await Promise.race([ctx!.resume().catch(() => {}), new Promise((r) => raw.timeout(r as () => void, 400))])
    if (ctx!.state !== 'running' || !on) return
    out.gain.cancelScheduledValues(ctx!.currentTime); out.gain.setTargetAtTime(0.8, ctx!.currentTime, 0.35); if (!timer) { booked = 0; book(); timer = raw.every(book, 3000) as unknown as number } show()
  }
  const stop = () => { if (!ctx) return; out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(0, ctx.currentTime, 0.12); clearInterval(timer); timer = 0; const c = ctx; raw.timeout(() => { if (!timer) { c.close(); if (ctx === c) ctx = null } }, 700); show() }
  raw.on(document, 'click', (e: MouseEvent) => { if (!(e.target as Element).closest?.('.sound-btn')) return; on = !on; try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* for this page only */ } if (on) void start().then(() => feel.play('press')); else stop(); show() })
  for (const n of ['pointerdown', 'keydown']) raw.on(window, n, () => { if (on && ctx?.state !== 'running') void start() })
  raw.on(document, 'visibilitychange', () => { if (!ctx || !on) return; if (document.hidden) void ctx.suspend(); else void ctx.resume() })
  // someone who came from another page of the site has already said yes with a click
  try { if (sessionStorage.getItem('blok-heard')) void start() } catch { /* waits for a click */ }
  raw.on(window, 'pagehide', () => { try { if (ctx && on) sessionStorage.setItem('blok-heard', '1') } catch { /* same */ } })

  /* ---------- what the page does ---------- */
  const pan = (e: PointerEvent) => (e.clientX / innerWidth) * 1.4 - 0.7
  let over: Element | null = null
  raw.on(document, 'pointerover', (e: PointerEvent) => { const t = (e.target as Element).closest?.('a, button, label, summary, .chip'); if (t !== over) { over = t ?? null; if (t) feel.play('hover', 1, pan(e)) } }, { passive: true })
  raw.on(document, 'pointerdown', (e: PointerEvent) => { if ((e.target as Element).closest?.('a, button, label, summary')) feel.play('press', 1, pan(e)) }, { passive: true })
  raw.on(document, 'input', (e: Event) => { if (e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== 'radio')) { const was = feel.kick; feel.play('block', 0.6); feel.kick = Math.max(was, Math.min(feel.kick, 0.05)) } }) // writing is heard, and hardly shown
  show(); refresh = show
}
/** Shows the state on the button of a page that has just come. */
export let refresh = () => {}
