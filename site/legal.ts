/*
 * Privacy and terms, in English and Turkish. Plain files that use public/page.css, so that they open without the rest of the site.
 * They describe what the code does and what the site already promises. When either changes, change these too.
 */
import { LINKS, PRICES, SITE, money } from './config'
import { wordmark } from './frame'

/** Who runs the studio, as the law wants it named. Left out of the pages while it is empty. This file is public. */
const OWNER = { name: '', address: '', tax: '' }
const DATE = { en: '27 December 2026', tr: '27 Aralık 2026' }
const mail = `<a href="mailto:${LINKS.email}">${LINKS.email}</a>`, ul = (items: string[]) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`
const link = (href: string, label: string) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`
const who = (place: string) => ['BLOK. WebDev Studio', OWNER.name, OWNER.address || place, OWNER.tax, mail, `<a href="${LINKS.whatsapp}">WhatsApp ${LINKS.whatsappLabel}</a>`].filter(Boolean).join('<br>')

interface Doc { lang: 'en' | 'tr'; path: string; pair: string; title: string; text: string; body: string }
export const LEGAL: Doc[] = [
  {
    lang: 'en', path: '/privacy.html', pair: '/tr/gizlilik.html', title: 'Privacy', text: 'What BLOK. collects through this website, why, who else handles it, and how to have it deleted.',
    body: `
<h2>Who is responsible</h2>
<p>${who('Istanbul, Turkey')}</p>
<h2>When you send a brief</h2>
<p>We store what you type into the form: your name, email address, project type, budget and message, plus your company, social page and discount code if you add them, and the language of the page. We use it to reply to you and to plan your project. The fields marked optional can stay empty. Without the others we cannot answer.</p>
<p>We also store a scrambled (hashed) form of your IP address, which limits how many briefs one connection can send. We do not store the address itself with your brief.</p>
<p>If you visited the site the same day, your brief also records which site or link sent you, your country and whether you used a phone or a computer.</p>
<p>You can unsend a brief for an hour after sending it, unless we have started on it. That deletes it from our database. For a week we keep only its number and a scrambled key, with nothing about you, so an old notification can say that the brief was taken back. A notification we already received can still show your name, the kind of project and the budget.</p>
<p>To make that possible, your browser keeps a copy of your answers and a key to that brief, on your device only. The copy stops working after an hour. If you unsend the brief, your answers stay on your device for 24 hours or until you send it again. The copy is erased the next time you open the site after that.</p>
<h2>When you visit</h2>
<p>We count visits ourselves, without cookies and without an analytics company. For each day we keep totals: how many people came, which pages they opened, which site or link they came from, their country, the kind of device, and how many reached and sent the brief form.</p>
<p>We also count which parts of the page people got to, the last question they reached in an unfinished brief, whether the 3D scene appeared, and how many seconds that took. We never record what you type into a brief you do not send, and we do not record your screen or your mouse.</p>
<p>Links we share, such as the one on our Instagram, can carry a name like <em>?from=instagram-bio</em>. It is the same for everyone who opens that link and says nothing about you.</p>
<p>To count a person once, we turn the IP address and browser name into a scrambled code with a key that changes every day. The code, the key and the notes we keep beside the code to avoid counting you twice are deleted after 48 hours. Only the daily totals stay. We never store the address itself. If your browser sends Do Not Track or Global Privacy Control, we count nothing.</p>
<h2>Why we are allowed to</h2>
${ul([
  '<strong>Your brief:</strong> you ask us for an offer, and we need your answers to make one. In law, that is a step towards a contract (KVKK article 5/2-c, GDPR article 6(1)(b)).',
  '<strong>The scrambled address and the visit counts:</strong> we have a legitimate interest in keeping the form free of spam and in knowing whether the site works (KVKK article 5/2-f, GDPR article 6(1)(f)). You can object to this.',
])}
<p>All of it is collected automatically, through this website. We do not sell it, use it for adverts, or let a program make decisions about you.</p>
<h2>Who else handles it</h2>
${ul([
  `<strong>${link('https://vercel.com/legal/privacy-policy', 'Vercel')}</strong> hosts this site. Every request passes through it.`,
  `<strong>${link('https://upstash.com/trust/privacy.pdf', 'Upstash')}</strong> runs the database that holds briefs and visit totals.`,
  '<strong>Google and the makers of our browsers</strong> deliver the notification that a brief has arrived. It carries your name, the kind of project and the budget.',
])}
<p>These companies are outside Turkey, and may be outside your country too. So what you send us is processed abroad.</p>
<h2>How long we keep it</h2>
<p>We keep a brief for as long as we need it to answer you, do the work and account for it. It has no automatic end date, so write to us if you want it gone sooner. Visit codes last 48 hours. Daily totals stay, and nobody can be recognised in them.</p>
<h2>Cookies</h2>
<p>The public site sets no cookies and has no advertising. Your browser remembers whether you turned the sound off. While the site is open in a tab it also remembers a layout you are taking to the brief and which page you came from. All of that stays on your device, and so does the copy of a brief you just sent, described above. The private admin area uses one cookie to keep its owner signed in.</p>
<h2>Other services</h2>
<p>If you contact us through WhatsApp, Instagram, Fiverr or email, their own privacy policies apply. Links to our work open other websites.</p>
<h2>Your rights</h2>
<p>Write to ${mail}, and we will answer within 30 days, free of charge. You can ask us:</p>
${ul([
  'whether we hold anything about you, what it is, why, and who received it',
  'for a copy of it',
  'to correct or delete it, and to tell those who received it',
  'to stop or limit using it',
  'to look again at a result that a program alone reached about you, although we have none',
  'for compensation, if handling it unlawfully has harmed you',
])}
<p>If our answer does not satisfy you, you can complain to the ${link('https://www.kvkk.gov.tr/', 'Personal Data Protection Authority')} in Turkey, or to the data protection authority of the country you live in.</p>`,
  },
  {
    lang: 'tr', path: '/tr/gizlilik.html', pair: '/privacy.html', title: 'Gizlilik ve KVKK aydınlatma metni', text: 'BLOK. bu site üzerinden hangi verileri topluyor, neden topluyor, kimlerle paylaşıyor ve nasıl sildirebilirsiniz.',
    body: `
<h2>Veri sorumlusu</h2>
<p>${who('İstanbul, Türkiye')}</p>
<h2>Bize yazdığınızda</h2>
<p>Forma yazdıklarınızı saklıyoruz: adınız, e-posta adresiniz, proje türü, bütçe ve mesajınız, eklediyseniz şirketiniz, sosyal medya sayfanız ve indirim kodunuz, bir de sayfanın dili. Bunları size cevap vermek ve projenizi planlamak için kullanıyoruz. İsteğe bağlı alanları boş bırakabilirsiniz. Diğerleri olmadan size cevap veremeyiz.</p>
<p>IP adresinizin karıştırılmış (hash) bir halini de saklıyoruz. Aynı bağlantıdan gönderilebilecek mesaj sayısını bununla sınırlıyoruz. Adresin kendisini mesajınızla birlikte saklamıyoruz.</p>
<p>Siteyi aynı gün gezdiyseniz, mesajınıza hangi site ya da bağlantıdan geldiğiniz, ülkeniz ve telefon mu bilgisayar mı kullandığınız da eklenir.</p>
<p>Üzerinde çalışmaya başlamadıysak, gönderdiğinizi bir saat içinde geri alabilirsiniz. Bu, mesajı veritabanımızdan siler. Bir hafta boyunca yalnızca numarasını ve karıştırılmış bir anahtarı tutarız, bunlarda sizinle ilgili bir şey yoktur. Bize daha önce ulaşan bir bildirimde adınız, proje türü ve bütçe görünmeye devam edebilir.</p>
<p>Bunun için tarayıcınız cevaplarınızın bir kopyasını ve mesajın anahtarını yalnızca sizin cihazınızda tutar. Kopya bir saat sonra geçersiz olur. Mesajı geri alırsanız cevaplarınız 24 saat boyunca ya da yeniden gönderene kadar cihazınızda kalır, sonra siteyi ilk açışınızda silinir.</p>
<h2>Siteyi gezdiğinizde</h2>
<p>Ziyaretleri kendimiz sayıyoruz. Çerez ya da analiz şirketi kullanmıyoruz. Her gün için toplamları tutuyoruz: kaç kişi geldi, hangi sayfaları açtı, nereden geldi, hangi ülkeden, ne tür bir cihazla, kaçı forma ulaştı ve gönderdi.</p>
<p>Sayfanın hangi bölümlerine ulaşıldığını, yarım kalan formda ulaşılan son soruyu, 3D sahnenin açılıp açılmadığını ve kaç saniye sürdüğünü de sayıyoruz. Göndermediğiniz bir forma yazdıklarınızı, ekranınızı ya da farenizi asla kaydetmiyoruz.</p>
<p>Bir kişiyi bir kez saymak için IP adresini ve tarayıcı adını, her gün değişen bir anahtarla karıştırılmış bir koda çeviriyoruz. Kod, anahtar ve yanındaki notlar 48 saat sonra silinir. Adresin kendisini saklamıyoruz. Tarayıcınız Do Not Track ya da Global Privacy Control gönderiyorsa hiçbir şey saymıyoruz.</p>
<h2>Hukuki sebepler ve toplama yöntemi</h2>
${ul([
  '<strong>Formdaki bilgiler:</strong> bir sözleşmenin kurulmasıyla doğrudan ilgili olduğu için (KVKK madde 5/2-c).',
  '<strong>Karıştırılmış adres ve ziyaret sayıları:</strong> formu istenmeyen mesajlardan korumak ve sitenin çalışıp çalışmadığını görmek için meşru menfaatimiz kapsamında (KVKK madde 5/2-f).',
])}
<p>Verilerin tamamı bu site üzerinden, otomatik yolla toplanır. Verilerinizi satmıyor, reklam için kullanmıyor ve hakkınızda otomatik karar vermiyoruz.</p>
<h2>Verilerin aktarıldığı taraflar</h2>
${ul([
  `<strong>${link('https://vercel.com/legal/privacy-policy', 'Vercel')}</strong>: siteyi barındırır. Bütün istekler oradan geçer.`,
  `<strong>${link('https://upstash.com/trust/privacy.pdf', 'Upstash')}</strong>: mesajların ve ziyaret toplamlarının tutulduğu veritabanını çalıştırır.`,
  '<strong>Google ve kullandığımız tarayıcıların üreticileri</strong>: yeni mesaj bildirimini iletir. Bildirimde adınız, proje türü ve bütçe bulunur.',
])}
<p>Bu şirketler Türkiye dışındadır. Yani bize gönderdikleriniz yurt dışında işlenir.</p>
<h2>Saklama süresi</h2>
<p>Mesajınızı size cevap vermek, işi yapmak ve kaydını tutmak için gerektiği sürece saklıyoruz. Kendiliğinden silinen bir tarihi yok, daha erken silinmesini isterseniz bize yazın. Ziyaret kodları 48 saat tutulur. Günlük toplamlar kalır, bunlardan kimse tanınamaz.</p>
<h2>Çerezler</h2>
<p>Herkese açık sayfalar çerez kullanmaz ve reklam göstermez. Tarayıcınız sesi kapatıp kapatmadığınızı hatırlar. Site bir sekmede açıkken forma taşıdığınız düzeni ve geldiğiniz sayfayı da hatırlar. Bunların hepsi cihazınızda kalır. Bize ait yönetim alanı, sahibinin oturumunu açık tutmak için tek bir çerez kullanır.</p>
<h2>Diğer hizmetler</h2>
<p>Bize WhatsApp, Instagram, Fiverr ya da e-posta ile ulaşırsanız onların kendi gizlilik kuralları geçerlidir. Çalışmalarımızın bağlantıları başka siteler açar.</p>
<h2>Haklarınız</h2>
<p>KVKK madde 11 uyarınca ${mail} adresine yazarak şunları isteyebilirsiniz. En geç 30 gün içinde, ücretsiz cevap veririz.</p>
${ul([
  'Kişisel verilerinizin işlenip işlenmediğini öğrenmek',
  'İşlenmişse buna ilişkin bilgi istemek',
  'İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenmek',
  'Yurt içinde ya da yurt dışında aktarıldığı kişileri bilmek',
  'Eksik ya da yanlış işlenmişse düzeltilmesini istemek',
  'Silinmesini ya da yok edilmesini istemek',
  'Düzeltme ve silmenin, verilerin aktarıldığı kişilere bildirilmesini istemek',
  'Yalnızca otomatik sistemlerle yapılan bir analiz sonucunda aleyhinize çıkan bir sonuca itiraz etmek',
  'Kanuna aykırı işleme yüzünden zarara uğrarsanız zararın giderilmesini istemek',
])}
<p>Cevabımız sizi tatmin etmezse ${link('https://www.kvkk.gov.tr/', 'Kişisel Verileri Koruma Kurulu')}’na şikâyette bulunabilirsiniz.</p>`,
  },
  {
    lang: 'en', path: '/terms.html', pair: '/tr/kosullar.html', title: 'Terms', text: 'What you can expect from BLOK., from the first message to a finished site, and the rules for using this website.',
    body: `
<h2>Who you are dealing with</h2>
<p>${who('Istanbul, Turkey')}</p>
<h2>Sending a brief costs nothing</h2>
<p>A brief is a question and not an order. Sending one binds neither of us. Nothing can be bought or paid for on this website.</p>
<h2>The free demo</h2>
<p>If we take your project on, we make a working demo first, usually within one to two weeks. It is unfinished and takes no real payments. If you do not want to go on, you owe nothing. Until there is an agreement, the design and code of the demo are not yours to use or copy.</p>
<p>We cannot take every project. If we turn yours down, we tell you.</p>
<h2>The agreement</h2>
<p>If you like the demo, we agree on the work in writing before it continues. That agreement counts, and if it differs from this page, it comes first. It says:</p>
${ul([
  'who the two sides are',
  'what will be made, the price, and how many rounds of changes are included',
  'when you pay, and what happens to that money if either side stops',
  'when it should be finished, and what we need from you by then',
  'what you own once you have paid, and what you only have a licence for',
  'which law applies',
])}
<p>If one of these is missing from yours, ask before you accept it.</p>
<h2>Prices</h2>
<p>The prices on this website are starting prices in US dollars. Yours is the one in the agreement. A domain, card fees, stock photos and the plans of other companies are not included unless the agreement says so. Work outside the agreement costs ${money(PRICES.hourly.rate)} an hour, with a minimum of ${PRICES.hourly.minimumHours} hours, and we ask you first.</p>
<h2>What you give us</h2>
<p>Send us only text, pictures, logos and files that you are allowed to use. They stay yours, and we use them for your project.</p>
<h2>Hosting and care</h2>
<p>The first year of hosting is free with every site. After that you can choose one of <a href="/pricing/#care">our plans</a> or move the site elsewhere. Nothing turns into a paid plan unless you say yes to it.</p>
<h2>What we do not promise</h2>
<p>Nobody can promise a place in search results, a number of visitors or a number of sales, and we do not. Services from other companies, such as hosting, payments and maps, can fail or change without us.</p>
<h2>If you buy as a private person</h2>
<p>Consumer law gives you rights that no terms can take away, and that includes these. They cover faulty work and, in many cases, a period in which you can withdraw from a contract made at a distance. We tell you about them before you agree to anything.</p>
<h2>Orders on Fiverr</h2>
<p>If you order through Fiverr, Fiverr's own terms apply to the order and the payment.</p>
<h2>Using this website</h2>
<p>You may read it, link to it and quote it with its source. The design, code, 3D models and sounds belong to BLOK. or to those who licensed them to us. Please do not try to break in, overload it or send briefs by machine. If you find a security problem, write to us and we will fix it.</p>
<p>The demo companies on this site are made up. Their products cannot be bought.</p>
<p>The guides are general information and not legal or financial advice. We date the prices of others that we quote, and they can change.</p>
<h2>If something goes wrong</h2>
<p>Write to ${mail} first. Nothing on this page limits a responsibility that the law does not allow us to limit.</p>
<h2>Changes to this page</h2>
<p>We can change it, and the date below shows when we last did. An agreement you already have stays as it is.</p>`,
  },
  {
    lang: 'tr', path: '/tr/kosullar.html', pair: '/terms.html', title: 'Koşullar', text: 'İlk mesajdan biten siteye kadar BLOK.’tan ne bekleyebilirsiniz ve bu siteyi kullanmanın kuralları.',
    body: `
<h2>Karşınızdaki taraf</h2>
<p>${who('İstanbul, Türkiye')}</p>
<h2>Bize yazmak ücretsizdir</h2>
<p>Bize gönderdiğiniz form bir sorudur, sipariş değildir. İki tarafı da bağlamaz. Bu sitede hiçbir şey satın alınamaz ve ödeme yapılamaz.</p>
<h2>Ücretsiz demo</h2>
<p>Projenizi kabul edersek önce çalışan bir demo hazırlarız, genellikle bir iki hafta içinde. Demo bitmiş bir site değildir ve gerçek ödeme almaz. Devam etmek istemezseniz hiçbir borcunuz olmaz. Bir anlaşma yapılana kadar demonun tasarımını ve kodunu kullanamaz ya da kopyalayamazsınız.</p>
<p>Her projeyi alamıyoruz. Sizinkini alamayacaksak bunu söyleriz.</p>
<h2>Anlaşma</h2>
<p>Demoyu beğenirseniz iş devam etmeden önce yazılı olarak anlaşırız. Geçerli olan o anlaşmadır. Bu sayfadan farklıysa önce o uygulanır. Anlaşmada şunlar yazar:</p>
${ul([
  'tarafların kim olduğu',
  'ne yapılacağı, fiyatı ve kaç tur değişiklik içerdiği',
  'ne zaman ödeyeceğiniz ve taraflardan biri vazgeçerse o paraya ne olacağı',
  'ne zaman biteceği ve o zamana kadar sizden ne gerektiği',
  'ödemeden sonra nelerin sizin olacağı, neleri yalnızca lisansla kullanacağınız',
  'hangi hukukun uygulanacağı',
])}
<p>Sizinkinde bunlardan biri eksikse kabul etmeden önce sorun.</p>
<h2>Fiyatlar</h2>
<p>Sitedeki fiyatlar ABD doları cinsinden başlangıç fiyatlarıdır. Sizin fiyatınız anlaşmada yazandır. Alan adı, kart komisyonları, stok fotoğraflar ve başka şirketlerin paketleri, anlaşmada yazmıyorsa dahil değildir. Anlaşma dışındaki işler saatlik ${money(PRICES.hourly.rate)}, en az ${PRICES.hourly.minimumHours} saattir ve önce size sorarız.</p>
<h2>Bize verdikleriniz</h2>
<p>Yalnızca kullanma hakkınız olan yazı, resim, logo ve dosyaları gönderin. Bunlar sizin olmaya devam eder, biz projeniz için kullanırız.</p>
<h2>Barındırma ve bakım</h2>
<p>Her sitede ilk yıl barındırma ücretsizdir. Sonrasında <a href="/tr/fiyatlar/#care">paketlerimizden</a> birini seçebilir ya da siteyi başka yere taşıyabilirsiniz. Siz evet demeden hiçbir şey ücretli pakete dönüşmez.</p>
<h2>Söz vermediğimiz şeyler</h2>
<p>Arama sonuçlarında bir sıra, belirli sayıda ziyaretçi ya da satış için kimse söz veremez, biz de vermiyoruz. Barındırma, ödeme ve harita gibi başka şirketlerin hizmetleri bizden bağımsız olarak aksayabilir ya da değişebilir.</p>
<h2>Tüketici olarak alıyorsanız</h2>
<p>Tüketici hukukunun size verdiği haklar hiçbir koşulla kaldırılamaz, bu sayfayla da kaldırılamaz. Ayıplı hizmete ilişkin haklarınız ve birçok durumda mesafeli sözleşmeden cayma hakkınız bunların arasındadır. Siz bir şeyi kabul etmeden önce bunları anlatırız.</p>
<h2>Fiverr siparişleri</h2>
<p>Fiverr üzerinden sipariş verirseniz sipariş ve ödeme için Fiverr’ın kendi koşulları geçerlidir.</p>
<h2>Bu siteyi kullanmak</h2>
<p>Siteyi okuyabilir, bağlantı verebilir, kaynağını göstererek alıntı yapabilirsiniz. Tasarım, kod, 3D modeller ve sesler BLOK.’a ya da bize lisans verenlere aittir. Lütfen siteye izinsiz girmeye çalışmayın, siteyi aşırı yüklemeyin ve formu makineyle doldurmayın. Bir güvenlik sorunu bulursanız bize yazın, düzeltelim.</p>
<p>Sitedeki demo şirketler uydurmadır. Ürünleri satın alınamaz.</p>
<h2>Bir sorun olursa</h2>
<p>Önce ${mail} adresine yazın. Bu sayfadaki hiçbir şey, kanunun sınırlamaya izin vermediği bir sorumluluğu sınırlamaz.</p>
<h2>Bu sayfadaki değişiklikler</h2>
<p>Bu sayfayı değiştirebiliriz. Son değişikliğin tarihi aşağıdadır. Daha önce yaptığınız anlaşma olduğu gibi kalır.</p>`,
  },
]

