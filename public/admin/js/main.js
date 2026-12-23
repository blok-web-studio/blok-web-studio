/* Sign-in, navigation and the refresh loop. Each page lives in its own file and returns { band, body }. */
import { api, whenSignedOut } from './api.js'
import { failed, h, icon } from './dom.js'
import { briefsPage } from './briefs.js'
import { offersPage } from './offers.js'
import { ordersPage } from './orders.js'
import { overviewPage } from './overview.js'
import { settingsPage } from './settings.js'
import { signIn } from './sign-in.js'
import { visitsPage } from './visits.js'

const PAGES = {
  '': { name: 'Overview', icon: 'squares-four', world: 'red', render: overviewPage },
  briefs: { name: 'Briefs', icon: 'tray', world: 'blue', render: briefsPage },
  orders: { name: 'Orders', icon: 'package', world: 'green', render: ordersPage },
  offers: { name: 'Offers', icon: 'tag', world: 'amber', render: offersPage },
  visits: { name: 'Visits', icon: 'chart-bar', world: 'ink', render: visitsPage },
  settings: { name: 'Settings', icon: 'gear', world: 'sand', render: settingsPage },
}
const LOST = { name: 'Page not found', world: 'red', render: lostPage }
const REFRESH_MS = 60000
const app = document.getElementById('app')
const session = { testData: false, unread: 0, user: '' }
let view = null, turn = 0, signedIn = false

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
  session.unread = n
  document.title = `${n ? `(${n}) ` : ''}${view ? view.page.name : ''} | BLOK dashboard`
  for (const el of document.querySelectorAll('[data-unread]')) { el.textContent = n || ''; el.hidden = !n }
}

function shell(page) {
  const links = Object.entries(PAGES).map(([key, p]) => h('a', { href: `#/${key}`, 'aria-current': p === page ? 'page' : null },
    icon(p.icon), h('span', { class: 'nav-name' }, p.name), key === 'briefs' && h('span', { class: 'count', 'data-unread': true, hidden: true, title: 'Unread' })))
  const band = h('header', { class: 'band' }), body = h('div', { class: 'body' })
  app.replaceChildren(
    h('a', { class: 'skip', href: '#main', onclick: (e) => { e.preventDefault(); main.focus() } }, 'Skip to content'),
    h('div', { class: 'top' }, h('a', { class: 'logo', href: '#/', 'aria-label': 'BLOK overview' }, 'BLOK.'),
      session.testData && h('span', { class: 'test-data' }, 'Test data'),
      h('nav', { class: 'nav', 'aria-label': 'Dashboard' }, links)),
    h('main', { id: 'main', tabindex: -1 }, band, body))
  const main = document.getElementById('main')
  document.documentElement.dataset.world = page.world
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(document.documentElement).getPropertyValue('--world').trim()
  return { band, body }
}

async function go() {
  if (!signedIn) return
  const where = parts(), rest = where.slice(1), page = pageFor(where)
  const mine = ++turn
  view?.stop?.()
  if (view?.page !== page) { view = { page, ...shell(page) }; view.band.append(h('h1', {}, page.name)); scrollTo(0, 0) }
  const { band, body } = view
  body.setAttribute('aria-busy', 'true')
  try {
    const made = await page.render({ rest, session, setUnread, isCurrent: () => mine === turn })
    if (mine !== turn) return
    band.replaceChildren(...[made.band].flat().filter(Boolean))
    body.replaceChildren(...[made.body].flat().filter(Boolean))
    view.refresh = made.refresh
    made.shown?.()
  } catch (err) {
    if (mine !== turn || err.code === 'unauthorized') return
    body.replaceChildren(failed(err, go))
  }
  body.removeAttribute('aria-busy')
  setUnread(session.unread)
}

function showSignIn() {
  signedIn = false
  turn++
  view = null
  document.documentElement.dataset.world = 'red'
  document.title = 'Sign in | BLOK dashboard'
  app.replaceChildren(signIn(start))
}

async function start() {
  const me = await api('GET', '/auth/session')
  Object.assign(session, me)
  try { localStorage.setItem('blok-owner', '1') } catch { /* storage is blocked, so this browser's visits are counted */ }
  signedIn = true
  await go()
}

whenSignedOut(showSignIn)
addEventListener('hashchange', go)
async function refresh() {
  if (!signedIn || document.hidden) return
  try { await view?.refresh?.() } catch { /* the next round tries again */ }
}
setInterval(refresh, REFRESH_MS)
document.addEventListener('visibilitychange', refresh)

start().catch((err) => {
  if (err.code === 'unauthorized') return
  if (err.code === 'not_configured') { showSignIn(); return }
  app.replaceChildren(h('main', {}, failed(err, () => location.reload())))
})
