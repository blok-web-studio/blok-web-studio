/* The brief: four questions, one at a time. Request and response shapes: api/CONTRACT.md */
import { TIER_TO_TYPE, type Tier } from '../../site/config'
import type { Content } from '../../site/content/en'
import { feel } from './feel'
import { loop, move, reduced, spring, type Spring } from './glide'

type Field = 'name' | 'email' | 'company' | 'projectType' | 'budget' | 'message' | 'social' | 'code'
const STEPS: Field[][] = [['projectType'], ['budget'], ['message'], ['name', 'company', 'email', 'social', 'code']]
const FIELDS = STEPS.flat()

/** The sender's own copy, in this browser only: what they wrote, and the key to unsend it until `until`. */
type Sent = { id: string; token: string; until: number; answers: Record<string, string>; layoutLine: string; unsent?: boolean }
const KEY = 'blok-brief', DRAFT_MS = 24 * 3600e3
let kept: Sent | null = null // also here, for browsers that block storage
function keep(sent: Sent | null) {
  kept = sent
  try { if (sent) localStorage.setItem(KEY, JSON.stringify(sent)); else localStorage.removeItem(KEY) } catch { /* storage is blocked: it lasts until the page closes */ }
}
function recall() {
  try { const raw = localStorage.getItem(KEY); if (raw) kept = JSON.parse(raw) as Sent } catch { /* same */ }
  if (kept && !(kept.until > Date.now() && kept.answers)) keep(null)
  return kept
}

