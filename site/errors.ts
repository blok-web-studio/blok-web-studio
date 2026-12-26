/*
 * The 404, 500 and offline pages. Each file holds both languages, because a static host serves one file for every address:
 * a few lines of script keep the language of the address (or of the browser), and without script both are shown.
 */
import { LINKS } from './config'
import { wordmark } from './frame'

type Kind = 'lost' | 'down' | 'offline'
interface Words { title: string; text: string; alt: string; actions: [string, string][] }
const mail = 'mailto:' + LINKS.email
const PAGES: Record<Kind, { en: Words; tr: Words }> = {
  lost: {
    en: { title: 'There is no page here', text: 'The address may be mistyped, or the page has moved.', alt: 'The number 404 built from blocks, with part of the red zero fallen to the floor', actions: [['Go to the home page', '/'], ['Send a brief', '/brief/']] },
    tr: { title: 'Burada bir sayfa yok', text: 'Adres yanlış yazılmış ya da sayfa taşınmış olabilir.', alt: 'Bloklardan kurulmuş 404 sayısı, kırmızı sıfırın bir parçası yere düşmüş', actions: [['Ana sayfaya gidin', '/tr/'], ['Bize yazın', '/tr/bize-yazin/']] },
  },
  down: {
    en: { title: 'The page failed to load', text: 'The problem is on our side. Try again in a minute, and email us if it keeps happening.', alt: 'The number 500 built from blocks, with the last zero collapsed into a heap', actions: [['Load the page again', ''], ['Email BLOK.', mail]] },
    tr: { title: 'Sayfa yüklenemedi', text: 'Sorun bizim tarafımızda. Bir dakika sonra tekrar deneyin, sürerse bize e-posta yazın.', alt: 'Bloklardan kurulmuş 500 sayısı, son sıfır yıkılıp yığın olmuş', actions: [['Sayfayı yeniden yükleyin', ''], ['BLOK.’a e-posta yazın', mail]] },
  },
  offline: {
    en: { title: 'No connection', text: 'This page could not be reached. Check your internet connection. The page loads by itself once you are back online.', alt: 'A bar of blocks broken in the middle', actions: [['Load the page again', '']] },
    tr: { title: 'Bağlantı yok', text: 'Bu sayfaya ulaşılamadı. İnternet bağlantınızı kontrol edin. Bağlantı gelince sayfa kendiliğinden yüklenir.', alt: 'Ortasından kopmuş, bloklardan bir çubuk', actions: [['Sayfayı yeniden yükleyin', '']] },
  },
}

export function errorPage(kind: Kind) {
  const p = PAGES[kind]
  const block = (lang: 'en' | 'tr') => {
    const w = p[lang]
    return `<section lang="${lang}">
      <h1>${w.title}</h1>
      <p>${w.text}</p>
      <div class="row">${w.actions.map(([label, href], i) => `<a class="btn${i ? ' quiet' : ''}" href="${href}">${label}</a>`).join('')}</div>
    </section>`
  }
  const alt = JSON.stringify({ en: [p.en.title, p.en.alt], tr: [p.tr.title, p.tr.alt] })
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${p.en.title} | BLOK.</title>
  <meta name="description" content="${p.en.text}">
  <meta name="robots" content="noindex">
  <meta name="theme-color" content="#f2ede7">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="stylesheet" href="/page.css">
</head>
<body class="error">
  <main>
    <a class="logo" href="/" aria-label="BLOK.">${wordmark('')}</a>
    <img id="scene" src="/errors/${kind}.webp" alt="${p.en.alt}" width="1400" height="640">
    <div class="words">${block('en')}${block('tr')}</div>
  </main>
  <script>
    (function () {
      var words = ${alt}
      var lang = /^\\/tr(\\/|$)/.test(location.pathname) || /^tr\\b/i.test(navigator.language) ? 'tr' : 'en'
      document.documentElement.lang = lang
      document.querySelectorAll('section').forEach(function (s) { s.hidden = s.lang !== lang })
      document.title = words[lang][0] + ' | BLOK.'
      document.getElementById('scene').alt = words[lang][1]
      if (lang === 'tr') document.querySelector('.logo').href = '/tr/'${kind === 'offline' ? "\n      addEventListener('online', function () { location.reload() })" : ''}
    })()
  </script>
</body>
</html>
`
}
