/* The seven main pages, in both languages, from the content files. Runs at build time and in the dev server. */
import { BUDGETS, LINKS, PARTS, PRICES, PROJECT_TYPES, SITE, START_PARTS, UPDATED, WORK_URLS, money, tierFor, type Tier, type WorkId } from './config'
import type { Content } from './content/en'
import { CONTENT, act, esc, file, footer, header, headEnd, roll, sheet, social, wordmark } from './frame'
import { GUIDES } from './pages'
import { KEYS, ROUTES, moved, type Key, type Where } from './routes'
export { CONTENT } from './frame'

const PHONE = '+905067814686'
const other = (c: Content, k: Where) => ROUTES[c.lang === 'en' ? 'tr' : 'en'][k]
const local = (c: Content, n: number) => (c.local(n) ? ` <small class="local">${esc(c.local(n))}</small>` : '')
/** A starting price without the word before it, for lists that say so once. */
const bare = (c: Content, tier: Tier) => `<p class="price" data-price="${tier}" data-now="${PRICES.tiers[tier]}" data-bare><span class="cost" data-tick>${esc(c.dollars(PRICES.tiers[tier]))}</span>${local(c, PRICES.tiers[tier])}</p>`
/** How many pictures there are of each project. */
const SHOTS: Record<WorkId, number> = { glyphix: 3, wrenfield: 4, dewen: 5 }
const project = (c: Content, id: WorkId) => c.work.find((x) => x.id === id)!
/** The case studies are in English. In Turkish the projects open directly. */
const caseLink = (c: Content, id: WorkId) => (c.lang === 'en' ? `href="/work/${id}/"` : `href="${WORK_URLS[id]}" target="_blank" rel="noopener"`)
/** A sentence whose weight-bearing words stand out. */
const hot = (text: string, words: string[]) => words.reduce((t, w) => t.replace(w, `<mark data-tick>${w}</mark>`), esc(text))
/** A picture set between the words of a headline. */
const inlay = (src: string) => `<span class="inlay" aria-hidden="true"><img src="${src}" alt="" width="320" height="200" loading="lazy" decoding="async"></span>`
/** One line of the last question, read as a sentence: words, then the gap to fill. */
const line = (name: string, label: string, attrs: string, hint = '') => `<div class="line"><label for="f-${name}">${esc(label)}</label><input id="f-${name}" name="${name}" ${attrs} aria-describedby="e-${name}"${hint ? ` placeholder="${esc(hint)}"` : ''}><p class="err" id="e-${name}"></p></div>`

/** Small drawings of what each page is about, for the panels on the home page. */
const SIGNS: Record<string, string> = {
  services: '<svg class="sign" viewBox="0 0 200 130" aria-hidden="true"><path class="s1" d="M10 22a12 12 0 0 1 12-12h88a8 8 0 0 1 8 8v4a10 10 0 0 0 10 10h50a12 12 0 0 1 12 12v24a12 12 0 0 1-12 12H22a12 12 0 0 1-12-12z"/><rect class="s2" x="126" y="8" width="64" height="17" rx="8.5"/><rect class="s3" x="10" y="88" width="54" height="34" rx="9"/><rect class="s2" x="73" y="88" width="54" height="34" rx="9"/><rect class="s3" x="136" y="88" width="54" height="34" rx="9"/><rect class="s4" x="24" y="38" width="76" height="9" rx="4.5"/><rect class="s4" x="24" y="53" width="48" height="9" rx="4.5"/></svg>',
  process: '<svg class="sign wire" viewBox="0 0 200 130" aria-hidden="true"><path pathLength="1" d="M22 34 88 76q12 8 24 0l66-42v68q0 12-12 12H34q-12 0-12-12V28q0-12 12-12h138"/></svg>',
  build: '<svg class="sign" viewBox="0 0 200 130" aria-hidden="true"><g class="m1"><rect class="s1" x="44" y="6" width="112" height="34" rx="10"/><rect class="s4" x="56" y="18" width="46" height="9" rx="4.5"/></g><g class="m2"><rect class="s2" x="44" y="46" width="112" height="24" rx="10"/><rect class="s4" x="56" y="54" width="30" height="8" rx="4"/></g><g class="m3"><rect class="s3" x="44" y="76" width="112" height="46" rx="10"/><rect class="s2" x="56" y="88" width="24" height="22" rx="6"/><rect class="s2" x="88" y="88" width="24" height="22" rx="6"/><rect class="s2" x="120" y="88" width="24" height="22" rx="6"/></g></svg>',
  pricing: '<svg class="sign" viewBox="0 0 200 130" aria-hidden="true"><g class="tw">' + [[18, 2], [62, 3], [106, 5], [150, 7]].map(([x, n], k) => Array.from({ length: n }, (_, i) => `<rect class="${k === 3 ? 's1' : k % 2 ? 's3' : 's2'}" style="--i:${i}" x="${x}" y="${106 - i * 17}" width="32" height="15" rx="4"/>`).join('')).join('') + '</g></svg>',
}

