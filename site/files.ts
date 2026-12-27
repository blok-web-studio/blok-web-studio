/* Files for search engines, answer engines and browsers. Written at build time from the same content as the page, so they cannot disagree with it. */
import { createHash } from 'node:crypto'
import { LINKS, PRICES, SITE, UPDATED, WORK_URLS, dateOf, money, type Tier, type WorkId } from './config'
import { en } from './content/en'
import { errorPage } from './errors'
import { LEGAL, LEGAL_FILES } from './legal'
import { LISTED } from './pages'
import { KEYS, ROUTES, type Where } from './routes'

const PRIVATE = ['/admin', '/api/', '/trial/']
/* A named group replaces the general one for that crawler, so every group has to repeat the private paths. */
const AI = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'meta-externalagent']
const rules = ['Allow: /', ...PRIVATE.map((p) => 'Disallow: ' + p)].join('\n')
const robots = `User-agent: *
${rules}

# Link previews for the Kitchen Slice concept
User-agent: facebookexternalhit
Allow: /trial/kitchen_slice/

# AI search, assistants and training may read the public site
${AI.map((a) => 'User-agent: ' + a).join('\n')}
${rules}

Sitemap: ${SITE}/sitemap.xml
`

const pairs = (en: string, tr: string) => ([['en', en], ['tr', tr], ['x-default', en]]).map(([l, path]) => `
    <xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${path}"/>`).join('')
const alternates = (k: Where) => pairs(ROUTES.en[k], ROUTES.tr[k])
const entry = (path: string, more = '') => `  <url>
    <loc>${SITE}${path}</loc>
    <lastmod>${dateOf(path)}</lastmod>${more}
  </url>`
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${(['home', ...KEYS] as const).flatMap((k) => [entry(ROUTES.en[k], alternates(k)), entry(ROUTES.tr[k], alternates(k))]).join('\n')}
${LISTED.map((p) => entry(p.path, p.pair ? pairs(p.lang === 'tr' ? p.pair : p.path, p.lang === 'tr' ? p.path : p.pair) : '')).join('\n')}
${LEGAL.map((d) => entry(d.path, pairs(d.lang === 'en' ? d.path : d.pair, d.lang === 'tr' ? d.path : d.pair))).join('\n')}
</urlset>
`

const llms = `# BLOK. WebDev Studio

> ${en.description}

BLOK. is based in Istanbul and works in English and Turkish.

## Services and starting prices

${en.services.map((s) => `- ${s.name}, from ${money(PRICES.tiers[s.tier as Tier])}: ${s.text}`).join('\n')}

## Hosting and care

${en.care.text}

${en.care.plans.map((p) => `- ${p.name}, ${money(PRICES.care[p.id as keyof typeof PRICES.care])} a month: ${p.text}`).join('\n')}

${en.care.hourly.replace(/\u2011/g, '-')}

## Questions

${en.faq.items.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}

## Work

${en.work.map((w) => `- [${w.name}](${WORK_URLS[w.id as WorkId]}) (${w.kind.toLowerCase()}): ${w.text}`).join('\n')}

## Pages

- [English](${SITE}/)
- [Turkish](${SITE}/tr/)
${KEYS.map((k) => `- [${en.nav[k]}](${SITE}${ROUTES.en[k]}): ${en.pages[k].description}`).join('\n')}
${LISTED.map((p) => `- [${p.name}](${SITE}${p.path}): ${p.description}`).join('\n')}
${LEGAL.map((d) => `- [${d.title}](${SITE}${d.path}): ${d.text}`).join('\n')}

## Contact

- Email: ${LINKS.email}
- WhatsApp: ${LINKS.whatsappLabel}
- [Instagram](${LINKS.instagram})
- [Fiverr](${LINKS.fiverr})
`

/* The service worker does one thing: show the offline page when a page cannot be reached. Everything else goes to the network as usual. */
const KEPT = ['/offline.html', '/page.css', '/fonts/host-grotesk.woff2', '/fonts/host-grotesk-ext.woff2', '/errors/offline.webp']
const worker = (version: string) => `const CACHE = 'offline-${version}', KEPT = ${JSON.stringify(KEPT)}
// A request the page sends as it closes is lost if it has to pass through here, so the API goes straight to the network
addEventListener('install', (e) => { skipWaiting(); if (e.addRoutes) e.waitUntil(e.addRoutes({ condition: { urlPattern: new URLPattern({ pathname: '/api/*', baseURL: location.origin }) }, source: 'network' })); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(KEPT))) })
addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('offline-') && k !== CACHE) await caches.delete(k)
  await registration.navigationPreload?.enable()
  await clients.claim()
})()))
addEventListener('fetch', (e) => {
  const u = new URL(e.request.url)
  if (e.request.method !== 'GET' || u.origin !== location.origin || /^\\/(admin|api|trial)(\\/|$)/.test(u.pathname)) return
  if (e.request.mode === 'navigate') e.respondWith((async () => (await e.preloadResponse) || fetch(e.request))().catch(() => caches.match('/offline.html')))
  else if (KEPT.includes(u.pathname)) e.respondWith(fetch(e.request).catch(() => caches.match(u.pathname)))
})
`

const pages = { '500.html': errorPage('down'), 'offline.html': errorPage('offline') }
export const FILES: Record<string, string> = {
  'robots.txt': robots, 'sitemap.xml': sitemap, 'llms.txt': llms, ...LEGAL_FILES, ...pages,
  'sw.js': worker(createHash('sha256').update(pages['offline.html'] + UPDATED).digest('hex').slice(0, 8)),
}
