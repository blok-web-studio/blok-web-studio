import { api } from './api.js'
import { field, options, showErrors } from './briefs.js'
import { BUDGET, DEVICE, REWARD, SOURCE, STATUS, TIMELINE, TYPE, ago, busy, cameFrom, country, dateTime, h, icon, money, num, plural, toast } from './dom.js'
import { enter, holdScroll, update } from './update.js'

/** A link for what someone typed as their page, or the bare text when it is not one. */
function socialLink(v) {
  const href = /^https?:\/\//i.test(v) ? v : /^@[\w.]+$/.test(v) ? `https://instagram.com/${v.slice(1)}` : /^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(v) ? `https://${v}` : ''
  return href ? h('a', { href, target: '_blank', rel: 'noopener noreferrer' }, v) : v
}
const off = (o) => (o.percent ? `${o.name}, ${o.percent}%` : o.name)

/**
 * Shows one brief and calls `changed` with the saved copy after every edit. `take` brings in a newer copy
 * from the server and keeps text that is being typed. `gone` is for a brief that was deleted or unsent elsewhere.
 */
export function briefDetail(brief, changed, { offers, brought, clients }) {
  const root = h('div', { class: 'detail-in' })
  const path = `/briefs/${brief.id}`
  async function save(method, sub, body, said) {
    brief = (await api(method, path + sub, body)).brief
    changed(brief)
    if (said) toast(said)
  }

  const status = h('fieldset', { class: 'steps' }, h('legend', {}, 'Status'))
  function drawStatus() {
    update(status, h('legend', {}, 'Status'), ...Object.entries(STATUS).map(([key, name]) => h('label', { 'data-status': key },
      h('input', { type: 'radio', name: 'status', value: key, checked: brief.status === key, onchange: async () => {
        status.disabled = true
        try { await save('PATCH', '', { status: key }, `Moved to ${name}`) } catch (err) {
          toast(err.message)
          for (const r of status.querySelectorAll('input')) r.checked = r.given
        }
        status.disabled = false
        drawStatus()
        drawOffer()
        drawOrder()
        drawHistory()
        status.querySelector('input:checked')?.focus()
      } }), h('span', {}, name))))
  }

  const discount = h('section', { class: 'discount' })
  function drawOffer() {
    const o = brief.offer, r = brief.referral, e = offers.earlyClient
    const running = [
      e.on && e.left > 0 && { key: 'early', name: 'Early client', percent: e.percent },
      offers.smallBusiness.on && { key: 'small', name: 'Small business', percent: offers.smallBusiness.percent },
      ...offers.campaigns.filter((c) => c.state === 'on').map((c) => ({ key: `campaign:${c.id}`, name: c.name.en, percent: c.percent })),
      ...offers.codes.filter((c) => c.state === 'on').map((c) => ({ key: `code:${c.code}`, name: `Code ${c.code}`, percent: c.percent })),
    ].filter(Boolean)
    const choices = new Map([...running, ...brief.eligible, o].filter(Boolean).map((x) => [x.key, off(x)]))
    const set = (body, said) => async (ev) => {
      const control = ev.currentTarget, name = control.name
      control.disabled = true
      try { await save('PATCH', '', body(control.value), said) } catch (err) { toast(Object.values(err.fields || {})[0] || err.message); control.value = control.given }
      control.disabled = false
      drawOffer(); drawOrder()
      discount.querySelector(`[name="${name}"]`)?.focus()
    }
    const people = new Map(clients.filter((c) => c.id !== brief.id).map((c) => [c.id, c.company ? `${c.company}, ${c.name}` : c.name]))
    if (r) people.set(r.by, people.get(r.by) || r.name || 'Deleted client')
    const reward = { '': 'Not chosen yet', care: REWARD.care, discount: `${r?.percent}% off` }
    const note = o?.key === 'small' ? `Check the account: home-run or handmade, under ${num(offers.smallBusiness.followers)} followers.`
      : o?.key === 'early' ? `${plural(e.left, 'early client spot')} left.` : ''
    update(discount, h('h3', {}, 'Discount'),
      h('div', { class: 'pair' },
        field('offer', 'What applies', h('select', { value: o?.key ?? '', onchange: set((v) => ({ offer: v || null }), 'Discount saved') }, h('option', { value: '' }, 'No discount'), options(Object.fromEntries(choices)))),
        field('by', 'Referred by', h('select', { value: r?.by ?? '', onchange: set((v) => ({ referral: v ? { by: v } : null }), 'Referral saved') }, h('option', { value: '' }, 'Nobody'), options(Object.fromEntries(people))))),
      note && h('p', { class: 'none' }, note),
      r && h('div', { class: 'pair' },
        field('reward', `Reward for ${brief.company || brief.name}`, h('select', { value: r.reward ?? '', onchange: set((v) => ({ referral: { reward: v || null } }), 'Reward saved') }, options(reward))),
        field('referrerReward', `Reward for ${r.name || 'the other client'}`, h('select', { value: r.referrerReward ?? '', onchange: set((v) => ({ referral: { referrerReward: v || null } }), 'Reward saved') }, options(reward)))),
      brought.length > 0 && h('ul', { class: 'lines' }, brought.map((b) => h('li', { 'data-key': b.id }, h('div', {}, h('strong', {}, 'Brought ', h('a', { href: `#/briefs/${b.id}` }, b.name)),
        h('span', {}, b.reward === 'care' ? REWARD.care : b.reward ? `${b.percent}% off` : 'Reward not chosen yet'))))))
  }

  const order = h('section', { class: 'order' })
  function drawOrder() {
    const was = order.hidden
    order.hidden = !brief.order && !['ordered', 'live'].includes(brief.status)
    const o = brief.order || {}
    const amount = (value) => h('input', { type: 'number', min: 0, step: '0.01', inputmode: 'decimal', value: value ?? '' })
    const after = brief.offer?.percent ? `USD, after ${brief.offer.percent}% off` : 'USD'
    const fields = h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault()
      const form = e.currentTarget
      const data = Object.fromEntries(new FormData(form)), number = (v) => (v === '' ? null : Number(v))
      busy(form.querySelector('[type=submit]'), async () => {
        try {
          await save('PATCH', '', { order: { price: number(data.price), paid: number(data.paid), due: data.due || null } }, 'Order saved')
          showErrors(form)
          drawOrder()
        } catch (err) { showErrors(form, err); if (!Object.keys(err.fields || {}).length) throw err }
      })
    } }, field('price', 'Agreed price', amount(o.price), after), field('paid', 'Paid so far', amount(o.paid), 'USD'), field('due', 'Due', h('input', { type: 'date', value: o.due || '' })),
    h('div', { class: 'wide actions' }, h('button', { class: 'btn', type: 'submit' }, 'Save order'), o.price ? h('p', {}, o.price > (o.paid || 0) ? `${money(o.price - (o.paid || 0))} left to receive` : 'Paid in full') : ''))
    update(order, h('h3', {}, 'Order'), fields)
    if (was && !order.hidden && root.isConnected) enter(order)
  }

  const notes = h('ul', { class: 'notes' })
  function drawNotes() {
    update(notes, [...brief.notes].reverse().map((n) => h('li', { 'data-key': n.id }, h('p', {}, n.text), h('div', {}, h('time', { datetime: n.at }, dateTime(n.at)),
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
    update(history, h('li', {}, h('span', {}, brief.source === 'web' ? 'Brief received' : 'Brief added'), h('time', { datetime: brief.createdAt }, dateTime(brief.createdAt))),
      brief.history.map((s) => h('li', {}, h('span', {}, `Moved to ${STATUS[s.to]}`), h('time', { datetime: s.at }, dateTime(s.at)))))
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

  const when = h('p', {})
  const drawWhen = () => { when.textContent = [brief.company, ago(brief.createdAt)].filter(Boolean).join(', ') }
  const drawAll = () => { drawWhen(); drawStatus(); drawOffer(); drawOrder(); drawNotes(); drawHistory() }
  root.append(
    h('a', { class: 'back', href: '#/briefs' }, icon('arrow-left'), 'All briefs'),
    h('header', {}, h('h2', {}, brief.name), when),
    (brief.email || digits) && h('div', { class: 'actions' },
      brief.email && h('a', { class: 'btn', href: `mailto:${brief.email}?subject=${encodeURIComponent(subject)}` }, icon('envelope-simple'), 'Email'),
      digits && h('a', { class: 'btn quiet', href: `https://wa.me/${digits}`, target: '_blank', rel: 'noopener noreferrer' }, icon('whatsapp-logo'), 'WhatsApp'),
      digits && h('a', { class: 'btn quiet', href: `tel:${brief.phone.replace(/[^\d+]/g, '')}` }, icon('phone'), 'Call')),
    status,
    h('p', { class: 'message', lang: brief.lang }, brief.message),
    h('dl', { class: 'facts' },
      fact('Project', TYPE[brief.projectType]), fact('Budget', BUDGET[brief.budget]), fact('Timeline', TIMELINE[brief.timeline]), fact('Reply in', brief.lang === 'tr' ? 'Turkish' : 'English'),
      fact('Email', brief.email), fact('Phone', brief.phone), fact('Social link', brief.social && socialLink(brief.social)), fact('Code used', brief.code), fact('Sent through', SOURCE[brief.source]),
      brief.visit && fact('Found the site from', cameFrom(brief.visit.source)), brief.visit?.country && fact('Country', country(brief.visit.country)), brief.visit && fact('Device', DEVICE[brief.visit.device])),
    discount, order, h('section', {}, noteForm, notes), h('section', {}, h('h3', {}, 'History'), history),
    h('button', { class: 'text-btn', type: 'button', onclick: askDelete }, 'Delete this brief'))
  drawAll()
  return {
    root,
    redraw: drawWhen,
    take(next) {
      const hold = holdScroll(root)
      ;({ brief, offers, brought, clients } = next)
      drawAll()
      hold()
    },
    gone(message) {
      const note = h('div', { class: 'gone', role: 'status' }, h('h3', {}, 'This brief is gone'), h('p', {}, message))
      const hold = holdScroll(root)
      root.prepend(note)
      hold()
      for (const el of root.querySelectorAll('button, input, select, fieldset')) el.disabled = true
      text.readOnly = true
      enter(note)
      toast('This brief is gone')
    },
  }
}
