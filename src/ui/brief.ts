/* The brief form. Request and response shapes: api/CONTRACT.md */
import { TIER_TO_TYPE, type Tier } from '../../site/config'
import type { Content } from '../../site/content/en'

type Field = 'name' | 'email' | 'company' | 'projectType' | 'budget' | 'message'
const FIELDS: Field[] = ['name', 'email', 'company', 'projectType', 'budget', 'message']

export function setupBrief(c: Content, finished: (done: boolean) => void) {
  const form = document.querySelector<HTMLFormElement>('#brief-form')!
  const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!, note = form.querySelector<HTMLElement>('.form-note')!
  const done = document.querySelector<HTMLElement>('.done')!
  const input = (f: Field) => form.elements.namedItem(f) as HTMLInputElement
  const e = c.brief.errors
  let layoutLine = ''

  const rules: Record<Field, (v: string) => boolean> = {
    name: (v) => v.length >= 2, email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), company: (v) => v.length <= 120,
    projectType: (v) => !!v, budget: (v) => !!v, message: (v) => v.length >= 10 && v.length <= 2000,
  }
  function mark(f: Field, bad: boolean) {
    input(f).setAttribute('aria-invalid', String(bad))
    document.getElementById('e-' + f)!.textContent = bad ? e[f] : ''
  }
  for (const f of FIELDS) {
    const again = () => { if (input(f).getAttribute('aria-invalid') === 'true') mark(f, !rules[f](input(f).value.trim())) }
    input(f).addEventListener('input', again); input(f).addEventListener('change', again)
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault()
    note.textContent = ''
    const bad = FIELDS.filter((f) => { const b = !rules[f](input(f).value.trim()); mark(f, b); return b })
    if (bad.length) { input(bad[0]).focus(); return }
    const data = Object.fromEntries(new FormData(form)) as Record<string, string>
    button.disabled = true; button.textContent = c.brief.sending
    try {
      const res = await fetch('/api/brief', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...data, lang: c.lang }) })
      const out = await res.json().catch(() => ({})) as { ok?: boolean; fields?: Record<string, string> }
      if (res.ok && out.ok) {
        done.querySelector('p')!.textContent = c.brief.doneText(data.email.trim())
        form.hidden = true; done.hidden = false; done.focus({ preventScroll: true }); finished(true)
      } else if (out.fields) {
        const names = FIELDS.filter((f) => out.fields![f]); names.forEach((f) => mark(f, true)); input(names[0])?.focus()
        if (!names.length) note.textContent = e.down
      } else note.textContent = res.status === 429 ? e.rate : e.down
    } catch { note.textContent = e.down }
    button.disabled = false; button.textContent = c.brief.send
  })
  done.querySelector('button')!.addEventListener('click', () => { form.reset(); layoutLine = ''; done.hidden = true; form.hidden = false; finished(false); input('name').focus({ preventScroll: true }) })

  return {
    /** Carries the builder's choices over, keeping anything already written. */
    prefill(tier: Tier, names: string[]) {
      const m = input('message'), line = c.brief.layout(names.join(', '))
      input('projectType').value = TIER_TO_TYPE[tier]; mark('projectType', false)
      m.value = layoutLine && m.value.includes(layoutLine) ? m.value.replace(layoutLine, line) : [m.value.trim(), line].filter(Boolean).join('\n\n')
      layoutLine = line
    },
  }
}
