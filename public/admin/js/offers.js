/* Offers: the banner, discount codes and the standing discounts. Every call returns all settings, so the page redraws from the answer. */
import { api, readSteady } from './api.js'
import { field, options, showErrors } from './briefs.js'
import { busy, h, icon, plural, shortDay, toast, today } from './dom.js'
import { update } from './update.js'

const STATE = { on: 'Running', waiting: 'Waiting', ended: 'Ended', off: 'Off' }
const day = (d) => shortDay(d, d.slice(0, 4) === today().slice(0, 4) ? {} : { year: 'numeric' })

export async function offersPage() {
  const title = h('div', { class: 'band-in' }), body = h('div', { class: 'grid' })
  let data = await api('GET', '/offers/settings')

  async function save(method, path, sent, said) {
    data = await api(method, `/offers/${path}`, sent)
    draw()
    if (said) toast(said)
  }
  function toggle(name, on, flip) {
    const box = h('input', { type: 'checkbox', role: 'switch', 'aria-label': name, checked: on, onchange: async (e) => {
      const flipped = e.currentTarget
      flipped.disabled = true
      try { await flip(flipped.checked) } catch (err) { toast(err.message); flipped.checked = flipped.given }
      flipped.disabled = false
      flipped.focus({ preventScroll: true })
    } })
    return h('span', { class: 'switch' }, box, h('span', { 'aria-hidden': 'true' }))
  }

  function draw() {
    const shown = data.campaigns.find((c) => c.id === data.banner)
    update(title, h('h1', {}, 'Offers'), h('p', { class: 'band-text' }, shown
      ? `The site shows "${shown.name.en}", ${shown.percent}% off, through ${day(shown.ends)}.`
      : 'The site shows no banner today, and prices are not crossed out.'))
    update(body, campaigns(), codes(), early(), small(), referral())
  }

  function campaigns() {
    return h('section', { class: 'panel' }, h('h2', {}, 'Banner offers'),
      h('p', { class: 'none' }, 'Only the highest running one is shown.'),
      data.campaigns.length > 0 && h('ul', { class: 'lines' }, data.campaigns.map((c) => h('li', { 'data-key': c.id, 'data-rev': JSON.stringify(c) },
        h('div', {}, h('strong', {}, `${c.name.en}, ${c.percent}%`), h('span', {}, `${STATE[c.state]}. ${day(c.starts)} to ${day(c.ends)}`)),
        h('div', { class: 'line-tools' }, h('button', { class: 'text-btn', type: 'button', 'aria-label': `Edit ${c.name.en}`, onclick: () => editCampaign(c) }, 'Edit'),
          toggle(c.name.en, c.on, (on) => save('PATCH', `campaigns/${c.id}`, { on })))))),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => editCampaign() }, icon('plus'), 'Add an offer')))
  }
  function codes() {
    return h('section', { class: 'panel' }, h('h2', {}, 'Discount codes'),
      h('p', { class: 'none' }, 'Post these on Instagram. The site never lists them.'),
      data.codes.length > 0 && h('ul', { class: 'lines' }, data.codes.map((c) => h('li', { 'data-key': c.id, 'data-rev': JSON.stringify(c) },
        h('div', {}, h('strong', {}, `${c.code}, ${c.percent}%`), h('span', {}, [STATE[c.state], c.ends && `through ${day(c.ends)}`, c.uses ? `used ${plural(c.uses, 'time')}` : 'not used yet'].filter(Boolean).join(', '))),
        h('div', { class: 'line-tools' }, h('button', { class: 'text-btn', type: 'button', 'aria-label': `Edit ${c.code}`, onclick: () => editCode(c) }, 'Edit'),
          toggle(c.code, c.on, (on) => save('PATCH', `codes/${c.id}`, { on })))))),
      h('div', { class: 'actions' }, h('button', { class: 'btn', type: 'button', onclick: () => editCode() }, icon('plus'), 'Add a code')))
  }

  /** A standing discount: a switch and a few numbers. */
  function standing(part, name, text, fields) {
    const now = data[part]
    const numbers = h('form', { class: 'numbers', novalidate: true, onsubmit: (e) => {
      e.preventDefault()
      const form = e.currentTarget
      const sent = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k.split('.')[1], v === '' ? null : Number(v)]))
      busy(form.querySelector('[type=submit]'), async () => {
        try { await save('PATCH', 'settings', { [part]: sent }, `${name} saved`); showErrors(form) } catch (err) { showErrors(form, err); if (!Object.keys(err.fields || {}).length) throw err }
      })
    } }, Object.entries(fields).map(([key, label]) => field(`${part}.${key}`, label, h('input', { type: 'number', min: 0, step: 1, inputmode: 'numeric', value: now[key] }))),
    h('div', { class: 'wide actions' }, h('button', { class: 'btn', type: 'submit' }, 'Save')))
    return h('section', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', {}, name), toggle(name, now.on, (on) => save('PATCH', 'settings', { [part]: { on } }))), h('p', {}, text), numbers)
  }
  const early = () => standing('earlyClient', 'Early clients', `${data.earlyClient.left ? `${plural(data.earlyClient.left, 'spot')} left` : 'No spots left'}. Never shown on the site. A brief marked Ordered counts as a client.`,
    { percent: 'Percent off', upTo: 'Clients who qualify', clients: 'Clients so far' })
  const small = () => standing('smallBusiness', 'Small businesses', 'A note under the site’s prices. A brief with a social link gets it, and you check the account.', { percent: 'Percent off', followers: 'Followers, fewer than' })
  const referral = () => standing('referral', 'Referrals', 'Both clients choose a free year of Care Basic or this discount. Record it on the new client’s brief.', { percent: 'Percent off' })

  function dialogFor(name, path, item, fields, read) {
    const button = h('button', { class: 'btn', type: 'submit' }, item ? 'Save' : 'Add')
    const form = h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault()
      busy(button, async () => {
        try {
          await save(item ? 'PATCH' : 'POST', item ? `${path}/${item.id}` : path, read(Object.fromEntries(new FormData(form))), 'Saved')
          dialog.close()
        } catch (err) { showErrors(form, err); if (!Object.keys(err.fields || {}).length) throw err }
      })
    } }, h('h2', {}, name), fields,
    h('div', { class: 'wide actions' }, button, h('button', { class: 'btn quiet', type: 'button', onclick: () => dialog.close() }, 'Cancel'),
      item && h('button', { class: 'text-btn push', type: 'button', onclick: (e) => busy(e.currentTarget, async () => { await save('DELETE', `${path}/${item.id}`, undefined, 'Deleted'); dialog.close() }) }, 'Delete')))
    const dialog = h('dialog', { class: 'dialog', 'aria-label': name, onclose: () => dialog.remove() }, form)
    document.body.append(dialog)
    dialog.showModal()
  }
  const percent = (v) => h('input', { type: 'number', min: 1, max: 60, step: 1, inputmode: 'numeric', value: v })
  const number = (v) => (v === '' ? null : Number(v))
  function editCampaign(c) {
    dialogFor(c ? 'Edit the offer' : 'Add an offer', 'campaigns', c, [
      field('nameEn', 'Name in English', h('input', { maxlength: 30, value: c?.name.en })), field('nameTr', 'Name in Turkish', h('input', { maxlength: 30, value: c?.name.tr, lang: 'tr' })),
      field('kind', 'Kind', h('select', { value: c?.kind ?? 'event' }, options({ event: 'Event', season: 'Season, from June or December' }))), field('percent', 'Percent off', percent(c?.percent ?? 15)),
      field('starts', 'First day', h('input', { type: 'date', value: c?.starts })), field('ends', 'Last day', h('input', { type: 'date', value: c?.ends })),
    ], (v) => ({ name: { en: v.nameEn, tr: v.nameTr }, kind: v.kind, percent: number(v.percent), starts: v.starts, ends: v.ends, on: c?.on ?? false }))
  }
  function editCode(c) {
    dialogFor(c ? 'Edit the code' : 'Add a code', 'codes', c, [
      field('code', 'Code', h('input', { maxlength: 24, value: c?.code, autocapitalize: 'characters', spellcheck: 'false', autocomplete: 'off' })), field('percent', 'Percent off', percent(c?.percent ?? 10)),
      field('ends', 'Last day', h('input', { type: 'date', value: c?.ends }), 'optional'),
    ], (v) => ({ code: v.code, percent: number(v.percent), ends: v.ends || null, on: c?.on ?? true }))
  }

  draw()
  return {
    band: title, body, redraw: draw,
    async refresh() {
      const got = await readSteady(() => api('GET', '/offers/settings'))
      if (!got) return false
      data = got
      draw()
    },
  }
}