const opening = (c: Content, k: Key) => `<section class="open open-${k}"><h1 data-near>${esc(c.pages[k].h1)}</h1><p class="lead" data-in>${esc(c.pages[k].lead)}</p></section>`
/** Big links to other pages, each with a small drawing that shows under the pointer. */
const ways = (c: Content, keys: ('services' | 'process' | 'build' | 'pricing')[], flow = '') => `<nav class="ways" aria-label="${esc(c.menu)}"${flow && ` data-flow="${flow}"`}>${keys.map((k) => `<a class="way" href="${ROUTES[c.lang][k]}" data-in><span class="way-name">${roll(c.nav[k])}</span><span class="way-text">${esc(c.rooms[k])}</span>${SIGNS[k]}</a>`).join('')}</nav>`

/** A site being made while one reads: the stages on one side, and what the site looks like by then on the other. */
function journey(c: Content) {
  const [brief, demo, decide, live] = c.process.steps, pic = (n: string, cls = '', w = 1280, h = 800) => `<img class="${cls}" src="/shots/making-${n}.webp" alt="" width="${w}" height="${h}" decoding="async">`
  const words = (s: typeof brief) => `<h2>${esc(s.name)}</h2><p class="big"><span data-tick>${esc(s.big)}</span> <span class="big-of">${esc(s.small)}</span></p><p data-in>${s.you}</p><p data-in>${s.we}</p>`
  const at = ['words', 'look', 'full', 'phone']
  return `<section class="journey" id="process">
  <div class="made-hold"><figure class="made" role="img" aria-label="${esc(c.process.scene)}"><div class="made-in" aria-hidden="true">
    <div class="screen"><div class="note"><p class="note-ask">${esc(c.brief.message)}</p><p class="note-text">${esc(c.process.ask)}</p></div>${pic('words', 'l1')}${pic('look', 'l2')}${pic('full', 'l3')}<i class="scan"></i><img class="l5" src="/shots/wrenfield-2.webp" alt="" width="1280" height="800" decoding="async"></div>
    ${pic('phone', 'phone', 780, 1600)}</div></figure><p class="small made-note">${esc(c.process.example)}</p></div>
  <ol class="legs">
    <li class="leg" data-at="0" data-thread>${words(brief)}</li>
    <li class="leg" id="craft"><div data-thread>${words(demo)}</div>
      <ol class="turns">${c.craft.steps.map((s, i) => `<li data-at="${i + 1}" data-thread><h3>${esc(s.name)}</h3><p data-in>${esc(s.text)}</p>${pic(at[i], 'turn-pic', i === 3 ? 780 : 1280, i === 3 ? 1600 : 800)}</li>`).join('')}</ol></li>
    <li class="leg" data-at="5" data-thread>${words(decide)}</li>
    <li class="leg" data-at="6" data-thread>${words(live)}</li>
  </ol></section>
<section class="arrived"><div class="globe" data-globe></div><a class="flood main" href="${ROUTES[c.lang].brief}"><i></i>${roll(c.hero.primary)}</a></section>`
}

