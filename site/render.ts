/* Builds the page body and head from the content files. Runs at build time and in the dev server. */
import { GLYPHS } from '../src/world/glyphs'
import { BUDGETS, LINKS, PARTS, PRICES, PROJECT_TYPES, SITE, WORK_URLS, START_PARTS, money, tierFor, type Tier, type WorkId } from './config'
import { en, type Content } from './content/en'
import { tr } from './content/tr'

export const CONTENT: Record<string, Content> = { en, tr }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The wordmark as flat vector shapes. Viewbox units match the 3D letters. */
export function wordmark(cls: string, rows = ['BLOK.'], grounded = false) {
  const line = 1 + 0.22 / 3 // row height of the stacked letters in the 3D world
  const paths: string[] = []
  let w = 0
  rows.forEach((row, r) => {
    let x = 0
    for (const ch of row) {
      const g = GLYPHS[ch]
      paths.push(`<path d="${g.d.map(([c, ...n]) => c + n.map((v, i) => (i % 2 ? 1.0343 - v + (grounded ? g.b[1] : 0) + r * line : v + x).toFixed(4)).join(' ')).join('')}"/>`)
      x += g.w
    }
    w = Math.max(w, x)
  })
  return `<svg class="${cls}" viewBox="0 0 ${w.toFixed(4)} ${(1.0657 + (rows.length - 1) * line).toFixed(4)}" aria-hidden="true" focusable="false">${paths.join('')}</svg>`
}

function stop(id: string, world: string, body: string, cls = '') {
  return `<section class="stop ${cls}" id="${id}" data-stop="${world}"><div class="stop-in">${body}</div></section>`
}
const still = (name: string) => `<img class="still" data-src="/stills/${name}.webp" alt="" width="1280" height="800">`