const page = (d: Doc) => {
  const url = SITE + d.path, en = d.lang === 'en' ? d.path : d.pair, tr = d.lang === 'tr' ? d.path : d.pair, other = LEGAL.find((x) => x.lang === d.lang && x !== d)!
  return `<!doctype html>
<html lang="${d.lang}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${d.title} | BLOK. WebDev Studio</title>
  <meta name="description" content="${d.text}">
  <meta name="robots" content="index,follow">
  <meta name="theme-color" content="#f2ede7">
  <link rel="canonical" href="${url}">
  <link rel="alternate" hreflang="en" href="${SITE + en}"><link rel="alternate" hreflang="tr" href="${SITE + tr}"><link rel="alternate" hreflang="x-default" href="${SITE + en}">
  <link rel="icon" href="/favicon.ico" sizes="any">
  <link rel="icon" type="image/png" href="/favicon.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="stylesheet" href="/page.css">
</head>
<body>
  <main>
    <a class="logo" href="${d.lang === 'tr' ? '/tr/' : '/'}" aria-label="BLOK.">${wordmark('')}</a>
    <h1>${d.title}</h1>
    <p>${d.text}</p>${d.body}
    <p class="last">${d.lang === 'tr' ? 'Son güncelleme' : 'Last updated'}: ${DATE[d.lang]}</p>
    <p><a href="${other.path}">${other.title}</a> &nbsp; <a href="${d.pair}" hreflang="${d.lang === 'tr' ? 'en' : 'tr'}" lang="${d.lang === 'tr' ? 'en' : 'tr'}">${d.lang === 'tr' ? 'English' : 'Türkçe'}</a></p>
  </main>
</body>
</html>
`
}
export const LEGAL_FILES = Object.fromEntries(LEGAL.map((d) => [d.path.slice(1), page(d)]))