/** What stands between the header and the footer of each page. The section ids are counted by public/visits.js. */
function mains(c: Content): Record<Where, string> {
  const r = ROUTES[c.lang], b = c.brief, tier = tierFor(START_PARTS)
  const shots: [WorkId, string][] = [['glyphix', '/shots/glyphix-0.webp'], ['dewen', '/shots/dewen-0.webp'], ['wrenfield', '/shots/wrenfield-0.webp'], ['glyphix', '/shots/glyphix-2.webp'], ['dewen', '/shots/dewen-2.webp'], ['wrenfield', '/shots/wrenfield-3.webp'], ['glyphix', '/shots/glyphix-1.webp'], ['dewen', '/shots/dewen-4.webp'], ['wrenfield', '/shots/wrenfield-2.webp']]
  const words = c.say.title.split(' '), cut = [Math.ceil(words.length / 3), Math.ceil((words.length * 2) / 3)]
  const say = [words.slice(0, cut[0]), words.slice(cut[0], cut[1]), words.slice(cut[1])].map((w) => esc(w.join(' ')))
  const pages: Record<Where, string> = {
    home: `<main id="main">
<section class="hero" id="hero">${act(c, 'terrain', 'hero', 'hero-act')}
  <h1 data-near>${esc(c.hero.title)}</h1>
  <div class="hero-side"><p class="hero-text">${hot(c.hero.text, c.hero.hot)}</p><div class="hero-go"><a class="flood main" href="${r.brief}"><i></i>${roll(c.hero.primary)}</a><a class="flood" href="${r.work}"><i></i>${roll(c.hero.secondary)}</a></div></div>
  <p class="no-webgl" hidden>${esc(c.noWebgl)}</p></section>
<section class="say" data-flow="0.5 0.95 0.5 0.06"><h2 data-fill>${say[0]} ${inlay('/shots/dewen-1.webp')} ${say[1]} ${inlay('/shots/wrenfield-0.webp')} ${say[2]}</h2><p data-in>${esc(c.say.text)}</p></section>
<section class="peek" data-flow="0.14 0.9 0.978 0.978 0.978"><h2 class="peek-title" data-near>${esc(c.nav.work)}</h2>${(['glyphix', 'dewen', 'wrenfield'] as WorkId[]).map((id) => { const w = project(c, id); return `<article class="peek-one peek-${id}"><a ${caseLink(c, id)} data-cursor="${esc(c.cursor.open)}">${sheet(c, `/shots/${id}-0.webp`, c.screenLabel(w.name))}<span class="tag"><strong>${roll(w.name)}</strong><span>${esc(w.kind)}</span></span></a></article>` }).join('')}
  <a class="peek-all" href="${r.work}">${roll(c.allWork)}</a></section>
${ways(c, ['services', 'process', 'build', 'pricing'], '0.978 0.978')}
</main>`,

    work: `<main id="main">
<section class="open open-work" id="work"><h1 data-near>${esc(c.pages.work.h1)}</h1><p class="lead" data-in>${esc(c.pages.work.lead)}</p>
  ${act(c, 'gallery', '/shots/glyphix-0.webp', 'gallery-act', `data-cursor="${esc(c.cursor.drag)}" data-pictures="${esc(JSON.stringify(shots))}"`, c.screenLabel('Glyphix'))}
  <p class="front" aria-hidden="true">${(['glyphix', 'dewen', 'wrenfield'] as WorkId[]).map((id) => `<span data-front="${id}">${esc(project(c, id).name)}</span>`).join('')}</p></section>
${(['glyphix', 'wrenfield', 'dewen'] as WorkId[]).map((id) => { const w = project(c, id), n = SHOTS[id]; return `<article class="project" data-show="${id}" data-grow="${n}"><div class="project-in">
  <a class="shots" ${caseLink(c, id)} tabindex="-1" aria-hidden="true" data-cursor="${esc(c.cursor.open)}">${Array.from({ length: n }, (_, k) => `<img src="/shots/${id}-${k}.webp" alt="" width="1280" height="800" style="--k:${k}" loading="lazy" decoding="async">`).join('')}</a>
  <div class="project-copy"><h2><a ${caseLink(c, id)} data-open="${id}">${roll(w.name)}</a></h2><p class="kind">${esc(w.kind)}</p><p>${esc(w.text)}</p>
  <div class="row">${c.lang === 'en' ? `<a class="pill solid" href="/work/${id}/">${roll(c.caseStudy(w.name))}</a>` : ''}<a class="pill" href="${WORK_URLS[id]}" target="_blank" rel="noopener">${roll(w.open)}</a></div>
  <div class="thumbs" role="group" aria-label="${esc(c.screenLabel(w.name))}">${Array.from({ length: n }, (_, k) => `<button type="button" data-shot="${k}" aria-label="${k + 1}"><img src="/shots/${id}-${k}.webp" alt="" width="1280" height="800" loading="lazy" decoding="async"></button>`).join('')}</div></div></div></article>` }).join('\n')}
</main>`,

    services: `<main id="main">
${opening(c, 'services')}
<section class="kinds" id="services" data-pin><div class="pin-in">
  <ol class="steps tabs">${c.services.map((s, i) => `<li data-step="${i}" id="s-${s.tier}"><h2>${esc(s.name)}</h2><div><div><p>${esc(s.text)}</p></div></div></li>`).join('')}</ol>
  ${act(c, 'skeleton', 'services', 'kinds-act', 'data-steps="single pages turning shop"')}</div></section>
${ways(c, ['build', 'pricing'])}
</main>`,

    process: `<main id="main">
${act(c, 'thread', 'process', 'thread')}
${opening(c, 'process')}
${journey(c)}
</main>`,

    build: `<main id="main">
<section class="build" id="build"><div class="build-head"><h1 data-near>${esc(c.pages.build.h1)}</h1><p class="lead" data-in>${esc(c.pages.build.lead)}</p></div>
  ${act(c, 'skeleton', 'build', 'build-act', 'data-own')}
  <div class="desk" data-in>
  <div class="parts" role="group" aria-label="${esc(c.build.title)}">${PARTS.map((p) => `<button type="button" class="chip" data-part="${p}" aria-pressed="${START_PARTS.includes(p)}">${esc(c.build.parts[p])}</button>`).join('')}</div>
  <div><ol class="order" aria-label="${esc(c.build.order)}"></ol><button class="shuffle" type="button" id="shuffle">${esc(c.build.shuffle)}</button></div>
  <div class="quote"><p class="quote-name">${esc(c.build.tierNames[tier])}</p><p class="quote-price" data-now="${PRICES.tiers[tier]}"><span class="cost" data-tick>${esc(c.from(PRICES.tiers[tier]))}</span>${local(c, PRICES.tiers[tier])}</p><p class="quote-why">${esc(c.build.why[tier])}</p>
  <a class="pill red big" href="${r.brief}" id="use-layout">${roll(c.build.use)}</a></div><p class="sr" role="status" id="build-status"></p></div></section>
</main>`,

    pricing: `<main id="main">
<section class="money"><div class="money-top"><h1 data-near>${esc(c.pages.pricing.h1)}</h1><p class="lead" data-in>${esc(c.pages.pricing.lead)}</p></div>
  ${act(c, 'column', 'prices', 'money-act', `data-values="${c.services.map((s) => PRICES.tiers[s.tier as Tier]).join()}"`)}
  <ol class="ledger">${c.services.map((s, i) => `<li data-level="${i}"><h2>${esc(s.name)}</h2><p>${esc(c.prices.when[s.tier])}</p>${bare(c, s.tier as Tier)}</li>`).join('')}</ol>
  <div class="money-go"><a class="flood main" href="${r.brief}"><i></i>${roll(c.hero.primary)}</a><p class="small" data-note="small" hidden></p></div></section>
<section class="shifts"><h2 data-rise>${esc(c.prices.changes)}</h2><ul>${c.prices.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
<section class="care" id="care"><div class="care-words"><h2 data-rise>${esc(c.care.title)}</h2><p data-in>${esc(c.care.text)}</p></div>
  <p class="year" aria-hidden="true">${Array.from({ length: 12 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</p>
  <dl class="ledger">${c.care.plans.map((p) => { const n = PRICES.care[p.id as keyof typeof PRICES.care]; return `<div><dt>${esc(p.name)}</dt><dd>${esc(p.text)}</dd><dd class="price"><span class="cost" data-tick>${esc(c.dollars(n))}</span> <small>${esc(c.care.month)}</small>${local(c, n)}</dd></div>` }).join('')}</dl>
  <div class="care-notes"><p class="small" data-note="referral" hidden></p><p class="small">${esc(c.care.hourly)}</p></div></section>
<section class="asides">${c.prices.notes.map(([q, a]) => `<div data-in><h3>${esc(q)}</h3><p>${a}</p></div>`).join('')}</section>
</main>`,

    brief: `<main id="main">
<section class="brief" id="brief">
  ${act(c, 'rubik', 'brief', 'brief-dot')}
  <div class="copy"><div class="brief-top"><h1>${esc(b.title)}</h1><p class="brief-lead">${esc(b.text)}</p></div>
  <form id="brief-form" novalidate method="post" action="/api/brief">
    <p class="unsent-note" role="status"></p>
    <div class="qs">
    <fieldset class="q" data-q="projectType" aria-describedby="e-projectType"><legend>${esc(b.type)}</legend>
      <div class="tiles picks">${PROJECT_TYPES.map((v) => `<label class="pick"><input type="radio" name="projectType" value="${v}" required><span>${esc(b.types[v])}</span></label>`).join('')}</div>
      <p class="err" id="e-projectType"></p></fieldset>
    <fieldset class="q" data-q="budget" aria-describedby="e-budget"><legend>${esc(b.budget)}</legend>
      <div class="picks">${BUDGETS.map((v) => `<label class="pick"><input type="radio" name="budget" value="${v}" required><span>${esc(b.budgets[v])}${b.budgetsLocal[v] ? ` <small class="local">${esc(b.budgetsLocal[v])}</small>` : ''}</span></label>`).join('')}</div>
      <p class="err" id="e-budget"></p></fieldset>
    <div class="q" data-q="message"><label class="ask" for="f-message">${esc(b.message)}</label>
      <textarea id="f-message" name="message" rows="4" maxlength="2000" required aria-describedby="e-message"></textarea><p class="err" id="e-message"></p></div>
    <fieldset class="q" data-q="who"><legend>${esc(b.who)}</legend>
      ${line('name', b.name, 'autocomplete="name" maxlength="100" required')}
      ${line('company', b.company, 'autocomplete="organization" maxlength="120"', b.optional)}
      ${line('email', b.email, 'type="email" inputmode="email" autocomplete="email" maxlength="254" required')}
      ${line('social', b.social, 'autocapitalize="none" autocomplete="url" spellcheck="false" maxlength="200"', b.optional)}
      <button class="have-code" type="button">${esc(b.haveCode)}</button>
      ${line('code', b.code, 'autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="24"').replace('class="line"', 'class="line code-line" hidden')}</fieldset></div>
    <div class="trap" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" tabindex="-1" autocomplete="off"></div>
    <div class="send"><button class="pill big q-back" type="button" hidden>${esc(b.back)}</button><button class="pill red big q-go" type="submit"><span>${esc(b.send)}</span></button>
      <div class="marks" hidden>${[b.type, b.budget, b.message, b.who].map((q, i) => `<button type="button" data-go="${i}" aria-label="${esc(b.question(i + 1, q))}">${wordmark('mark', 'BLOK'[i])}${wordmark('mark full', 'BLOK'[i])}</button>`).join('')}</div></div>
    <p class="form-note" role="alert"></p>
  </form>
  <div class="done" hidden tabindex="-1"><h2>${esc(b.doneTitle)}</h2><p></p><p class="undo-text" hidden></p>
    <div class="row"><button type="button" class="pill red big undo" hidden>${esc(b.unsend)}</button><button type="button" class="pill big again">${esc(b.again)}</button></div><p class="form-note" role="alert"></p></div>
</div></section>
<section class="faq" id="faq" aria-labelledby="faq-title"><h2 id="faq-title" data-rise>${esc(c.faq.title)}</h2>
  <div class="faq-list">${c.faq.items.map((f) => `<details data-in><summary><h3>${esc(f.q)}</h3><i aria-hidden="true"></i></summary><div class="answer"><p>${esc(f.a)}</p></div></details>`).join('')}</div></section>
</main>`,
  }
  return pages
}

