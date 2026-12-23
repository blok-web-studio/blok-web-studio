/*
 * Puts freshly built elements on the page by changing the ones already there, so what someone typed,
 * selected, focused, opened or scrolled to stays. Then it moves what changed: rows slide to their
 * new place, new rows fade in, numbers count. Nothing moves for people who asked for less motion.
 *
 * Elements match by data-key, or by order and tag. Event handlers come along from the new element, so
 * a handler inside something passed to update() finds its own elements through event.currentTarget.
 */
const EASE = 'cubic-bezier(0.2, 0.8, 0.3, 1)'
const NUMBER = /^(\$?)([\d,]+(?:\.\d+)?)(%?)$/
/** Attributes that say what someone did on the page, not what the data is. */
const THEIRS = new Set(['open', 'disabled', 'aria-invalid', 'style'])

export const still = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches

/** Fades something in with a short rise. */
export function enter(el, delay = 0) {
  if (!still()) el.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay, easing: EASE, fill: 'backwards' })
}

let jobs = null

export function update(parent, ...nodes) {
  const outer = !jobs
  if (outer) jobs = { moved: [], added: [], changed: [] }
  const focused = document.activeElement
  const hold = outer && parent.isConnected ? holdScroll(parent) : () => {}
  children(parent, nodes.flat().filter(Boolean))
  if (!outer) return
  if (focused !== document.activeElement && focused.isConnected) focused.focus({ preventScroll: true })
  hold()
  const { moved, added, changed } = jobs
  jobs = null
  if (still() || !parent.isConnected) return
  for (const { el, was } of moved) {
    const now = el.getBoundingClientRect(), x = was.left - now.left, y = was.top - now.top
    const seen = (r) => r.bottom > 0 && r.top < innerHeight
    if ((Math.abs(x) > 1 || Math.abs(y) > 1) && (seen(now) || seen(was))) {
      el.slide = el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: 320, easing: EASE })
    }
  }
  // The rows around a new one make room first, so they do not cross it.
  for (const el of added) enter(el, moved.length ? 180 : 0)
  for (const el of changed) el.animate([{ backgroundColor: 'rgb(242 174 61 / 0.35)' }, { backgroundColor: 'rgb(242 174 61 / 0)' }], { duration: 1400, easing: 'ease-out' })
}

/** Remembers what is on screen. The function it returns scrolls so that it is back in the same place. */
export function holdScroll(parent) {
  const pane = parent.closest('.detail'), inPane = pane && getComputedStyle(pane).position === 'sticky'
  const scroller = inPane ? pane : document.scrollingElement
  const area = inPane ? pane.getBoundingClientRect() : { left: 0, top: 0, bottom: innerHeight, width: innerWidth, height: innerHeight }
  const active = document.activeElement, spot = active.getBoundingClientRect()
  const typing = active.matches('input, textarea, select') && spot.bottom > area.top && spot.top < area.bottom && (inPane ? pane.contains(active) : active.closest('#main') && !isPinned(active))
  if (!scroller.scrollTop && !typing) return () => {}
  let el = typing ? active : null
  for (const part of [0.2, 0.35, 0.5, 0.7]) {
    if (el) break
    const found = document.elementFromPoint(area.left + area.width * 0.25, area.top + area.height * part)
    if (found && scroller.contains(found) && found.closest('#main') && found.id !== 'main') el = found
  }
  const chain = []
  for (; el && el !== scroller && el.id !== 'main'; el = el.parentElement) chain.push([el, el.getBoundingClientRect().top])
  return () => {
    const kept = chain.find(([e]) => e.isConnected && e.getClientRects().length)
    const by = kept ? kept[0].getBoundingClientRect().top - kept[1] : 0
    if (Math.abs(by) >= 1) scroller.scrollBy({ top: by, behavior: 'instant' })
  }
}
const isPinned = (el) => { const pane = el.closest('.detail'); return pane && getComputedStyle(pane).position === 'sticky' }

const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute('data-key') : null)

function children(parent, next) {
  const old = [...parent.childNodes], used = new Set()
  const keyed = new Map(old.filter((n) => keyOf(n) !== null).map((n) => [keyOf(n), n]))
  const was = new Map()
  if (keyed.size && !still()) for (const el of keyed.values()) { was.set(el, el.getBoundingClientRect()); el.slide?.cancel() }

  let from = 0
  const result = next.map((n) => {
    if (typeof n === 'string') n = document.createTextNode(n)
    const key = keyOf(n)
    let match = null
    if (key !== null) match = keyed.get(key)
    else {
      const i = old.findIndex((o, at) => at >= from && keyOf(o) === null && o.nodeName === n.nodeName)
      if (i >= 0) { match = old[i]; from = i + 1 }
    }
    if (!match || used.has(match) || match.nodeName !== n.nodeName) {
      if (key !== null && keyed.size) jobs.added.push(n)
      return n
    }
    used.add(match)
    patch(match, n)
    if (was.has(match)) jobs.moved.push({ el: match, was: was.get(match) })
    return match
  })
  for (const o of old) if (!used.has(o)) o.remove()
  let at = parent.firstChild
  for (const n of result) {
    if (n === at) at = at.nextSibling
    else parent.insertBefore(n, at)
  }
}

function patch(a, b) {
  if (a.nodeType === 3) { setText(a, b.data); return }
  if (a.nodeType !== 1) return
  if (a.refresh) { a.refresh(b); return }
  if (a.getAttribute('data-rev') !== b.getAttribute('data-rev')) jobs.changed.push(a)
  for (const { name } of [...a.attributes]) if (!THEIRS.has(name) && !b.hasAttribute(name)) a.removeAttribute(name)
  for (const { name, value } of b.attributes) if (!THEIRS.has(name) && a.getAttribute(name) !== value) a.setAttribute(name, value)
  for (const name of b.style) if (a.style.getPropertyValue(name) !== b.style.getPropertyValue(name)) a.style.setProperty(name, b.style.getPropertyValue(name))
  if (a.on || b.on) a.listen(b.on || {})
  if (a.matches('.err')) return // what is wrong with the text someone typed
  if (a.matches('input, textarea')) { patchValue(a, b); return }
  if (a.matches('select')) {
    if (a === document.activeElement) return // the list may be open
    const typed = a.value !== a.given, value = a.value
    children(a, [...b.childNodes])
    a.value = typed ? value : b.given
    a.given = b.given
    return
  }
  children(a, [...b.childNodes])
}

/** A value changes only while it is still the one the page put there. */
function patchValue(a, b) {
  const key = a.matches('[type=checkbox], [type=radio]') ? 'checked' : 'value'
  if (a[key] === a.given && a[key] !== b.given) a[key] = b.given
  a.given = b.given
}

function setText(node, text) {
  if ((node.goal ?? node.data) === text) return
  const a = NUMBER.exec(node.data), b = NUMBER.exec(text)
  cancelAnimationFrame(node.frame)
  node.goal = text
  if (!a || !b || a[1] !== b[1] || a[3] !== b[3] || still()) { node.data = text; return }
  const value = (m) => Number(m[2].replace(/,/g, '')), from = value(a), by = value(b) - from
  const digits = (b[2].split('.')[1] || '').length, start = performance.now(), time = 500
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / time)), done = 1 - (1 - t) ** 3
    node.data = t === 1 ? text : b[1] + (from + by * done).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) + b[3]
    if (t < 1) node.frame = requestAnimationFrame(step)
  }
  node.frame = requestAnimationFrame(step)
}
