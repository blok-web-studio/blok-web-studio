/* What every page shares: the head, the header with its menu, the last call and the footer. */
import { GLYPHS, standing } from '../src/blocks/glyphs'
import { LINKS, SITE } from './config'
import { en, type Content } from './content/en'
import { tr } from './content/tr'
import { ROUTES, type Where } from './routes'

export const CONTENT: Record<string, Content> = { en, tr }
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** The wordmark as flat vector shapes. */
export function wordmark(cls: string, text = 'BLOK.') {
  let x = 0
  const paths = [...text].map((ch) => {
    const g = GLYPHS[ch], f = standing(ch), d = g.d.map(([c, ...n]) => c + n.map((v, i) => (i % 2 ? 1.0343 - (v * f.k + f.y) : v * f.k + f.x + x).toFixed(4)).join(' ')).join('')
    x += g.w
    return `<path${ch === '.' ? ' class="dot"' : ''} d="${d}"/>`
  })
  return `<svg class="${cls}" viewBox="0 0 ${x.toFixed(4)} 1.0657" aria-hidden="true" focusable="false">${paths.join('')}</svg>`
}

/** A box one of the acts in src/acts fills, and the picture shown in it where nothing can be drawn. */
export function act(c: Content, name: string, still: string, cls = '', attrs = '', alt = c.scenes[still]) {
  const src = still.startsWith('/') ? still : `/stills/${still}.webp`, rest = `alt="${esc(alt ?? '')}" width="1280" height="800"`
  return `<div class="act ${cls}" data-act="${name}" ${attrs}><img class="still" data-src="${src}" ${rest}><noscript><img class="still" src="${src}" loading="lazy" ${rest}></noscript></div>`
}
/** A screenshot on a sheet that flexes and ripples. */
export const sheet = (c: Content, src: string, alt: string, cls = '') => act(c, 'picture', src, 'sheet ' + cls, `data-look="bend" data-src="${src}"`, alt)

const LAW: Record<string, [string, string][]> = { en: [['/privacy.html', 'Privacy'], ['/terms.html', 'Terms']], tr: [['/tr/gizlilik.html', 'Gizlilik ve KVKK'], ['/tr/kosullar.html', 'Koşullar']] }

/** A label that rolls over to a copy of itself under the pointer. */
export const roll = (text: string) => `<span class="roll" data-t="${esc(text)}"><span>${esc(text)}</span></span>`

export function header(c: Content, here: Where | 'guides' | '', other: string) {
  const r = ROUTES[c.lang], cur = (k: Where | 'guides') => (k === here ? ' aria-current="page"' : '')
  const langs = [en, tr].map((l) => l.lang === c.lang ? `<span lang="${l.lang}" aria-current="true">${l.lang === 'en' ? 'English' : 'Türkçe'}</span>` : `<a href="${other}" hreflang="${l.lang}" lang="${l.lang}">${l.lang === 'en' ? 'English' : 'Türkçe'}</a>`).join('')
  const links = (['home', 'services', 'work', 'process', 'build', 'pricing'] as const).map((k) => `<a href="${r[k]}"${cur(k)}><span class="menu-name">${esc(k === 'home' ? c.home : c.nav[k])}</span></a>`).join('') + (c.lang === 'en' ? `<a href="/guides/"${cur('guides')}><span class="menu-name">Guides</span></a>` : '')
  return `<header class="top">
  <a class="logo" href="${r.home}" aria-label="BLOK."${cur('home')}>${wordmark('logo-svg')}</a>
  <div class="side"><button class="menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-word" data-open="${esc(c.menu)}" data-close="${esc(c.close)}">${esc(c.menu)}</span><i aria-hidden="true"></i></button>
  ${here === 'brief' ? '' : `<a class="top-brief" href="${r.brief}"><span>${esc(c.nav.brief)}</span></a>`}
  <button class="sound-btn" type="button" aria-pressed="true" aria-label="${esc(c.sound)}" title="${esc(c.sound)}"><canvas width="96" height="96" aria-hidden="true"></canvas></button></div>
  <div class="menu" id="menu"><div class="menu-body">
    <nav class="menu-links" aria-label="${esc(c.menu)}">${links}</nav>
    <div class="menu-foot"><div class="menu-lang" role="group" aria-label="${esc(c.language)}">${langs}</div><a class="menu-brief" href="${r.brief}">${esc(c.nav.brief)}</a><a href="mailto:${LINKS.email}">${LINKS.email}</a></div>
  </div></div>
</header><i class="far" aria-hidden="true"></i>`
}