export function setupBrief(c: Content, answered: (n: number) => void, finished: (done: boolean, scroll: boolean) => void) {
  const form = document.querySelector<HTMLFormElement>('#brief-form')!, copy = form.parentElement!
  const $ = <T extends HTMLElement>(s: string) => form.querySelector<T>(s)!
  const go = $<HTMLButtonElement>('.q-go'), back = $<HTMLButtonElement>('.q-back'), note = $('.form-note'), unsentNote = $('.unsent-note'), marks = $('.marks')
  const box = $('.qs'), steps = [...form.querySelectorAll<HTMLElement>('.q')], letters = [...marks.querySelectorAll('button')]
  const done = document.querySelector<HTMLElement>('.done')!, doneText = done.querySelector('p')!
  const undoText = done.querySelector<HTMLElement>('.undo-text')!, undo = done.querySelector<HTMLButtonElement>('.undo')!, again = done.querySelector<HTMLButtonElement>('.again')!, undoNote = done.querySelector<HTMLElement>('.form-note')!
  const e = c.brief.errors
  let at = 0, reached = 0, one = false, layoutLine = '', sending = false

  const boxes = (f: Field) => [...form.querySelectorAll<HTMLInputElement>(`[name="${f}"]`)]
  const value = (f: Field) => (f === 'projectType' || f === 'budget' ? boxes(f).find((b) => b.checked)?.value ?? '' : boxes(f)[0].value.trim())
  const rules: Record<Field, (v: string) => boolean> = {
    name: (v) => v.length >= 2, email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), company: (v) => v.length <= 120,
    projectType: (v) => !!v, budget: (v) => !!v, message: (v) => v.length >= 10 && v.length <= 2000,
    social: (v) => v.length <= 200, code: () => true,
  }
  const ok = (f: Field) => rules[f](value(f))
  const codeLine = $('.code-line'), haveCode = $('.have-code')
  const askCode = (open: boolean) => { codeLine.hidden = !open; haveCode.hidden = open }
  haveCode.addEventListener('click', () => { room(box, () => askCode(true)); enter([codeLine], 1); boxes('code')[0].focus() })

  /* ---------- movement: every part of a question is on a spring of its own, 0 where it belongs, -1 gone to the left, 1 to the right ---------- */
  interface Part { el: HTMLElement; s: Spring; wait: number; gone?: () => void }
  const parts = new Map<HTMLElement, Part>(), tall = new Map<HTMLElement, Spring>()
  const put = ({ el, s }: Part) => { const a = Math.abs(s.x); el.style.transform = a < 0.0005 ? '' : `translate3d(${(s.x * 11).toFixed(3)}rem,0,0) skewX(${(s.v * -0.9).toFixed(2)}deg)`; el.style.opacity = a < 0.0005 ? '' : Math.max(0, 1 - a * 1.25).toFixed(3) }
  const go_ = loop((dt) => {
    let more = false
    for (const p of [...parts.values()]) {
      if (p.wait > 0) { p.wait -= dt; more = true; continue }
      if (move(p.s, dt)) more = true; else { parts.delete(p.el); p.gone?.() }
      put(p)
    }
    for (const [el, s] of [...tall]) { if (move(s, dt, 0.2)) { more = true; el.style.height = s.x.toFixed(1) + 'px' } else { tall.delete(el); el.style.height = '' } }
    return more
  })
  function send_(els: HTMLElement[], from: number | null, to: number, gap: number, first: number, gone?: () => void) {
    if (reduced || !one) { gone?.(); return }
    els.forEach((el, i) => {
      const old = parts.get(el), p: Part = old ?? { el, s: spring(from ?? 0, 165, 22), wait: 0 }
      p.s.to = to; p.wait = first + i * gap; p.gone = i === els.length - 1 ? gone : undefined; parts.set(el, p); put(p)
    })
    if (!els.length) gone?.(); go_()
  }
  const enter = (els: HTMLElement[], side: number, first = 0) => send_(els, side, 0, 0.038, first), leave = (els: HTMLElement[], side: number, gone: () => void) => send_(els, null, -side, 0.014, 0, gone)
  /** Lets something change its height and glides from the old one to the new. */
  function room(el: HTMLElement, change: () => void) {
    if (reduced || !one) { change(); return }
    const was = el.offsetHeight, old = tall.get(el); el.style.height = ''; change()
    const now = el.offsetHeight; if (Math.abs(now - was) < 1 && !old) return
    const s = old ?? spring(was, 170, 25); s.x = was; s.to = now; tall.set(el, s); el.style.height = was + 'px'; go_()
  }
  const pieces = (q: HTMLElement) => [...q.querySelectorAll<HTMLElement>(':scope > legend, :scope > .ask, :scope > textarea, .pick, .bead, .line:not([hidden]), .have-code:not([hidden])')]
  /** A new word on the button rolls in, and the button takes its width. */
  function say(text: string) {
    const old = go.firstElementChild as HTMLElement | null
    if (old?.textContent === text) return
    const span = document.createElement('span'); span.textContent = text
    if (!old || reduced || !one) { go.replaceChildren(span); return }
    const was = go.offsetWidth; go.replaceChildren(span); const now = go.offsetWidth; go.append(old); old.className = 'was'; old.setAttribute('aria-hidden', 'true')
    const how = { duration: 520, easing: 'cubic-bezier(.2,.9,.25,1)' }
    go.animate([{ width: was + 'px' }, { width: now + 'px' }], how); span.animate([{ transform: 'translateY(130%)' }, { transform: 'none' }], how)
    old.animate([{ transform: 'none' }, { transform: 'translateY(-130%)' }], { ...how, fill: 'forwards' }).onfinish = () => old.remove()
  }
  /** One red bead for all the answers of a question. It runs to whatever is under the pointer and goes back to the one that was chosen. */
  function bead(picks: HTMLElement) {
    const wrap = document.createElement('i'), dot = document.createElement('i'); wrap.className = 'bead'; wrap.setAttribute('aria-hidden', 'true'); wrap.append(dot); picks.append(wrap); picks.classList.add('beaded')
    const x = spring(0, 260, 24), y = spring(0, 260, 24), size = spring(0, 240, 17); let over: HTMLElement | null = null
    const run = loop((dt) => { const a = move(x, dt, 0.05), b = move(y, dt, 0.05), c = move(size, dt, 0.004), fast = Math.min(0.9, Math.hypot(x.v, y.v) / 1500); dot.style.transform = `translate3d(${x.x.toFixed(1)}px,${y.x.toFixed(1)}px,0) rotate(${Math.atan2(y.v, x.v || 0.001).toFixed(2)}rad) scale(${(size.x * (1 + fast)).toFixed(3)},${(size.x * (1 - fast * 0.45)).toFixed(3)})`; return a || b || c })
    const aim = () => {
      const chosen = picks.querySelector<HTMLElement>('input:checked')?.parentElement ?? null, t = over ?? chosen; size.to = !t ? 0 : t === chosen ? 1 : 0.55
      if (t) { const X = t.offsetLeft, Y = t.offsetTop + t.offsetHeight / 2; if (size.x < 0.05) { x.x = X; y.x = Y; x.v = y.v = 0 } x.to = X; y.to = Y }
      if (reduced) { x.x = x.to; y.x = y.to; size.x = size.to } run()
    }
    picks.addEventListener('pointerover', (ev) => { if (ev.pointerType === 'touch') return; const t = (ev.target as Element).closest<HTMLElement>('.pick'); if (t !== over) { over = t; aim() } })
    picks.addEventListener('pointerleave', () => { over = null; aim() }); picks.addEventListener('change', () => { over = null; aim() }); addEventListener('resize', aim)
    beads.push(aim)
  }
  const beads: (() => void)[] = [], settle = () => beads.forEach((f) => f())
  const mark = (f: Field, bad: boolean) => {
    if (bad && one && !reduced) { const t = boxes(f)[0], el = t.type === 'radio' ? t.closest<HTMLElement>('.picks')! : t.closest<HTMLElement>('.line') ?? t; el.animate([0, -9, 7, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 420, easing: 'ease-out' }) }
 for (const b of boxes(f)) b.setAttribute('aria-invalid', String(bad)); document.getElementById('e-' + f)!.textContent = bad ? e[f] : '' }
  /** Marks what is missing in a question and moves to the first gap. */
  const check = (i: number) => {
    const bad = STEPS[i].filter((f) => { const b = !ok(f); mark(f, b); return b })
    if (bad.length) (boxes(bad[0]).find((b) => b.checked) ?? boxes(bad[0])[0]).focus()
    return !bad.length
  }

  /** Letters stand for the questions answered so far, in the page and in the scene. */
  function tally() {
    const full = STEPS.map((s, i) => s.every(ok) && (i < reached || (i === 3 && reached === 3)))
    let n = 0; while (n < 4 && full[n]) n++
    letters.forEach((b, i) => { b.classList.toggle('done-q', full[i]); b.toggleAttribute('aria-current', i === at); b.disabled = i > reached })
    for (const f of FIELDS) boxes(f)[0].closest('.line, .q')!.classList.toggle('filled', !!value(f) && ok(f))
    answered(n)
  }
  function show(i: number, focus = true) {
    const was = at
    at = i; reached = Math.max(reached, i); note.textContent = unsentNote.textContent = ''
    if (one) {
      const side = i < was ? -1 : 1, still = i === was
      room(box, () => steps.forEach((s, k) => {
        const on = k === i; s.inert = !on; s.classList.toggle('leaving', !on)
        if (on) { const fresh = s.hidden; s.hidden = false; if (!still) enter(pieces(s), fresh ? side : 0, fresh ? 0.07 : 0) }
        else if (!s.hidden) { if (still || reduced) s.hidden = true; else leave(pieces(s), side, () => { if (at !== k) s.hidden = true }) }
      }))
      if (!still) feel.play('go', 0.25)
      back.hidden = i === 0; say(i === 3 ? c.brief.send : c.brief.next); settle()
      if (focus) { const f = STEPS[i][0], el = boxes(f).find((b) => b.checked) ?? boxes(f)[0]; el.focus({ preventScroll: true }) }
    }
    tally()
  }

  for (const f of FIELDS) for (const b of boxes(f)) {
    const again = () => { if (b.getAttribute('aria-invalid') === 'true') mark(f, !ok(f)); tally() }
    b.addEventListener('input', again); b.addEventListener('change', again)
  }
  // picking a tile with a pointer is an answer, so the next question follows. The keyboard moves through the tiles first
  let pointed = false
  $('.tiles').addEventListener('pointerdown', () => { pointed = true })
  $('.tiles').addEventListener('click', (ev) => { if (!one || !pointed || !(ev.target instanceof HTMLInputElement)) return; pointed = false; setTimeout(() => { if (at === 0 && check(0)) show(1) }, 420) })
  back.addEventListener('click', () => show(at - 1))
  letters.forEach((b, i) => b.addEventListener('click', () => { if (i <= reached && (i <= at || check(at))) show(i) }))

  /** The form and what follows it change places the way the questions do. */
  function swap(from: HTMLElement, to: HTMLElement) {
    if (from.hidden && !to.hidden) return
    const inside = (el: HTMLElement) => el === form ? [...pieces(steps[at]), $('.send')] : [...done.children].filter((n) => !(n as HTMLElement).hidden) as HTMLElement[], side = to === done ? 1 : -1
    if (one && !reduced) {
      // it stays to be seen on its way out, but it is already gone for everything else
      const ghost = from; ghost.classList.add('ghost'); ghost.inert = true; leave(inside(ghost), side, () => { ghost.classList.remove('ghost'); for (const el of inside(ghost)) { parts.delete(el); el.style.transform = el.style.opacity = '' } })
    }
    room(copy, () => { from.hidden = true; to.hidden = false; to.inert = false; to.classList.remove('ghost') }); enter(inside(to), side, 0.16)
  }
  let timer = 0
  const closeUndo = () => { clearTimeout(timer); undoText.hidden = undo.hidden = true }
  /** The page after sending, with the way back while there is one. */
  function showDone(answers: Record<string, string>, sent: Sent | null) {
    const code = answers.code?.trim()
    doneText.textContent = [c.brief.doneText(answers.email.trim()), code && c.brief.doneCode(code.toUpperCase())].filter(Boolean).join(' ')
    undoNote.textContent = ''
    closeUndo()
    if (sent) {
      undoText.textContent = c.brief.unsendText(new Date(sent.until).toLocaleTimeString(c.lang === 'tr' ? 'tr-TR' : 'en-GB', { hour: '2-digit', minute: '2-digit' }))
      undoText.hidden = undo.hidden = false
      timer = window.setTimeout(() => { closeUndo(); recall() }, sent.until - Date.now())
    }
    unsentNote.textContent = ''
    swap(form, done)
  }
  /** Puts an unsent brief back in the form. Every question is open, so any of them can be changed. */
  function putBack(sent: Sent) {
    form.reset()
    for (const f of FIELDS) for (const b of boxes(f)) { if (b.type === 'radio') b.checked = b.value === sent.answers[f]; else b.value = sent.answers[f] ?? ''; mark(f, false) }
    askCode(!!sent.answers.code); layoutLine = sent.layoutLine
    swap(done, form); reached = 3; settle()
  }
  function startAgain() { closeUndo(); form.reset(); askCode(false); layoutLine = ''; reached = 0; swap(done, form); settle(); finished(false, false); show(0) }
  undo.addEventListener('click', async () => {
    const sent = kept
    if (!sent) { closeUndo(); undoNote.textContent = c.brief.unsendErrors.gone; return }
    undo.disabled = again.disabled = true; undo.textContent = c.brief.unsending; undoNote.textContent = ''
    try {
      const res = await fetch('/api/brief/unsend', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: sent.id, token: sent.token }) })
      const out = await res.json().catch(() => ({})) as { ok?: boolean; error?: string }
      if (res.ok && out.ok) {
        const draft = { ...sent, token: '', unsent: true, until: Date.now() + DRAFT_MS }
        closeUndo(); keep(draft); putBack(draft); finished(false, true); show(0); unsentNote.textContent = c.brief.unsent
      } else if (['not_found', 'too_late', 'in_progress'].includes(out.error ?? '')) {
        closeUndo(); keep(null); undoNote.textContent = c.brief.unsendErrors.gone; again.focus({ preventScroll: true })
      } else undoNote.textContent = res.status === 429 ? c.brief.unsendErrors.rate : c.brief.unsendErrors.down
    } catch { undoNote.textContent = c.brief.unsendErrors.down }
    undo.disabled = again.disabled = false; undo.textContent = c.brief.unsend
  })

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    if (sending) return
    note.textContent = ''
    if (one && at < 3) { if (check(at)) show(at + 1); return }
    const gap = STEPS.findIndex((s) => !s.every(ok))
    if (gap >= 0) { if (one && gap !== at) show(gap, false); for (const [i] of STEPS.entries()) if (i !== gap && !one) for (const f of STEPS[i]) mark(f, !ok(f)); check(gap); return }
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    sending = go.disabled = true; go.classList.add('busy'); say(c.brief.sending)
    try {
      const res = await fetch('/api/brief', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, lang: c.lang }) })
      const out = await res.json().catch(() => ({})) as { ok?: boolean; id?: string | null; unsend?: { token: string; seconds: number }; fields?: Record<string, string> }
      if (res.ok && out.ok) {
        const answers = Object.fromEntries(FIELDS.map((f) => [f, data[f] ?? '']))
        keep(out.id && out.unsend ? { id: out.id, token: out.unsend.token, until: Date.now() + out.unsend.seconds * 1000, answers, layoutLine } : null)
        showDone(answers, kept); done.focus({ preventScroll: true }); finished(true, true)
      } else if (out.fields) {
        const names = FIELDS.filter((f) => out.fields![f])
        if (names.length) { const s = STEPS.findIndex((q) => q.includes(names[0])); if (one) show(s, false); if (names.includes('code')) askCode(true); names.forEach((f) => mark(f, true)); boxes(names[0])[0].focus() } else note.textContent = e.down
      } else note.textContent = res.status === 429 ? e.rate : e.down
    } catch { note.textContent = e.down }
    sending = go.disabled = false; go.classList.remove('busy'); say(one && at < 3 ? c.brief.next : c.brief.send)
  })
  again.addEventListener('click', startAgain)

  // back on the page within the hour, or with a brief that was unsent and not sent again
  const earlier = recall()
  if (earlier?.unsent) { putBack(earlier); tally(); unsentNote.textContent = c.brief.unsent }
  else if (earlier) { showDone(earlier.answers, earlier); finished(true, false) }

  return {
    /** One question at a time. Without the scene the whole form stays on the page. */
    stepped() { one = true; copy.classList.add('stepped'); marks.hidden = false; form.querySelectorAll<HTMLElement>('.picks').forEach(bead); const said = unsentNote.textContent; show(at, false); unsentNote.textContent = said },
    /** Carries the builder's choices over, keeping anything already written. */
    prefill(tier: Tier, names: string[]) {
      if (!done.hidden) startAgain()
      const m = boxes('message')[0], line = c.brief.layout(names.join(', '))
      for (const b of boxes('projectType')) b.checked = b.value === TIER_TO_TYPE[tier]
      mark('projectType', false)
      m.value = layoutLine && m.value.includes(layoutLine) ? m.value.replace(layoutLine, line) : [m.value.trim(), line].filter(Boolean).join('\n\n')
      layoutLine = line
      if (at === 0) show(1, false); else tally()
    },
  }
}
