/*
 * Everything the site can be heard doing. All of it is made here from oscillators and noise, so there is nothing to download.
 * It starts with the first click or key, as browsers ask, and the button under the menu turns it off for good.
 */
import { raw } from './era'
import { feel, type Later } from './feel'
import { mark } from './marks'
import { setupTouch } from './touch'
import { voices, type Sound } from './voices'

const KEY = 'blok-sound'
/** Four slow chords in D, as steps from the root. */
const CHORDS = [[0, 7, 14, 16, 21], [-3, 4, 12, 16, 19], [-7, 5, 9, 12, 19], [-5, 2, 11, 14, 19]], BAR = 9.6
const hz = (step: number) => 146.83 * 2 ** (step / 12)

export function setupSound() {
  let on = true, ctx: AudioContext | null = null, out: GainNode, fx: GainNode, room: ConvolverNode, music: GainNode, voice: ReturnType<typeof voices> | null = null, timer = 0, booked = 0, offs = 0
  try { on = localStorage.getItem(KEY) !== 'off' } catch { /* on, then */ }
  const show = () => { const b = document.querySelector('.sound-btn'); b?.setAttribute('aria-pressed', String(on)); b?.classList.toggle('playing', on && ctx?.state === 'running') }

  function build() {
    ctx = new AudioContext({ latencyHint: 'interactive' }); const c = ctx
    const limit = c.createDynamicsCompressor(); limit.threshold.value = -14; limit.ratio.value = 6; limit.connect(c.destination)
    out = c.createGain(); out.gain.value = 0; out.connect(limit)
    fx = c.createGain(); fx.gain.value = 1.9; const warm = c.createBiquadFilter(); warm.type = 'highshelf'; warm.frequency.value = 3200; warm.gain.value = -3.5; fx.connect(warm).connect(out)
    const tail = c.createBuffer(2, c.sampleRate * 2.6, c.sampleRate); for (let k = 0; k < 2; k++) { const d = tail.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2 }
    room = c.createConvolver(); room.buffer = tail; const wet = c.createGain(); wet.gain.value = 0.5; room.connect(wet).connect(out)
    music = c.createGain(); music.gain.value = 0.24; music.connect(out); music.connect(room)
    voice = voices(c, fx, room, now_)
  }
  /** The chord of the moment as steps inside one octave, which every sound takes its notes from. */
  const now_ = () => { const n = Math.floor(Date.now() / 1000 / BAR); return [...new Set(CHORDS[n % 4].map((s) => ((s % 12) + 12) % 12))].sort((a, b) => a - b) }
  /** The shortest time between two of the same, in seconds. What comes in runs is let through faster. */
  const REST: Partial<Record<Sound, number>> = { cube: 0.05, glyph: 0.05, piece: 0.04, letter: 0.035, drum: 0.03, count: 0.05, key: 0.018, wet: 0.09, reeds: 0.06, dots: 0.05, slat: 0.035, drops: 0.1, rail: 0.06, logo: 0.04, tiles: 0.12, notch: 0.04, stack: 0.04, pebble: 0.04, tower: 0.07, pluck: 0.16 }
  /** Sounds of the site itself, which nobody has asked for by touching something. They stir the drop only a little. */
  const QUIET = new Set<Sound>(['letter', 'drum', 'count', 'key', 'tiles', 'stage', 'piece', 'stack']), last: Record<string, number> = {}
  let early: [number, ...Parameters<typeof feel.play>] | null = null
  feel.play = (what, k = 1, pan = 0, how = {}) => {
    if (!on || document.hidden) return
    // the very first touch is what starts the sound, so it is kept until that has happened
    if (!ctx || ctx.state !== 'running') { if (how.phase === 'down') early = [performance.now(), what, k, pan, how]; return }
    // measured on the clock of the page: the audio one starts anew whenever the sound is switched on again
    const clock = performance.now() / 1000, key = what + (how.phase ?? ''); if (clock - (last[key] ?? -9) < (REST[what] ?? 0.07)) return
    last[key] = clock; const soft = QUIET.has(what); feel.kick = soft ? Math.max(feel.kick, Math.min(0.12, 0.12 * k)) : Math.min(1, feel.kick + (how.phase === 'over' || how.phase === 'out' ? 0.2 : 0.55) * k)
    voice!.play(what, ctx.currentTime + 0.004, k, pan, how)
  }
  /* ---------- rows that are laid down ahead, for the loading screens ---------- */
  let row: { at: number; list: Later[] } | null = null, bus: GainNode[] = []
  function lay() {
    const t = ctx!.currentTime; for (const b of bus) { b.gain.setTargetAtTime(0, t, 0.02); raw.timeout(() => b.disconnect(), 300) }
    bus = []; if (!row?.list.length) return
    const dry = ctx!.createGain(), wet = ctx!.createGain(), gone = (performance.now() - row.at) / 1000; dry.connect(fx); wet.connect(room); bus = [dry, wet]
    const v = voices(ctx!, dry, wet, now_); for (const [ms, what, k, pan, how] of row.list) { const due = ms / 1000 - gone; if (due > -0.03) v.play(what, t + Math.max(0, due) + 0.004, k, pan, how) }
  }
  feel.ahead = (list) => { row = { at: performance.now(), list }; if (on && ctx?.state === 'running') lay() }
  /* ---------- the music: chords that breathe, and a few soft keys over them ---------- */
  const env = (g: GainNode, t: number, up: number, peak: number, down: number) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + up); g.gain.exponentialRampToValueAtTime(0.0001, t + up + down) }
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
    out.gain.cancelScheduledValues(ctx!.currentTime); out.gain.setTargetAtTime(0.8, ctx!.currentTime, 0.12); music.gain.cancelScheduledValues(ctx!.currentTime); music.gain.setTargetAtTime(0.24, ctx!.currentTime, 0.5); if (!timer) { booked = 0; book(); timer = raw.every(book, 3000) as unknown as number } show()
    if (row) lay()
    if (early) { const [at, ...what] = early; early = null; if (performance.now() - at < 500) feel.play(...what) }
  }
  const stop = () => { if (!ctx) return; const t = ctx.currentTime; voice!.play('soundOff', t + 0.004); music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(0, t, 0.07); out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t + 0.24, 0.09); clearInterval(timer); timer = 0; const c = ctx; const mine = ++offs; raw.timeout(() => { if (!timer && mine === offs) { c.close(); if (ctx === c) ctx = null } }, 900); show() }
  raw.on(document, 'click', (e: MouseEvent) => { if (!(e.target as Element).closest?.('.sound-btn')) return; on = !on; { const r = document.querySelector('.sound-btn')!.getBoundingClientRect(); mark(on ? 'drops' : 'gather', r.left + r.width / 2, r.top + r.height / 2) } try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* for this page only */ } if (on) void start().then(() => feel.play('soundOn')); else stop(); show() })
  for (const n of ['pointerdown', 'keydown']) raw.on(window, n, () => { if (on && ctx?.state !== 'running') void start() })
  raw.on(document, 'visibilitychange', () => { if (!ctx || !on) return; if (document.hidden) void ctx.suspend(); else void ctx.resume() })
  // someone who came from another page of the site has already said yes with a click
  // and some have told their browser that sites may play. Only those are not asked for a click
  const may = (navigator as { getAutoplayPolicy?: (of: string) => string }).getAutoplayPolicy?.('audiocontext') === 'allowed'
  try { if (may || sessionStorage.getItem('blok-heard')) void start() } catch { /* waits for a click */ }
  raw.on(window, 'pagehide', () => { try { if (ctx && on) sessionStorage.setItem('blok-heard', '1') } catch { /* same */ } })

  setupTouch()
  show(); refresh = show
}
/** Shows the state on the button of a page that has just come. */
export let refresh = () => {}
