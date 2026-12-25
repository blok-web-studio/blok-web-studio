/*
 * Sign-in, navigation and keeping the open page current. Each page lives in its own file and returns
 * { band, body, refresh, redraw }. `refresh(kinds)` fetches again after those kinds of data changed and
 * returns false when it has to be asked again. `redraw()` only brings "5 min ago" up to date. Both may
 * return a new { band, body } to put in place of the old one.
 */
import { api, readSteady, whenSignedOut } from './api.js'
import { failed, h, icon } from './dom.js'
import { createLive } from './live.js'
import { briefsPage } from './briefs.js'
import { offersPage } from './offers.js'
import { ordersPage } from './orders.js'
import { overviewPage } from './overview.js'
import { settingsPage } from './settings.js'
import { socialPage } from './social.js'
import { signIn, signInAgain } from './sign-in.js'
import { enter, still, update } from './update.js'
import { visitsPage } from './visits.js'

// `needs` names the numbers from /api/changes that a page depends on.
const PAGES = {
  '': { name: 'Overview', icon: 'squares-four', world: 'red', render: overviewPage, needs: ['briefs', 'visits'], tellsUnread: true },
  briefs: { name: 'Briefs', icon: 'tray', world: 'blue', render: briefsPage, needs: ['briefs', 'offers'], tellsUnread: true },
  orders: { name: 'Orders', icon: 'package', world: 'green', render: ordersPage, needs: ['briefs'], tellsUnread: true },
  offers: { name: 'Offers', icon: 'tag', world: 'amber', render: offersPage, needs: ['offers'] },
  visits: { name: 'Visits', icon: 'chart-bar', world: 'ink', render: visitsPage, needs: ['visits', 'briefs', 'links'] },
  social: { name: 'Social', icon: 'megaphone', world: 'forest', render: socialPage, needs: ['social'] },
  settings: { name: 'Settings', icon: 'gear', world: 'sand', render: settingsPage, needs: ['devices'] },
}
const LOST = { name: 'Page not found', world: 'red', render: lostPage, needs: [] }
const REDRAW_MS = 60e3
const VISITS_MS = 120e3 // visits come in one after the other on a busy day, and statistics cost more to read
const app = document.getElementById('app')
const session = { testData: false, unread: 0, user: '' }
let view = null, turn = 0, signedIn = false, askingAgain = false
let changes = {}, unreadAt = null, drawnAt = 0

const decode = (part) => { try { return decodeURIComponent(part) } catch { return part } }
const parts = () => location.hash.replace(/^#\/?/, '').split('?')[0].replace(/\/+$/, '').split('/').map(decode)

/** The page for an address. Only Briefs has anything below it: one brief. */
function pageFor([key, ...rest]) {
  const known = Object.hasOwn(PAGES, key) && rest.length <= (key === 'briefs' ? 1 : 0)
  return known ? PAGES[key] : LOST
}
function lostPage() {
  return { band: h('h1', {}, LOST.name), body: h('div', { class: 'empty' }, h('p', {}, 'The address may be mistyped, or the page has moved.'), h('a', { class: 'btn', href: '#/' }, 'Open the overview')) }
}

// The host serves this page for any address under /admin/, so /admin/briefs opens as /admin/#/briefs.
const below = location.pathname.replace(/^\/admin\/?(index\.html$)?/, '')
if (below) history.replaceState(null, '', `/admin/#/${below}`)

export function setUnread(n) {
  const grew = n > session.unread
  session.unread = n
  document.title = `${n ? `(${n}) ` : ''}${view ? view.page.name : ''} | BLOK dashboard`
  for (const el of document.querySelectorAll('[data-unread]')) {
    el.textContent = n || ''
    el.hidden = !n
    if (grew && !still()) el.animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], { duration: 360, easing: 'ease-out' })
  }
}

