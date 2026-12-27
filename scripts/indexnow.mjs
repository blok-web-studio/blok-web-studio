/*
 * Tells Bing, Yandex and the other IndexNow engines that pages changed. Google does not take part.
 * Run it after a deploy: npm run indexnow
 */
const SITE = 'https://blok.muvex.dev'
/* Public by design: the engines read it back from the file of the same name in public/. */
const KEY = '994776379a1544829f5fed5c8cc2a3d6'

const sitemap = await fetch(SITE + '/sitemap.xml')
if (!sitemap.ok) throw new Error('Sitemap: ' + sitemap.status)
const urlList = [...(await sitemap.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
const sent = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList }),
})
console.log(`${urlList.length} pages sent, answer ${sent.status}`)
if (!sent.ok) process.exitCode = 1
