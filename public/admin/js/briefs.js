/* The brief list and one brief beside it. On a phone the brief takes the whole page. */
import { api, readSteady } from './api.js'
import { briefDetail } from './brief-detail.js'
import { BUDGET, SOURCE, STATUS, TIMELINE, TYPE, ago, busy, failed, h, icon, num, toast } from './dom.js'
import { enter, update } from './update.js'

const filter = { status: '', q: '' }

export async function briefsPage({ rest, session, setUnread, isCurrent }) {
  const id = rest[0] || ''
  const asked = new URLSearchParams(location.hash.split('?')[1] || '')
  if (asked.has('status')) filter.status = STATUS[asked.get('status')] ? asked.get('status') : ''

  const chips = h('div', { class: 'chips', role: 'group', 'aria-label': 'Filter by status' })
  const list = h('ul', { class: 'rows' })
  const more = h('button', { class: 'btn quiet', type: 'button', hidden: true }, 'Show older')
  const pane = h('article', { class: 'detail', tabindex: -1, 'aria-label': 'Brief' })
  let shown = [], cursor = null, counts = {}, request = 0

  const url = (extra = '') => `/briefs?limit=50${filter.status ? `&status=${filter.status}` : ''}${filter.q ? `&q=${encodeURIComponent(filter.q)}` : ''}${extra}`
  function take(page) {
    cursor = page.nextCursor
    counts = page.counts
    session.unread = page.unread
    setUnread(page.unread)
  }

  function draw() {
    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    const chip = (key, name, n) => h('button', { class: 'chip', type: 'button', 'aria-pressed': String(filter.status === key), onclick: () => { filter.status = key; load() } }, name, h('span', {}, num(n)))
    update(chips, chip('', 'All', total), ...Object.entries(STATUS).map(([k, name]) => chip(k, name, counts[k])))
    const rows = shown.map((b) => h('li', { 'data-key': b.id, 'data-rev': b.status }, h('a', { href: `#/briefs/${b.id}`, class: b.readAt ? '' : 'unread', 'aria-current': b.id === id ? 'true' : null },
      h('strong', {}, b.name, !b.readAt && h('span', { class: 'sr' }, ' (unread)')), h('time', { datetime: b.createdAt }, ago(b.createdAt)),
      h('span', { class: 'row-what' }, [b.company, TYPE[b.projectType], b.budget !== 'not-sure' && BUDGET[b.budget]].filter(Boolean).join(', ')),
      h('span', { class: 'status', 'data-status': b.status }, STATUS[b.status]))))
    if (!shown.length) {
      rows.push(h('li', { class: 'empty' }, total
        ? [h('p', {}, filter.q ? `No brief matches "${filter.q}".` : `No brief is marked ${STATUS[filter.status]}.`), h('button', { class: 'btn quiet', type: 'button', onclick: () => { filter.status = ''; filter.q = ''; search.value = ''; load() } }, 'Show all briefs')]
        : h('p', {}, 'No briefs yet. They appear here when someone sends the form on the site, or when you add one.')))
    }
    update(list, rows)
    more.hidden = !cursor
  }

  async function load() {
    const mine = ++request
    try {
      const page = await api('GET', url())
      if (mine !== request) return
      shown = page.briefs
      take(page)
      draw()
    } catch (err) { if (mine === request) toast(err.message) }
  }
  more.addEventListener('click', () => busy(more, async () => {
    const mine = ++request, page = await api('GET', url(`&cursor=${encodeURIComponent(cursor)}`))
    if (mine !== request) return
    shown = [...shown, ...page.briefs]
    take(page)
    draw()
  }))

  let timer
  const search = h('input', { type: 'search', value: filter.q, placeholder: 'Name, email or message', 'aria-label': 'Search briefs', oninput: () => {
    clearTimeout(timer)
    timer = setTimeout(() => { filter.q = search.value.trim(); load() }, 250)
  } })

  const first = await api('GET', url())
  shown = first.briefs
  take(first)
  draw()

  /** The first page again, and as many after it as are on screen now. */
  async function reload() {
    const rows = [], size = shown.length > 50 ? 100 : 50
    let page = null
    do {
      page = await api('GET', url(`${page ? `&cursor=${encodeURIComponent(page.nextCursor)}` : ''}`).replace('limit=50', `limit=${size}`))
      rows.push(...page.briefs)
    } while (page.nextCursor && rows.length < shown.length)
    return { ...page, briefs: rows }
  }
  const readDetail = () => Promise.all([api('GET', `/briefs/${id}`), api('GET', '/offers/settings'), api('GET', '/briefs?status=ordered,live&limit=100')])
  let detail = null
  async function refresh(kinds) {
    if (kinds.has('briefs')) {
      const mine = ++request, page = await readSteady(reload)
      if (!page || mine !== request) return false
      shown = page.briefs
      take(page)
      draw()
    }
    if (!detail) return
    try {
      const got = await readSteady(readDetail)
      if (!got) return false
      const [found, offers, clients] = got
      detail.take({ brief: found.brief, offers, brought: found.brought, clients: clients.briefs })
    } catch (err) {
      if (err.status !== 404) throw err
      detail.gone(err.message)
      detail = null
    }
  }

  function changed(b) {
    const i = shown.findIndex((x) => x.id === b?.id)
    if (i >= 0) shown[i] = b
    draw()
    load()
  }
  if (id) {
    try {
      const [found, offers, clients] = await readDetail()
      let { brief } = found
      if (!brief.readAt && isCurrent()) {
        brief = (await api('PATCH', `/briefs/${id}`, { read: true })).brief
        changed(brief)
      }
      detail = briefDetail(brief, changed, { offers, brought: found.brought, clients: clients.briefs })
      pane.append(detail.root)
    } catch (err) {
      if (err.code === 'unauthorized') throw err
      pane.append(err.withdrawn ? h('div', { class: 'empty' }, h('h2', {}, 'This brief was unsent'), h('p', {}, err.message), h('a', { class: 'btn', href: '#/briefs' }, 'All briefs')) : failed(err, () => dispatchEvent(new HashChangeEvent('hashchange'))))
    }
  } else pane.append(h('p', { class: 'none' }, shown.length ? 'Choose a brief to read it.' : ''))

  return {
    band: h('div', { class: 'band-head' }, h('h1', {}, 'Briefs'), h('div', { class: 'band-tools' }, h('div', { class: 'search' }, icon('magnifying-glass'), search),
      h('button', { class: 'btn', type: 'button', onclick: () => addBrief() }, icon('plus'), 'Add a brief'))),
    body: h('div', { class: `inbox${id ? ' has-open' : ''}` }, h('section', { class: 'list', 'aria-label': 'All briefs' }, chips, list, more), pane),
    shown() { if (id) { if (matchMedia('(max-width: 60rem)').matches) scrollTo(0, 0); pane.focus({ preventScroll: true }); if (pane.firstChild) enter(pane.firstChild) } },
    refresh, redraw() { draw(); detail?.redraw() },
  }
}

