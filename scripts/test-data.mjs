/*
 * Made-up briefs and visits for local work, so the dashboard has something to show.
 * Names start with "Test" and addresses use example.com. Only scripts/brief-dev.mjs loads this.
 */
import { fakeId } from './fake-social.mjs'
import { DEFAULTS } from '../server/offers.js'
import { dayOf, shiftDay } from '../server/visits.js'

const ZONE = 'Europe/Istanbul', HOUR = 3600e3, DAY = 24 * HOUR
// [hours ago, name, company, type, budget, timeline, status, source, visit source, country, lang, message, order, reply hours]
const BRIEFS = [
  [0.6, 'Test Deniz', 'Test Bakery', 'one-page', 'under-500', 'asap', 'new', 'web', 'instagram-bio', 'TR', 'tr', 'Mahallede küçük bir fırınımız var. Ürünler, adres ve çalışma saatleri olan tek sayfalık bir site istiyoruz.'],
  [5, 'Test Marcus', 'Test Joinery Ltd', 'business', '1k-2k', '1-month', 'new', 'web', 'google.com', 'GB', 'en', 'We make fitted kitchens and wardrobes. We need a gallery of past work, a page per service, and a form that asks for room sizes.\n\nWe have photos of about 40 jobs.'],
  [27, 'Test Amira', '', 'interactive', '2k-5k', 'flexible', 'new', 'web', 'direct', 'AE', 'en', 'I design perfume bottles and want visitors to turn one in 3D before they buy.'],
  [50, 'Test Elif', 'Test Pilates', 'business', '500-1k', '1-month', 'replied', 'web', 'google.com', 'TR', 'tr', 'Ders programı ve fiyatların olduğu bir site lazım. Şimdilik online ödeme gerekmiyor.', null, 1.4],
  [76, 'Test Jonas', 'Test Bikes', 'custom', '5k+', '2-3-months', 'replied', 'web', 'google.com', 'DE', 'en', 'Bike rental with booking per hour, three locations, and a deposit taken online.', null, 3.2],
  [120, 'Test Nora', 'Test Ceramics', 'one-page', 'under-500', 'flexible', 'demo', 'instagram', null, null, 'en', 'Wrote on Instagram. Wants a simple page for a pottery studio with class dates.', null, 2],
  [190, 'Test Oliver', 'Test Dental', 'redesign', '1k-2k', '1-month', 'demo', 'web', 'outreach-email', 'IE', 'en', 'Our current site is ten years old and does not work on phones. Same content, new design.', null, 0.7],
  [300, 'Test Selin', 'Test Kafe', 'business', '1k-2k', 'asap', 'ordered', 'web', 'instagram.com', 'TR', 'tr', 'Menü, galeri ve rezervasyon formu olan bir site.', { price: 1000, paid: 500, due: 9 }, 1.1],
  [430, 'Test Priya', 'Test Yoga', 'interactive', '2k-5k', '1-month', 'ordered', 'whatsapp', null, null, 'en', 'Came through WhatsApp. Wants an animated opening scene and a class timetable.', { price: 1800, paid: 900, due: -2 }, 4],
  [700, 'Test Henrik', 'Test Boats', 'one-page', '500-1k', 'flexible', 'live', 'web', 'google.com', 'SE', 'en', 'One page for a boat yard, with a map and a phone number people can tap.', { price: 400, paid: 400, due: -12 }, 2.6],
  [900, 'Test Carla', '', 'other', 'not-sure', null, 'closed', 'web', 'direct', 'ES', 'en', 'Looking for someone to manage our social media accounts every week.', null, 5],
  [1300, 'Test Yusuf', 'Test Oto', 'business', '500-1k', 'asap', 'live', 'fiverr', null, null, 'tr', 'Fiverr üzerinden geldi. Oto servis için randevu formlu site.', { price: 1000, paid: 1000, due: -30 }, 1],
  [1750, 'Test Grace', 'Test Florist', 'redesign', '500-1k', '2-3-months', 'closed', 'web', 'instagram.com', 'GB', 'en', 'We want to refresh our flower shop site before spring.', null, 9],
]
// Extra fields by position in BRIEFS: a code, a social link, a referral.
const EXTRA = {
  0: { social: '@test.bakery', eligible: [{ key: 'early', name: 'Early client', percent: 25 }, { key: 'small', name: 'Small business', percent: 20 }], offer: { key: 'early', name: 'Early client', percent: 25 } },
  1: { code: 'TEST10', eligible: [{ key: 'code:TEST10', name: 'Code TEST10', percent: 10 }], offer: { key: 'code:TEST10', name: 'Code TEST10', percent: 10 } },
  3: { social: 'instagram.com/test.pilates', eligible: [{ key: 'small', name: 'Small business', percent: 20 }], offer: { key: 'small', name: 'Small business', percent: 20 } },
  6: { referral: { by: 'brief_test_0010', name: 'Test Boats', percent: 30, reward: 'discount', referrerReward: 'care' }, offer: { key: 'referral', name: 'Referral', percent: 30 } },
}
const PATHS = ['new', 'replied', 'demo', 'ordered', 'live']

