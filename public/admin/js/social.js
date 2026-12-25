/* Social: the week's posts, plans without a day, and how what was posted is doing. */
import { api, readSteady } from './api.js'
import { field, options, showErrors } from './briefs.js'
import { dailyChart, ranked } from './charts.js'
import { ago, busy, dateTime, h, icon, num, plural, shortDay, toast } from './dom.js'
import { figure } from './overview.js'
import { update } from './update.js'

const PLATFORM = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube' }
const KIND = { reel: 'Reel', carousel: 'Carousel', picture: 'Picture', story: 'Story', poll: 'Poll', note: 'Note' }
const AUDIENCE = { devs: 'Developers', owners: 'Business owners', both: 'Both' }
const STATE = { planned: 'Planned', scheduled: 'Scheduled', posted: 'Posted', failed: 'Failed' }
const RANGES = { 7: '7 days', 30: '30 days', 0: 'All' }
const STALE_MS = 10 * 60e3
let range = 0, week = 0

const dayKey = (d) => d.toLocaleDateString('en-CA')
const clock = (iso) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
const plusDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const monday = () => { const d = new Date(); return plusDays(d, -((d.getDay() + 6) % 7) + week * 7) }
const forInput = (iso) => (iso ? `${dayKey(new Date(iso))}T${clock(iso)}` : '')
const keyOf = (p) => `${p.id}-${p.platform}`
const state = (p) => (p.late && p.status !== 'failed' ? 'late' : p.status)
const stateName = (p) => (state(p) === 'late' ? (p.status === 'scheduled' ? 'Not up yet' : 'Overdue') : STATE[p.status])

