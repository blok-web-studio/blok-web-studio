import { PRICES, money } from '../config'
import { T, list, out, table, type Guide } from '../parts'

const care = PRICES.care, S = {
  inline: ['https://inlinewebstudio.com/', 'Inline Web Studio, prices'], charlotte: ['https://charlottewebdesignstudio.com/services/website-design-pricing/', 'Charlotte Web Design Studio, prices'],
  light: ['https://lightwebmedia.com/pricing', 'Light Web Media, prices'], clearday: ['https://cleardaystudio.com/', 'Clearday Studio, prices'],
  squarespace: ['https://www.squarespace.com/blog/how-much-does-a-website-cost', 'Squarespace, what its plans cost'], wix: ['https://www.wix.com/blog/wix-premium-plans', 'Wix, its plans in December 2026'],
  ga: ['https://gawebdev.com/ecommerce-website-design-packages-pricing/', 'GA Web Dev, shop prices'], designbub: ['https://designbub.com/web-development/ecommerce-website-development', 'DesignBub, shop prices'],
  shopify: ['https://www.shopify.com/pricing', 'Shopify, plans'], cards: ['https://www.shopify.com/blog/credit-card-processing-fees', 'Shopify, card fees in the US'], stripe: ['https://stripe.com/pricing', 'Stripe, card fees in the US'], woo: ['https://woocommerce.com/pricing/', 'WooCommerce, what a shop costs'],
  solstice: ['https://www.solsticewebco.com/post/website-redesign-cost', 'Solstice Web Co, redesign prices'], studio3c: ['https://studio3c.dev/retail-ecommerce-web-design', 'Studio3C, prices'],
  porkbun: ['https://porkbun.com/products/domains', 'Porkbun, domain prices'], gandi: ['https://www.gandi.net/en-US/domain/tld/com', 'Gandi, .com prices'], siteground: ['https://world.siteground.com/wordpress-hosting.htm', 'SiteGround, hosting prices'], kinsta: ['https://kinsta.com/pricing/', 'Kinsta, hosting prices'],
  google: ['https://knowledge.workspace.google.com/admin/billing/compare-flexible-and-annual-fixed-term-payment-plans', 'Google Workspace, prices for each user'], zoho: ['https://www.zoho.com/mail/zohomail-pricing.html', 'Zoho Mail, prices'],
  webcare: ['https://webcarestudios.com/services/website-care-plans', 'Web Care Studios, care plans'], wynne: ['https://wynnewebdesign.com/services/maintenance/', 'Wynne Web Design, care plans'],
} satisfies Record<string, [string, string]>
const by = (k: keyof typeof S, label: string) => out(S[k][0], label)