export function renderBody(c: Content) {
  const nav = (['services', 'work', 'process', 'build'] as const).map((k) => `<a href="#${k}">${esc(c.nav[k])}</a>`).join('')
  const b = c.brief
  const tier = tierFor(START_PARTS)

  return `
<a class="skip" href="#main">${esc(c.skip)}</a>
<header class="top">
  <a class="logo" href="#hero" aria-label="BLOK.">${wordmark('logo-svg')}</a>
  <nav class="nav" id="nav" aria-label="${esc(c.menu)}">${nav}<a class="nav-brief" href="#brief">${esc(c.nav.brief)}</a><a class="lang" href="${c.otherLang.href}" hreflang="${c.otherLang.lang}" lang="${c.otherLang.lang}" aria-label="${c.otherLang.label}"><span class="lang-long">${c.otherLang.label}</span><span class="lang-short">${c.otherLang.short}</span></a></nav>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav" data-open="${esc(c.menu)}" data-close="${esc(c.close)}">${esc(c.menu)}</button>
</header>
<div class="world" id="world" aria-hidden="true"></div>
<div class="flat" id="flat">${wordmark('flat-line', ['BLOK.'], true)}${wordmark('flat-stack', ['BL', 'OK.'], true)}</div>
<main id="main">
${stop('hero', 'hero', `<div class="copy"><h1>${esc(c.hero.title)}</h1><p>${esc(c.hero.text)}</p>
  <div class="row"><a class="btn" href="#brief">${esc(c.hero.primary)}</a><a class="btn quiet" href="#work">${esc(c.hero.secondary)}</a></div></div>`, 'hero')}
<div id="services">
${c.services.map((s) => stop('s-' + s.tier, 's-' + s.tier, `<div class="copy"><h2>${esc(s.name)}</h2><p>${esc(s.text)}</p><p class="price">${esc(c.from(PRICES.tiers[s.tier as Tier]))}</p></div>${still('s-' + s.tier)}`)).join('\n')}
</div>
<div id="work">
${sign(c, 'demos')}
${c.work.slice(0, 2).map((w) => project(c, w)).join('\n')}
${sign(c, 'clients')}
${c.work.slice(2).map((w) => project(c, w)).join('\n')}
</div>
${stop('process', 'process', `<div class="copy"><h2>${esc(c.process.title)}</h2><ol class="steps">${c.process.steps.map((s, i) => `<li data-step="${i}"><h3>${esc(s.name)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol></div>${still('process')}`, 'process')}
${stop('build', 'build', `<div class="copy"><h2>${esc(c.build.title)}</h2><p><span class="how-mouse">${esc(c.build.text)}</span><span class="how-touch">${esc(c.build.textTouch)}</span><span class="how-flat">${esc(c.build.textFlat)}</span></p>
  <div class="parts" role="group" aria-label="${esc(c.build.title)}">${PARTS.map((p) => `<button type="button" class="part" data-part="${p}" aria-pressed="${START_PARTS.includes(p)}">${esc(c.build.parts[p])}</button>`).join('')}</div>
  <ol class="order" aria-label="${esc(c.build.order)}"></ol>
  <div class="quote"><p class="quote-name">${esc(c.build.tierNames[tier])}</p><p class="quote-price">${esc(c.from(PRICES.tiers[tier]))}</p><p class="quote-why">${esc(c.build.why[tier])}</p></div>
  <a class="btn" href="#brief" id="use-layout">${esc(c.build.use)}</a><p class="sr" role="status" id="build-status"></p></div>${still('build')}`, 'build')}
${stop('care', 'care', `<div class="copy"><h2>${esc(c.care.title)}</h2><p>${esc(c.care.text)}</p>
  <dl class="care">${c.care.plans.map((p) => `<div><dt>${esc(p.name)}<span>${esc(p.text)}</span></dt><dd>${money(PRICES.care[p.id as keyof typeof PRICES.care])} <span>${esc(c.care.month)}</span></dd></div>`).join('')}</dl>
  <p class="small">${esc(c.care.hourly)}</p></div>${still('care')}`, 'care-stop')}
${stop('brief', 'brief', `<div class="copy"><h2>${esc(b.title)}</h2><p>${esc(b.text)}</p>
  <form id="brief-form" novalidate method="post" action="/api/brief">
    <fieldset class="q" data-q="projectType" aria-describedby="e-projectType"><legend>${esc(b.type)}</legend>
      <div class="tiles">${PROJECT_TYPES.map((v) => `<label class="tile"><input type="radio" name="projectType" value="${v}" required><span><img src="/tiles/${v}.webp" alt="" width="340" height="240" loading="lazy" decoding="async"><b>${esc(b.types[v])}</b></span></label>`).join('')}</div>
      <p class="err" id="e-projectType"></p></fieldset>
    <fieldset class="q" data-q="budget" aria-describedby="e-budget"><legend>${esc(b.budget)}</legend>
      <div class="run">${BUDGETS.map((v) => `<label class="stopper${v === 'not-sure' ? ' unsure' : ''}"><input type="radio" name="budget" value="${v}" required><span>${esc(b.budgets[v])}</span></label>`).join('')}<i class="bead" aria-hidden="true"></i></div>
      <p class="err" id="e-budget"></p></fieldset>
    <div class="q" data-q="message"><label class="ask" for="f-message">${esc(b.message)}</label>
      <textarea id="f-message" name="message" rows="7" maxlength="2000" required aria-describedby="e-message"></textarea><p class="err" id="e-message"></p></div>
    <fieldset class="q" data-q="who"><legend>${esc(b.who)}</legend>
      ${line('name', b.name, 'autocomplete="name" maxlength="100" required')}
      ${line('company', b.company, 'autocomplete="organization" maxlength="120"', b.optional)}
      ${line('email', b.email, 'type="email" inputmode="email" autocomplete="email" maxlength="254" required')}</fieldset>
    <div class="trap" aria-hidden="true"><label for="f-website">Website</label><input id="f-website" name="website" tabindex="-1" autocomplete="off"></div>
    <div class="send"><button class="btn quiet q-back" type="button" hidden>${esc(b.back)}</button><button class="btn q-go" type="submit">${esc(b.send)}</button>
      <div class="marks" hidden>${[b.type, b.budget, b.message, b.who].map((q, i) => `<button type="button" data-go="${i}" aria-label="${esc(b.question(i + 1, q))}">${wordmark('mark', ['BLOK'[i]])}</button>`).join('')}</div></div>
    <p class="form-note" role="alert"></p>
  </form>
  <div class="done" hidden tabindex="-1"><h3>${esc(b.doneTitle)}</h3><p></p><button type="button" class="btn quiet">${esc(b.again)}</button></div>
  <div class="direct"><h3>${esc(b.direct)}</h3><ul><li><a href="mailto:${LINKS.email}">${LINKS.email}</a></li><li><a href="${LINKS.whatsapp}" target="_blank" rel="noopener">WhatsApp ${LINKS.whatsappLabel}</a></li><li><a href="${LINKS.instagram}" target="_blank" rel="noopener">Instagram</a></li><li><a href="${LINKS.fiverr}" target="_blank" rel="noopener">Fiverr</a></li></ul></div>
</div>`, 'brief')}
</main>
<footer class="foot"><p>${esc(c.footer.place)}</p><a href="/privacy.html">${esc(c.footer.privacy)}</a></footer>`
}

/** One line of the last question, read as a sentence: words, then the gap to fill. */
function line(name: string, label: string, attrs: string, hint = '') {
  return `<div class="line"><label for="f-${name}">${esc(label)}</label><input id="f-${name}" name="${name}" ${attrs} aria-describedby="e-${name}"${hint ? ` placeholder="${esc(hint)}"` : ''}><p class="err" id="e-${name}"></p></div>`
}
/** Opens a part of the work: which sites are demos, and which one is a client's. */
function sign(c: Content, id: 'demos' | 'clients') {
  return stop(id, id, `<div class="copy"><h2>${esc(c.sections[id].title)}</h2><p>${esc(c.sections[id].text)}</p></div>${still(id)}`, 'sign')
}
function project(c: Content, w: Content['work'][number]) {
  return stop('w-' + w.id, 'w-' + w.id, `<div class="copy"><h3>${esc(w.name)}</h3><p>${esc(w.text)}</p><p class="kind">${esc(w.kind)}</p>
  <div class="row"><a class="btn" href="${WORK_URLS[w.id as WorkId]}" target="_blank" rel="noopener">${esc(w.open)}</a>
  <div class="shots" role="group" aria-label="${esc(c.screenLabel(w.name))}"><button type="button" data-shot="-1" data-work="${w.id}" aria-label="${esc(c.prevShot)}">${chev('left')}</button><button type="button" data-shot="1" data-work="${w.id}" aria-label="${esc(c.nextShot)}">${chev('right')}</button></div></div></div>${still('w-' + w.id)}`)
}
function chev(dir: 'left' | 'right') {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${dir === 'left' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`
}