export function seed(redis, now = Date.now()) {
  const today = dayOf(now, ZONE)
  BRIEFS.forEach(([ago, name, company, projectType, budget, timeline, status, source, from, country, lang, message, order, reply = 2], i) => {
    const at = now - ago * HOUR, id = `brief_test_${String(i + 1).padStart(4, '0')}`, iso = (ms) => new Date(Math.min(ms, now)).toISOString()
    const stops = status === 'closed' ? ['new', 'replied', 'closed'] : PATHS.slice(0, PATHS.indexOf(status) + 1)
    const history = stops.slice(1).map((to, k) => ({ at: iso(at + reply * HOUR + k * 1.5 * DAY), from: stops[k], to }))
    redis.run(['SET', `brief:${id}`, JSON.stringify({
      id, createdAt: iso(at), updatedAt: history.at(-1)?.at ?? iso(at), readAt: status === 'new' && i !== 2 ? null : iso(at + HOUR / 2), status, source,
      name, email: source === 'web' ? `${name.split(' ')[1].toLowerCase()}@example.com` : '', company, phone: i % 3 === 1 ? '+44 20 7946 0000' : '', projectType, budget, timeline, message, lang,
      notes: status === 'demo' || status === 'ordered' ? [{ id: `n_test${i}`, at: iso(at + 2 * DAY), text: 'Test note. Prefers a call after 17:00.' }] : [], history,
      order: order ? { ...order, due: shiftDay(today, order.due) } : null, visit: from ? { source: from, country, device: i % 2 ? 'desktop' : 'mobile' } : null, ...EXTRA[i],
    })])
    redis.run(['ZADD', 'briefs:index', at, id])
  })

  redis.run(['SET', 'offers', JSON.stringify({ ...DEFAULTS, codes: [{ id: 'k_test', code: 'TEST10', percent: 10, ends: null, on: true }] })])
  redis.run(['HINCRBY', 'offers:uses', 'TEST10', 1])

  const LINKS = [['Instagram bio', 'instagram-bio', 'en'], ['Outreach email', 'outreach-email', 'en'], ['Turkish outreach email', 'turkish-outreach-email', 'tr'], ['Business card', 'business-card', 'en']]
  redis.run(['SET', 'links', JSON.stringify(LINKS.map(([name, tag, page], i) => ({ id: `l_test${i}`, name, tag, page, createdAt: new Date(now - (i + 20) * DAY).toISOString() })))])

  let state = 7
  const random = () => { state = (state * 16807) % 2147483647; return state / 2147483647 }
  for (let back = 0; back < 75; back++) {
    const day = shiftDay(today, -back), weekend = [0, 6].includes(new Date(day).getUTCDay())
    const add = (field, n) => { if (n > 0) redis.run(['HINCRBY', `day:${day}`, field, n]) }
    const visitors = Math.round((34 - back * 0.28) * (weekend ? 0.6 : 1) * (0.7 + random() * 0.6))
    const split = (prefix, shares) => { let left = visitors; shares.forEach(([k, s], i) => { const n = i === shares.length - 1 ? left : Math.min(left, Math.round(visitors * s * (0.8 + random() * 0.4))); left -= n; add(prefix + k, n) }) }
    add('visitors', visitors)
    split('s:', [['google.com', 0.36], ['instagram.com', 0.14], ['instagram-bio', 0.14], ['outreach-email', 0.06], ['turkish-outreach-email', 0.04], ['fiverr.com', 0.08], ['linkedin.com', 0.05], ['direct', 0]])
    split('c:', [['TR', 0.44], ['GB', 0.16], ['DE', 0.1], ['US', 0.12], ['IE', 0.05], ['unknown', 0]])
    split('d:', [['mobile', 0.63], ['tablet', 0.04], ['desktop', 0]])
    const home = Math.round(visitors * 1.1), tr = Math.round(visitors * 0.5)
    add('p:/', home); add('p:/tr/', tr); add('p:/privacy.html', Math.round(random() * 2)); add('views', home + tr)
    const saw = Math.round(visitors * 0.42), started = Math.round(saw * 0.28)
    add('f:saw_brief', saw); add('f:started_brief', started); add('f:sent_brief', BRIEFS.filter((b) => b[7] === 'web' && dayOf(now - b[0] * HOUR, ZONE) === day).length)
    if (back < 24) {
      for (const [k, s] of Object.entries({ craft: 0.71, services: 0.58, work: 0.5, process: 0.37, build: 0.34, care: 0.25, faq: 0.22, brief: 0.3 })) add(`r:${k}`, Math.round(visitors * s * (0.85 + random() * 0.3)))
      let quits = Math.round(started * 0.9)
      for (const [k, s] of [['budget', 0.25], ['message', 0.45], ['who', 0.2], ['projectType', 0]]) { const n = s ? Math.min(quits, Math.round(started * s)) : quits; quits -= n; add(`q:${k}`, n) }
      split('', [['l:0-2', 0.22], ['l:2-4', 0.34], ['l:4-7', 0.16], ['l:7-12', 0.05], ['l:12+', 0.03], ['w:left_early', 0.07], ['w:no_webgl', 0.03], ['w:reduced_motion', 0.05], ['w:load_error', 0.02], ['w:shown', 0]])
    }
    add('x:work:dewen', Math.round(visitors * 0.22)); add('x:work:wrenfield', Math.round(visitors * 0.17)); add('x:work:glyphix', Math.round(visitors * 0.12))
    add('x:used_builder', Math.round(visitors * 0.25)); add('x:contact:whatsapp', Math.round(visitors * 0.06)); add('x:contact:instagram', Math.round(random() * 2))
  }
  redis.run(['SET', 'visits:since', shiftDay(today, -74)])

  // Social: reels tied to the made-up Zernio posts in fake-social.mjs, YouTube videos, and plans still to make.
  const hour = Math.floor(now / HOUR) * HOUR, at = (hours) => new Date(hour + hours * HOUR).toISOString()
  const REELS = [['The 3D shop', 'devs', 'Overbuilt', [0, 1], 'test0000001', -71], ['Friday orders', 'owners', 'Behind the Counter', [2, 3], 'test0000002', -48], ['Delete the accordion', 'devs', 'Steal This', [4, 5], 'test0000003', -24],
    ['The sandwich', 'devs', 'Overbuilt', [6], 'later000001', 9], ['The dare', 'owners', 'The Demo Dare', [7, 8], 'later000002', 10], ['Maya and the bike', 'owners', 'Lost Sale', [9, 10], 'later000003', 33], ['One-line fix', 'devs', 'One Line Fix', [11]]]
  const plans = REELS.flatMap(([title, audience, concept, posts, videoId, hours], i) => [
    ...posts.map((n) => ({ id: `r${i}-${n}`, platform: 'tiktok', zernioId: fakeId(n) })), ...(videoId ? [{ id: `r${i}-yt`, platform: 'youtube', videoId, at: at(hours) }] : []),
  ].map((p) => ({ ...p, title, reel: title, audience, concept, kind: 'reel' })))
  plans.push(
    { id: 's_test1', platform: 'instagram', title: 'Which one loads faster?', kind: 'poll', audience: 'devs', concept: 'This or That', caption: '', at: at(52) },
    { id: 's_test2', platform: 'instagram', title: 'Five signs your site loses customers', kind: 'carousel', audience: 'owners', concept: 'Check Yourself', caption: 'Save this and check your own site tonight.', at: at(76) },
    { id: 's_test3', platform: 'tiktok', title: 'Bug Court: the pop-up', kind: 'reel', audience: 'devs', concept: 'Bug Court', caption: '', at: null },
    { id: 's_test4', platform: 'youtube', title: 'Two bakeries, same bread', kind: 'reel', audience: 'owners', concept: 'Split Shop', caption: '', at: null })
  redis.run(['SET', 'social:plans', JSON.stringify(plans)])
  let views = 0
  for (let back = 9; back > 0; back--) redis.run(['HSET', 'social:days', shiftDay(today, -back), JSON.stringify({ views: (views += back > 3 ? 0 : 2600 + Math.round(random() * 1800)), followers: 659 - back * 41 })])
}