export function field(name, label, control, hint) {
  control.id = `f-${name}`
  control.setAttribute('name', name)
  control.setAttribute('aria-describedby', `e-${name}`)
  return h('div', { class: 'field', 'data-field': name }, h('label', { for: `f-${name}` }, label, hint && h('span', {}, ` ${hint}`)), control, h('p', { class: 'err', id: `e-${name}` }))
}
export function showErrors(form, err) {
  for (const p of form.querySelectorAll('.err')) p.textContent = err?.fields?.[p.id.slice(2)] || ''
  for (const c of form.querySelectorAll('[name]')) c.setAttribute('aria-invalid', String(Boolean(err?.fields?.[c.name])))
  form.querySelector('[aria-invalid=true]')?.focus()
}
export const options = (map) => Object.entries(map).map(([value, name]) => h('option', { value }, name))

function addBrief() {
  const { web: _web, ...sources } = SOURCE
  const save = h('button', { class: 'btn', type: 'submit' }, 'Add brief')
  const form = h('form', { novalidate: true, onsubmit: (e) => {
    e.preventDefault()
    busy(save, async () => {
      try {
        const { brief } = await api('POST', '/briefs', Object.fromEntries(new FormData(form)))
        dialog.close()
        filter.status = ''
        filter.q = ''
        location.hash = `#/briefs/${brief.id}`
      } catch (err) { showErrors(form, err); if (!Object.keys(err.fields || {}).length) throw err }
    })
  } },
  h('h2', {}, 'Add a brief'),
  field('name', 'Name', h('input', { maxlength: 100, autocomplete: 'off' })),
  field('source', 'Came from', h('select', {}, options(sources))),
  field('email', 'Email', h('input', { type: 'email', maxlength: 254, autocomplete: 'off' }), 'optional'),
  field('phone', 'Phone', h('input', { type: 'tel', maxlength: 30, autocomplete: 'off' }), 'optional'),
  field('company', 'Business', h('input', { maxlength: 120, autocomplete: 'off' }), 'optional'),
  field('social', 'Social link', h('input', { maxlength: 200, autocomplete: 'off', autocapitalize: 'none' }), 'optional'),
  field('code', 'Discount code', h('input', { maxlength: 24, autocomplete: 'off', autocapitalize: 'characters' }), 'optional'),
  field('projectType', 'Project', h('select', { value: 'other' }, options(TYPE))),
  field('budget', 'Budget', h('select', { value: 'not-sure' }, options(BUDGET))),
  field('timeline', 'Timeline', h('select', {}, h('option', { value: '' }, 'Not said'), options(TIMELINE))),
  h('div', { class: 'wide' }, field('message', 'What they want', h('textarea', { rows: 4, maxlength: 2000 }))),
  h('div', { class: 'wide actions' }, save, h('button', { class: 'btn quiet', type: 'button', onclick: () => dialog.close() }, 'Cancel')))
  const dialog = h('dialog', { class: 'dialog', 'aria-label': 'Add a brief', onclose: () => dialog.remove() }, form)
  document.body.append(dialog)
  dialog.showModal()
}