export function renderBody(c: Content, k: Where = 'home') {
  return `
<a class="skip" href="#main">${esc(c.skip)}</a>
<p class="offer-bar" hidden></p>
${header(c, k, other(c, k))}
<div class="world" id="world" aria-hidden="true"></div>
${k === 'home' ? `<div class="loader" id="loader" role="progressbar" aria-label="${esc(c.loading)}" aria-valuemin="0" aria-valuemax="100"><div class="loader-mark">${wordmark('loader-back')}<div class="loader-mask"><div>${wordmark('loader-front')}</div></div></div><p class="loader-count" aria-hidden="true"><span class="loader-reel">${Array.from({ length: 101 }, (_, i) => `<span>${i}</span>`).join('')}</span></p></div>` : ''}
${mains(c)[k]}
${footer(c, c.lang === 'en' ? GUIDES : [], other(c, k), k)}`
}

export function renderHead(c: Content, k: Where = 'home') {
  const r = ROUTES[c.lang], url = SITE + r[k], org = { '@id': SITE + '/#organization' }, { title, description } = k === 'home' ? c : c.pages[k]
  const offers = [
    ...c.services.map((s) => ({
      '@type': 'Offer', url: `${SITE + r.services}#s-${s.tier}`, priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'USD', minPrice: PRICES.tiers[s.tier as Tier] },
      itemOffered: { '@type': 'Service', name: s.name, description: s.text, provider: org },
    })),
    ...c.care.plans.map((p) => ({
      '@type': 'Offer', url: `${SITE + r.pricing}#care`, priceSpecification: { '@type': 'UnitPriceSpecification', priceCurrency: 'USD', price: PRICES.care[p.id as keyof typeof PRICES.care], unitCode: 'MON' },
      itemOffered: { '@type': 'Service', name: p.name, description: p.text, provider: org },
    })),
  ]
  const graph: object[] = [{
    '@type': 'ProfessionalService', ...org, name: 'BLOK. WebDev Studio', alternateName: 'BLOK.', url: SITE + '/',
    logo: SITE + '/icon-512.png', image: SITE + '/og-image.png', description: c.description,
    email: LINKS.email, telephone: PHONE,
    address: { '@type': 'PostalAddress', addressLocality: 'Istanbul', addressCountry: 'TR' },
    areaServed: 'Worldwide', priceRange: `From ${money(PRICES.tiers.page)}`, sameAs: [LINKS.instagram, LINKS.fiverr],
    contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: LINKS.email, telephone: PHONE, availableLanguage: ['en', 'tr'] },
    ...(k === 'home' || k === 'services' || k === 'pricing' ? { hasOfferCatalog: { '@type': 'OfferCatalog', name: c.nav.services, itemListElement: offers } } : {}),
  }]
  if (k === 'home') graph.push({ '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'BLOK. WebDev Studio', alternateName: 'BLOK.', publisher: org, inLanguage: ['en', 'tr'] })
  graph.push({ '@type': 'WebPage', '@id': url + '#page', url, name: title, description, inLanguage: c.lang, isPartOf: { '@id': SITE + '/#website' }, about: org, primaryImageOfPage: SITE + '/og-image.png', dateModified: UPDATED })
  if (k !== 'home') graph.push({ '@type': 'BreadcrumbList', itemListElement: [{ name: 'BLOK.', path: r.home }, { name: c.nav[k], path: r[k] }].map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: SITE + t.path })) })
  if (k === 'brief') graph.push({ '@type': 'FAQPage', '@id': url + '#faq', url: url + '#faq', inLanguage: c.lang, isPartOf: { '@id': url + '#page' }, mainEntity: c.faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) })
  return `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE + ROUTES.en[k]}"><link rel="alternate" hreflang="tr" href="${SITE + ROUTES.tr[k]}"><link rel="alternate" hreflang="x-default" href="${SITE + ROUTES.en[k]}">
${social(title, description, url, c.lang, 'website', c.ogAlt)}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
${k === 'home' ? headEnd(true, moved(c.lang)) : headEnd(false)}`
}

/** The colour each page is printed on. */
const PAPERS: Partial<Record<Key, { paper: string; dark?: boolean }>> = { services: { paper: '#e3dbd0' }, work: { paper: '#121214', dark: true }, process: { paper: '#d01c2d', dark: true }, brief: { paper: '#0e0e10', dark: true } }

/** File name in the build, and its content. The two home pages have files of their own. */
export const MAIN_FILES = Object.fromEntries(Object.values(CONTENT).flatMap((c) => KEYS.map((k) => [ROUTES[c.lang][k].slice(1) + 'index.html', file({ lang: c.lang, cls: 'p-' + k, ...PAPERS[k], head: renderHead(c, k), body: renderBody(c, k), end: '' })])))
