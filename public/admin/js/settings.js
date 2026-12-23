import { api } from './api.js'
import { BUDGET, SOURCE, STATUS, TIMELINE, TYPE, ago, busy, h, icon, toast } from './dom.js'
import { browserName } from './sign-in.js'
import { update } from './update.js'

const bytes = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
const canNotify = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window

async function currentSubscription() {
  if (!canNotify()) return null
  const reg = await navigator.serviceWorker.getRegistration('/admin/')
  return reg ? reg.pushManager.getSubscription() : null
}
async function idOf(sub) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub.endpoint))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 16)
}

async function notifications(setup) {
  const box = h('section', { class: 'panel' })
  const ready = setup.checks.find((c) => c.name === 'Browser notifications').ok
  async function draw() {
    const [{ devices }, sub] = await Promise.all([api('GET', '/push/devices'), currentSubscription()])
    const here = sub && await idOf(sub), on = devices.some((d) => d.id === here)
    const turnOn = h('button', { class: 'btn', type: 'button', onclick: (e) => busy(e.currentTarget, async () => {
      if (await Notification.requestPermission() !== 'granted') { toast('This browser blocks notifications from this site. Allow them in its site settings.'); return }
      const { publicKey } = await api('GET', '/push/key')
      await navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin/' })
      const reg = await navigator.serviceWorker.ready
      await (await reg.pushManager.getSubscription())?.unsubscribe()
      const fresh = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(publicKey) })
      await api('POST', '/push/devices', { name: browserName(), subscription: fresh.toJSON() })
      toast('Notifications are on in this browser')
      await draw()
    }) }, 'Turn on in this browser')
    const test = h('button', { class: 'btn quiet', type: 'button', onclick: (e) => busy(e.currentTarget, async () => {
      const { sent, failed } = await api('POST', '/push/test')
      toast(failed ? `${sent} sent, ${failed} failed` : `Test sent to ${sent} ${sent === 1 ? 'browser' : 'browsers'}`)
    }) }, 'Send a test')
    const why = !ready ? 'Set the VAPID keys on the server first. "npm run keys" makes them.' : !canNotify() ? 'This browser cannot show notifications.' : ''
    update(box, h('h2', {}, 'Notifications for new briefs'),
      devices.length ? h('ul', { class: 'lines' }, devices.map((d) => h('li', { 'data-key': d.id }, h('div', {}, h('strong', {}, d.name), h('span', {}, d.id === here ? 'This browser' : `Added ${ago(d.createdAt)}`)),
        h('button', { class: 'text-btn', type: 'button', onclick: (e) => busy(e.currentTarget, async () => { if (d.id === here) await sub.unsubscribe(); await api('DELETE', `/push/devices/${d.id}`); await draw() }) }, 'Turn off'))))
        : h('p', { class: 'none' }, why || 'No browser gets notifications yet.'),
      h('div', { class: 'actions' }, ready && canNotify() && !on && turnOn, devices.length > 0 && test))
  }
  await draw()
  return { box, draw }
}

async function signIns() {
  const box = h('section', { class: 'panel' })
  async function draw() {
    const { sessions } = await api('GET', '/auth/sessions')
    update(box, h('h2', {}, 'Signed in'), h('ul', { class: 'lines' }, sessions.map((s) => h('li', { 'data-key': s.id },
      h('div', {}, h('strong', {}, s.device || (s.client === 'app' ? 'Phone app' : 'Browser')), h('span', {}, s.current ? 'This browser' : `Last used ${ago(s.lastSeenAt)}`)),
      h('button', { class: 'text-btn', type: 'button', onclick: (e) => busy(e.currentTarget, async () => {
        if (s.current) { await api('POST', '/auth/logout'); location.reload(); return }
        await api('DELETE', `/auth/sessions/${s.id}`)
        await draw()
      }) }, 'Sign out')))))
  }
  await draw()
  return { box, draw }
}

// A cell that starts with one of these runs as a formula in a spreadsheet.
const cell = (v) => { const s = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"` }
async function exportCsv() {
  const rows = [['Received', 'Status', 'Name', 'Business', 'Email', 'Phone', 'Project', 'Budget', 'Timeline', 'Sent through', 'Social link', 'Code', 'Discount', 'Discount %', 'Referred by', 'Message', 'Price USD', 'Paid USD', 'Due', 'Notes']]
  let cursor = ''
  do {
    const page = await api('GET', `/briefs?limit=100${cursor && `&cursor=${encodeURIComponent(cursor)}`}`)
    for (const b of page.briefs) rows.push([b.createdAt, STATUS[b.status], b.name, b.company, b.email, b.phone, TYPE[b.projectType], BUDGET[b.budget], TIMELINE[b.timeline], SOURCE[b.source], b.social, b.code, b.offer?.name, b.offer?.percent, b.referral?.name, b.message, b.order?.price, b.order?.paid, b.order?.due, b.notes.map((n) => n.text).join('\n')])
    cursor = page.nextCursor
  } while (cursor)
  const href = URL.createObjectURL(new Blob(['\ufeff' + rows.map((r) => r.map(cell).join(',')).join('\r\n')], { type: 'text/csv' }))
  h('a', { href, download: `blok-briefs-${new Date().toLocaleDateString('en-CA')}.csv` }).click()
  setTimeout(() => URL.revokeObjectURL(href), 10000)
}

export async function settingsPage() {
  const setup = await api('GET', '/setup')
  const [push, devices] = await Promise.all([notifications(setup), signIns()])
  const save = h('button', { class: 'btn', type: 'button', onclick: () => busy(save, exportCsv) }, icon('download-simple'), 'Download all briefs')
  return { band: h('h1', {}, 'Settings'), body: h('div', { class: 'grid' }, push.box, devices.box,
    h('section', { class: 'panel' }, h('h2', {}, 'Server'), h('ul', { class: 'lines' }, setup.checks.map((c) => h('li', {}, h('div', {}, h('strong', {}, c.name), h('span', {}, c.detail)), h('span', { class: c.ok ? 'state on' : 'state' }, c.ok ? 'On' : 'Off'))))),
    h('section', { class: 'panel' }, h('h2', {}, 'Your data'), h('p', {}, 'A spreadsheet file (CSV) with every brief, order and note.'), h('div', { class: 'actions' }, save))),
    refresh: async () => { await Promise.all([push.draw(), devices.draw()]) } }
}