export const COST: Guide[] = [
  {
    slug: 'small-business-website-cost', topic: 'cost', name: 'Small business website cost',
    title: 'Small business website cost in 2026, with real prices | BLOK.',
    description: `What small studios publish for a small business website in 2026, from ${money(T.page)} to $4,000, what a site builder costs instead, and what moves the price.`,
    h1: 'What does a small business website cost?',
    lead: `Small studios that print their prices ask between ${money(T.page)} and $4,000 for a site of one to ten pages. A site builder costs from about $4 to $19 a month, paid by the year, and your own time.`,
    body: `
<h2>Prices small studios publish</h2>
<p>We read these on the studios' own pages on 27 December 2026. They are examples and not an average. Many studios publish nothing. We are a small one that does.</p>
${table('Published prices for small business websites', ['Studio', 'One page or a few', 'Up to ten pages'], [
  ['BLOK. (us)', `From ${money(T.page)}, one page`, `From ${money(T.business)}, up to six pages`],
  [by('inline', 'Inline Web Studio'), '$650, one page', '$2,800'],
  [by('clearday', 'Clearday Studio'), '$750', '$1,950, up to fifteen pages'],
  [by('charlotte', 'Charlotte Web Design Studio'), 'From $900, one page', 'From $2,400'],
  [by('light', 'Light Web Media'), 'From $2,500, up to six pages', 'From $4,000, with booking'],
])}
<h2>What a site builder costs instead</h2>
<p>The cheapest plan with your own domain and no adverts is $17 a month at ${by('wix', 'Wix')} and starts at $19 a month at ${by('squarespace', 'Squarespace')}, both paid by the year. Over three years that is $612 and $684, before the hours you put in.</p>
<p>If your budget is under ${money(T.page)}, take the builder. We say the same on our price page. <a href="/guides/website-builder-or-custom/">Website builder or custom site</a> goes through the choice.</p>
<h2>What moves the price</h2>
${list([
  '<strong>Kinds of page, more than pages.</strong> Ten service pages that share one layout cost less than four pages that each look different.',
  '<strong>Who writes the words.</strong> If the studio has to interview you and write everything, that is work, and someone pays for it.',
  '<strong>Photos.</strong> Good ones you already own save money twice: nobody has to take them, and the design has something to show.',
  '<strong>Anything that takes an order.</strong> Payments, bookings and accounts turn a site into software.',
  '<strong>A second language.</strong> Every page is written, laid out and checked twice.',
])}
<h2>What to check before you compare two quotes</h2>
${list([
  'How many pages and how many rounds of changes are in the price',
  'Whether the words and photos are included or expected from you',
  'What the first year costs in total, with domain, hosting and email',
  'What the second year costs, because that is where a cheap site can stop being cheap',
  'Whether you can take the site with you if you leave',
])}
<h2>What ours includes</h2>
<p>A one-page site from us starts at ${money(T.page)} and has up to six sections, a contact form, the basics search engines look for and one round of changes. A business site starts at ${money(T.business)} and has up to six pages, your Google Business profile set up if you meet customers in person, and two rounds of changes. Both come with a free working demo before you decide, and a free first year of hosting.</p>`,
    sources: [S.inline, S.clearday, S.charlotte, S.light, S.wix, S.squarespace],
    next: ['website-running-costs', 'website-builder-or-custom', 'how-to-choose-a-web-studio'],
  },
  {
    slug: 'online-shop-cost', topic: 'cost', name: 'Online shop cost',
    title: 'What an online shop costs to build and run in 2026 | BLOK.',
    description: `Published prices for building an online shop, from $1,499 to $6,000, plus the monthly plans and card fees you pay afterwards. With a worked example.`,
    h1: 'What does an online shop cost?',
    lead: `Small studios publish starting prices from $1,499 to $6,000 to build one. After that you pay for the platform, about 3% of every card payment, and whoever keeps it working. Count all of it before you choose.`,
    body: `
<h2>What it costs to have one built</h2>
<p>Read on each studio's own page on 27 December 2026. Look at the number of products, because that is often what separates two prices.</p>
${table('Published prices for building an online shop', ['Studio', 'What you get', 'From'], [
  [by('designbub', 'DesignBub'), 'Shopify or WooCommerce shop', '$1,499'],
  [by('ga', 'GA Web Dev'), 'Up to 12 simple products, first year of hosting', '$2,495'],
  ['BLOK. (us)', 'Shop or web app of your own design, quoted for what it has to do', money(T.custom)],
  [by('light', 'Light Web Media'), 'Up to 50 products', '$6,000'],
])}
<h2>What it costs to run</h2>
<p>There are two common ways to run a shop, and they charge you in different places.</p>
${table('Running costs of an online shop', ['Way', 'Every month', 'Every sale'], [
  [by('shopify', 'Shopify Basic'), '$19 by the year, $27 by the month', by('cards', '2.9% + 30¢')],
  [by('shopify', 'Shopify Grow'), '$54 by the year, $72 by the month', by('cards', '2.7% + 30¢')],
  [by('woo', 'WooCommerce'), 'The software is free. It puts hosting at $25 to $350 for most stores, and paid extensions at $29 to $299 a year each', 'Your payment provider’s fee'],
  ['A shop built for you', 'Hosting, and somebody to look after it', by('stripe', '2.9% + $0.30 with Stripe')],
])}
<p>The card fees are for ordinary online payments with cards from the United States. Other countries and foreign cards have their own rates. On Shopify, using another company to take the payments adds a fee on top.</p>
<h2>A worked example</h2>
<p>Say you sell 100 orders a month at $40 each. That is $4,000 in sales. At 2.9% and 30 cents, the card fees are $146. The $19 plan is the small part of the bill.</p>
<p>At 10 orders a month the fees are under $15, and the plan costs more than they do. So a small shop should watch its fixed costs, and a busy one should watch its percentage.</p>
<h2>When a ready-made platform is the better buy</h2>
<p>If you sell ordinary products, with sizes and colours, and need stock, shipping labels and returns from the first day, use Shopify or something like it. They have solved those problems already.</p>
<p>Have a shop built when the way people choose is the point: a product they put together themselves, a room they furnish, a price that depends on measurements. That is work a template cannot do for you.</p>
<h2>What people forget to budget for</h2>
${list([
  'Photos of every product, all in the same light',
  'Product text that answers questions, so that you do not have to',
  'Returns, and who pays the postage',
  'The terms, privacy and refund pages your country asks for',
  'An hour a week for stock and prices',
])}`,
    sources: [S.designbub, S.ga, S.light, S.shopify, S.cards, S.woo, S.stripe],
    next: ['/3d-product-configurator/', 'website-running-costs', 'website-accessibility'],
  },
  {
    slug: 'website-redesign-cost', topic: 'cost', name: 'Website redesign cost',
    title: 'Website redesign cost in 2026, and when not to pay for one | BLOK.',
    description: 'What studios publish for a website redesign, from $500 to $5,000, why the old site changes the price, and the cheaper fixes to try first.',
    h1: 'What does a website redesign cost?',
    lead: 'The small studios we checked publish $500 to $5,000. A redesign can cost as much as a new site of the same size, because much of it is one. What the old site adds is the work of moving it without losing the people who already find you.',
    body: `
<h2>What studios publish</h2>
${table('Published website redesign prices', ['Studio', 'What', 'Published price'], [
  [by('studio3c', 'Studio3C'), 'Remodel of an existing site', 'From $500'],
  [by('designbub', 'DesignBub'), 'Shop, redesigned or new', 'From $1,499'],
  [by('solstice', 'Solstice Web Co'), 'Two or three pages', '$3,500'],
  [by('solstice', 'Solstice Web Co'), 'Full site with several pages', '$5,000'],
])}
<p>Read on 27 December 2026. We do redesigns too, and quote them once we have seen the old site. Our starting prices for new sites are a fair guide: ${money(T.page)} for one page and ${money(T.business)} for a business site.</p>
<h2>Try these first</h2>
<p>A redesign is the expensive answer. Some problems have a cheap one.</p>
${table('Problems and their cheaper fixes', ['Problem', 'Try this before a redesign'], [
  ['The site is slow', 'Compress the pictures and remove scripts nobody uses'],
  ['Nobody gets in touch', 'Put what you do, where, and how to reach you on the first screen'],
  ['Google shows the wrong thing', 'Rewrite the page titles and descriptions'],
  ['The text is out of date', 'Rewrite it. Words cost less than design'],
])}
<p>Redesign when the site fights you: it cannot be read on a phone, nobody can edit it, or it describes a business you no longer run.</p>
<h2>What makes a redesign cost more than a new site</h2>
${list([
  '<strong>Old addresses.</strong> Every page that people or Google know has to lead somewhere. That means a list, and a redirect for each line on it.',
  '<strong>Old content.</strong> Someone has to read all of it and decide what stays.',
  '<strong>Things attached to it.</strong> Newsletters, booking tools and payment links have to be found and connected again.',
  '<strong>Keeping the old one online.</strong> It has to keep working until the day you switch.',
])}
<h2>How to keep the price down</h2>
${list([
  'Decide which pages go before you ask for a quote. Fewer pages means fewer of everything.',
  'Find out who holds your domain and hosting passwords now, and not on the day you switch.',
  'Collect the pages that bring you customers and say so. Those are the ones to be careful with.',
  'Write down what you like about the old site. It stops people from fixing what works.',
])}
<p><a href="/guides/website-redesign-checklist/">The redesign checklist</a> puts all of this in order.</p>`,
    sources: [S.studio3c, S.designbub, S.solstice],
    next: ['website-redesign-checklist', 'small-business-website-cost', 'who-owns-your-website'],
  },
  {
    slug: 'website-running-costs', topic: 'cost', name: 'Website running costs',
    title: 'What a website costs to run every year | BLOK.',
    description: 'Domain, hosting, email and care: what each costs a year in 2026, the renewal prices that surprise people, and which bills you can do without.',
    h1: 'What does a website cost to run?',
    lead: `A simple business site can run on about $120 to $340 a year for the domain, hosting and one email address. Managed WordPress can cost more. Paying a studio to look after it often costs more than all three. Ask for the second-year price before you sign anything.`,
    body: `
<h2>The bills, one by one</h2>
${table('Yearly running costs of a website', ['Bill', 'Published prices, 27 December 2026', 'A year'], [
  ['Domain (.com)', `${by('porkbun', 'Porkbun')} from $11.81. ${by('gandi', 'Gandi')} $11.71 at first, then $38.38 to renew`, '$12 to $38'],
  ['Hosting with BLOK.', `First year free, then ${money(care.hosting)} a month`, money(care.hosting * 12)],
  ['Shared hosting', `${by('siteground', 'SiteGround')} from $2.99 a month in the first year, then $17.99`, '$36, then $216'],
  ['Managed WordPress', `${by('kinsta', 'Kinsta')} $30 a month when paid by the year`, '$350'],
  ['Email', `${by('zoho', 'Zoho')} from $1 and ${by('google', 'Google Workspace')} $7 a month for each person`, '$12 to $84'],
])}
<h2>The second-year price</h2>
<p>Hosting and domains are often sold at a first-year price. The table has two examples: a domain that goes from $11.71 to $38.38, and hosting that goes from $2.99 a month to $17.99. Neither is hidden, but the large number on the page is the small one.</p>
<p>Look for the word "renews" next to the price. If you cannot find it, ask.</p>
<h2>What care plans cost</h2>
<p>A care plan pays someone to keep the site updated, watch it and make small changes. What it contains differs a lot, so read the list and not the name.</p>
${table('Published website care plans', ['Studio', 'What the plan covers', 'A month'], [
  ['BLOK. Care Basic', 'Hosting, updates and a monthly check', money(care.basic)],
  ['BLOK. Care Plus', 'The same, plus an hour of edits', money(care.plus)],
  [by('light', 'Light Web Media'), 'Updates, backups, security and uptime', '$99'],
  [by('webcare', 'Web Care Studios'), 'Daily backups. Edits are paid by the hour', '$99'],
  [by('wynne', 'Wynne Web Design'), 'Updates, backups and one small change, for WordPress sites', 'C$99'],
])}
<h2>Do you need one?</h2>
<p>It depends on what the site is made of. WordPress and its plugins need regular updates, because old versions are how sites get broken into. If nobody in your business will do that, pay someone.</p>
<p>A site made of finished pages, with no database behind it, has far less to update. You may only need hosting, and somebody to call when the text changes.</p>
<h2>What you can do without</h2>
${list([
  'Paid SSL. Most hosts include it, and visitors cannot tell a free certificate from a paid one.',
  'Five versions of your domain. Take the one you use, and your country’s if it has one.',
  'A monthly search report that nobody acts on.',
  'A plan with hours of edits, if the text changes twice a year. Pay for the hour instead.',
])}`,
    sources: [S.porkbun, S.gandi, S.siteground, S.kinsta, S.zoho, S.google, S.light, S.webcare, S.wynne],
    next: ['small-business-website-cost', 'who-owns-your-website', 'website-builder-or-custom'],
  },
]
export const WHO: Guide[] = [
  {
    slug: 'website-builder-or-custom', topic: 'who', name: 'Builder or custom site',
    title: 'Website builder or custom website: which one to choose | BLOK.',
    description: `When Wix, Squarespace or WordPress.com is enough, when a custom website pays off, and what each costs over three years.`,
    h1: 'Website builder or custom site?',
    lead: `Use a builder if you have more time than money and your site can look like other sites. Have one made when the site has to do something a template cannot, or when your own hours cost more than ours.`,
    body: `
<h2>What each costs over three years</h2>
<p>Builder prices are the cheapest plan with your own domain and no adverts, paid by the year, read on 27 December 2026.</p>
${table('Three-year cost of builders and custom sites', ['Way', 'To start', 'After three years'], [
  [out('https://wordpress.com/pricing/', 'WordPress.com Personal'), '$4 a month', '$144'],
  [out('https://webflow.com/pricing', 'Webflow Basic'), '$15 a month', '$540'],
  [by('wix', 'Wix Light'), '$17 a month', '$612'],
  [by('squarespace', 'Squarespace'), 'From $19 a month', '$684'],
  ['One-page site from us', `From ${money(T.page)}`, `From ${money(T.page + care.hosting * 24)}`],
  ['Business site from us', `From ${money(T.business)}`, `From ${money(T.business + care.hosting * 24)}`],
])}
<p>Ours includes two years of hosting at ${money(care.hosting)} a month, since the first year is free. A domain is not in our prices or in Webflow’s plans. Squarespace and WordPress.com include one for the first year on annual plans, and charge for it after that. The builders do not count your hours, and that is the number that decides it.</p>
<h2>A builder is the right choice if</h2>
${list([
  `You have less than ${money(T.page)} to spend`,
  'You need something online this week',
  'You enjoy doing it, and will keep it up to date yourself',
  'You are testing an idea that may not exist in six months',
  'Your customers come from Instagram or by word of mouth, and only want your hours and address',
])}
<h2>A custom site is the right choice if</h2>
${list([
  'What you sell is hard to explain with a photo and a paragraph',
  'You compete with businesses that look the same as you, because they use the same templates',
  'You have already lost a weekend to a template and the result is still wrong',
  'The site has to connect to something: a price list, a calendar, a stock system',
  'You want to take the site with you if you change your mind',
])}
<h2>What nobody tells you about builders</h2>
<p>You rent them. If you stop paying, the site goes, and moving out mostly means starting again. Before you begin, look up what the builder lets you export. Text and pictures usually come out. The design usually does not.</p>
<h2>What nobody tells you about custom sites</h2>
<p>You depend on whoever made it. If they disappear, someone else has to learn how it works. So ask what it is built with, where the code is, and whether another developer could take over. <a href="/guides/who-owns-your-website/">Who owns your website</a> has the full list.</p>
<p>If it is 3D you are after, <a href="/guides/3d-website-builders/">3D website builders compared</a> shows which builders can do it.</p>
<h2>A middle way</h2>
<p>Start with a builder and one good page. When you know what people ask for, have the real one made, and send the studio the questions your customers keep asking. That is a better brief than most.</p>`,
    sources: [['https://wordpress.com/pricing/', 'WordPress.com, plans'], ['https://webflow.com/pricing', 'Webflow, site plans'], S.wix, S.squarespace],
    next: ['small-business-website-cost', 'freelancer-agency-or-studio', 'who-owns-your-website'],
  },
  {
    slug: 'freelancer-agency-or-studio', topic: 'who', name: 'Freelancer, agency or studio',
    title: 'Freelancer, agency or small studio for your website? | BLOK.',
    description: 'How freelancers, agencies and small studios differ in price, speed and risk, and which one suits the website you need.',
    h1: 'Freelancer, agency or small studio?',
    lead: 'Take a freelancer for one clear job, an agency when several departments need a say, and a small studio for the space between. The person who does the work matters more than the label on the door.',
    body: `
<h2>How they differ</h2>
${table('Freelancers, studios and agencies compared', ['Who', 'Good at', 'Watch out for'], [
  ['Freelancer', 'One skill, direct contact, low overhead', 'Illness, holidays, and jobs that need a second skill'],
  ['Small studio', 'Design and code from the same people, with one contact', 'Limited capacity. Ask when they can start'],
  ['Agency', 'Large projects, research, many stakeholders', 'You may meet a senior and get a junior. Small jobs wait'],
])}
<h2>What they charge</h2>
<p>Rates for ordinary sites are in <a href="/guides/small-business-website-cost/">what a small business website costs</a>. For 3D and other special work, these are published figures from sellers of it, read on 27 December 2026.</p>
${table('Published rates for special web work', ['Who', 'Published figure', 'Where'], [
  ['Freelancer', '$50 to $120 an hour', out('https://lemon.io/hire/three-js-developers/', 'Lemon.io')],
  ['Agency', '$150 to $250 an hour', out('https://lemon.io/hire/three-js-developers/', 'Lemon.io')],
  ['BLOK. (us), small studio', `${money(PRICES.hourly.rate)} an hour, or a fixed price for a whole site`, '<a href="/pricing/">Our prices</a>'],
])}
<p><a href="/guides/hire-a-threejs-developer/">How to hire a Three.js developer</a> goes into 3D work.</p>
<h2>Choose a freelancer if</h2>
<p>You can describe the job in two sentences. Fix this layout, set up this shop, translate these pages. You know what a good result looks like, and you can judge it yourself.</p>
<h2>Choose an agency if</h2>
<p>The site is one part of something larger: a new brand, a campaign, a system that five teams use. Agencies are built to run meetings, write documents and keep a project moving for a year. You pay for that structure, so be sure that you need it.</p>
<h2>Choose a small studio if</h2>
<p>You want a site that looks and works like yours, you want to talk to the people who make it, and you do not need a committee.</p>
<p>We are one of these, so weigh that as you read. If your project needs an office to visit, a team on call at night or a tender document with forty attachments, we are the wrong choice.</p>
<h2>Six questions for all three</h2>
${list([
  'Who will do the work, and can I talk to them?',
  'Can I open something you made, on my own phone, now?',
  'What happens if you are ill for two weeks?',
  'What is in the price, and what would cost extra?',
  'What do I own at the end?',
  'What would you advise me not to buy?',
])}
<p>The last one is the best. Someone who cannot think of an answer is selling, not advising.</p>`,
    sources: [['https://lemon.io/hire/three-js-developers/', 'Lemon.io, rates of freelancers and agencies']],
    next: ['how-to-choose-a-web-studio', 'how-to-write-a-website-brief', 'what-we-do-not-do'],
  },
  {
    slug: 'how-to-choose-a-web-studio', topic: 'who', name: 'How to choose a web studio',
    title: 'How to choose a web design studio: checks and warning signs | BLOK.',
    description: 'Seven checks you can do in an hour before you hire a web studio, what a fair quote contains, and the warning signs. Use them on us too.',
    h1: 'How do you choose a web studio?',
    lead: 'Open their work on your own phone, read their quote for what is missing, and ask what happens after launch. That takes an hour and tells you more than any portfolio page. Use the same checks on us.',
    body: `
<h2>Seven checks before you hire</h2>
${list([
  '<strong>Open three of their sites on your phone.</strong> Not the pictures of them. Tap things. Are they quick, and can you find the phone number?',
  '<strong>Ask which part they did.</strong> Many portfolios show team projects. That is fine, if they say so.',
  '<strong>Check whether the client is real.</strong> Demo projects are honest work when they are called demos.',
  '<strong>Look at their own site.</strong> If it is slow or broken, yours has a good chance of being the same.',
  '<strong>Send a question and time the answer.</strong> This is as fast as they will ever be.',
  '<strong>Ask for a price range before the first call.</strong> If nobody will say a number, you are the one being measured.',
  '<strong>Ask what they would leave out.</strong> A good studio makes your list shorter.',
])}
<h2>What a fair quote contains</h2>
${list([
  'The pages and functions, listed one by one',
  'Who writes the text and who supplies the photos',
  'How many rounds of changes are included, and what one more costs',
  'When you see something for the first time',
  'What you pay, and when',
  'What hosting and changes cost after launch',
  'What belongs to you at the end',
])}
<h2>Warning signs</h2>
${list([
  `<strong>A promise of first place on Google.</strong> ${out('https://developers.google.com/search/docs/fundamentals/do-i-need-seo', 'Google itself')} says that nobody can guarantee it.`,
  '<strong>Your domain registered in their name.</strong> It should be in yours from the first day.',
  '<strong>A discount that ends tonight.</strong> Your website is not a mattress.',
  '<strong>No questions about your customers.</strong> Then the design will be about the designer.',
  '<strong>Reviews without names, projects or dates.</strong> You cannot check them, so do not count them.',
])}
<h2>The checks, used on us</h2>
<p><strong>Work you can open:</strong> three sites, all online. <a href="/work/glyphix/">Glyphix</a> is a client project. <a href="/work/dewen/">DEWEN</a> and <a href="/work/wrenfield/">Wrenfield</a> are demos for companies we made up, and we call them that everywhere.</p>
<p><strong>Reviews:</strong> we have none on this site yet, and we will not write our own.</p>
<p><strong>Price:</strong> <a href="/pricing/">published</a>, with what moves it.</p>
<p><strong>First look:</strong> a free working demo in 1 to 2 weeks. If you say no, you pay nothing.</p>
<p><strong>What we turn down:</strong> it has <a href="/guides/what-we-do-not-do/">a page of its own</a>.</p>`,
    sources: [['https://developers.google.com/search/docs/fundamentals/do-i-need-seo', 'Google Search Central, do you need an SEO']],
    next: ['freelancer-agency-or-studio', 'who-owns-your-website', 'what-we-do-not-do'],
  },
  {
    slug: 'who-owns-your-website', topic: 'who', name: 'Who owns your website',
    title: 'Who owns your website? Domain, design, code and accounts | BLOK.',
    description: 'A website is seven things that can belong to different people. Check who holds your domain, hosting, code and accounts before you need to leave.',
    h1: 'Who owns your website?',
    lead: 'Whoever holds the accounts. The domain matters most: if it is registered to someone else, they control your address and often your email. Check these seven things now, while everyone is still friendly.',
    body: `
<h2>Seven things to check</h2>
${table('Parts of a website and who should hold them', ['Part', 'Who should hold it', 'How to check'], [
  ['Domain', 'You', 'Log in at the registrar. Your name and email should be on it'],
  ['Hosting', 'You, or the studio with a way out', 'Ask how the site would be handed over'],
  ['Design and code', 'Whatever the contract says', 'Look for the words licence, ownership and transfer'],
  ['Text and photos', 'You, if you made or bought them', 'Keep the originals and the receipts'],
  ['Fonts and stock pictures', 'The licence holder', 'Ask in whose name they were bought'],
  ['Google accounts', 'You', 'You should be the owner and the studio a user'],
  ['Email', 'You', 'Find out where it runs before you move anything'],
])}
<h2>The domain comes first</h2>
<p>A site can be built again in weeks. A domain that belongs to someone else can be lost for good. If your studio registered it for you, ask them to move it to an account in your name.</p>
<p>Under current ICANN policy, a registrar that does not let you get the transfer code yourself has to give it to you within ${out('https://www.icann.org/en/contracted-parties/accredited-registrars/resources/domain-name-transfers/policy', 'five calendar days')} of your request. A domain can be locked for 60 days after it was registered, moved, or given to a new owner, so do not leave this until the week you need it. Country domains such as .com.tr or .co.uk have rules of their own.</p>
<h2>What to put in writing</h2>
<p>We are not lawyers, and the rules differ from country to country. These are the questions a contract should answer.</p>
${list([
  'What do I own once I have paid?',
  'What do I only have a licence for, and does it end?',
  'Will I get the files, and in which form?',
  'May the studio show the site in its portfolio?',
  'What happens to my site if the studio closes?',
])}
<h2>If you are locked out</h2>
${list([
  'Look up the domain in a public WHOIS search to see which registrar it is with.',
  'Search your mailbox for that company’s name. The first receipt often shows whose account it is.',
  'Ask the person who set it up, in writing and politely. Most of the time they forgot.',
  'If that fails, the registrar will tell you what proof it needs.',
])}
<h2>How it works with us</h2>
<p>You are not tied to our hosting. The first year is free, and after that you can pay for a plan or move the site elsewhere.</p>
<p>Once you have paid and the site is live, the design and code made for you are yours. The parts that we use in every project stay ours, and you may use them on your site for as long as you like. Your text, photos and logo were always yours. We may show the site in our portfolio unless you tell us not to. <a href="/terms.html">Our terms</a> have the full text.</p>`,
    sources: [['https://www.icann.org/en/contracted-parties/accredited-registrars/resources/domain-name-transfers/policy', 'ICANN, transfer policy'], ['https://www.icann.org/resources/pages/benefits-2013-09-16-en', 'ICANN, rights of domain owners']],
    next: ['how-to-choose-a-web-studio', 'website-redesign-checklist', 'website-running-costs'],
  },
]
