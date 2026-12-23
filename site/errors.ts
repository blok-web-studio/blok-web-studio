/*
 * The 404, 500 and offline pages. Each file holds both languages, because a static host serves one file for every address:
 * a few lines of script keep the language of the address (or of the browser), and without script both are shown.
 */
import { LINKS } from './config'

type Kind = 'lost' | 'down' | 'offline'
interface Words { title: string; text: string; alt: string; actions: [string, string][] }
const mail = 'mailto:' + LINKS.email
const PAGES: Record<Kind, { bg: string; ink: string; en: Words; tr: Words }> = {
  lost: {
    bg: '#f2ae3d', ink: '#202020',
    en: { title: 'There is no page here', text: 'The address may be mistyped, or the page has moved.', alt: 'The number 404 as toys, with a marble that has rolled off the end of its track', actions: [['Go to the home page', '/'], ['Send a brief', '/#brief']] },
    tr: { title: 'Burada bir sayfa yok', text: 'Adres yanlış yazılmış ya da sayfa taşınmış olabilir.', alt: 'Oyuncaklardan yapılmış 404 sayısı ve rayın sonundan yuvarlanmış bir bilye', actions: [['Ana sayfaya gidin', '/tr/'], ['Bize yazın', '/tr/#brief']] },
  },
  down: {
    bg: '#c8202f', ink: '#f2ede7',
    en: { title: 'The page failed to load', text: 'The problem is on our side. Try again in a minute, and email us if it keeps happening.', alt: 'The number 500 as toys, with the last zero leaning on the one beside it', actions: [['Load the page again', ''], ['Email BLOK.', mail]] },
    tr: { title: 'Sayfa yüklenemedi', text: 'Sorun bizim tarafımızda. Bir dakika sonra tekrar deneyin, sürerse bize e-posta yazın.', alt: 'Oyuncaklardan yapılmış 500 sayısı, son sıfır yanındakine yaslanmış', actions: [['Sayfayı yeniden yükleyin', ''], ['BLOK.’a e-posta yazın', mail]] },
  },
  offline: {
    bg: '#27b0d3', ink: '#202020',
    en: { title: 'No connection', text: 'This page could not be reached. Check your internet connection. The page loads by itself once you are back online.', alt: 'A marble waiting at a gap between two pieces of track', actions: [['Load the page again', '']] },
    tr: { title: 'Bağlantı yok', text: 'Bu sayfaya ulaşılamadı. İnternet bağlantınızı kontrol edin. Bağlantı gelince sayfa kendiliğinden yüklenir.', alt: 'İki ray parçası arasındaki boşlukta bekleyen bir bilye', actions: [['Sayfayı yeniden yükleyin', '']] },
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
  <meta name="theme-color" content="${p.bg}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="stylesheet" href="/page.css">
  <style>.error { --bg: ${p.bg}; --ink: ${p.ink}; }</style>
</head>
<body class="error">
  <main>
    <a class="logo" href="/">BLOK.</a>
    <img id="toys" src="/errors/${kind}.webp" alt="${p.en.alt}" width="1400" height="640">
    <div class="words">${block('en')}${block('tr')}</div>
  </main>
  <script>
    (function () {
      var words = ${alt}
      var lang = /^\\/tr(\\/|$)/.test(location.pathname) || /^tr\\b/i.test(navigator.language) ? 'tr' : 'en'
      document.documentElement.lang = lang
      document.querySelectorAll('section').forEach(function (s) { s.hidden = s.lang !== lang })
      document.title = words[lang][0] + ' | BLOK.'
      document.getElementById('toys').alt = words[lang][1]
      if (lang === 'tr') document.querySelector('.logo').href = '/tr/'${kind === 'offline' ? "\n      addEventListener('online', function () { location.reload() })" : ''}
    })()
  </script>
</body>
</html>
`
}
