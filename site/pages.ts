/*
 * The pages people can land on from a search: services, prices, a cost guide and the work.
 * Ordinary HTML with the blocks behind it. Prices come from config.ts, so they cannot disagree with the home page.
 * Only facts that can be checked go in here. A demo is always called a demo.
 */
import { LINKS, PRICES, SITE, UPDATED, WORK_URLS, money, type WorkId } from './config'
import { en } from './content/en'
import { blocks, esc, footer, header } from './frame'

const T = PRICES.tiers
const out = (href: string, label: string) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`

interface Page {
  /** Path with both slashes. */
  path: string
  /** Short name, for the footer, the breadcrumb and llms.txt. */
  name: string
  title: string
  description: string
  h1: string
  /** Under the heading. HTML. */
  lead: string
  /** The first button. The second is always the brief, unless this is the brief. */
  action?: [string, string]
  /** The picture for browsers without the 3D, which is also the one search engines are told about. */
  scene: { still: string; dark?: boolean }
  /** What the blocks stand as beside the heading. */
  form?: string
  /** HTML, starting with a paragraph or an h2. */
  body: string
  /** What the page is about, for the structured data. */
  about: object
  parent?: string
}

const shot = (id: WorkId, n: number, alt: string) => `<img src="/shots/${id}-${n}.webp" alt="${esc(alt)}" width="1280" height="800">`
const faq = (items: [string, string][]) => items.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')
const table = (label: string, head: string[], rows: string[][]) =>
  `<div class="scroll" role="region" aria-label="${esc(label)}" tabindex="0"><table><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
const service = (name: string, description: string, from: number) => ({
  '@type': 'Service', name, description, serviceType: name, provider: { '@id': SITE + '/#organization' }, areaServed: 'Worldwide',
  offers: { '@type': 'Offer', priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'USD', minPrice: from } },
})
const made = (name: string, url: string, about: string) => ({ '@type': 'WebSite', name, url, about, creator: { '@id': SITE + '/#organization' } })

