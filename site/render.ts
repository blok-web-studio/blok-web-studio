/* Builds the page body and head from the content files. Runs at build time and in the dev server. */
import { BUDGETS, LINKS, PARTS, PRICES, PROJECT_TYPES, SITE, UPDATED, WORK_URLS, START_PARTS, money, tierFor, type Tier, type WorkId } from './config'
import { en, type Content } from './content/en'
import { tr } from './content/tr'
import { blocks, esc, footer, header, wordmark } from './frame'
import { PAGES } from './pages'

export const CONTENT: Record<string, Content> = { en, tr }
const PHONE = '+905067814686'

/** The pictures the blocks can carry. Two for each project: the front and the back of its blocks. */
export const PICTURES = ['/shots/glyphix-0.webp', '/shots/glyphix-1.webp', '/shots/dewen-0.webp', '/shots/dewen-1.webp', '/shots/wrenfield-0.webp', '/shots/wrenfield-1.webp']

const local = (c: Content, n: number) => (c.local(n) ? ` <small class="local">${esc(c.local(n))}</small>` : '')
const price = (c: Content, tier: Tier) => `<p class="price" data-price="${tier}">${esc(c.from(PRICES.tiers[tier]))}${local(c, PRICES.tiers[tier])}</p>`

function project(c: Content, id: WorkId, form = '') {
  const w = c.work.find((x) => x.id === id)!, shot = `/shots/${id}-0.webp`
  const body = `<div class="work-words"><h3 data-rise>${esc(w.name)}</h3><p>${esc(w.text)}</p><p class="kind">${esc(w.kind)}</p>
    <div class="row"><a class="pill solid" href="${WORK_URLS[id]}" target="_blank" rel="noopener">${esc(w.open)}</a>${c.lang === 'en' ? `<a class="pill" href="/work/${id}/">${esc(c.caseStudy(w.name))}</a>` : ''}</div></div>`
  const pic = form ? blocks(c, form, shot, 'work-pic', c.screenLabel(w.name)) : `<div class="work-pic" data-kid><img class="still" data-src="${shot}" alt="${esc(c.screenLabel(w.name))}" width="1024" height="640"><noscript><img class="still" src="${shot}" alt="${esc(c.screenLabel(w.name))}" width="1024" height="640"></noscript></div>`
  return `<article class="work ${form ? 'work-wide' : ''}" data-project="${id}"><a class="work-open" href="${WORK_URLS[id]}" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">${pic}</a>${body}</article>`
}
/** One line of the last question, read as a sentence: words, then the gap to fill. */
function line(name: string, label: string, attrs: string, hint = '') {
  return `<div class="line"><label for="f-${name}">${esc(label)}</label><input id="f-${name}" name="${name}" ${attrs} aria-describedby="e-${name}"${hint ? ` placeholder="${esc(hint)}"` : ''}><p class="err" id="e-${name}"></p></div>`
}

