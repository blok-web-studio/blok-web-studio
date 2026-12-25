/* Builds the page body and head from the content files. Runs at build time and in the dev server. */
import { GLYPHS, standing } from '../src/world/glyphs'
import { BUDGETS, FAQ_TOYS, LINKS, PARTS, PRICES, PROJECT_TYPES, SITE, UPDATED, WORK_URLS, START_PARTS, money, tierFor, type Tier, type WorkId } from './config'
import { en, type Content } from './content/en'
import { tr } from './content/tr'
import { PAGES } from './pages'

export const CONTENT: Record<string, Content> = { en, tr }
const PHONE = '+905067814686'
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Row height of the stacked letters, the same as in the 3D world. */
const LINE = 1 + 0.05 / 3
const glyphPath = (ch: string, x: number, row: number, grounded: boolean) => {
  const g = GLYPHS[ch], f = grounded ? standing(ch) : { k: 1, x: 0, y: 0 }
  return g.d.map(([c, ...n]) => c + n.map((v, i) => (i % 2 ? 1.0343 - (v * f.k + f.y) + row * LINE : v * f.k + f.x + x).toFixed(4)).join(' ')).join('')
}
/** The wordmark as flat vector shapes. Viewbox units match the 3D letters. */
export function wordmark(cls: string, rows = ['BLOK.'], grounded = false) {
  const paths: string[] = []
  let w = 0
  rows.forEach((row, r) => {
    let x = 0
    for (const ch of row) {
      paths.push(`<path d="${glyphPath(ch, x, r, grounded)}"/>`)
      x += GLYPHS[ch].w
    }
    w = Math.max(w, x)
  })
  return `<svg class="${cls}" viewBox="0 0 ${w.toFixed(4)} ${(1.0657 + (rows.length - 1) * LINE).toFixed(4)}" aria-hidden="true" focusable="false">${paths.join('')}</svg>`
}

function stop(id: string, world: string, body: string, cls = '') {
  return `<section class="stop ${cls}" id="${id}" data-stop="${world}"><div class="stop-in">${body}</div></section>`
}
/** A picture of the 3D scene. Loaded only where the scene itself is not drawn: no WebGL, reduced motion, or no script. */
const still = (c: Content, name: string) => {
  const rest = `alt="${esc(c.scenes[name])}" width="1280" height="800"`
  return `<img class="still" data-src="/stills/${name}.webp" ${rest}><noscript><img class="still" src="/stills/${name}.webp" loading="lazy" ${rest}></noscript>`
}

/** Both languages side by side, the present one filled in. */
const languages = (c: Content) => `<div class="lang" role="group" aria-label="${esc(c.language)}">${[en, tr].map((l) => l.lang === c.lang ? `<span lang="${l.lang}" aria-current="true">${l.lang.toUpperCase()}</span>` : `<a href="${c.otherLang.href}" hreflang="${l.lang}" lang="${l.lang}" aria-label="${c.otherLang.label}">${l.lang.toUpperCase()}</a>`).join('')}</div>`