/** The bar and the empty page. They stay in place from page to page, so the colour can cross over. */
function shell() {
  const links = Object.entries(PAGES).map(([key, p]) => h('a', { href: `#/${key}` },
    icon(p.icon), h('span', { class: 'nav-name' }, p.name), key === 'briefs' && h('span', { class: 'count', 'data-unread': true, hidden: true, title: 'Unread' })))
  const band = h('header', { class: 'band' }), body = h('div', { class: 'body' })
  const main = h('main', { id: 'main', tabindex: -1 }, band, body)
  const quiet = h('p', { class: 'quiet-since', role: 'status' })
  app.replaceChildren(
    h('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); main.focus() } }, 'Skip to content'),
    h('div', { class: 'top' }, h('a', { class: 'logo', href: '#/', 'aria-label': 'BLOK overview' }, 'BLOK.'),
      session.testData && h('span', { class: 'test-data' }, 'Test data'), quiet,
      h('nav', { class: 'nav', 'aria-label': 'Dashboard' }, links)),
    main)
  return { band, body, links, quiet }
}

function open(page) {
  const { band, body, links, quiet } = view || shell()
  view = { page, band, body, links, quiet }
  Object.values(PAGES).forEach((p, i) => (p === page ? links[i].setAttribute('aria-current', 'page') : links[i].removeAttribute('aria-current')))
  document.documentElement.dataset.world = page.world
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--world').trim()
  band.replaceChildren(h('h1', {}, page.name))
  body.replaceChildren()
  scrollTo(0, 0)
}

const list = (nodes) => [nodes].flat().filter(Boolean)

async function go() {
  if (!signedIn) return
  const where = parts(), rest = where.slice(1), page = pageFor(where)
  const mine = ++turn, fresh = view?.page !== page
  if (fresh) open(page)
  const { band, body } = view
  // What the page is about to fetch is at least as new as this.
  Object.assign(view, { ready: false, failed: false, at: { ...changes }, visitsAt: Date.now() })
  body.setAttribute('aria-busy', 'true')
  try {
    const made = await page.render({ rest, session, setUnread, isCurrent: () => mine === turn })
    if (mine !== turn) return
    band.replaceChildren(...list(made.band))
    body.replaceChildren(...list(made.body))
    if (fresh) [...body.children].slice(0, 4).forEach((el, i) => enter(el, i * 45))
    Object.assign(view, { refresh: made.refresh, redraw: made.redraw })
    drawnAt = Date.now()
    if (page.tellsUnread) unreadAt = view.at.briefs
    made.shown?.()
  } catch (err) {
    if (mine !== turn || err.code === 'unauthorized') return
    Object.assign(view, { failed: true, refresh: null, redraw: null })
    body.replaceChildren(failed(err, go))
  }
  view.ready = true
  body.removeAttribute('aria-busy')
  setUnread(session.unread)
  if (unreadAt === null) live.wake()
}

function put(made) {
  if (made?.band) update(view.band, ...list(made.band))
  if (made?.body) update(view.body, ...list(made.body))
  drawnAt = Date.now()
}

/** One round: asks what changed and brings the open page up to date with it. */
async function ask() {
  if (view?.ready && Date.now() - drawnAt > REDRAW_MS) put(view.redraw?.())
  changes = (await api('GET', '/changes')).changes
  if (!view?.ready) return
  if (view.failed) { await go(); return }
  const { page, at } = view, mine = turn, now = changes
  const stale = page.needs.filter((k) => now[k] !== at[k] || now.day !== at.day)
  const kinds = stale.length === 1 && stale[0] === 'visits' && now.day === at.day && Date.now() - view.visitsAt < VISITS_MS ? [] : stale
  if (kinds.length && view.refresh) {
    const made = await view.refresh(new Set(kinds))
    if (mine !== turn || made === false) return
    put(made)
    for (const k of kinds) at[k] = now[k]
    at.day = now.day
    if (kinds.includes('visits')) view.visitsAt = Date.now()
    if (page.tellsUnread && kinds.includes('briefs')) unreadAt = now.briefs
    setUnread(session.unread)
  }
  if (!page.tellsUnread && unreadAt !== now.briefs) {
    const got = await readSteady(() => api('GET', '/briefs?limit=1'))
    if (!got) return
    unreadAt = now.briefs
    setUnread(got.unread)
  }
}

const live = createLive({
  ask,
  quiet(since) {
    if (!view) return
    view.quiet.textContent = since ? `Not updating since ${new Date(since).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}` : ''
  },
})

/** The first sign-in, with nothing behind it. */
function showSignIn() {
  document.documentElement.dataset.world = 'red'
  document.title = 'Sign in | BLOK dashboard'
  app.replaceChildren(signIn(start))
}

/** The sign-in ran out while the dashboard was open. The page stays underneath, hidden, with whatever was typed into it. */
function askAgain() {
  if (askingAgain) return
  askingAgain = true
  live.stop()
  signInAgain(async () => {
    Object.assign(session, await api('GET', '/auth/session'))
    askingAgain = false
    live.start()
    if (view.ready) live.wake()
    else await go()
  })
}

async function start() {
  const me = await api('GET', '/auth/session')
  changes = me.changes
  Object.assign(session, { user: me.user, testData: me.testData })
  try { localStorage.setItem('blok-owner', '1') } catch { /* storage is blocked, so this browser's visits are counted */ }
  signedIn = true
  live.start()
  await go()
}

whenSignedOut(() => (signedIn ? askAgain() : showSignIn()))
addEventListener('hashchange', go)

start().catch((err) => {
  if (err.code === 'unauthorized') return
  if (err.code === 'not_configured') { showSignIn(); return }
  app.replaceChildren(h('main', {}, failed(err, () => location.reload())))
})