export const PAGES: Page[] = [
  {
    path: '/interactive-3d-websites/',
    name: 'Interactive 3D websites',
    title: 'Interactive 3D website design and development | BLOK.',
    description: `BLOK. designs and builds websites with 3D products and scenes your visitors can turn, open and scroll through. From ${money(T.interactive)}, with a free working demo first.`,
    h1: 'Interactive 3D websites',
    lead: 'We design and build sites where people can turn a product, open it, or walk through a room. You see a working demo before you pay anything.',
    action: ['See the work', '/work/'],
    scene: { still: 's-interactive' }, form: 'service:2',
    about: service('Interactive 3D website design', 'Design and development of websites with interactive 3D scenes, including the 3D models.', T.interactive),
    body: `
<h2>When 3D is worth paying for</h2>
<p>3D earns its cost when a photo leaves out something the buyer needs to know. Furniture is one case, because size, material and how pieces fit together decide the sale. Packaging, devices and anything with moving parts are others. So is a product that has to be remembered after one visit.</p>
<p>If good photos already answer the buyer's questions, spend the money on photos. We will tell you that when we read your brief.</p>
<h2>What we can build</h2>
<ul>
<li><strong>A product people can turn.</strong> In ${out(WORK_URLS.dewen, 'DEWEN')}, our demo skincare store, you drag a bottle to turn it and click to open it.</li>
<li><strong>A scene that moves as you scroll.</strong> In ${out(WORK_URLS.wrenfield, 'Wrenfield')}, our demo furniture company, scrolling takes you through a furnished home.</li>
<li><strong>A configurator.</strong> Wrenfield also lets you choose a room size, place furniture, change the materials and watch the sample price update.</li>
<li><strong>A whole page in 3D.</strong> <a href="/">Our own home page</a> is one scene from top to bottom.</li>
</ul>
<figure>${shot('wrenfield', 0, 'The opening of the Wrenfield demo: a furnished living room in 3D beside the words Rooms we would like to live in')}<figcaption>Wrenfield is a demo concept. The company is made up, the site works.</figcaption></figure>
<h2>Keeping it fast</h2>
<p>We model in Blender and compress the files. The 3D code of our own home page is under 200 KB, and the page can be read while it loads.</p>
<p>The words, prices and links are ordinary HTML, so search engines and screen readers get them without drawing the scene. A browser that cannot show 3D, or a visitor who asked for less motion, gets still pictures instead.</p>
<h2>What it costs</h2>
<p>An interactive 3D site starts at ${money(T.interactive)}. A shop or a configurator that takes orders starts at ${money(T.custom)}, because it needs accounts, payments or stock behind it. The number of models and how much each one does move the price most. <a href="/3d-website-cost/">What a 3D website costs</a> compares this with what other studios publish.</p>
<h2>Common questions</h2>
${faq([
  ['Do I need to have 3D models already?', 'No. We can model your product from photos, drawings and measurements. If you have CAD files, send them, because they save time.'],
  ['Can you add 3D to the site I have?', 'Often, yes. It depends on what the site runs on and whether we can add our own code to it. Put the address in your brief and we will check.'],
  ['Does 3D hurt search rankings?', 'Not by itself. It does if the text exists only inside the 3D scene, or if the page becomes slow. We keep the text in the page and load the scene separately.'],
  ['What do you build it with?', 'Three.js, which runs in the browser. Your visitors install nothing.'],
])}`,
  },
  {
    path: '/3d-website-cost/',
    name: 'What a 3D website costs',
    title: '3D website cost in 2026: published prices compared | BLOK.',
    description: `3D websites are published at anything from ${money(T.interactive)} to $50,000 and more. Published prices, what moves them, and how to spend less.`,
    h1: 'What a 3D website costs',
    lead: `Published prices run from ${money(T.interactive)}, which is where ours start, to $50,000 and more. The number of 3D models and what visitors can do with them explain most of the gap.`,
    action: ['See our prices', '/pricing/'],
    scene: { still: 's-custom' }, form: 'stairs',
    parent: '/interactive-3d-websites/',
    about: { '@type': 'Thing', name: '3D website cost' },
    body: `
<h2>Prices studios publish</h2>
<p>Few studios print their prices. We read these on their own pages on 26 December 2026. The studios sell different things, so compare what is included before you compare the numbers.</p>
${table('Published 3D website prices', ['Who', 'What', 'Published price'], [
  ['BLOK. (us)', 'Site with an interactive 3D scene', `From ${money(T.interactive)}`],
  [out('https://causeandeffectsp.pages.dev/blog/3d-website-design-cost/', 'Cause &amp; Effect'), 'Adding basic 3D to an existing site', '$5,000 to $25,000'],
  [out('https://dribbble.com/riotters/services', 'Riotters'), 'Three.js or WebGL website, 8 weeks', 'From $15,000'],
  [out('https://www.utsubo.com/blog/premium-website-cost-budget-guide', 'Utsubo'), 'Site with a focused 3D opening scene', '$20,000 to $50,000'],
  [out('https://www.utsubo.com/blog/premium-website-cost-budget-guide', 'Utsubo'), 'Full 3D world', '$100,000 to $200,000'],
])}
<p>Our starting price covers one interactive scene, modelled and built for you, on a site of your own design. More models, more interaction or a shop behind it raise the price. Tell us what you need and we will quote it.</p>
<h2>What moves the price</h2>
<ul>
<li><strong>How many models.</strong> One bottle is a small job. Twenty chairs in six fabrics is a production line.</li>
<li><strong>What each model does.</strong> Turning is cheap. Opening, changing material and snapping to other pieces each have to be designed, built and tested.</li>
<li><strong>What you already have.</strong> CAD files or clean 3D models remove part of the work. Photos alone mean modelling from scratch.</li>
<li><strong>What sits behind it.</strong> A configurator that shows a price is one thing. One that takes the order, checks stock and charges a card is a web app.</li>
<li><strong>Phones.</strong> A scene that runs on a laptop still needs a lighter version for a three-year-old phone.</li>
</ul>
<h2>How to spend less</h2>
<ul>
<li>Put 3D on one page, for the product that sells most. Keep the other pages ordinary.</li>
<li>Reuse one model with several materials instead of modelling every version.</li>
<li>Start with turning and zooming. Add a configurator once you see people use it.</li>
<li>Send measurements, drawings and photos from every side with the brief.</li>
</ul>
<h2>Costs after launch</h2>
<p>Ask any studio what hosting, updates and small changes cost before you sign. With us the first year of hosting is free, then it is ${money(PRICES.care.hosting)} a month, and other work is ${money(PRICES.hourly.rate)} an hour. The <a href="/pricing/">price list</a> has the rest.</p>
<h2>Questions to ask before you choose a studio</h2>
<ul>
<li>Can I open something you built on my own phone, now?</li>
<li>What does a visitor see if 3D does not load?</li>
<li>How many megabytes will the page be?</li>
<li>Do I keep the 3D models when we finish?</li>
<li>What happens to the price if I add a second product?</li>
</ul>`,
  },
  {
    path: '/pricing/',
    name: 'Prices',
    title: 'Website prices: one-page, business, 3D and shops | BLOK.',
    description: `What a custom website from BLOK. costs, what is included, what changes the price, and what hosting costs afterwards. You see a free working demo before you decide.`,
    h1: 'Website prices',
    lead: 'These are starting prices, in US dollars. You get a working demo first, free, and decide after you have clicked through it.',
    scene: { still: 'care' }, form: 'stacks',
    about: { '@id': SITE + '/#organization' },
    body: `
<h2>What each site starts at</h2>
${table('Starting prices', ['Site', 'What you get', 'From'], en.services.map((s) => [s.name, esc(s.text), money(T[s.tier as keyof typeof T])]))}
<p>We also redesign sites. Send the address of yours in the brief and we will quote it. Interactive 3D has <a href="/interactive-3d-websites/">its own page</a>.</p>
<h2>What changes the price</h2>
<ul>
<li>More pages, or more kinds of page</li>
<li>Payments, bookings, accounts, or a link to a system you already use</li>
<li>3D models, and what visitors can do with them</li>
<li>A second language</li>
</ul>
<h2>Which one do you need?</h2>
<p>If people only need to find you, trust you and get in touch, take the one-page site. If you sell several services that people search for separately, take the business site, because each service needs its own page to be found. Take a shop when you want payment online, and 3D when a photo does not show what you sell.</p>
<h2>After the first year</h2>
<p>${esc(en.care.text)}</p>
${table('Hosting and care', ['Plan', 'What it covers', 'A month'], en.care.plans.map((p) => [p.name, esc(p.text), money(PRICES.care[p.id as keyof typeof PRICES.care])]))}
<p>${esc(en.care.hourly)}</p>
<h2>Common questions</h2>
${faq([
  ['Is the demo really free?', 'Yes. It takes 1 to 2 weeks, it works in your browser, and you owe nothing if you say no.'],
  ['I am in the US, the UK, Canada or Australia. Does that change anything?', 'The price is the same in every country. We are in Istanbul and work in writing, in English, so you are not tied to our hours. If you would rather meet in person, a local studio is the better choice.'],
  ['Do you do cheaper sites?', `No. Below ${money(T.page)}, a site builder such as Squarespace or Wix will serve you better than we can.`],
])}`,
  },
  {
    path: '/work/',
    name: 'Work',
    title: 'Work: websites and 3D demos you can open | BLOK.',
    description: 'Client work and two demo stores built by BLOK. Every site is online, so open them and try everything.',
    h1: 'Work you can open',
    lead: 'Glyphix is a client. DEWEN and Wrenfield are companies we made up to show what we can do. All three sites are online.',
    scene: { still: 's-business' },
    about: { '@id': SITE + '/#organization' },
    body: `<div class="index">${(['glyphix', 'wrenfield', 'dewen'] as WorkId[]).map((id) => {
      const w = en.work.find((x) => x.id === id)!
      return `<article class="next"><a class="work-open" href="/work/${id}/" tabindex="-1" aria-hidden="true">${shot(id, id === 'dewen' ? 2 : 0, `The ${w.name} site`)}</a><div class="next-words"><h2 data-rise>${w.name}</h2><p>${esc(w.text)}</p><p class="kind">${esc(w.kind)}</p><a class="pill solid big" href="/work/${id}/">${esc(en.caseStudy(w.name))}</a></div></article>`
    }).join('')}</div>`,
  },
  {
    path: '/work/glyphix/',
    name: 'Glyphix',
    title: 'Glyphix: a website for an Android app | BLOK.',
    description: 'BLOK. built glyphix.site, the website for a free, open source app that makes Nothing phones light up with your music.',
    h1: 'Glyphix',
    lead: 'A client project. Glyphix is a free, open source app that makes the lights on the back of Nothing phones follow your music. We designed and built its website.',
    action: ['Open glyphix.site', WORK_URLS.glyphix],
    scene: { still: 'w-glyphix', dark: true },
    parent: '/work/',
    about: made('Glyphix', WORK_URLS.glyphix, 'Android app that drives the Glyph lights on Nothing phones from music'),
    body: `
<h2>What the site has to explain</h2>
<p>The app does something you have to see: each group of lights follows its own range of sound. A visitor also has to learn quickly whether their phone is supported, because full light control needs a Nothing phone.</p>
<figure>${shot('glyphix', 0, 'The opening of glyphix.site: the words music in motion on a grid of dots, with a download button and a music player')}<figcaption>The background is a grid of dots, like the lights on the phone.</figcaption></figure>
<h2>How the site does it</h2>
<ul>
<li>It opens with what the app does and a download button.</li>
<li>One section shows which sounds drive which lights, from bass up to air.</li>
<li>A list separates phones with full light support from other Android phones, which can still use vibration and the flashlight.</li>
<li>The download details come from the project's GitHub releases, so the page shows the current version without anyone editing it.</li>
<li>Support, bug reports and common questions have their own page.</li>
</ul>
<figure>${shot('glyphix', 2, 'The Supported phones section of glyphix.site: four groups of Nothing phones with full light support, then any Android device')}<figcaption>Phones with full light support come first, then what every other Android phone can do.</figcaption></figure>
<figure>${shot('glyphix', 1, 'A section of glyphix.site with the words Each light, gets a range, and a list of sound ranges from bass to air')}<figcaption>Each range of sound has its own line, and the lines are named the way the app names them.</figcaption></figure>`,
  },
  {
    path: '/work/wrenfield/',
    name: 'Wrenfield',
    title: 'Wrenfield: a furniture website with a 3D room planner | BLOK.',
    description: 'A demo furniture site by BLOK. Walk through a 3D home by scrolling, then furnish your own room and watch the sample price change.',
    h1: 'Wrenfield',
    lead: 'A demo concept. Wrenfield is a furniture company we made up, to show how a real one could let people see pieces in a room before they buy.',
    action: ['Open Wrenfield', WORK_URLS.wrenfield],
    scene: { still: 'w-wrenfield' },
    parent: '/work/',
    about: made('Wrenfield', WORK_URLS.wrenfield, 'Demo website for a fictional furniture company, with a 3D room planner'),
    body: `
<h2>The problem it takes on</h2>
<p>Furniture photos show a piece in someone else's room. The buyer is left to guess whether it fits theirs, what it looks like in the other fabric, and what the whole set costs.</p>
<figure>${shot('wrenfield', 2, 'The Quarry Street house in Wrenfield: a dining room in 3D with a table for four, a sideboard and green walls')}<figcaption>One of the sample homes. Pieces can be tapped for details.</figcaption></figure>
<h2>What you can do on it</h2>
<ul>
<li>Scroll through a furnished home, room by room.</li>
<li>Step into three sample homes and look around.</li>
<li>Pick a room type and size, then the walls and the floor.</li>
<li>Drag furniture into place. It snaps, turns, and does not overlap.</li>
<li>Change the materials, and see a parts list and a sample price as you go.</li>
<li>Copy a link that opens the same room for someone else.</li>
</ul>
<figure>${shot('wrenfield', 3, 'The room planner in Wrenfield: a furnished living room in 3D, a panel of furniture to choose from and a sample total')}<figcaption>The room planner. The total changes with every piece.</figcaption></figure>
<h2>How it is made</h2>
<p>The rooms and furniture are modelled in Blender. The daylight is worked out in advance and stored in the room, so the visitor's phone does not have to calculate it. Where 3D cannot run, the page shows pictures of the same rooms.</p>
<h2>What a real furniture company would add</h2>
<p>Its own pieces with true measurements, stock and delivery, and a checkout or a request for a quote. That makes it a web app, which starts at ${money(T.custom)}. <a href="/3d-website-cost/">What a 3D website costs</a> explains what moves the price.</p>`,
  },
  {
    path: '/work/dewen/',
    name: 'DEWEN',
    title: 'DEWEN: a skincare website with 3D bottles | BLOK.',
    description: 'A demo skincare store by BLOK. Turn the bottles in 3D, filter 18 products by skin type and concern, and fill a working bag.',
    h1: 'DEWEN',
    lead: 'A demo concept. DEWEN is a skincare brand we made up, to show a store that is remembered and still easy to shop.',
    action: ['Open DEWEN', WORK_URLS.dewen],
    scene: { still: 'w-dewen', dark: true },
    parent: '/work/',
    about: made('DEWEN', WORK_URLS.dewen, 'Demo website for a fictional skincare store, with 3D products'),
    body: `
<h2>The problem it takes on</h2>
<p>Most skincare stores look alike, and the striking ones are often hard to shop. DEWEN opens with a scene you can play with, then turns that scene into the filters of the shop as you scroll.</p>
<figure>${shot('dewen', 2, 'The Nightroot serum in DEWEN: a purple bottle held by glass roots, with its ingredients, price and an Add to bag button')}<figcaption>The ingredients and their strengths sit beside the bottle.</figcaption></figure>
<h2>What you can do on it</h2>
<ul>
<li>Drag a bottle to turn it, and click to open the product.</li>
<li>Filter 18 products by step, concern, skin type, time of day and price.</li>
<li>Search by ingredient.</li>
<li>Read each product's active ingredients, texture, how to use it and what to pair it with.</li>
<li>Fill a bag that is still there when you come back, and go through a sample checkout.</li>
</ul>
<figure>${shot('dewen', 4, 'The shop in DEWEN: product cards with bottles and jars, beside a list of steps, concerns and skin types')}<figcaption>The shop, with its filters beside the products.</figcaption></figure>
<h2>How it is made</h2>
<p>Every bottle and jar comes from one adjustable model, so a new product does not need a new 3D file. The pictures in the shop grid are drawn from the same models. The scene pauses when nobody is looking at it, which saves battery.</p>
<h2>What a real skincare brand would add</h2>
<p>Its own packaging, claims checked against the rules of each country it sells in, and real payments and delivery. A shop starts at ${money(T.custom)}.</p>`,
  },
]