export function renderHead(c: Content) {
  const url = SITE + c.path
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'ProfessionalService', '@id': SITE + '/#organization', name: 'BLOK. WebDev Studio', url: SITE + '/',
        logo: SITE + '/icon-512.png', image: SITE + '/og-image.png', description: c.description,
        email: LINKS.email, telephone: '+90-506-781-4686',
        address: { '@type': 'PostalAddress', addressLocality: 'Istanbul', addressCountry: 'TR' },
        areaServed: 'Worldwide', priceRange: `From ${money(PRICES.tiers.page)}`, sameAs: [LINKS.instagram, LINKS.fiverr],
        contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: LINKS.email, telephone: '+90-506-781-4686', availableLanguage: ['English', 'Turkish'] },
      },
      { '@type': 'WebSite', '@id': SITE + '/#website', url: SITE + '/', name: 'BLOK. WebDev Studio', publisher: { '@id': SITE + '/#organization' }, inLanguage: ['en', 'tr'] },
    ],
  }
  return `<title>${esc(c.title)}</title>
<meta name="description" content="${esc(c.description)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}/"><link rel="alternate" hreflang="tr" href="${SITE}/tr/"><link rel="alternate" hreflang="x-default" href="${SITE}/">
<meta property="og:type" content="website"><meta property="og:site_name" content="BLOK."><meta property="og:title" content="${esc(c.title)}">
<meta property="og:description" content="${esc(c.description)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/og-image.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="${c.lang === 'tr' ? 'tr_TR' : 'en_US'}">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
<script defer src="/visits.js"></script>`
}
