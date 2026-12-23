/* The brief: four questions, one at a time. Request and response shapes: api/CONTRACT.md */
import { TIER_TO_TYPE, type Tier } from '../../site/config'
import type { Content } from '../../site/content/en'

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
  const go = $<HTMLButtonElement>('.q-go'), back = $<HTMLButtonElement>('.q-back'), note = $('.form-note'), unsentNote = $('.unsent-note'), marks = $('.marks'), run = $('.run'), bead = $('.bead')
  const steps = [...form.querySelectorAll<HTMLElement>('.q')], letters = [...marks.querySelectorAll('button')]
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
  haveCode.addEventListener('click', () => { askCode(true); boxes('code')[0].focus() })
  const mark = (f: Field, bad: boolean) => { for (const b of boxes(f)) b.setAttribute('aria-invalid', String(bad)); document.getElementById('e-' + f)!.textContent = bad ? e[f] : '' }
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
    answered(n)
  }
  function show(i: number, focus = true) {
    const was = at
    at = i; reached = Math.max(reached, i); note.textContent = unsentNote.textContent = ''
    if (one) {
      steps.forEach((s, k) => { s.hidden = k !== i; s.classList.toggle('back', i < was) })
      back.hidden = i === 0; go.textContent = i === 3 ? c.brief.send : c.brief.next
      place()
      if (focus) { const f = STEPS[i][0], el = boxes(f).find((b) => b.checked) ?? boxes(f)[0]; el.focus({ preventScroll: true }) }
    }
    tally()
  }

  /* the marble on the budget rail */
  let beadX = -1
  function place() {
    const cups = [...run.querySelectorAll<HTMLElement>('.stopper:not(.unsure)')], i = cups.findIndex((s) => s.querySelector('input')!.checked)
    bead.classList.toggle('on', i >= 0)
    if (i < 0) return
    const x = cups[i].offsetLeft + cups[i].offsetWidth / 2, r = bead.offsetWidth / 2 || 23
    bead.style.setProperty('--x', x + 'px'); bead.style.setProperty('--r', (((x - Math.max(0, beadX)) / r) * 180) / Math.PI + 'deg'); beadX = x
  }
  addEventListener('resize', place)
  let sliding = false, hand = 0
  const slide = (ev: PointerEvent) => {
    const cups = [...run.querySelectorAll<HTMLElement>('.stopper:not(.unsure)')], b = run.getBoundingClientRect()
    hand = ev.clientX
    const box = cups[Math.min(4, Math.max(0, Math.floor(((ev.clientX - b.left) / b.width) * 5)))].querySelector('input')!
    if (!box.checked) { box.checked = true; box.dispatchEvent(new Event('change', { bubbles: true })) }
  }
  run.addEventListener('pointerdown', (ev) => { if (ev.isPrimary && ev.clientY - run.getBoundingClientRect().top < 90) { sliding = true; slide(ev) } })
  addEventListener('pointermove', (ev) => { if (sliding) slide(ev) })
  addEventListener('pointerup', () => { sliding = false }); addEventListener('pointercancel', () => { sliding = false })

  for (const f of FIELDS) for (const b of boxes(f)) {
    const again = () => { if (b.getAttribute('aria-invalid') === 'true') mark(f, !ok(f)); if (f === 'budget') place(); tally() }
    b.addEventListener('input', again); b.addEventListener('change', again)
  }
  // picking a tile with a pointer is an answer, so the next question follows. The keyboard moves through the tiles first
  let pointed = false
  $('.tiles').addEventListener('pointerdown', () => { pointed = true })
  $('.tiles').addEventListener('click', (ev) => { if (!one || !pointed || !(ev.target instanceof HTMLInputElement)) return; pointed = false; setTimeout(() => { if (at === 0 && check(0)) show(1) }, 420) })
  back.addEventListener('click', () => show(at - 1))
  letters.forEach((b, i) => b.addEventListener('click', () => { if (i <= reached && (i <= at || check(at))) show(i) }))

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
    form.hidden = true; done.hidden = false
  }
  /** Puts an unsent brief back in the form. Every question is open, so any of them can be changed. */
  function putBack(sent: Sent) {
    form.reset()
    for (const f of FIELDS) for (const b of boxes(f)) { if (b.type === 'radio') b.checked = b.value === sent.answers[f]; else b.value = sent.answers[f] ?? ''; mark(f, false) }
    askCode(!!sent.answers.code); layoutLine = sent.layoutLine
    done.hidden = true; form.hidden = false; reached = 3
    place()
  }
  function startAgain() { closeUndo(); form.reset(); askCode(false); layoutLine = ''; reached = 0; done.hidden = true; form.hidden = false; place(); finished(false, false); show(0) }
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
    sending = go.disabled = true; go.textContent = c.brief.sending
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
    sending = go.disabled = false; go.textContent = one && at < 3 ? c.brief.next : c.brief.send
  })
  again.addEventListener('click', startAgain)

  // back on the page within the hour, or with a brief that was unsent and not sent again
  const earlier = recall()
  if (earlier?.unsent) { putBack(earlier); tally(); unsentNote.textContent = c.brief.unsent }
  else if (earlier) { showDone(earlier.answers, earlier); finished(true, false) }

  return {
    /** Where the scene's marble belongs in the budget question: in the cup of the answer, under the finger, or on the block at the end while nothing is picked. */
    slot() {
      if (!one || at !== 1 || form.hidden) return null
      const b = run.getBoundingClientRect(), r = bead.offsetWidth / 2, cups = [...run.querySelectorAll<HTMLElement>('.stopper:not(.unsure)')], i = cups.findIndex((s) => s.querySelector('input')!.checked)
      if (b.bottom < 0 || b.top > innerHeight) return null
      const mid = (s: HTMLElement) => s.offsetLeft + s.offsetWidth / 2, x = sliding ? Math.min(mid(cups[4]), Math.max(mid(cups[0]), hand - b.left)) : i >= 0 ? mid(cups[i]) : bead.offsetLeft + r
      return { x: b.left + x, y: b.top + bead.offsetTop + (sliding || i >= 0 ? r : -r * 0.12), r, held: sliding }
    },
    /** One question at a time. Without the scene the whole form stays on the page. */
    stepped() { one = true; copy.classList.add('stepped'); marks.hidden = false; const said = unsentNote.textContent; show(at, false); unsentNote.textContent = said },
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