const byPath = (path: string) => PAGES.find((p) => p.path === path)

function head(p: Page) {
  const url = SITE + p.path, image = `${SITE}/stills/${p.scene.still}.webp`
  const trail = [{ name: 'BLOK.', path: '/' }, ...(p.parent ? [byPath(p.parent)!] : []), p]
  const guide = p.path === '/3d-website-cost/'
  const org = { '@id': SITE + '/#organization' }
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'ProfessionalService', ...org, name: 'BLOK. WebDev Studio', url: SITE + '/', email: LINKS.email, address: { '@type': 'PostalAddress', addressLocality: 'Istanbul', addressCountry: 'TR' } },
      {
        '@type': guide ? 'Article' : 'WebPage', '@id': url + '#page', url, name: p.title, description: p.description, inLanguage: 'en', image, dateModified: UPDATED, about: p.about,
        ...(guide ? { headline: p.h1, author: org, publisher: org, datePublished: UPDATED } : { isPartOf: { '@id': SITE + '/#website' } }),
      },
      { '@type': 'BreadcrumbList', itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: SITE + t.path })) },
    ],
  }
  return `<title>${esc(p.title)}</title>
  <meta name="description" content="${esc(p.description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${esc(p.title)}">
  <meta property="og:description" content="${esc(p.description)}">
  <meta property="og:type" content="${guide ? 'article' : 'website'}">
  <meta property="og:site_name" content="BLOK.">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE}/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(en.ogAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
}

/** The pictures of a page go onto blocks, and each h2 starts a part of its own with its pictures below the words. */
function compose(p: Page) {
  const pictures: string[] = []
  const drawn = (html: string) => html.replace(/<img src="(\/shots\/[^"]+)" alt="([^"]*)"[^>]*>/g, (_, src: string, alt: string) => {
    if (!pictures.includes(src)) pictures.push(src)
    return blocks(en, 'screen:' + pictures.indexOf(src), src, 'work-pic', alt.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>'))
  })
  if (p.path === '/work/') return { pictures, html: drawn(p.body) }
  const html = p.body.trim().split(/(?=<h2>)/).map((part) => {
    const figures: string[] = [], words = part.replace(/<figure>[\s\S]*?<\/figure>\n?/g, (f) => { figures.push(drawn(f)); return '' })
    const [, title, rest] = words.match(/^<h2>([\s\S]*?)<\/h2>([\s\S]*)$/)!
    return `<section class="part${rest.includes('<table') ? ' part-table' : ''}"><h2 data-rise>${title}</h2><div class="part-copy">${rest.trim()}</div>${figures.join('')}</section>`
  }).join('\n')
  return { pictures, html }
}
/** The three projects follow each other in a ring. */
const RING: WorkId[] = ['glyphix', 'dewen', 'wrenfield']
/** The scene each project page opens with: its wall and the colour of the page behind it. */
const CASES: Record<string, { wall: number; paper: string }> = { glyphix: { wall: 1, paper: '#0b0c0b' }, dewen: { wall: 2, paper: '#0a1c15' }, wrenfield: { wall: 3, paper: '#e4d6bd' } }

function render(p: Page) {
  const [label, href] = p.action ?? []
  const away = href?.startsWith('http') ? ' target="_blank" rel="noopener"' : ''
  const id = RING.find((k) => p.path === `/work/${k}/`), look = id && CASES[id], dark = !!p.scene.dark
  const { pictures, html } = compose(p)
  let next = ''
  if (id) {
    const n = RING[(RING.indexOf(id) + 1) % RING.length], w = en.work.find((x) => x.id === n)!, src = `/shots/${n}-0.webp`
    pictures.push(src)
    next = `<section class="next"><a class="work-open" href="/work/${n}/" tabindex="-1" aria-hidden="true">${blocks(en, `screen:${pictures.length - 1}`, src, 'work-pic', `The ${w.name} site`)}</a><div class="next-words"><h2 data-rise>${w.name}</h2><p>${esc(w.text)}</p><p class="kind">${esc(w.kind)}</p><a class="pill solid big" href="/work/${n}/">${esc(en.caseStudy(w.name))}</a></div></section>`
  }
  const attrs = look ? ` data-paper="${look.paper}"${dark ? ' data-dark' : ''}` : ''
  const opening = p.form || look ? blocks(en, look ? `wall:${look.wall}` : p.form!, p.scene.still, 'opening-blocks', undefined, attrs) : ''
  return `<!doctype html>