export function renderBody(c: Content) {
  // on phones each link is a building block with something from that part of the page on it
  const toy = { services: 'business', work: 'interactive', process: 'process', build: 'one-page', brief: 'other' }
  const nav = (Object.keys(toy) as (keyof typeof toy)[]).map((k) => `<a class="nav-${k}" href="#${k}"><span>${esc(c.nav[k])}</span><img src="/tiles/${toy[k]}.webp" alt="" width="340" height="240" loading="lazy" decoding="async"></a>`).join('')
  const b = c.brief
  const tier = tierFor(START_PARTS)

  return `
<a class="skip" href="#main">${esc(c.skip)}</a>
<p class="offer-bar" hidden></p>
<header class="top">
  <a class="logo" href="#hero" aria-label="BLOK.">${wordmark('logo-svg')}</a>
  <nav class="nav" id="nav" aria-label="${esc(c.menu)}">${nav}</nav>
  ${languages(c)}
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" data-open="${esc(c.menu)}" data-close="${esc(c.close)}">${esc(c.menu)}</button>
</header>
<div class="world" id="world" aria-hidden="true"></div>
<div class="flat" id="flat">${wordmark('flat-line', ['BLOK.'], true)}${wordmark('flat-stack', ['BL', 'OK.'], true)}</div>
<div class="loader" id="loader" role="progressbar" aria-label="${esc(c.loading)}" aria-valuemin="0" aria-valuemax="100"><div class="loader-word">${[['flat-line', 'BLOK.'], ['flat-stack', 'BL', 'OK.']].map(([v, ...rows]) => `${wordmark('loader-dim ' + v, rows, true)}<div class="loader-fill ${v}">${wordmark('', rows, true)}</div>`).join('')}</div><p class="loader-count" aria-hidden="true">0</p></div>
<main id="main">
${stop('hero', 'hero', `<div class="copy"><h1>${esc(c.hero.title)}</h1><p>${esc(c.hero.text)}</p>
  <div class="row"><a class="btn" href="#brief">${esc(c.hero.primary)}</a><a class="btn quiet" href="#work">${esc(c.hero.secondary)}</a></div><p class="no-webgl" hidden>${esc(c.noWebgl)}</p></div>`, 'hero')}
${steps(c, 'craft', c.craft)}
<div id="services">
${c.services.map((s) => stop('s-' + s.tier, 's-' + s.tier, `<div class="copy"><h2>${esc(s.name)}</h2><p>${esc(s.text)}</p><p class="price" data-price="${s.tier}">${esc(c.from(PRICES.tiers[s.tier as Tier]))}${local(c, PRICES.tiers[s.tier as Tier])}</p><p class="small" data-note="small" hidden></p></div>${still(c, 's-' + s.tier)}`)).join('\n')}
</div>
<div id="work">
${sign(c, 'demos')}
${c.work.slice(0, 2).map((w) => project(c, w)).join('\n')}
${sign(c, 'clients')}
${c.work.slice(2).map((w) => project(c, w)).join('\n')}
</div>
${steps(c, 'process', c.process)}
${stop('build', 'build', `<div class="copy"><h2>${esc(c.build.title)}</h2><p><span class="how-mouse">${esc(c.build.text)}</span><span class="how-touch">${esc(c.build.textTouch)}</span><span class="how-flat">${esc(c.build.textFlat)}</span></p>
  <div class="parts" role="group" aria-label="${esc(c.build.title)}">${PARTS.map((p) => `<button type="button" class="part" data-part="${p}" aria-pressed="${START_PARTS.includes(p)}" aria-label="${esc(c.build.parts[p])}"><img src="/tiles/block-${p}.webp" alt="" width="160" height="88" loading="lazy" decoding="async"><span>${esc(c.build.short[p])}</span></button>`).join('')}</div>
  <ol class="order" aria-label="${esc(c.build.order)}"></ol>
  <div class="quote"><p class="quote-name">${esc(c.build.tierNames[tier])}</p><p class="quote-price">${esc(c.from(PRICES.tiers[tier]))}${local(c, PRICES.tiers[tier])}</p><p class="quote-why">${esc(c.build.why[tier])}</p></div>
  <div class="row"><a class="btn" href="#brief" id="use-layout">${esc(c.build.use)}</a><button class="btn quiet" type="button" id="shuffle">${esc(c.build.shuffle)}</button></div><p class="sr" role="status" id="build-status"></p></div>${still(c, 'build')}`, 'build')}
${stop('care', 'care', `<div class="copy"><h2>${esc(c.care.title)}</h2><p>${esc(c.care.text)}</p>
  <dl class="care">${c.care.plans.map((p) => `<div><dt>${esc(p.name)}<span>${esc(p.text)}</span></dt><dd>${money(PRICES.care[p.id as keyof typeof PRICES.care])} <span>${esc(c.care.month)}</span>${local(c, PRICES.care[p.id as keyof typeof PRICES.care])}</dd></div>`).join('')}</dl>
  <p class="small" data-note="referral" hidden></p><p class="small">${esc(c.care.hourly)}</p></div>${still(c, 'care')}`, 'care-stop')}
<section class="faq" id="faq" aria-labelledby="faq-title"><div class="faq-side"><h2 id="faq-title">${esc(c.faq.title)}</h2><div class="faq-toy" aria-hidden="true"></div>${still(c, 'faq')}</div>
  <div class="faq-list">${c.faq.items.map((f, i) => `<details data-toy="${FAQ_TOYS[i % FAQ_TOYS.length]}"><summary><h3>${esc(f.q)}</h3></summary><div class="answer"><p>${esc(f.a)}</p></div></details>`).join('')}</div></section>
${stop('brief', 'brief', `<div class="copy"><h2>${esc(b.title)}</h2><p>${esc(b.text)}</p>
  <form id="brief-form" novalidate method="post" action="/api/brief">
    <p class="unsent-note" role="status"></p>
    <fieldset class="q" data-q="projectType" aria-describedby="e-projectType"><legend>${esc(b.type)}</legend>
      <div class="tiles">${PROJECT_TYPES.map((v) => `<label class="tile"><input type="radio" name="projectType" value="${v}" required><span><img src="/tiles/${v}.webp" alt="" width="340" height="240" loading="lazy" decoding="async"><b>${esc(b.types[v])}</b></span></label>`).join('')}</div>
      <p class="err" id="e-projectType"></p></fieldset>
    <fieldset class="q" data-q="budget" aria-describedby="e-budget"><legend>${esc(b.budget)}</legend>
      <div class="run">${BUDGETS.map((v) => `<label class="stopper${v === 'not-sure' ? ' unsure' : ''}"><input type="radio" name="budget" value="${v}" required><span>${esc(b.budgets[v])}${b.budgetsLocal[v] ? `<small class="local">${esc(b.budgetsLocal[v])}</small>` : ''}</span></label>`).join('')}<i class="bead" aria-hidden="true"></i></div>
      <p class="err" id="e-budget"></p></fieldset>
    <div class="q" data-q="message"><label class="ask" for="f-message">${esc(b.message)}</label>
      <textarea id="f-message" name="message" rows="7" maxlength="2000" required aria-describedby="e-message"></textarea><p class="err" id="e-message"></p></div>
    <fieldset class="q" data-q="who"><legend>${esc(b.who)}</legend>
      ${line('name', b.name, 'autocomplete="name" maxlength="100" required')}
      ${line('company', b.company, 'autocomplete="organization" maxlength="120"', b.optional)}
      ${line('email', b.email, 'type="email" inputmode="email" autocomplete="email" maxlength="254" required')}
      ${line('social', b.social, 'autocapitalize="none" autocomplete="url" spellcheck="false" maxlength="200"', b.optional)}
      <button class="have-code" type="button">${esc(b.haveCode)}</button>
      ${line('code', b.code, 'autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="24"').replace('class="line"', 'class="line code-line" hidden')}</fieldset>
    <div class="trap" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" tabindex="-1" autocomplete="off"></div>
    <div class="send"><button class="btn quiet q-back" type="button" hidden>${esc(b.back)}</button><button class="btn q-go" type="submit">${esc(b.send)}</button>
      <div class="marks" hidden>${[b.type, b.budget, b.message, b.who].map((q, i) => `<button type="button" data-go="${i}" aria-label="${esc(b.question(i + 1, q))}">${wordmark('mark', ['BLOK'[i]])}</button>`).join('')}</div></div>
    <p class="form-note" role="alert"></p>
  </form>
  <div class="done" hidden tabindex="-1"><h3>${esc(b.doneTitle)}</h3><p></p><p class="undo-text" hidden></p>
    <div class="row"><button type="button" class="btn undo" hidden>${esc(b.unsend)}</button><button type="button" class="btn quiet again">${esc(b.again)}</button></div><p class="form-note" role="alert"></p></div>
</div>`, 'brief')}
</main>
<footer class="foot"><h2>${esc(c.footer.direct)}</h2>
  <ul class="direct"><li><a href="mailto:${LINKS.email}">${LINKS.email}</a></li><li><a href="${LINKS.whatsapp}" target="_blank" rel="noopener">WhatsApp ${LINKS.whatsappLabel}</a></li><li><a href="${LINKS.instagram}" target="_blank" rel="noopener">Instagram</a></li><li><a href="${LINKS.fiverr}" target="_blank" rel="noopener">Fiverr</a></li></ul>
  ${c.lang === 'en' ? `<ul class="direct">${PAGES.filter((p) => !p.parent || p.path === '/3d-website-cost/').map((p) => `<li><a href="${p.path}">${esc(p.name)}</a></li>`).join('')}</ul>` : ''}
  <div class="foot-end"><p>${esc(c.footer.place)}</p><a href="#faq">${esc(c.footer.questions)}</a><a href="/privacy.html">${esc(c.footer.privacy)}</a></div></footer>`
}