export function footer(c: Content, pages: { path: string; name: string }[], other: string, here: Where | '' = '') {
  // where scrolling on past the end leads
  const round = ['home', 'services', 'work', 'process', 'build', 'pricing', 'brief'] as const, after = here ? round[(round.indexOf(here) + 1) % round.length] : 'brief'
  const r = ROUTES[c.lang], line = Array.from({ length: 4 }, () => `<span>${esc(c.nav.brief)}</span><i></i>`).join('')
  return `<footer class="foot">
  ${here === 'brief' ? '' : `<a class="run" href="${r.brief}"><span class="sr">${esc(c.nav.brief)}</span><span class="run-row" aria-hidden="true">${line}${line}</span></a>`}
  <div class="foot-in"><ul class="foot-big"><li><a href="mailto:${LINKS.email}">${LINKS.email}</a></li><li><a href="${LINKS.whatsapp}" target="_blank" rel="noopener">WhatsApp</a></li></ul>
  <div class="foot-cols"><ul>${(['services', 'work', 'process', 'build', 'pricing', 'brief'] as const).map((k) => `<li><a href="${r[k]}">${esc(c.nav[k])}</a></li>`).join('')}</ul>
  <ul>${pages.map((p) => `<li><a href="${p.path}">${esc(p.name)}</a></li>`).join('')}<li><a href="${r.brief}#faq">${esc(c.footer.questions)}</a></li>${LAW[c.lang].map(([href, name]) => `<li><a href="${href}">${name}</a></li>`).join('')}</ul>
  <ul><li><a href="${LINKS.instagram}" target="_blank" rel="noopener">Instagram</a></li><li><a href="${LINKS.fiverr}" target="_blank" rel="noopener">Fiverr</a></li><li><a href="${other}" hreflang="${c.lang === 'en' ? 'tr' : 'en'}" lang="${c.lang === 'en' ? 'tr' : 'en'}">${c.lang === 'en' ? 'Türkçe' : 'English'}</a></li><li>${esc(c.footer.place)}</li></ul></div></div>
  ${act(c, 'word', 'word', 'foot-word', 'data-full')}
</footer>
<a class="onward" href="${r[after]}" tabindex="-1" aria-hidden="true" hidden><i></i><span>${esc(c.onward)}</span><b>${esc(after === 'home' ? c.home : c.nav[after])}</b></a>`
}

/** What every head has besides its title and its structured data. `loading` covers the page until its scene stands. */
export const headEnd = (loading: boolean, forward?: Record<string, string>) => `<link rel="preload" href="/node_modules/@fontsource-variable/host-grotesk/files/host-grotesk-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
${loading ? '<link rel="preload" href="/fonts/lot.woff2" as="font" type="font/woff2" crossorigin>\n' : ''}<script>${forward ? `(function (m) { var to = m[location.hash.slice(1)]; if (to) { to = to.split('#'); location.replace(to[0] + location.search + (to[1] ? '#' + to[1] : '')) } })(${JSON.stringify(forward)});` : ''}(function (r) { r.classList.remove('no-world', 'no-js'); try { if (sessionStorage.getItem('blok-passage') === '1') { r.classList.add('arriving'${loading ? ", 'visited'" : ''}); r.style.setProperty('--going', JSON.stringify(sessionStorage.getItem('blok-passage-name') || '')) } } catch (e) {} ${loading ? "if (!r.classList.contains('visited') && !matchMedia('(prefers-reduced-motion: reduce)').matches) r.classList.add('loading', 'covered');" : ''} addEventListener('error', function (e) { if (e.target.type !== 'module' || e.target.src.indexOf(location.origin + '/') !== 0) return; r.classList.remove('loading', 'covered', 'arriving'); r.classList.add('no-world', 'no-js'); document.querySelectorAll('.still[data-src]').forEach(function (i) { i.src = i.dataset.src }) }, true); window.__first = []; [window, document].forEach(function (t) { var add = t.addEventListener; t.addEventListener = function (n, f, o) { window.__first.push([t, n, f, o]); add.call(t, n, f, o) } }) })(document.documentElement)</script>
<script defer src="/visits.js"></script>`

export const social = (title: string, description: string, url: string, lang: string, type = 'website', alt = en.ogAlt) => `<meta property="og:title" content="${esc(title)}"><meta name="twitter:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}"><meta name="twitter:description" content="${esc(description)}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="BLOK."><meta property="og:url" content="${url}"><meta property="og:locale" content="${lang === 'tr' ? 'tr_TR' : 'en_US'}">
<meta property="og:image" content="${SITE}/og-image.png"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${SITE}/og-image.png"><meta name="twitter:image:alt" content="${esc(alt)}">`

/** A whole file, for the pages that have none of their own. */
export const file = (o: { lang: string; head: string; body: string; dark?: boolean; paper?: string; cls?: string; end?: string }) => `<!doctype html>
<html lang="${o.lang}" class="no-world no-js${o.dark ? ' dark' : ''}"${o.paper ? ` style="--back: ${o.paper}; --deep: ${o.paper}"` : ''}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="${o.paper ?? (o.dark ? '#0e0e10' : '#f2ede7')}">
${o.head}
<link rel="icon" href="/favicon.ico" sizes="any"><link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/site.webmanifest">
${o.end ?? headEnd(false)}
<script type="module" src="/src/main.ts"></script>
</head>
<body class="${o.cls ?? ''}" data-lang="${o.lang}">
${o.body}
</body>
</html>
`
