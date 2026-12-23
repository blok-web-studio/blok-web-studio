import { api } from './api.js'
import { field, showErrors } from './briefs.js'
import { BUDGET, DEVICE, SOURCE, STATUS, TIMELINE, TYPE, ago, busy, cameFrom, country, dateTime, h, icon, money, toast } from './dom.js'

/** Shows one brief and calls `changed` with the saved copy after every edit, or with null after a delete. */
export function briefDetail(brief, changed) {
  const root = h('div', { class: 'detail-in' })
  const path = `/briefs/${brief.id}`
  async function save(method, sub, body, said) {
    brief = (await api(method, path + sub, body)).brief
    changed(brief)
    if (said) toast(said)
  }

  const status = h('fieldset', { class: 'steps' }, h('legend', {}, 'Status'))
  function drawStatus() {
    status.replaceChildren(status.firstChild, ...Object.entries(STATUS).map(([key, name]) => h('label', { 'data-status': key },
      h('input', { type: 'radio', name: 'status', value: key, checked: brief.status === key, onchange: async () => {
        status.disabled = true
        try { await save('PATCH', '', { status: key }, `Moved to ${name}`) } catch (err) { toast(err.message) }
        status.disabled = false
        drawStatus()
        drawOrder()
        drawHistory()
        status.querySelector('input:checked')?.focus()
      } }), h('span', {}, name))))
  }

  const order = h('section', { class: 'order' })
  function drawOrder() {
    order.hidden = !brief.order && !['ordered', 'live'].includes(brief.status)
    const o = brief.order || {}
    const button = h('button', { class: 'btn', type: 'submit' }, 'Save order')
    const amount = (value) => h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', value: value ?? '' })
    const form = h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault()
      const data = Object.fromEntries(new FormData(form)), number = (v) => (v === '' ? null : Number(v))
      busy(button, async () => {
        try {
          await save('PATCH', '', { order: { price: number(data.price), paid: number(data.paid), due: data.due || null } }, 'Order saved')
          drawOrder()
        } catch (err) { showErrors(form, err); if (!Object.keys(err.fields || {}).length) throw err }
      })
    } }, field('price', 'Agreed price', amount(o.price), 'USD'), field('paid', 'Paid so far', amount(o.paid), 'USD'), field('due', 'Due', h('input', { type: 'date', value: o.due || '' })),
    h('div', { class: 'wide actions' }, button, o.price ? h('p', {}, o.price > (o.paid || 0) ? `${money(o.price - (o.paid || 0))} left to receive` : 'Paid in full') : ''))
    order.replaceChildren(h('h3', {}, 'Order'), form)
  }

  const notes = h('ul', { class: 'notes' })
  function drawNotes() {
    notes.replaceChildren(...[...brief.notes].reverse().map((n) => h('li', {}, h('p', {}, n.text), h('div', {}, h('time', { datetime: n.at }, dateTime(n.at)),
      h('button', { class: 'text-btn', type: 'button', onclick: (e) => busy(e.currentTarget, async () => { await save('DELETE', `/notes/${n.id}`, undefined, 'Note deleted'); drawNotes() }) }, 'Delete note')))))
  }
  const text = h('textarea', { id: 'note', rows: 2, maxlength: 2000 })
  const addNote = h('button', { class: 'btn', type: 'submit' }, 'Add note')
  const noteForm = h('form', { class: 'note-form', onsubmit: (e) => {
    e.preventDefault()
    if (!text.value.trim()) { text.focus(); return }
    busy(addNote, async () => { await save('POST', '/notes', { text: text.value }); text.value = ''; drawNotes() })
  } }, h('label', { for: 'note' }, 'Notes'), text, addNote)

  const history = h('ol', { class: 'history' })
  function drawHistory() {
    history.replaceChildren(h('li', {}, h('span', {}, brief.source === 'web' ? 'Brief received' : 'Brief added'), h('time', { datetime: brief.createdAt }, dateTime(brief.createdAt))),
      ...brief.history.map((s) => h('li', {}, h('span', {}, `Moved to ${STATUS[s.to]}`), h('time', { datetime: s.at }, dateTime(s.at)))))
  }

  function askDelete() {
    const yes = h('button', { class: 'btn danger', type: 'button', onclick: () => busy(yes, async () => {
      await api('DELETE', path)
      dialog.close()
      toast(`Deleted the brief from ${brief.name}`)
      location.hash = '#/briefs'
    }) }, 'Delete for good')
    const dialog = h('dialog', { class: 'dialog small', 'aria-label': 'Delete this brief', onclose: () => dialog.remove() },
      h('h2', {}, `Delete the brief from ${brief.name}?`), h('p', {}, 'Their details, the message and your notes are removed. This cannot be undone.'),
      h('div', { class: 'actions' }, yes, h('button', { class: 'btn quiet', type: 'button', autofocus: true, onclick: () => dialog.close() }, 'Keep it')))
    document.body.append(dialog)
    dialog.showModal()
  }

  const subject = brief.lang === 'tr' ? 'BLOK proje talebiniz' : 'Your BLOK project brief'
  const digits = brief.phone.replace(/\D/g, '')
  const fact = (name, value) => value && h('div', {}, h('dt', {}, name), h('dd', {}, value))

  root.append(
    h('a', { class: 'back', href: '#/briefs' }, icon('arrow-left'), 'All briefs'),
    h('header', {}, h('h2', {}, brief.name), h('p', {}, [brief.company, ago(brief.createdAt)].filter(Boolean).join(', '))),
    (brief.email || digits) && h('div', { class: 'actions' },
      brief.email && h('a', { class: 'btn', href: `mailto:${brief.email}?subject=${encodeURIComponent(subject)}` }, icon('envelope-simple'), 'Email'),
      digits && h('a', { class: 'btn quiet', href: `https://wa.me/${digits}`, target: '_blank', rel: 'noopener noreferrer' }, icon('whatsapp-logo'), 'WhatsApp'),
      digits && h('a', { class: 'btn quiet', href: `tel:${brief.phone.replace(/[^\d+]/g, '')}` }, icon('phone'), 'Call')),
    status,
    h('p', { class: 'message', lang: brief.lang }, brief.message),
    h('dl', { class: 'facts' },
      fact('Project', TYPE[brief.projectType]), fact('Budget', BUDGET[brief.budget]), fact('Timeline', TIMELINE[brief.timeline]), fact('Reply in', brief.lang === 'tr' ? 'Turkish' : 'English'),
      fact('Email', brief.email), fact('Phone', brief.phone), fact('Sent through', SOURCE[brief.source]),
      brief.visit && fact('Found the site from', cameFrom(brief.visit.source)), brief.visit?.country && fact('Country', country(brief.visit.country)), brief.visit && fact('Device', DEVICE[brief.visit.device])),
    order, h('section', {}, noteForm, notes), h('section', {}, h('h3', {}, 'History'), history),
    h('button', { class: 'text-btn', type: 'button', onclick: askDelete }, 'Delete this brief'))
  drawStatus(); drawOrder(); drawNotes(); drawHistory()
  return root
}
