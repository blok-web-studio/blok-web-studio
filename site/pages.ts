/*
 * The pages people can land on from a search: guides and the case studies.
 * Ordinary HTML with a scene of its own at the top. Prices come from config.ts, so they cannot disagree with the home page.
 * Only facts that can be checked go in here. A demo is always called a demo.
 */
import { LINKS, LIRA, PRICES, SITE, WORK_URLS, dateOf, lira, money, type WorkId } from './config'
import { en, type Content } from './content/en'
import { tr } from './content/tr'
import { act, file, footer, header, headEnd, roll, sheet, social } from './frame'
import { GUIDES, books, index, pathOf, related, shelve, type Entry } from './guides'
import { T, TOPICS, esc, faq, out, service, shot, slug, table, type Guide, type Topic } from './parts'

interface Page {
  /** Path with both slashes. */
  path: string
  /** English when left out. */
  lang?: 'tr'
  /** The same page in the other language. */
  pair?: string
  /** Its place on the shelf of guides. */
  topic?: Topic
  /** Set for a page made from site/guides/. */
  guide?: Guide
  /** Short name, for the footer, the breadcrumb and llms.txt. */
  name: string
  title: string
  description: string
  h1: string
  /** Under the heading. HTML. */
  lead: string
  /** The first button. The second is always the brief, unless this is the brief. */
  action?: [string, string]
  /** The scene beside the heading: which act, its attributes, and its picture for browsers without 3D. */
  scene: { act: string; attrs: string; still: string }
  /** The colour of a case study, taken from the project. */
  paper?: string
  dark?: boolean
  /** HTML, starting with a paragraph or an h2. */
  body: string
  /** What the page is about, for the structured data. */
  about: object
  parent?: string
}

const made = (name: string, url: string, about: string) => ({ '@type': 'WebSite', name, url, about, creator: { '@id': SITE + '/#organization' } })

