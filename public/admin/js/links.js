/* Tracked links: one per place the site is shared, with the visits and briefs that came through it. */
import { api } from './api.js'
import { field, options, showErrors } from './briefs.js'
import { busy, h, icon, num, toast } from './dom.js'

async function copy(url) {
  await navigator.clipboard.writeText(url).then(() => toast('Link copied'), () => toast('The browser did not allow copying. Select the address instead.'))
}

function edit(link, reload) {
  const button = h('button', { class: 'btn', type: 'submit' }, link ? 'Save' : 'Add')
  const title = link ? 'Rename the link' : 'Add a tracked link'
  const form = h('form', { novalidate: true, onsubmit: (e) => {
    e.preventDefault()
    busy(button, async () => {
      try {
        await api(link ? 'PATCH' : 'POST', link ? `/links/${link.id}` : '/links', Object.fromEntries(new FormData(form)))
        dialog.close()
        await reload()
        toast('Saved')
      } catch (err) { showErrors(form, err); if (!err.fields?.name) throw err }
    })
  } }, h('h2', {}, title),
  field('name', 'Where you will share it', h('input', { maxlength: 40, autocomplete: 'off', placeholder: 'Instagram bio', value: link?.name })),
  !link && field('page', 'Opens', h('select', {}, options({ en: 'English home', tr: 'Turkish home' }))),
  link && h('p', { class: 'wide none' }, 'A deleted link still opens the site, and its visits stay in the list of sources.'),
  h('div', { class: 'wide actions' }, button, h('button', { class: 'btn quiet', type: 'button', onclick: () => dialog.close() }, 'Cancel'),
    link && h('button', { class: 'text-btn push', type: 'button', onclick: (e) => busy(e.currentTarget, async () => { await api('DELETE', `/links/${link.id}`); dialog.close(); await reload(); toast('Deleted') }) }, 'Delete')))
  const dialog = h('dialog', { class: 'dialog', 'aria-label': title, onclose: () => dialog.remove() }, form)
  document.body.append(dialog)
  dialog.showModal()
}

export function linksPanel(links, reload) {
  return h('section', { class: 'panel' },
    h('div', { class: 'panel-head' }, h('h2', {}, 'Tracked links'), h('button', { class: 'btn', type: 'button', onclick: () => edit(null, reload) }, icon('plus'), 'Add a link')),
    links.length
      ? h('table', { class: 'links' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Link'), h('th', { scope: 'col', class: 'n' }, 'Visitors'), h('th', { scope: 'col', class: 'n' }, 'Briefs'), h('td', {}))),
        h('tbody', {}, links.map((l) => h('tr', { 'data-key': l.id },
          h('th', { scope: 'row' }, l.name, h('span', {}, l.url.replace(/^https?:\/\//, ''))),
          h('td', { class: 'n', 'data-name': 'Visitors' }, num(l.visitors)), h('td', { class: 'n', 'data-name': 'Briefs' }, num(l.briefs)),
          h('td', {}, h('div', { class: 'line-tools' },
            h('button', { class: 'text-btn', type: 'button', 'aria-label': `Copy the ${l.name} link`, onclick: () => copy(l.url) }, 'Copy'),
            h('button', { class: 'text-btn', type: 'button', 'aria-label': `Edit ${l.name}`, onclick: () => edit(l, reload) }, 'Edit')))))))
      : h('p', { class: 'none' }, 'Make one for each place you share the site, such as the Instagram bio or an outreach email.'))
}