/** One line of the last question, read as a sentence: words, then the gap to fill. */
function line(name: string, label: string, attrs: string, hint = '') {
  return `<div class="line"><label for="f-${name}">${esc(label)}</label><input id="f-${name}" name="${name}" ${attrs} aria-describedby="e-${name}"${hint ? ` placeholder="${esc(hint)}"` : ''}><p class="err" id="e-${name}"></p></div>`
}
/** A stop that goes through steps as the page scrolls. */
function steps(c: Content, id: 'craft' | 'process', t: Content['craft']) {
  const list = t.steps.map((s, i) => `<li data-step="${i}"><h3>${esc(s.name)}</h3><div><p>${esc(s.text)}</p></div></li>`).join('')
  return stop(id, id, `<div class="copy"><h2>${esc(t.title)}</h2><ol class="steps">${list}</ol></div>${still(c, id)}`, id === 'craft' ? 'process craft' : 'process')
}
/** A price in the reader's own money, set lighter than the real one. */
const local = (c: Content, n: number) => (c.local(n) ? ` <small class="local">${esc(c.local(n))}</small>` : '')
/** Opens a part of the work: which sites are demos, and which one is a client's. */
function sign(c: Content, id: 'demos' | 'clients') {
  return stop(id, id, `<div class="copy"><h2>${esc(c.sections[id].title)}</h2><p>${esc(c.sections[id].text)}</p></div>${still(c, id)}`, 'sign')
}
function project(c: Content, w: Content['work'][number]) {
  return stop('w-' + w.id, 'w-' + w.id, `<div class="copy"><h3>${esc(w.name)}</h3><p>${esc(w.text)}</p><p class="kind">${esc(w.kind)}</p>
  <div class="row"><a class="btn" href="${WORK_URLS[w.id as WorkId]}" target="_blank" rel="noopener">${esc(w.open)}</a>
  <div class="shots" role="group" aria-label="${esc(c.screenLabel(w.name))}"><button type="button" data-shot="-1" data-work="${w.id}" aria-label="${esc(c.prevShot)}">${chev('left')}</button><button type="button" data-shot="1" data-work="${w.id}" aria-label="${esc(c.nextShot)}">${chev('right')}</button></div></div></div>${still(c, 'w-' + w.id)}`)
}
function chev(dir: 'left' | 'right') {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`
}

export function renderHead(c: Content) {
  const url = SITE + c.path, org = { '@id': SITE + '/#organization' }
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfessionalService', ...org, name: 'BLOK. WebDev Studio', alternateName: 'BLOK.', url: SITE + '/',
        logo: SITE + '/icon-512.png', image: SITE + '/og-image.png', description: c.description,
        email: LINKS.email, telephone: PHONE,
        address: { '@type': 'PostalAddress', addressLocality: 'Istanbul', addressCountry: 'TR' },
        areaServed: 'Worldwide', priceRange: `From ${money(PRICES.tiers.page)}`, sameAs: [LINKS.instagram, LINKS.fiverr],
        contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: LINKS.email, telephone: PHONE, availableLanguage: ['en', 'tr'] },
        hasOfferCatalog: {
          '@type': 'OfferCatalog', name: c.nav.services,
          itemListElement: [
            ...c.services.map((s) => ({
              '@type': 'Offer', url: `${url}#s-${s.tier}`, priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'USD', minPrice: PRICES.tiers[s.tier as Tier] },
              itemOffered: { '@type': 'Service', name: s.name, description: s.text, provider: org },
            })),
            ...c.care.plans.map((p) => ({
              '@type': 'Offer', url: `${url}#care`, priceSpecification: { '@type': 'UnitPriceSpecification', priceCurrency: 'USD', price: PRICES.care[p.id as keyof typeof PRICES.care], unitCode: 'MON' },
              itemOffered: { '@type': 'Service', name: p.name, description: p.text, provider: org },
            })),
          ],
        },
      },
      { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'BLOK. WebDev Studio', alternateName: 'BLOK.', publisher: org, inLanguage: ['en', 'tr'] },
      { '@type': 'WebPage', '@id': url + '#page', url, name: c.title, description: c.description, inLanguage: c.lang, isPartOf: { '@id': SITE + '/#website' }, about: org, primaryImageOfPage: SITE + '/og-image.png', dateModified: UPDATED },
      { '@type': 'FAQPage', '@id': url + '#faq', url: url + '#faq', inLanguage: c.lang, isPartOf: { '@id': url + '#page' }, mainEntity: c.faq.items.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
    ],
  }
  const card = (['title', 'description'] as const).map((k) => `<meta property="og:${k}" content="${esc(c[k])}"><meta name="twitter:${k}" content="${esc(c[k])}">`).join('\n')
  return `<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.description)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}/"><link rel="alternate" hreflang="tr" href="${SITE}/tr/"><link rel="alternate" hreflang="x-default" href="${SITE}/">
${card}
<meta property="og:type" content="website"><meta property="og:site_name" content="BLOK."><meta property="og:url" content="${url}">
<meta property="og:locale" content="${c.lang === 'tr' ? 'tr_TR' : 'en_US'}"><meta property="og:locale:alternate" content="${c.lang === 'tr' ? 'en_US' : 'tr_TR'}">
<meta property="og:image" content="${SITE}/og-image.png"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(c.ogAlt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${SITE}/og-image.png"><meta name="twitter:image:alt" content="${esc(c.ogAlt)}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<link rel="preload" href="/node_modules/@fontsource-variable/gabarito/files/gabarito-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<script>(function (r) { r.classList.remove('no-world', 'no-js'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) r.classList.add('loading', 'covered'); addEventListener('error', function (e) { if (e.target.type !== 'module' || !r.classList.contains('loading')) return; r.classList.remove('loading', 'covered'); r.classList.add('no-world', 'no-js'); document.querySelectorAll('.still[data-src]').forEach(function (i) { i.src = i.dataset.src }) }, true) })(document.documentElement)</script>
<script defer src="/visits.js"></script>`
}
