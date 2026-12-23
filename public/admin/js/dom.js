/* Element builder and the words and formats every page shares. Text always goes in as text, never as HTML. */
export function h(tag, props = {}, ...children) {
  const el = tag === 'svg' || SVG.has(tag) ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag)
  let handlers = null
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false || k === 'value') continue
    if (k.startsWith('on')) (handlers ??= {})[k.slice(2)] = v
    else if (k === 'vars') for (const [name, value] of Object.entries(v)) el.style.setProperty(name, value)
    else el.setAttribute(k, v === true ? '' : v)
  }
  el.append(...children.flat(3).filter((c) => c !== null && c !== undefined && c !== false))
  if (props.value !== undefined && props.value !== null) el.value = props.value // after the options exist
  if (handlers) listen.call(el, handlers)
  if (tag === 'input' || tag === 'select' || tag === 'textarea') el.given = /^(checkbox|radio)$/.test(props.type) ? el.checked : el.value // see update.js
  return el
}
/** One listener per event type looks the handler up, so update.js can swap handlers. */
function listen(handlers) {
  this.on = handlers
  this.listen = listen
  for (const type of Object.keys(handlers)) this.addEventListener(type, heard)
}
function heard(e) { return this.on[e.type]?.call(this, e) }
const SVG = new Set(['g', 'path', 'rect', 'line', 'circle', 'text'])

export const icon = (name) => h('i', { class: `ph ph-${name}`, 'aria-hidden': 'true' })

/** A password input with a button that shows and hides what was typed. Hidden until asked. */
export function passwordInput(props) {
  const input = h('input', { ...props, type: 'password', autocapitalize: 'none', spellcheck: 'false' })
  const button = h('button', { class: 'reveal', type: 'button', 'aria-controls': props.id, onclick: () => show(input.type === 'password') })
  function show(on) {
    input.type = on ? 'text' : 'password'
    const label = on ? 'Hide password' : 'Show password'
    button.setAttribute('aria-label', label)
    button.title = label
    button.replaceChildren(icon(on ? 'eye-slash' : 'eye'))
  }
  show(false)
  return { input, hide: () => show(false), el: h('div', { class: 'password' }, input, button) }
}

let toastTimer
export function toast(message) {
  const el = document.getElementById('toast')
  el.textContent = message
  el.classList.add('on')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => el.classList.remove('on'), 4000)
}

export const STATUS = { new: 'New', replied: 'Replied', demo: 'Demo', ordered: 'Ordered', live: 'Live', closed: 'Closed' }
export const TYPE = { 'one-page': 'One-page site', business: 'Business site', interactive: 'Interactive 3D', custom: 'Custom build', redesign: 'Redesign', other: 'Something else' }
export const BUDGET = { 'under-500': 'Under $500', '500-1k': '$500 to $1,000', '1k-2k': '$1,000 to $2,000', '2k-5k': '$2,000 to $5,000', '5k+': 'Over $5,000', 'not-sure': 'Not sure' }
export const TIMELINE = { asap: 'As soon as possible', '1-month': 'Within a month', '2-3-months': '2 to 3 months', '3plus': 'More than 3 months', flexible: 'Flexible' }
export const SOURCE = { web: 'Website form', whatsapp: 'WhatsApp', instagram: 'Instagram', fiverr: 'Fiverr', email: 'Email', other: 'Somewhere else' }
export const REWARD = { care: '1 free year of Care Basic', discount: 'Discount' }
export const DEVICE = { mobile: 'Phone', tablet: 'Tablet', desktop: 'Computer' }
export const STEP = { visited: 'Visited the site', saw_brief: 'Reached the form', started_brief: 'Started writing', sent_brief: 'Sent a brief' }
export const ACTION = {
  used_builder: 'Used the site builder', 'work:dewen': 'Opened DEWEN', 'work:wrenfield': 'Opened Wrenfield', 'work:glyphix': 'Opened Glyphix',
  'contact:whatsapp': 'Tapped WhatsApp', 'contact:instagram': 'Tapped Instagram', 'contact:email': 'Tapped email', 'contact:fiverr': 'Tapped Fiverr',
}

export const SECTION = {
  hero: 'Opening screen', craft: 'How we build a site', services: 'Services', work: 'Work', process: 'Process', build: 'Lay out your own', care: 'Care plans', faq: 'Questions', brief: 'Brief form',
}
export const QUESTION = { projectType: 'What they need', budget: 'Budget', message: 'About the business', who: 'Name and email' }
export const OUTCOME = {
  shown: 'Saw the 3D scene', left_early: 'Left before it appeared', load_error: 'It failed to load', no_webgl: 'Their browser cannot draw 3D', reduced_motion: 'Their device asks for less motion',
}
export const WAIT = { '0-2': 'Under 2 seconds', '2-4': '2 to 4 seconds', '4-7': '4 to 7 seconds', '7-12': '7 to 12 seconds', '12+': 'Over 12 seconds' }

export const num = (n) => n.toLocaleString('en-US')
export const money = (n) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })
export const plural = (n, one, many = one + 's') => `${num(n)} ${n === 1 ? one : many}`

const REGIONS = new Intl.DisplayNames(['en'], { type: 'region' })
export const country = (code) => (/^[A-Z]{2}$/.test(code || '') ? REGIONS.of(code) : 'Unknown')
export const cameFrom = (name) => (name === 'direct' ? 'Typed or unknown' : name)
export const pageName = (path) => ({ '/': 'English home', '/tr/': 'Turkish home', '/privacy.html': 'Privacy', other: 'Other pages' })[path] || path

export const dateTime = (iso) => new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
export const shortDay = (day, extra = {}) => new Date(`${day}T12:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...extra })
export function ago(iso) {
  const min = Math.max(0, (Date.now() - Date.parse(iso)) / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${Math.floor(min)} min ago`
  if (min < 1440) return `${plural(Math.floor(min / 60), 'hour')} ago`
  if (min < 1440 * 14) return `${plural(Math.floor(min / 1440), 'day')} ago`
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' })
}
export function duration(min) {
  if (min < 60) return `${Math.max(1, Math.round(min))} min`
  if (min < 2880) { const hours = Math.round(min / 6) / 10; return `${hours} ${hours === 1 ? 'hour' : 'hours'}` }
  return plural(Math.round(min / 1440), 'day')
}
export const today = () => new Date().toLocaleDateString('en-CA')
export const daysUntil = (day) => Math.round((Date.parse(day) - Date.parse(today())) / 86400000)
export function dueText(day) {
  const n = daysUntil(day)
  return n === 0 ? 'Due today' : n === 1 ? 'Due tomorrow' : n > 1 ? `Due in ${n} days` : `${plural(-n, 'day')} late`
}
export const link = (href, text, cls) => h('a', { href, class: cls }, text)

export function failed(err, retry) {
  return h('div', { class: 'empty' }, h('h2', {}, 'This did not load'), h('p', {}, err.message), h('button', { class: 'btn', type: 'button', onclick: retry }, 'Try again'))
}
export async function busy(button, work) {
  button.disabled = true
  try { return await work() } catch (err) { toast(err.message) } finally { button.disabled = false }
}