export const PAGES: Page[] = [
  {
    path: '/interactive-3d-websites/',
    pair: '/tr/3d-web-sitesi/',
    name: 'Interactive 3D websites',
    title: 'Interactive 3D website design, with live examples | BLOK.',
    description: `BLOK. designs and builds websites with 3D products and scenes your visitors can turn, open and scroll through. From ${money(T.interactive)}, with a free working demo first.`,
    h1: 'Interactive 3D websites',
    lead: 'We design and build sites where people can turn a product, open it, or walk through a room. You see a working demo before you pay anything.',
    action: ['See the work', '/work/'],
    scene: { act: 'skeleton', attrs: 'data-steps="turning"', still: 's-interactive' },
    about: service('Interactive 3D website design', 'Design and development of websites with interactive 3D scenes, including the 3D models.', T.interactive),
    body: `
<h2>When 3D is worth paying for</h2>
<p>3D earns its cost when a photo leaves out something the buyer needs to know. Furniture is one case, because size, material and how pieces fit together decide the sale. Packaging, devices and anything with moving parts are others. So is a product that has to be remembered after one visit.</p>
<p>If good photos already answer the buyer's questions, spend the money on photos. <a href="/guides/is-a-3d-website-worth-it/">Is a 3D website worth it?</a> has a test you can do yourself, and <a href="/guides/3d-website-builders/">3D website builders compared</a> covers doing it without us. We will tell you that when we read your brief.</p>
<h2>What we can build</h2>
<ul>
<li><strong>A product people can turn.</strong> In ${out(WORK_URLS.dewen, 'DEWEN')}, our demo skincare store, you drag a bottle to turn it and click to open it.</li>
<li><strong>A scene that moves as you scroll.</strong> In ${out(WORK_URLS.wrenfield, 'Wrenfield')}, our demo furniture company, scrolling takes you through a furnished home.</li>
<li><strong>A configurator.</strong> Wrenfield also lets you choose a room size, place furniture, change the materials and watch the sample price update.</li>
<li><strong>A whole page in 3D.</strong> <a href="/process/">Our process page</a> is one red wire that bends into every step.</li>
</ul>
<figure>${shot('wrenfield', 0, 'The opening of the Wrenfield demo: a furnished living room in 3D beside the words Rooms we would like to live in')}<figcaption>Wrenfield is a demo concept. The company is made up, the site works.</figcaption></figure>
<h2>Keeping it fast</h2>
${table('Weight of our 3D demo sites', ['Site', 'What is in 3D', 'Loaded in the first seconds'], [
  [out(WORK_URLS.glyphix, 'Glyphix'), 'Shapes made by code', '0.24 MB'], [out(WORK_URLS.dewen, 'DEWEN'), 'Skincare bottles made by code', '0.61 MB'], [out(WORK_URLS.wrenfield, 'Wrenfield'), 'Rooms of modelled furniture, 3.1 MB of it models', '3.9 MB'],
])}
<p>We measured these on 27 December 2026, on a laptop and at phone size. The middle home page on the web weighs 2.9 MB on a computer, as <a href="/guides/does-3d-slow-a-website/">our guide on 3D and speed</a> shows.</p>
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
    topic: 'depth',
    name: 'What a 3D website costs',
    title: '3D website cost in 2026: published prices compared | BLOK.',
    description: `3D websites are published at anything from ${money(T.interactive)} to $50,000 and more. Published prices, what moves them, and how to spend less.`,
    h1: 'What a 3D website costs',
    lead: `Published prices run from ${money(T.interactive)}, which is where ours start, to $50,000 and more. The number of 3D models and what visitors can do with them explain most of the gap.`,
    action: ['See our prices', '/pricing/'],
    scene: { act: 'towers', attrs: 'data-values="1800,5000,15000,20000,100000"', still: 'costs' },
    parent: '/interactive-3d-websites/',
    about: { '@type': 'Thing', name: '3D website cost' },
    body: `
<h2>Prices studios publish</h2>
<p>Few studios print their prices. We read these on their own pages on 26 December 2026. The studios sell different things, so compare what is included before you compare the numbers.</p>
${table('Published 3D website prices', ['Who', 'What', 'Published price'], [
  ['BLOK. (us)', 'Site with an interactive 3D scene', `From ${money(T.interactive)}`],
  [out('https://causeandeffectsp.pages.dev/blog/3d-website-design-cost/', 'Cause &amp; Effect'), 'Adding basic 3D to an existing site, by that studio’s own estimate', '$5,000 to $25,000'],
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
<p><a href="/guides/hire-a-threejs-developer/">How to hire a Three.js developer</a> has the hourly rates and seven checks. These are the short version.</p>
<ul>
<li>Can I open something you built on my own phone, now?</li>
<li>What does a visitor see if 3D does not load?</li>
<li>How many megabytes will the page be?</li>
<li>Do I keep the 3D models when we finish?</li>
<li>What happens to the price if I add a second product?</li>
</ul>`,
  },
  {
    path: '/3d-product-configurator/',
    topic: 'depth',
    name: '3D product configurators',
    title: '3D product configurator development and cost | BLOK.',
    description: `Let buyers choose the size, colour and parts of your product in 3D. What a custom configurator costs, when a subscription is the better buy, and one to try.`,
    h1: '3D product configurators',
    lead: 'A configurator lets buyers choose the size, material and parts of a product and see the result as they go. We build them into your own site.',
    action: ['Try one in Wrenfield', WORK_URLS.wrenfield],
    scene: { act: 'skeleton', attrs: 'data-steps="turning"', still: 's-interactive' },
    parent: '/interactive-3d-websites/',
    about: service('3D product configurator development', 'Design and development of 3D product configurators for the web, including the 3D models.', T.interactive),
    body: `
<h2>When you need one</h2>
<p>A configurator helps when your product comes in more combinations than you can photograph, and when buyers keep asking what one of them would look like. Furniture, windows, bags, packaging and made to order equipment fit that.</p>
<p>If you sell five versions, five good photos do the same job for less.</p>
<h2>One you can try</h2>
<p>${out(WORK_URLS.wrenfield, 'Wrenfield')} is our demo furniture company. You pick a room size, drag furniture into place, change the materials, and the parts list and sample price follow. You can copy a link that opens the same room for someone else.</p>
<figure>${shot('wrenfield', 3, 'The Wrenfield demo, a furniture site with 3D rooms')}<figcaption>Wrenfield is made up. The configurator works.</figcaption></figure>
<h2>What it costs</h2>
<p>We start at ${money(T.interactive)} for one product people can change in 3D, and at ${money(T.custom)} when it also takes the order. Most companies that publish a price sell to larger businesses. We read these on their own pages on 26 December 2026.</p>
${table('Published configurator prices', ['Who', 'What', 'Published price'], [
  ['BLOK. (us)', 'One product, options shown in 3D', `From ${money(T.interactive)}`],
  ['BLOK. (us)', 'Configurator that takes orders', `From ${money(T.custom)}`],
  [out('https://sketchfab.com/blogs/enterprise/3d-configurator-cost?p=6686', 'Sketchfab, 2019'), 'Average full project, with models', '$15,000 to $50,000'],
  [out('https://twikit.com/what-does-it-cost-to-add-a-3d-product-configurator-to-your-webshop/', 'Twikit'), 'Basic configurator in a web shop', '$25,000 to $50,000'],
  [out('https://program-ace.com/blog/product-configurator-cost/', 'Program-Ace'), 'Custom configurator', '$25,000 to $150,000'],
])}
<p>These are not the same product. The higher prices often include links to stock, manufacturing or sales systems. Compare what is included first.</p>
<h2>Custom, or a subscription?</h2>
<p>Ready made configurator apps charge every month and are quicker to start. Take one if your shop runs on a platform it supports and your options are simple, such as colour and size.</p>
<p>Have one built when your product has rules the app cannot follow, when it has to look like your brand, or when you do not want a monthly fee for as long as you use it.</p>
<h2>What to prepare</h2>
<p><a href="/guides/what-to-send-for-a-3d-model/">What to send for a 3D model</a> has the details. In short:</p>
<ul>
<li>A list of the options, and which ones cannot be combined</li>
<li>How each option changes the price</li>
<li>CAD files, or measurements and photos from every side</li>
<li>What should happen at the end: an order, a request for a quote, or a link to share</li>
</ul>
<h2>Common questions</h2>
${faq([
  ['Can it go into the shop I already have?', 'Often. It depends on what the shop runs on and whether we can add our own code. Send the address in your brief and we will check.'],
  ['Does it work on phones?', 'Yes. We build a lighter version for phones, and show pictures where 3D cannot run.'],
  ['Can I start small?', 'Yes, and we suggest it. Begin with the product that sells most, see whether people use it, then add the others.'],
])}`,
  },
  {
    path: '/furniture-website-design/',
    name: 'Furniture websites',
    title: 'Furniture website design with 3D rooms | BLOK.',
    description: 'Websites for furniture makers and stores, with pieces buyers can turn, recolour and place in a room. See a working demo and what it costs.',
    h1: 'Websites for furniture makers and stores',
    lead: 'Buyers want to know whether a piece fits, what it looks like in the other fabric, and what the set costs. We build sites that answer that before they visit.',
    action: ['Open the demo store', WORK_URLS.wrenfield],
    scene: { act: 'picture', attrs: 'data-look="slats" data-src="/shots/wrenfield-0.webp"', still: 'w-wrenfield' },
    parent: '/interactive-3d-websites/',
    about: service('Furniture website design', 'Design and development of websites for furniture makers and stores, with optional 3D products and room planners.', T.business),
    body: `
<h2>Three ways to do it</h2>
${table('Furniture website options', ['Site', 'Good for', 'From'], [
  ['Photos and pages', 'A maker or showroom that sells by appointment. Your collections, your workshop, and a way to ask for a quote.', money(T.business)],
  ['Pieces in 3D', 'A few pieces that sell most. Buyers turn them and change the fabric or the wood.', money(T.interactive)],
  ['Room planner or online shop', 'Buyers furnish a room, see the price and order or send the list to you.', money(T.custom)],
])}
<p>Most stores should start with the first or the second. A planner pays off when you sell sets, or pieces that have to fit together.</p>
<h2>See it working</h2>
<p>We made up a furniture company called ${out(WORK_URLS.wrenfield, 'Wrenfield')} to show the third kind. Scroll through a furnished home, then pick a room size, drag pieces into place and change the materials. The parts list and a sample price follow along. <a href="/work/wrenfield/">How we made it</a> has the details.</p>
<figure>${shot('wrenfield', 2, 'A dining room in the Wrenfield demo, in 3D, with a table for four, a sideboard and green walls')}<figcaption>A sample home in Wrenfield. The company is made up.</figcaption></figure>
<h2>What other options cost</h2>
<p>Room planners and virtual showrooms are also sold by subscription. ${out('https://zolak.tech/blog/cost-to-build-a-virtual-showroom-for-furniture', 'Zolak')}, which sells one, lists its own from $135 a month and puts a custom built 3D showroom at $80,000 and more. We read that on 26 December 2026.</p>
<p>A subscription suits a large catalogue on a common shop platform. A site of your own suits a smaller range where the look of the brand is part of what people pay for.</p>
<h2>What we need from you</h2>
<ul>
<li>Your pieces, with measurements</li>
<li>Photos from every side, or drawings and CAD files if you have them</li>
<li>Fabrics, woods and finishes, with a photo of each</li>
<li>How you deliver, and where</li>
</ul>
<h2>Common questions</h2>
${faq([
  ['Do you have to model the whole catalogue?', 'No. Start with the pieces that sell most and use photos for the others. Modelling is a large part of the price, so this is the easiest way to keep it down.'],
  ['Can customers order online?', 'Yes. If you would rather agree the details first, the site can send you the list as a request for a quote.'],
  ['Will it be slow on a phone?', 'It should not be. Phones get a lighter version, and the words, prices and photos load without the 3D.'],
])}`,
  },
  {
    path: '/tr/3d-web-sitesi/',
    lang: 'tr',
    name: '3D web sitesi ve fiyatları',
    title: '3D web sitesi: örnekler ve fiyatlar | BLOK.',
    description: `Ziyaretçinin çevirip açabildiği 3D ürünler ve sahneler olan web siteleri. ${money(T.interactive, 'tr-TR')} (${lira(T.interactive)}) fiyatla başlar, çalışan demo ücretsiz.`,
    h1: '3D web sitesi',
    lead: 'Ziyaretçinin ürünü çevirip açabildiği, bir odanın içinde gezebildiği siteler yapıyoruz. Ödeme yapmadan önce çalışan demoyu görürsünüz.',
    action: ['Örneği açın', WORK_URLS.wrenfield],
    scene: { act: 'skeleton', attrs: 'data-steps="turning"', still: 's-interactive' },
    pair: '/interactive-3d-websites/',
    about: service('3D web sitesi tasarımı', '3D modeller dahil, etkileşimli 3D sahneli web sitesi tasarımı ve geliştirme.', T.interactive),
    body: `
<h2>3D ne zaman işe yarar</h2>
<p>Fotoğraf, alıcının bilmek istediği bir şeyi gösteremiyorsa 3D işe yarar. Mobilyada ölçü ve malzeme, ambalajda şekil, makinede çalışan parçalar buna örnektir.</p>
<p>İyi fotoğraflar bu soruları zaten yanıtlıyorsa paranızı fotoğrafa harcayın. Yazdıklarınızı okuyunca bunu size söyleriz.</p>
<h2>Açıp deneyebileceğiniz örnekler</h2>
<ul>
<li><strong>${out(WORK_URLS.wrenfield, 'Wrenfield')}:</strong> Kurgusal bir mobilya firması. Oda ölçüsünü seçin, mobilyaları yerleştirin, malzemeyi değiştirin, örnek fiyat değişsin.</li>
<li><strong>${out(WORK_URLS.dewen, 'DEWEN')}:</strong> Kurgusal bir cilt bakım mağazası. Şişeyi sürükleyip çevirin, ürünü açın, sepete ekleyin.</li>
</ul>
<figure>${shot('wrenfield', 0, 'Wrenfield demosunun açılışı: 3D döşenmiş bir oturma odası')}<figcaption>Wrenfield gerçek bir firma değil, demosu ise çalışıyor. Örnek siteler İngilizcedir.</figcaption></figure>
<h2>3D web sitesi fiyatları</h2>
${table('3D web sitesi başlangıç fiyatları', ['Site', 'Ne içerir', 'Başlangıç'], [
  ['Etkileşimli 3D site', 'Çevrilen, açılan ya da kaydırdıkça ilerleyen bir 3D sahne ve telefonlar için hafif sürümü', `${money(T.interactive, 'tr-TR')} (${lira(T.interactive)})`],
  ['Sipariş alan 3D site', 'Ürün seçici, online mağaza, rezervasyon ya da müşteri hesapları', `${money(T.custom, 'tr-TR')} (${lira(T.custom)})`],
])}
<p>Fiyatlar dolar üzerindendir. Lira karşılıkları Merkez Bankası’nın ${LIRA.date.split('-').reverse().join('.')} tarihli kuruyla hesaplanmış tahminlerdir.</p>
<p>3D olmayan siteler daha ucuzdur. ${out('https://armut.com/fiyatlari/web-tasarim_718', 'Armut')}, web tasarım için ortalama 3.800 TL ile 111.110 TL arasını gösteriyor (26 Aralık 2026). Bizim tek sayfalık sitemiz ${money(T.page, 'tr-TR')} (${lira(T.page)}) fiyatla başlar.</p>
<h2>Fiyatı ne değiştirir</h2>
<ul>
<li><strong>Model sayısı.</strong> Bir şişe küçük iştir, altı kumaşta yirmi sandalye büyük iştir.</li>
<li><strong>Modelin ne yaptığı.</strong> Çevirmek kolaydır. Açılması, malzeme değiştirmesi ve başka parçalara oturması ayrı ayrı tasarlanır.</li>
<li><strong>Elinizdeki dosyalar.</strong> CAD dosyanız varsa işin bir kısmı hazırdır.</li>
<li><strong>Arkasındaki sistem.</strong> Ödeme, stok ve müşteri hesapları fiyatı artırır.</li>
</ul>
<h2>Sık sorulan sorular</h2>
${faq([
  ['3D site telefonda çalışır mı?', 'Evet. Telefonlar için daha hafif bir sürüm hazırlıyoruz. 3D çalışmayan yerde resimler görünür.'],
  ['3D modelim yok, sorun olur mu?', 'Hayır. Ürününüzü fotoğraf ve ölçülerden modelleyebiliriz.'],
  ['Mevcut siteme 3D eklenebilir mi?', 'Çoğu zaman evet. Sitenizin adresini yazın, bakıp söyleyelim.'],
  ['3D, Google sıralamasına zarar verir mi?', 'Tek başına vermez. Yazılar yalnızca 3D sahnenin içindeyse ya da sayfa yavaşsa zarar verir. Biz yazıları sayfada tutar, sahneyi ayrı yükleriz.'],
])}`,
  },
  {
    path: '/work/glyphix/',
    name: 'Glyphix',
    title: 'Glyphix: a website for an Android app | BLOK.',
    description: 'BLOK. built glyphix.site, the website for a free, open source app that makes Nothing phones light up with your music.',
    h1: 'Glyphix',
    lead: 'A client project. Glyphix is a free, open source app that makes the lights on the back of Nothing phones follow your music. We designed and built its website.',
    action: ['Open glyphix.site', WORK_URLS.glyphix],
    scene: { act: 'picture', attrs: 'data-look="dots" data-src="/shots/glyphix-0.webp"', still: 'w-glyphix' }, paper: '#0b0c0b', dark: true,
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
    scene: { act: 'picture', attrs: 'data-look="slats" data-src="/shots/wrenfield-0.webp"', still: 'w-wrenfield' }, paper: '#e4d6bd',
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
    scene: { act: 'picture', attrs: 'data-look="glass" data-src="/shots/dewen-2.webp"', still: 'w-dewen' }, paper: '#0a1c15', dark: true,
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

export const CASE_IDS: WorkId[] = ['glyphix', 'dewen', 'wrenfield']
/** Everything on the shelf, by topic. */
export const SHELF = shelve(PAGES.filter((p) => p.topic).map((p) => ({ ...p, topic: p.topic! })))
const entry = (path: string): Entry => { const e = SHELF.find((x) => x.path === path) ?? PAGES.find((x) => x.path === path); if (!e) throw new Error('No page at ' + path); return e as Entry }
PAGES.push(...GUIDES.map((g): Page => ({
  path: pathOf(g.slug), guide: g, topic: g.topic, name: g.name, title: g.title.length > 60 ? g.title.replace(' | BLOK.', '') : g.title, description: g.description, h1: g.h1, lead: g.lead, body: g.body, parent: '/guides/', about: { '@type': 'Thing', name: g.name },
  scene: { act: 'shelf', attrs: open(pathOf(g.slug)), still: 'guides' },
})))
/** The shelf beside a guide: its own topic, with this one taken out. It stands last, where it hides none of the others. */
function open(path: string) { const me = entry(path), list = [...SHELF.filter((x) => x.topic === me.topic && x !== me).slice(0, 4), me]; return `${books(list)} data-open="${list.length - 1}"` }
const INDEX = {
  path: '/guides/', name: 'Guides', title: 'Website guides: costs, planning and 3D, with sources | BLOK.',
  description: `${SHELF.length} short guides on what a website costs, who should build it, how to plan it and what to do once it is online. Real prices, with sources and dates.`,
  h1: 'Guides', lead: 'What we would tell a friend who needs a website. Real prices with their sources, and the cases where you should not hire us.',
}
/** The pages listed at the foot of every page. */
export const FOOT: Record<string, { path: string; name: string }[]> = { en: [INDEX, ...PAGES.filter((p) => !p.lang && !p.guide && !p.path.startsWith('/work/'))], tr: PAGES.filter((p) => p.lang === 'tr') }
/** Every page made here, for the sitemap and llms.txt. */
export const LISTED: { path: string; name: string; description: string; lang?: 'tr'; pair?: string }[] = [...PAGES.filter((p) => !p.guide), INDEX, ...PAGES.filter((p) => p.guide)]
const TRAIL: Record<string, { name: string; path: string }> = { '/work/': { name: en.nav.work, path: '/work/' }, '/interactive-3d-websites/': PAGES[0], '/guides/': INDEX }
const day = (path: string) => new Date(dateOf(path)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

const ORG = { '@id': SITE + '/#organization' }
function head(p: Omit<Page, 'scene' | 'body' | 'about'> & { still: string; cites?: string[]; about?: object; list?: Entry[] }) {
  const url = SITE + p.path, lang = p.lang ?? 'en', trail = [{ name: 'BLOK.', path: lang === 'tr' ? '/tr/' : '/' }, ...(p.parent ? [TRAIL[p.parent]] : []), p], article = !!p.guide || p.path === '/3d-website-cost/'
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'ProfessionalService', ...ORG, name: 'BLOK. WebDev Studio', url: SITE + '/', email: LINKS.email, address: { '@type': 'PostalAddress', addressLocality: 'Istanbul', addressCountry: 'TR' } },
      {
        '@type': article ? 'Article' : p.list ? 'CollectionPage' : 'WebPage', '@id': url + '#page', url, name: p.title, description: p.description, inLanguage: lang, image: `${SITE}/stills/${p.still}.webp`, dateModified: dateOf(p.path), about: p.about,
        ...(article ? { headline: p.h1, author: ORG, publisher: ORG, datePublished: p.guide ? '2026-12-27' : '2026-12-26', mainEntityOfPage: url, citation: p.guide ? p.guide.sources?.map(([u]) => u) : p.cites } : { isPartOf: { '@id': SITE + '/#website' } }),
        ...(p.list ? { mainEntity: { '@type': 'ItemList', itemListElement: p.list.map((g, i) => ({ '@type': 'ListItem', position: i + 1, name: g.h1, url: SITE + g.path })) } } : {}),
      },
      { '@type': 'BreadcrumbList', itemListElement: trail.map((t, i) => ({ '@type': 'ListItem', position: i + 1, name: t.name, item: SITE + t.path })) },
    ],
  }
  const both = p.pair ? [[lang, p.path], [lang === 'tr' ? 'en' : 'tr', p.pair], ['x-default', lang === 'tr' ? p.pair : p.path]].map(([l, path]) => `\n  <link rel="alternate" hreflang="${l}" href="${SITE}${path}">`).join('') : ''
  return `<title>${esc(p.title)}</title>
  <meta name="description" content="${esc(p.description)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <link rel="canonical" href="${url}">${both}
  ${social(p.title, p.description, url, lang, article ? 'article' : 'website')}
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`
}

/** Each h2 starts a part of its own, with its pictures below the words. */
function compose(html: string, c: Content) {
  const drawn = (f: string) => f.replace(/<img src="(\/shots\/[^"]+)" alt="([^"]*)"[^>]*>/g, (_, src: string, alt: string) => sheet(c, src, alt.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')))
  return html.trim().split(/(?=<h2>)/).map((part) => {
    const figures: string[] = [], words = part.replace(/<figure>[\s\S]*?<\/figure>\n?/g, (f) => { figures.push(drawn(f)); return '' })
    const [, title, rest] = words.match(/^<h2>([\s\S]*?)<\/h2>([\s\S]*)$/)!
    return `<section class="part" id="${slug(title)}"><h2 data-rise>${title}</h2><div class="part-copy">${rest.trim()}</div>${figures.join('')}</section>`
  }).join('\n')
}
const page = (c: Content, here: Parameters<typeof header>[1], other: string, foot: { path: string; name: string }[], main: string) => `<a class="skip" href="#main">${c.skip}</a>
${header(c, here, other)}
<div class="world" id="blocks" aria-hidden="true"></div>
<main id="main">
${main}
</main>
${footer(c, foot, other)}`

function render(p: Page) {
  const c = p.lang === 'tr' ? tr : en, other = p.pair ?? (p.lang === 'tr' ? '/' : '/tr/'), g = p.guide
  const [label, href] = p.action ?? [], away = href?.startsWith('http') ? ' target="_blank" rel="noopener"' : ''
  const id = CASE_IDS.find((k) => p.path === `/work/${k}/`), n = id && CASE_IDS[(CASE_IDS.indexOf(id) + 1) % CASE_IDS.length], w = en.work.find((x) => x.id === n)
  const next = w ? `<section class="next"><a href="/work/${n}/">${sheet(en, `/shots/${n}-0.webp`, `The ${w.name} site`)}<span class="next-name">${roll(w.name)}</span></a></section>` : ''
  const button = label ? `<a class="pill solid big" href="${href}"${away}>${roll(label)}</a>` : ''
  const titles = [...p.body.matchAll(/<h2>([\s\S]*?)<\/h2>/g)].map((m) => m[1])
  const toc = g ? `<nav class="part toc" aria-label="On this page"><h2>On this page</h2><ol>${titles.map((t) => `<li><a href="#${slug(t)}">${t}</a></li>`).join('')}</ol></nav>` : ''
  const sources = g?.sources ? `<section class="part" id="sources"><h2 data-rise>Sources</h2><div class="part-copy"><p>We read all of these on 27 December 2026. Prices change, so check them before you decide.</p><ul>${g.sources.map(([u, t]) => `<li>${out(u, t)}</li>`).join('')}</ul></div></section>` : ''
  return file({ lang: c.lang, cls: id ? `p-case p-${id}` : 'p-guide', dark: p.dark, paper: p.paper, head: head({ ...p, still: p.scene.still, cites: [...new Set([...p.body.matchAll(/href="(https:[^"]+)"/g)].map((m) => m[1]))] }), end: headEnd(false), body: page(c, id ? 'work' : g ? 'guides' : '', other, FOOT[c.lang].filter((x) => x.path !== p.path), `<section class="${id ? 'case' : 'guide'}${g ? ' long' : ''}">
  <h1 data-near>${p.h1}</h1><div class="case-side" data-in><p>${p.lead}</p>
  ${g ? `<p class="when"><a href="/guides/#${g.topic}">${TOPICS[g.topic]}</a><time datetime="${dateOf(p.path)}">Updated ${day(p.path)}</time></p>` : `<div class="row">${button}</div>`}</div>
  ${act(c, p.scene.act, p.scene.still, 'case-act', p.scene.attrs)}
</section>
${toc}${compose(p.body, c)}${sources}
${g ? related(g.next.map((x) => entry(pathOf(x)))) : next}`) })
}

const shelfPage = () => file({ lang: 'en', cls: 'p-guides', head: head({ ...INDEX, still: 'guides', list: SHELF }), end: headEnd(false), body: page(en, 'guides', '/tr/', FOOT.en.filter((x) => x !== INDEX), `<section class="shelf-top">
  <h1 data-near>${INDEX.h1}</h1><p data-in>${INDEX.lead}</p>
  ${act(en, 'shelf', 'guides', 'shelf-act', books(SHELF))}
</section>
${index(SHELF)}`) })

/** The page for an address that leads nowhere. One file answers for all of them, so it holds both languages and keeps the one of the address. */
function lost() {
  const words = { en: { c: en, title: 'There is no page here', text: 'The address may be mistyped, or the page has moved. One of these should help.', links: [['Home', '/'], [en.nav.work, '/work/'], [en.nav.pricing, '/pricing/'], ['Guides', '/guides/']] }, tr: { c: tr, title: 'Burada bir sayfa yok', text: 'Adres yanlış yazılmış ya da sayfa taşınmış olabilir. Bunlardan biri işinizi görür.', links: [['Ana sayfa', '/tr/'], [tr.nav.work, '/tr/isler/'], [tr.nav.pricing, '/tr/fiyatlar/'], [tr.nav.brief, '/tr/bize-yazin/']] } }
  const one = ({ c, title, text, links }: (typeof words)['en']) => page(c, '', c.lang === 'en' ? '/tr/' : '/', FOOT[c.lang], `<section class="lost">${act(c, 'word', 'lost', 'lost-act', 'data-text="4O4" data-red="1" data-ink data-full')}<h1 data-near>${title}</h1><div class="case-side"><p>${text}</p><div class="row">${links.map(([n, to], i) => `<a class="pill${i ? '' : ' solid'}" href="${to}">${roll(n)}</a>`).join('')}</div></div></section>`)
  return file({
    lang: 'en', cls: 'p-lost', end: headEnd(false).replace(/\n<script defer src="\/visits.js"><\/script>/, ''),
    head: `<title>${words.en.title} | BLOK.</title>\n  <meta name="description" content="${words.en.text}">\n  <meta name="robots" content="noindex">`,
    body: `${one(words.en)}
<template id="tr">${one(words.tr)}</template>
<script>(function (d) { var t = d.getElementById('tr'); if (/^\\/tr(\\/|$)/.test(location.pathname)) { d.documentElement.lang = d.body.dataset.lang = 'tr'; d.title = ${JSON.stringify(words.tr.title + ' | BLOK.')}; d.body.replaceChildren(t.content) } else t.remove() })(document)</script>`,
  })
}

/** File name in the build, and its content. Vite adds the styles and the script. */
export const PAGE_FILES: Record<string, string> = { ...Object.fromEntries(PAGES.map((p) => [p.path.slice(1) + 'index.html', render(p)])), 'guides/index.html': shelfPage(), '404.html': lost() }