export function renderBody(c: Content) {
  const b = c.brief, tier = tierFor(START_PARTS)
  const pinned = (id: string, title: string, form: string, still: string, items: string, dark = false) => `<section class="pin${dark ? ' night' : ''}" id="${id}" data-pin${dark ? ' data-dark' : ''}><div class="pin-in"><div class="pin-words"><h2 data-rise>${esc(title)}</h2><ol class="steps">${items}</ol></div>${blocks(c, form, still, 'pin-blocks').replace('data-form', `${dark ? 'data-dark ' : ''}data-form`)}</div></section>`
  return `
<a class="skip" href="#main">${esc(c.skip)}</a>
<p class="offer-bar" hidden></p>
${header(c, '')}
<div class="world" id="world" aria-hidden="true"></div>
<div class="loader" id="loader" role="progressbar" aria-label="${esc(c.loading)}" aria-valuemin="0" aria-valuemax="100"><div class="loader-blocks">${'<i></i>'.repeat(100)}</div><p class="loader-count" aria-hidden="true">0</p></div>
<main id="main">
<section class="hero" id="hero">
  <div class="hero-words"><h1 data-rise>${esc(c.hero.title)}</h1><div class="hero-side"><p>${esc(c.hero.text)}</p>
  <div class="row"><a class="pill solid big" href="#brief">${esc(c.hero.primary)}</a><a class="pill big" href="#work">${esc(c.hero.secondary)}</a></div></div></div>
  ${blocks(c, 'wall', 'hero', 'hero-blocks')}<p class="no-webgl" hidden>${esc(c.noWebgl)}</p>
</section>
<section class="say" id="say">${blocks(c, 'stream', 'stream', 'say-stream', '')}
  <h2 data-rise>${esc(c.say.title)}</h2><p>${esc(c.say.text)}</p></section>
<section class="works" id="work">
  <div class="works-head"><h2 data-rise>${esc(c.sections.clients.title)}</h2><p>${esc(c.sections.clients.text)}</p></div>
  ${project(c, 'glyphix', 'screen:0')}
  <div class="works-head"><h2 data-rise>${esc(c.sections.demos.title)}</h2><p>${esc(c.sections.demos.text)}</p></div>
  <div class="works-pair" data-form="pair:2">${project(c, 'dewen')}${project(c, 'wrenfield')}</div>
</section>
${pinned('services', c.nav.services, 'service:0 service:1 service:2 service:3', 'services', c.services.map((s, i) => `<li data-step="${i}" id="s-${s.tier}"><h3>${esc(s.name)}</h3><div><div><p>${esc(s.text)}</p>${price(c, s.tier as Tier)}<p class="small" data-note="small" hidden></p></div></div></li>`).join(''))}
${pinned('craft', c.craft.title, 'craft:0 craft:1 craft:2 craft:3', 'craft', c.craft.steps.map((s, i) => `<li data-step="${i}"><h3>${esc(s.name)}</h3><div><div><p>${esc(s.text)}</p></div></div></li>`).join(''), true)}
<section class="process" id="process"><h2 data-rise>${esc(c.process.title)}</h2>
  ${blocks(c, 'stairs', 'process', 'process-blocks')}
  <ol class="four">${c.process.steps.map((s) => `<li><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol></section>
<section class="build" id="build"><div class="build-words"><h2 data-rise>${esc(c.build.title)}</h2><p>${esc(c.build.textFlat)}</p>
  <div class="parts" role="group" aria-label="${esc(c.build.title)}">${PARTS.map((p) => `<button type="button" class="chip" data-part="${p}" aria-pressed="${START_PARTS.includes(p)}">${esc(c.build.parts[p])}</button>`).join('')}</div>
  <ol class="order" aria-label="${esc(c.build.order)}"></ol>
  <div class="quote"><p class="quote-name">${esc(c.build.tierNames[tier])}</p><p class="quote-price">${esc(c.from(PRICES.tiers[tier]))}${local(c, PRICES.tiers[tier])}</p><p class="quote-why">${esc(c.build.why[tier])}</p></div>
  <div class="row"><a class="pill solid big" href="#brief" id="use-layout">${esc(c.build.use)}</a><button class="pill big" type="button" id="shuffle">${esc(c.build.shuffle)}</button></div><p class="sr" role="status" id="build-status"></p></div>
  ${blocks(c, 'build', 'build', 'build-blocks')}</section>
<section class="care" id="care"><div class="care-words"><h2 data-rise>${esc(c.care.title)}</h2><p>${esc(c.care.text)}</p></div>
  ${blocks(c, 'stacks', 'care', 'care-blocks')}
  <dl class="plans">${c.care.plans.map((p) => `<div><dt>${esc(p.name)}<span>${esc(p.text)}</span></dt><dd>${money(PRICES.care[p.id as keyof typeof PRICES.care])} <span>${esc(c.care.month)}</span>${local(c, PRICES.care[p.id as keyof typeof PRICES.care])}</dd></div>`).join('')}</dl>
  <div class="care-notes"><p class="small" data-note="referral" hidden></p><p class="small">${esc(c.care.hourly)}</p></div></section>
<section class="faq" id="faq" aria-labelledby="faq-title"><h2 id="faq-title" data-rise>${esc(c.faq.title)}</h2>
  <div class="faq-list">${c.faq.items.map((f) => `<details><summary><h3>${esc(f.q)}</h3></summary><div class="answer"><p>${esc(f.a)}</p></div></details>`).join('')}</div>
  <div class="faq-rest" data-form="rest"></div></section>
<section class="brief night" id="brief" data-dark>
  ${blocks(c, 'word', 'brief', 'brief-word', 'BLOK.').replace('data-form', 'data-dark data-form')}
  <div class="copy"><h2 data-rise>${esc(b.title)}</h2><p class="brief-lead">${esc(b.text)}</p>
  <form id="brief-form" novalidate method="post" action="/api/brief">
    <p class="unsent-note" role="status"></p>
    <fieldset class="q" data-q="projectType" aria-describedby="e-projectType"><legend>${esc(b.type)}</legend>
      <div class="tiles picks">${PROJECT_TYPES.map((v) => `<label class="pick"><input type="radio" name="projectType" value="${v}" required><span>${esc(b.types[v])}</span></label>`).join('')}</div>
      <p class="err" id="e-projectType"></p></fieldset>
    <fieldset class="q" data-q="budget" aria-describedby="e-budget"><legend>${esc(b.budget)}</legend>
      <div class="picks">${BUDGETS.map((v) => `<label class="pick"><input type="radio" name="budget" value="${v}" required><span>${esc(b.budgets[v])}${b.budgetsLocal[v] ? `<small class="local">${esc(b.budgetsLocal[v])}</small>` : ''}</span></label>`).join('')}</div>
      <p class="err" id="e-budget"></p></fieldset>
    <div class="q" data-q="message"><label class="ask" for="f-message">${esc(b.message)}</label>
      <textarea id="f-message" name="message" rows="6" maxlength="2000" required aria-describedby="e-message"></textarea><p class="err" id="e-message"></p></div>
    <fieldset class="q" data-q="who"><legend>${esc(b.who)}</legend>
      ${line('name', b.name, 'autocomplete="name" maxlength="100" required')}
      ${line('company', b.company, 'autocomplete="organization" maxlength="120"', b.optional)}
      ${line('email', b.email, 'type="email" inputmode="email" autocomplete="email" maxlength="254" required')}
      ${line('social', b.social, 'autocapitalize="none" autocomplete="url" spellcheck="false" maxlength="200"', b.optional)}
      <button class="have-code" type="button">${esc(b.haveCode)}</button>
      ${line('code', b.code, 'autocapitalize="characters" autocomplete="off" spellcheck="false" maxlength="24"').replace('class="line"', 'class="line code-line" hidden')}</fieldset>
    <div class="trap" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" tabindex="-1" autocomplete="off"></div>
    <div class="send"><button class="pill big q-back" type="button" hidden>${esc(b.back)}</button><button class="pill solid big q-go" type="submit">${esc(b.send)}</button>
      <div class="marks" hidden>${[b.type, b.budget, b.message, b.who].map((q, i) => `<button type="button" data-go="${i}" aria-label="${esc(b.question(i + 1, q))}">${wordmark('mark', 'BLOK'[i])}</button>`).join('')}</div></div>
    <p class="form-note" role="alert"></p>
  </form>
  <div class="done" hidden tabindex="-1"><h3>${esc(b.doneTitle)}</h3><p></p><p class="undo-text" hidden></p>
    <div class="row"><button type="button" class="pill solid big undo" hidden>${esc(b.unsend)}</button><button type="button" class="pill big again">${esc(b.again)}</button></div><p class="form-note" role="alert"></p></div>
</div></section>
</main>
${footer(c, c.lang === 'en' ? PAGES.filter((p) => !p.parent || p.path === '/3d-website-cost/') : [])}
<script type="application/json" id="pictures">${JSON.stringify(PICTURES)}</script>`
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
<link rel="preload" href="/node_modules/@fontsource-variable/host-grotesk/files/host-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<script>(function (r) { r.classList.remove('no-world', 'no-js'); try { if (sessionStorage.getItem('blok-passage') === '1') r.classList.add('arriving') } catch (e) {} if (!matchMedia('(prefers-reduced-motion: reduce)').matches) r.classList.add('loading', 'covered'); addEventListener('error', function (e) { if (e.target.type !== 'module' || !r.classList.contains('loading')) return; r.classList.remove('loading', 'covered', 'arriving'); r.classList.add('no-world', 'no-js'); document.querySelectorAll('.still[data-src]').forEach(function (i) { i.src = i.dataset.src }) }, true) })(document.documentElement)</script>
<script defer src="/visits.js"></script>`
}
