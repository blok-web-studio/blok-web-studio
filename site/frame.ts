/* What every page shares: the header with its menu, the loading blocks and the footer. */
import { GLYPHS, standing } from '../src/blocks/glyphs'
import { LINKS } from './config'
import { en, type Content } from './content/en'
import { tr } from './content/tr'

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

/** A box the blocks fill, and the picture shown in it where they are not drawn. */
export const blocks = (c: Content, form: string, still: string, cls = '', alt = c.scenes[still], more = '') => {
  const src = still.startsWith('/') ? still : `/stills/${still}.webp`, rest = `alt="${esc(alt ?? '')}" width="1280" height="800"`
  return `<div class="blocks ${cls}"${more} data-form="${form}"><img class="still" data-src="${src}" ${rest}><noscript><img class="still" src="${src}" loading="lazy" ${rest}></noscript></div>`
}

/** `home` is the path of the front page, empty on the front page itself. */
export function header(c: Content, home: string, other?: string) {
  const link = (id: string) => `${home}#${id}`
  const langs = [en, tr].map((l) => l.lang === c.lang ? `<span lang="${l.lang}" aria-current="true">${l.lang === 'en' ? 'English' : 'Türkçe'}</span>` : `<a href="${other ?? l.path}" hreflang="${l.lang}" lang="${l.lang}">${l.lang === 'en' ? 'English' : 'Türkçe'}</a>`).join('')
  return `<header class="top">
  <a class="logo" href="${home || '#hero'}" aria-label="BLOK.">${wordmark('logo-svg')}</a>
  <a class="pill solid top-brief" href="${link('brief')}">${esc(c.nav.brief)}</a>
  <button class="pill menu-btn" type="button" aria-expanded="false" aria-controls="menu"><span class="menu-word" data-open="${esc(c.menu)}" data-close="${esc(c.close)}">${esc(c.menu)}</span><i aria-hidden="true"></i></button>
  <div class="menu" id="menu">
    <nav class="menu-card" aria-label="${esc(c.menu)}">${(['services', 'work', 'process', 'build', 'faq'] as const).map((k) => `<a href="${link(k)}">${esc(k === 'faq' ? c.footer.questions : c.nav[k])}</a>`).join('')}</nav>
    <div class="menu-card menu-lang" role="group" aria-label="${esc(c.language)}">${langs}</div>
    <a class="menu-card menu-brief" href="${link('brief')}"><span>${esc(c.hero.primary)}</span></a>
  </div>
</header>`
}

export function footer(c: Content, pages: { path: string; name: string }[], home = '') {
  return `<footer class="foot"><div class="foot-in">
  <h2>${esc(c.footer.direct)}</h2>
  <ul class="foot-big"><li><a href="mailto:${LINKS.email}">${LINKS.email}</a></li><li><a href="${LINKS.whatsapp}" target="_blank" rel="noopener">WhatsApp ${LINKS.whatsappLabel}</a></li></ul>
  <div class="foot-cols"><ul><li><a href="${LINKS.instagram}" target="_blank" rel="noopener">Instagram</a></li><li><a href="${LINKS.fiverr}" target="_blank" rel="noopener">Fiverr</a></li></ul>
  ${pages.length ? `<ul>${pages.map((p) => `<li><a href="${p.path}">${esc(p.name)}</a></li>`).join('')}</ul>` : ''}
  <ul><li><a href="${home}#faq">${esc(c.footer.questions)}</a></li><li><a href="/privacy.html">${esc(c.footer.privacy)}</a></li><li>${esc(c.footer.place)}</li></ul></div>
</div></footer>`
}