<html lang="en" class="no-world no-js${dark ? ' dark' : ''}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  ${head(p)}
  <meta name="theme-color" content="${look?.paper ?? '#f2ede7'}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" href="/favicon.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preload" href="/node_modules/@fontsource-variable/host-grotesk/files/host-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <script>(function (r) { r.classList.remove('no-world', 'no-js'); r.classList.add('waiting'); try { if (sessionStorage.getItem('blok-passage') === '1') r.classList.add('arriving') } catch (e) {} addEventListener('error', function (e) { if (e.target.type !== 'module') return; r.classList.remove('waiting', 'arriving'); r.classList.add('no-world', 'no-js'); document.querySelectorAll('.still[data-src]').forEach(function (i) { i.src = i.dataset.src }) }, true) })(document.documentElement)</script>
  <script defer src="/visits.js"></script>
  <script type="module" src="/src/page.ts"></script>
</head>
<body class="page" data-lang="en">
<a class="skip" href="#main">Skip to content</a>
${header(en, '/', '/tr/')}
<div class="world" id="blocks" aria-hidden="true"></div>
<main id="main">
<section class="opening${look ? ' case' : opening ? '' : ' plain'}${dark ? ' night' : ''}"${look ? ` style="--paper: ${look.paper}; --deep: ${look.paper}"` : ''}>
  <div class="opening-words"><h1 data-rise>${p.h1}</h1><div class="opening-side"><p>${p.lead}</p>
  <div class="row">${label ? `<a class="pill solid big" href="${href}"${away}>${label}</a>` : ''}<a class="pill big${label ? '' : ' solid'}" href="/#brief">Get a free demo</a></div></div></div>
  ${opening}
</section>
${html}
${next}
<section class="closing-ask night">
  ${blocks(en, 'word', 'brief', 'brief-word', 'BLOK.', ' data-dark')}
  <div class="closing-words"><h2 data-rise>See your own site first</h2><div><p>Tell us what your business does. We reply within 1 to 4 hours, and a working demo follows in 1 to 2 weeks. If you say no to it, you pay nothing.</p>
  <div class="row"><a class="pill solid big" href="/#brief">Send a brief</a><a class="pill big" href="mailto:${LINKS.email}">Email ${LINKS.email}</a></div></div></div>
</section>
</main>
${footer(en, PAGES.filter((x) => x !== p), '/')}
<script type="application/json" id="pictures">${JSON.stringify(pictures)}</script>
</body>
</html>
`
}

/** File name in the build, and its content. Vite adds the styles and the script. */
export const PAGE_FILES = Object.fromEntries(PAGES.map((p) => [p.path.slice(1) + 'index.html', render(p)]))