export async function socialPage() {
  const band = h('div', { class: 'band-in' }), body = h('div', { class: 'stackable' })
  let data = await api('GET', '/social'), request = 0

  const take = (got) => { request += 1; data = got; draw() }

  // ---- one post

  function detail(p) {
    const close = () => dialog.close()
    const change = (method, body, said) => async () => {
      take(await api(method, `/social/${p.source === 'zernio' ? 'posts' : 'plans'}/${p.id}`, body))
      close()
      toast(said)
    }
    const when = h('input', { type: 'datetime-local', value: forInput(p.at) })
    const save = h('button', { class: 'btn', type: 'submit' }, 'Move')
    const move = p.canMove && p.source === 'zernio' && h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault()
      busy(save, async () => {
        try { await change('PATCH', { at: when.value ? new Date(when.value).toISOString() : '' }, 'Moved')() } catch (err) { showErrors(move, err); if (!err.fields?.at) throw err }
      })
    } }, field('at', 'Goes out', when), h('div', { class: 'wide actions' }, save, remove(p, change)))
    const n = p.numbers
    const facts = [
      ['State', stateName(p)], ['When', p.at ? dateTime(p.at) : 'No day yet'], ['For', AUDIENCE[p.audience]], ['Idea', p.concept], ['Sound', p.sound],
      n && ['Views', num(n.views)], n && ['Likes', num(n.likes)], n && ['Comments', num(n.comments)],
      n?.shares !== undefined && ['Shares', num(n.shares)], n?.saves !== undefined && ['Saves', num(n.saves)],
      n?.reach > 0 && ['People reached', num(n.reach)], n?.watch && ['Usual watch time', `${n.watch} seconds`],
    ].filter((f) => f && f[1])
    const dialog = h('dialog', { class: 'dialog post', 'aria-label': p.title, onclose: () => dialog.remove() },
      h('h2', {}, p.title), h('p', { class: 'none' }, `${KIND[p.kind]} on ${PLATFORM[p.platform]}`),
      p.error && h('p', { class: 'gone' }, p.error),
      h('dl', { class: 'facts' }, facts.map(([k, v]) => h('div', {}, h('dt', {}, k), h('dd', {}, v)))),
      p.caption && h('p', { class: 'message' }, p.caption), p.note && h('p', { class: 'message' }, p.note),
      move, p.status === 'scheduled' && p.platform === 'youtube' && h('p', { class: 'none' }, 'Uploaded already. Change its time in YouTube Studio.'),
      h('div', { class: 'actions' }, p.url && h('a', { class: 'btn', href: p.url, target: '_blank', rel: 'noopener' }, `Open on ${PLATFORM[p.platform]}`), h('button', { class: 'btn quiet', type: 'button', onclick: close }, 'Close')))
    document.body.append(dialog)
    dialog.showModal()
  }

  /** Asks once more, since a cancelled post cannot be brought back. */
  function remove(p, change) {
    let sure = false
    return h('button', { class: 'text-btn push', type: 'button', onclick: (e) => {
      if (!sure) { sure = true; e.currentTarget.textContent = p.source === 'zernio' ? 'Cancel this post for good' : 'Delete it for good'; return }
      busy(e.currentTarget, change('DELETE', undefined, p.source === 'zernio' ? 'Cancelled' : 'Deleted'))
    } }, p.source === 'zernio' ? 'Cancel post' : 'Delete')
  }

  function edit(p) {
    const button = h('button', { class: 'btn', type: 'submit' }, p ? 'Save' : 'Add')
    const title = p ? 'Change the plan' : 'Plan a post'
    const form = h('form', { novalidate: true, onsubmit: (e) => {
      e.preventDefault()
      busy(button, async () => {
        const sent = Object.fromEntries(new FormData(form))
        sent.at = sent.at ? new Date(sent.at).toISOString() : ''
        try {
          take(await api(p ? 'PATCH' : 'POST', p ? `/social/plans/${p.id}` : '/social/plans', sent))
          dialog.close()
          toast('Saved')
        } catch (err) { showErrors(form, err); if (!Object.keys(err.fields || {}).length) throw err }
      })
    } }, h('h2', {}, title),
    h('div', { class: 'wide' }, field('title', 'Title', h('input', { maxlength: 100, autocomplete: 'off', value: p?.title }))),
    field('platform', 'Platform', h('select', { value: p?.platform }, options(PLATFORM))),
    field('kind', 'Type', h('select', { value: p?.kind }, options(KIND))),
    field('audience', 'For', h('select', { value: p?.audience }, options(AUDIENCE))),
    field('at', 'Day and time, if you know', h('input', { type: 'datetime-local', value: forInput(p?.at) })),
    field('concept', 'Idea it belongs to', h('input', { maxlength: 60, autocomplete: 'off', value: p?.concept })),
    field('sound', 'Sound', h('input', { maxlength: 120, autocomplete: 'off', value: p?.sound })),
    h('div', { class: 'wide' }, field('caption', 'Caption', h('textarea', { rows: 4, maxlength: 2200, value: p?.caption }))),
    h('p', { class: 'wide none' }, 'A plan is a reminder. It does not post by itself.'),
    h('div', { class: 'wide actions' }, button, h('button', { class: 'btn quiet', type: 'button', onclick: () => dialog.close() }, 'Cancel'),
      p && remove(p, (method, body, said) => async () => { take(await api(method, `/social/plans/${p.id}`, body)); dialog.close(); toast(said) })))
    const dialog = h('dialog', { class: 'dialog', 'aria-label': title, onclose: () => dialog.remove() }, form)
    document.body.append(dialog)
    dialog.showModal()
  }
  const show = (p) => (p.canEdit ? edit(p) : detail(p))

  // ---- the page

  const card = (p) => h('li', { 'data-key': keyOf(p) }, h('button', { class: 'post-card', type: 'button', 'data-state': state(p), onclick: () => show(p) },
    h('span', { class: 'post-when' }, p.at && h('time', { datetime: p.at }, clock(p.at)), h('span', {}, PLATFORM[p.platform])),
    h('strong', {}, p.title),
    h('span', { class: 'post-state' }, p.numbers ? plural(p.numbers.views, 'view') : p.kind === 'reel' ? stateName(p) : `${KIND[p.kind]}, ${stateName(p).toLowerCase()}`)))

  function calendar() {
    const from = monday(), today = dayKey(new Date())
    const days = Array.from({ length: 7 }, (_, i) => plusDays(from, i))
    const step = (n, name, sign) => h('button', { class: 'btn quiet step', type: 'button', 'aria-label': name, onclick: () => { week = n === 0 ? 0 : week + n; draw() } }, sign)
    const title = week === 0 ? 'This week' : week === 1 ? 'Next week' : week === -1 ? 'Last week' : `${shortDay(dayKey(days[0]))} to ${shortDay(dayKey(days[6]))}`
    return h('section', { class: 'panel' },
      h('div', { class: 'panel-head' }, h('h2', {}, title), h('div', { class: 'line-tools' },
        week !== 0 && step(0, 'Back to this week', 'Today'), step(-1, 'Week before', icon('caret-left')), step(1, 'Week after', icon('caret-right')),
        h('button', { class: 'btn', type: 'button', onclick: () => edit(null) }, icon('plus'), 'Plan a post'))),
      h('ol', { class: 'week' }, days.map((d) => {
        const key = dayKey(d), posts = data.posts.filter((p) => p.at && dayKey(new Date(p.at)) === key)
        return h('li', { 'data-key': key, class: `${key === today ? 'today' : ''}${posts.length ? '' : ' free'}` },
          h('h3', {}, h('span', {}, d.toLocaleDateString('en-GB', { weekday: 'short' })), ` ${d.getDate()}`),
          posts.length ? h('ul', {}, posts.map(card)) : h('p', { class: 'none' }, key < today ? 'Nothing posted' : 'Nothing planned'))
      })))
  }

  function table(posts) {
    const cell = (name, v) => h('td', { class: 'n', 'data-name': name }, v === undefined || v === null ? '' : num(v))
    return h('section', { class: 'panel' }, h('h2', {}, 'Every post'), posts.length
      ? h('table', { class: 'posts' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Post'), ['Views', 'Likes', 'Comments', 'Shares', 'Saves'].map((x) => h('th', { scope: 'col', class: 'n' }, x)))),
        h('tbody', {}, posts.map((p) => h('tr', { 'data-key': keyOf(p) },
          h('th', { scope: 'row' }, h('button', { class: 'text-btn', type: 'button', onclick: () => detail(p) }, p.title), h('span', {}, `${PLATFORM[p.platform]}, ${ago(p.at)}`)),
          p.numbers ? [cell('Views', p.numbers.views), cell('Likes', p.numbers.likes), cell('Comments', p.numbers.comments), cell('Shares', p.numbers.shares), cell('Saves', p.numbers.saves)]
            : h('td', { colspan: 5, class: 'n none' }, 'No numbers yet')))))
      : h('p', { class: 'none' }, 'Nothing was posted in this range.'))
  }

  /** Views added up by whatever `name` returns, most first. */
  function group(posts, name) {
    const sums = new Map()
    for (const p of posts) if (p.numbers && name(p)) { const s = sums.get(name(p)) || { name: name(p), views: 0, posts: 0 }; s.views += p.numbers.views; s.posts += 1; sums.set(s.name, s) }
    return [...sums.values()].sort((a, b) => b.views - a.views).slice(0, 8)
  }

  function draw() {
    const since = range ? Date.now() - range * 864e5 : 0
    const posted = data.posts.filter((p) => p.status === 'posted' && Date.parse(p.at) >= since).reverse()
    const sum = (k) => posted.reduce((n, p) => n + (p.numbers?.[k] || 0), 0)
    const next = data.posts.find((p) => p.status === 'scheduled' && Date.parse(p.at) > Date.now())
    const failedPosts = data.posts.filter((p) => p.status === 'failed'), ideas = data.posts.filter((p) => !p.at)
    const pick = h('div', { class: 'chips', role: 'group', 'aria-label': 'Time range' }, Object.entries(RANGES).map(([d, name]) =>
      h('button', { class: 'chip', type: 'button', 'aria-pressed': String(Number(d) === range), onclick: () => { range = Number(d); draw() } }, name)))
    update(band, h('div', { class: 'band-head' }, h('h1', {}, 'Social'), pick),
      h('dl', { class: 'figures' },
        figure('Followers', num(data.totals.followers), data.accounts.map((a) => `${PLATFORM[a.platform]} ${a.followers === null ? 'hidden' : num(a.followers)}`).join(', ')),
        figure('Views', num(sum('views')), plural(posted.length, 'post')),
        figure('Likes, comments, shares and saves', num(sum('likes') + sum('comments') + sum('shares') + sum('saves'))),
        figure('Next post', next ? clock(next.at) : 'None', next && `${next.title}, ${PLATFORM[next.platform]}${dayKey(new Date(next.at)) === dayKey(new Date()) ? '' : `, ${shortDay(dayKey(new Date(next.at)))}`}`)),
      data.days.length > 1 && dailyChart(data.days, { key: 'views', title: 'New views', one: 'new view', extra: (d) => plural(d.followers, 'follower') }))
    const lost = data.accounts.filter((a) => !a.connected)
    const say = [...data.problems, ...lost.map((a) => `${PLATFORM[a.platform]} is disconnected. Connect it again in Zernio, or its posts will not go out.`), !data.connected.zernio && 'Instagram and TikTok are not connected yet. Set ZERNIO_API_KEY.']
    const each = (r) => plural(r.posts, 'post')
    update(body,
      say.filter(Boolean).map((x) => h('p', { class: 'gone', role: 'status' }, x)),
      failedPosts.length > 0 && h('section', { class: 'panel' }, h('h2', {}, 'Did not go out'), h('ul', { class: 'post-list' }, failedPosts.map(card))),
      calendar(),
      h('section', { class: 'panel' }, h('h2', {}, 'Planned without a day'), ideas.length ? h('ul', { class: 'post-list' }, ideas.map(card)) : h('p', { class: 'none' }, 'Every plan has a day.')),
      h('div', { class: 'flow' },
        ranked('Views by reel', group(posted, (p) => p.reel || p.title), 'views', (n) => n, { extra: each }),
        ranked('Views by platform', group(posted, (p) => PLATFORM[p.platform]), 'views', (n) => n, { extra: each }),
        ranked('Views by audience', group(posted, (p) => AUDIENCE[p.audience]), 'views', (n) => n, { extra: each }),
        ranked('Views by idea', group(posted, (p) => p.concept), 'views', (n) => n, { extra: each })),
      table(posted),
      h('p', { class: 'checked' }, data.checkedAt ? `Numbers read ${ago(data.checkedAt)}` : 'Numbers not read yet',
        h('button', { class: 'text-btn', type: 'button', onclick: (e) => busy(e.currentTarget, async () => take(await api('POST', '/social/refresh', {}))) }, 'Read again')))
  }

  async function again() {
    const mine = ++request, got = await readSteady(() => api('GET', '/social'))
    if (!got || mine !== request) return false
    data = got
    draw()
  }
  draw()
  return {
    band, body, refresh: again,
    redraw() {
      draw()
      // Nothing else reads the platforms while the page stays open.
      if (!data.checkedAt || Date.now() - Date.parse(data.checkedAt) > STALE_MS) again().catch(() => {})
    },
  }
}
