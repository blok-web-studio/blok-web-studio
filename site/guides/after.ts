import { LINKS, PRICES, money } from '../config'
import { T, list, out, table, type Guide } from '../parts'

const care = PRICES.care
export const AFTER: Guide[] = [
  {
    slug: 'get-found-on-google', topic: 'after', name: 'Get found on Google',
    title: 'How to get your small business website found on Google | BLOK.',
    description: 'What to do in the first weeks after your website goes online: Search Console, a free Business Profile, page titles, and what to ignore.',
    h1: 'How do you get a new website found on Google?',
    lead: 'Tell Google the site exists, set up a free Business Profile if customers can meet you in person, and give every page a title that says what is on it. Then give it time. Nobody can promise you first place.',
    body: `
<h2>In the first hour</h2>
${list([
  'Add the site to Google Search Console, which is free, and submit the sitemap.',
  'Ask for your most important pages to be read. Google says that it can take a few days to a few weeks, and that it does not promise to include every page.',
  'Do the same in Bing Webmaster Tools. It can copy the site over from Search Console.',
  'Search for your business by name and see what comes up.',
])}
<h2>If customers can meet you</h2>
<p>A ${out('https://business.google.com/us/business-profile/', 'Google Business Profile')} is what puts you on the map, and it is free. It is for businesses that ${out('https://support.google.com/business/answer/13763036?hl=en', 'meet their customers in person')}, in a shop or at the customer’s home. A business that only exists online cannot have one.</p>
<p>Google checks that you are real, for example with a video, a call, an email or a postcard. The review afterwards takes up to five working days, sometimes longer, and a postcard itself can take two weeks. Start before you need the profile.</p>
<h2>Titles that do the work</h2>
<p>Google usually builds the blue line in the results from the title of the page, though it can rewrite it. Say what the page is, for whom, and where.</p>
${table('Page titles compared', ['Instead of', 'Write'], [
  ['Home', 'Oak tables made to order in Leeds | Name'],
  ['Our services', 'Boiler repair and yearly service in Leeds | Name'],
  ['Welcome to our website', 'Wedding photographer in Leeds, with prices | Name'],
])}
<h2>One page for each question</h2>
<p>Think of what someone types the evening before they call you. If you have a good answer to it, that is a page. If you do not, do not make the page. Ten thin pages do less for you than one that somebody finishes reading.</p>
<h2>What you can ignore</h2>
${list([
  'Emails that say your site has 47 critical errors',
  'Anyone who guarantees first place. Google says that no one can',
  'Paying for hundreds of links',
  'Repeating the same word in every sentence',
  'Checking your position every morning',
])}
<h2>What counts over time</h2>
<p>Real reviews, answered. Other sites that mention you because you did something for them: suppliers, local papers, the club you sponsor. Pages that are still correct a year later. None of it is quick, and none of it guarantees a position.</p>`,
    sources: [['https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl', 'Google Search Central, asking Google to read a page'], ['https://developers.google.com/search/docs/fundamentals/how-search-works', 'Google Search Central, how Search works'], ['https://developers.google.com/search/docs/fundamentals/do-i-need-seo', 'Google Search Central, do you need an SEO'], ['https://support.google.com/business/answer/13763036?hl=en', 'Google Business Profile, who can have one'], ['https://support.google.com/business/answer/7107242?hl=en', 'Google Business Profile, how the check works']],
    next: ['get-into-ai-answers', 'website-launch-checklist', 'what-a-small-business-website-needs'],
  },
  {
    slug: 'get-into-ai-answers', topic: 'after', name: 'Get into AI answers',
    title: 'How to get your business into ChatGPT and AI answers | BLOK.',
    description: 'What Google says about AI answers, what helps an assistant find and quote your website, what does not, and how to check it once a month.',
    h1: 'How do you get into AI answers?',
    lead: 'Mostly by doing what gets you found in ordinary search: pages that can be read, with facts on them that nobody else has. Google says its AI answers need no special files and no special code.',
    body: `
<h2>What Google says</h2>
<p>To appear in Google’s AI answers, a page has to be in the ordinary index and allowed to be shown with a snippet. The site also has to be ${out('https://developers.google.com/search/docs/fundamentals/ai-optimization-guide', 'included in the AI features setting in Search Console')}. Google writes that you need no AI text files and no special markup.</p>
<p>So open Search Console, look for that setting, and check that nobody has switched your site off.</p>
<p>So when somebody sells you a package for AI search, ask which part of it you would not do anyway.</p>
<h2>What helps</h2>
${list([
  '<strong>Text in the page itself.</strong> Not every robot runs scripts. If your words only appear after the page has built itself, some of them read a blank page.',
  '<strong>An answer near the top.</strong> People like that too.',
  '<strong>Numbers with a date and a source.</strong> "From $400, as of December 2026" can be quoted. "Affordable prices" cannot.',
  '<strong>The same description everywhere.</strong> Your site, your Google profile and your social pages should agree on your name, place and trade.',
  '<strong>Other sites that mention you.</strong> An assistant that compares businesses reads more than your own page.',
])}
<h2>What does not</h2>
${list([
  'Hidden text addressed to robots',
  'Fifty pages written by a machine that all say the same',
  'Reviews and mentions you paid for',
])}
<h2>Should you let AI robots in?</h2>
<p>That is your decision. A line in the file robots.txt keeps out the robots that follow it. Some assistants say that a page a person asks them to open may be fetched anyway. For Google’s AI answers, the switch is in Search Console, and for ChatGPT search, do not block OAI-SearchBot. If you want assistants to send you customers, they have to be able to read you. If you sell what you write, you may see that differently.</p>
<p>We let them in, and list them by name in <a href="/robots.txt">our robots.txt</a>. We also keep an <a href="/llms.txt">llms.txt</a>, a plain summary of this site. Google says that it does not need one. Ours costs nothing, because it is made from the same text as the pages.</p>
<h2>How to check</h2>
<p>Once a month, ask three assistants the question a customer would ask, in a new conversation. "Who makes oak tables to order near Leeds?" Write down who they name and which pages they link to. The answers change from day to day, so look at the direction over several months.</p>
<p>Correct what is wrong at its source. If an assistant has your old hours, some page somewhere still has them too.</p>`,
    sources: [['https://developers.google.com/search/docs/fundamentals/ai-optimization-guide', 'Google Search Central, optimizing for generative AI features'], ['https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics', 'Google Search Central, pages built with JavaScript']],
    next: ['get-found-on-google', 'what-this-website-records', 'website-launch-checklist'],
  },
  {
    slug: 'website-launch-checklist', topic: 'after', name: 'Website launch checklist',
    title: 'Website launch checklist: 24 things to check before you open | BLOK.',
    description: 'Twenty-four checks before a website goes online, on words, phones, forms, search, speed and law. No tools needed for most of them.',
    h1: 'What should you check before a website goes online?',
    lead: 'Send yourself a message through every form, open every page on a phone, and read all the text aloud once. Those three find most problems. The other twenty-one are below.',
    body: `
<h2>Words</h2>
${list(['Read every page aloud.', 'Check phone number, address and hours against your Google profile.', 'Search the site for "lorem" and for the studio’s other clients.', 'Ask someone who does not know your business what you do, after ten seconds on the first screen.'])}
<h2>Phones</h2>
${list(['Open every page on a phone, and on one that is not new.', 'Tap the phone number. It should call.', 'Tap the address. It should open a map.', 'Turn the phone sideways.', 'Try it on mobile data, outside.'])}
<h2>Forms and orders</h2>
${list(['Send a message through every form and check that it arrives, also in the spam folder.', 'Send one with a mistake in it. Does the page say what is wrong?', 'If you sell, buy something with a real card and refund it.', 'Check who gets the message when you are on holiday.'])}
<h2>Search</h2>
${list(['Every page has a title and a description of its own.', 'The block that kept search engines out of the test version is gone.', 'The sitemap opens and is submitted.', 'Old addresses lead to the new pages.', 'A link to the site shows a proper picture when you send it on WhatsApp.'])}
<h2>Speed and access</h2>
${list(['Run Google’s PageSpeed Insights on the first page and on your heaviest one.', 'Go through the first page with the Tab key only. You should always see where you are.', 'Pictures that say something have a description.'])}
<h2>Law and safety</h2>
${list(['The privacy page describes what this site does, and not what a template did.', 'The pages your country asks for are there: company details, terms, returns.', 'You have the passwords, and a copy of the site.'])}
<h2>Afterwards</h2>
<p>Look at it again after a week. The first visitors will have found the twenty-fifth thing.</p>`,
    next: ['get-found-on-google', 'website-accessibility', 'website-redesign-checklist'],
  },
  {
    slug: 'website-accessibility', topic: 'after', name: 'Website accessibility',
    title: 'Website accessibility for small businesses: law and basics | BLOK.',
    description: 'What an accessible website is, who the European Accessibility Act covers, the numbers to know, and five checks you can do in ten minutes.',
    h1: 'Does your website have to be accessible?',
    lead: 'If you sell to consumers online in the European Union, the law may already require it, with an exception for very small service businesses. In the United States, the Department of Justice says the Americans with Disabilities Act covers the websites of businesses open to the public. Other countries have their own rules. Everyone should want it anyway: these are customers who are trying to buy.',
    body: `
<h2>What it means</h2>
<p>An accessible site works for someone who cannot see it, cannot hold a mouse, cannot hear the video, or is standing in bright sun with a child on one arm. The usual standard is WCAG, and most laws and contracts ask for its level AA.</p>
<p>Most sites fail. In 2026, WebAIM checked a million home pages and found errors on ${out('https://webaim.org/projects/million/', '95.9% of them')}.</p>
<h2>The law in the EU</h2>
<p>The European Accessibility Act has applied since 28 June 2025. Among other things, it covers online shops that sell to consumers.</p>
<p>Service businesses with fewer than 10 people are exempt if their yearly turnover or their balance sheet total is at most €2 million. The exemption is for services. It does not cover companies that make or sell the products named in the Act.</p>
<p>Each country has turned this into a law of its own, and the details differ. This is a summary and not legal advice, so check the rules of the countries you sell to.</p>
<h2>Numbers to know</h2>
${table('Accessibility limits in WCAG 2.2 level AA', ['What', 'At least'], [
  ['Contrast of ordinary text with its background', '4.5 to 1'],
  ['Contrast of large text', '3 to 1'],
  ['Contrast of buttons, fields and icons', '3 to 1'],
  ['Size of something to tap', '24 by 24 pixels'],
])}
<h2>Five checks in ten minutes</h2>
${list([
  'Put the mouse away and use Tab and Enter. Can you reach everything, and do you see where you are?',
  'Zoom to 200%. Is anything cut off?',
  'Look at the site in the sun, or with the screen brightness down.',
  'Turn on the screen reader of your phone and find your own phone number.',
  'Watch your videos without sound.',
])}
<h2>About the buttons that promise to fix it</h2>
<p>Some companies sell one line of code that adds an accessibility menu to your site. It cannot write the missing descriptions, name the buttons properly or repair the order of the page. Those are fixed in the site itself.</p>
<h2>What we do</h2>
<p>We check our pages for accessibility, including by keyboard. The text is there without the 3D, and a visitor who asked for less motion gets a still page. Automatic tools find only part of the problems, so if something on this site does not work for you, <a href="mailto:${LINKS.email}">tell us</a> and we will fix it.</p>`,
    sources: [['https://www.ada.gov/resources/web-guidance/', 'US Department of Justice, web accessibility and the ADA'], ['https://www.w3.org/TR/WCAG22/', 'W3C, WCAG 2.2'], ['https://publications.europa.eu/resource/cellar/6eb3ceb5-8905-11e9-9369-01aa75ed71a1.0006.02/DOC_2', 'European Union, Directive 2019/882'], ['https://webaim.org/projects/million/', 'WebAIM, the WebAIM Million 2026']],
    next: ['website-launch-checklist', 'online-shop-cost', 'does-3d-slow-a-website'],
  },
]

export const US: Guide[] = [
  {
    slug: 'how-the-free-demo-works', topic: 'us', name: 'How the free demo works',
    title: 'How the free website demo from BLOK. works | BLOK.',
    description: 'What you get before you pay anything, how long it takes, what we need from you, and what happens if you say no.',
    h1: 'How does the free demo work?',
    lead: 'You send a brief, and if we take your project on, you get a working version of your site to click through, usually in 1 to 2 weeks. You pay nothing for it. If you do not want it, you say no, and that is the end of it.',
    body: `
<h2>What happens, in order</h2>
<ol><li>You <a href="/brief/">answer four questions</a>. You can take the brief back for an hour, unless we have already started on it.</li><li>We write to you within 1 to 4 hours.</li><li>We build a working version of your site. That takes 1 to 2 weeks.</li><li>You open it in your browser and try it.</li><li>You keep it, ask for changes, or walk away.</li></ol>
<h2>Why we do it this way</h2>
<p>A website is hard to buy. You are asked to pay for something you cannot see, from people you do not know. We have one client project and two demos on this site, and no reviews yet, so asking you to trust us first would be asking a lot.</p>
<p>So we go first. The risk is ours, and it keeps us honest: a demo that nobody wants costs us a week or two.</p>
<h2>What the demo is</h2>
<p>A site that runs, made for your business. It is not a picture of a site, and not a template with your logo on it. You can open it on your phone and send it to someone whose opinion you trust.</p>
<h2>What it is not</h2>
<p>It is not finished. Details, final text and connections to other systems come after you have decided. A shop in a demo does not take real payments.</p>
<h2>What we need from you</h2>
${list([
  'What your business does, and what the site should do for it',
  'Your logo and photos, if you have them',
  'A link to anything that shows how you work: your social page, an old site, a menu',
])}
<h2>If you say no</h2>
<p>Then you pay nothing. One line about what was wrong helps us, and you do not owe us that either.</p>
<p>The design and code stay with us. We may turn them into a demo for our own site, without your name, text, photos or logo. The same happens if we hear nothing for 30 days, unless you told us that you will be back.</p>
<h2>If you say yes</h2>
<p>We send you the price and what still has to change, in writing. You reply that you accept, and we finish the site. You pay within 7 days of hearing that it is finished, and then it goes live. If you change your mind before it is live, you get all of your money back. Prices <a href="/pricing/">start at ${money(T.page)}</a>. The first year of hosting is free.</p>`,
    next: ['what-we-do-not-do', 'how-to-write-a-website-brief', 'how-long-does-a-website-take'],
  },
  {
    slug: 'what-we-do-not-do', topic: 'us', name: 'What we do not do',
    title: 'What BLOK. does not do, and who should hire someone else | BLOK.',
    description: 'The work we turn down, the promises we will not make, and what we cannot show you yet. Read it before you send a brief.',
    h1: 'What do we not do?',
    lead: 'We do not promise rankings, we do not write our own reviews, and we are the wrong choice for some projects. This page says which, so that you find out now and not in week three.',
    body: `
<h2>Hire someone else if</h2>
${table('When another choice is better than BLOK.', ['If this is you', 'Take this instead'], [
  [`You have less than ${money(T.page)}`, 'A site builder such as Squarespace or Wix'],
  ['You want to meet in person', 'A studio near you. We are in Istanbul and work in writing'],
  ['You need ordinary products online this week', 'Shopify, with one of its own designs'],
  ['You want only a logo or a campaign', 'A designer or an agency for that. We make websites'],
  ['Good photos already answer your buyers’ questions', 'Photos. You do not need 3D from us'],
])}
<h2>Promises we do not make</h2>
${list([
  '<strong>First place on Google.</strong> Nobody can guarantee that, and Google says so.',
  '<strong>A percentage.</strong> We do not know how much more you will sell. Neither does anyone who tells you a number.',
  '<strong>A final price before we know the job.</strong> The prices on this site are starting prices. You get yours once we know what the site has to do.',
])}
<h2>What we cannot show you yet</h2>
<p>We are a young studio. This site has one client project, <a href="/work/glyphix/">Glyphix</a>. The other two, <a href="/work/dewen/">DEWEN</a> and <a href="/work/wrenfield/">Wrenfield</a>, are for companies we made up. They work, and you can try all of it, but no customer has ever ordered there.</p>
<p>We have no reviews on this site and no awards. When there are some, they will have names on them.</p>
<h2>What we do instead</h2>
${list([
  'We print our prices, and what they do not include.',
  'We build first and ask for your decision afterwards.',
  'We say when a cheaper answer is good enough.',
  'We put a date and a source beside the numbers of other companies.',
])}
<h2>If we got something wrong</h2>
<p>Prices change and we make mistakes. If a number on one of these pages is out of date, or is yours and is wrong, <a href="mailto:${LINKS.email}">write to us</a> and we will check it and correct it.</p>`,
    next: ['how-the-free-demo-works', 'how-to-choose-a-web-studio', 'how-our-prices-work'],
  },
  {
    slug: 'how-our-prices-work', topic: 'us', name: 'How our prices work',
    title: 'How BLOK. prices a website: what is included and what is not | BLOK.',
    description: `Where our prices start, what each one includes, what makes yours higher, what you pay after the first year, and why the list is public.`,
    h1: 'How do our prices work?',
    lead: `Four kinds of site, four starting prices, from ${money(T.page)} to ${money(T.custom)}. They are the same in every country, in US dollars. What the site has to do decides how far above the start yours is.`,
    body: `
<h2>Where each one starts</h2>
${table('BLOK. starting prices', ['Site', 'What is in it', 'From'], [
  ['One-page site', 'Up to six sections, a contact form, the basics for search, one round of changes', money(T.page)],
  ['Business site', 'Up to six pages, a Google Business profile if you meet customers in person, two rounds of changes', money(T.business)],
  ['Interactive 3D', 'A 3D scene people can turn, open or scroll through, with a lighter version for phones, two rounds of changes', money(T.interactive)],
  ['Shop or web app', 'Orders, bookings, dashboards or accounts, two rounds of changes, quoted for the job', money(T.custom)],
])}
<p>All of them begin with a free demo, and all of them have a free first year of hosting.</p>
<h2>What makes yours higher</h2>
${list([
  'More pages, or more kinds of page',
  'Payments, bookings, accounts, or a link to a system you already use',
  '3D models, and what visitors can do with them',
  'A second language',
])}
<h2>What makes it lower</h2>
<p>A shorter list. Tell us your budget and we will say what fits in it. We would rather build three good sections than seven thin ones.</p>
<h2>What you pay later</h2>
${table('BLOK. prices after the first year', ['What', 'Price'], [
  ['Hosting, SSL and backups', `${money(care.hosting)} a month`],
  ['Care Basic: hosting, updates and a monthly check', `${money(care.basic)} a month`],
  ['Care Plus: the same and an hour of edits', `${money(care.plus)} a month`],
  ['Other work', `${money(PRICES.hourly.rate)} an hour, ${PRICES.hourly.minimumHours} hours or more`],
])}
<p>You do not have to take any of them. You can move the site elsewhere.</p>
<h2>What is not included</h2>
<p>Your domain is a separate bill unless your quote says otherwise, and so are card fees, stock photos you choose to buy and other companies’ monthly plans. <a href="/guides/website-running-costs/">What a website costs to run</a> has typical amounts.</p>
<h2>Why the list is public</h2>
<p>Because you would otherwise have to ask, wait and explain yourself before you know whether we are even in your range. If we are not, you have lost a minute and not a week.</p>
<p>It also means that you can hold us to it. The numbers on this page and on <a href="/pricing/">the price page</a> come from the same file, so they cannot disagree.</p>`,
    next: ['small-business-website-cost', 'how-the-free-demo-works', 'website-running-costs'],
  },
  {
    slug: 'what-this-website-records', topic: 'us', name: 'What this website records',
    title: 'What this website records about you, in plain words | BLOK.',
    description: 'How BLOK. counts visits without cookies or an analytics company, what we keep when you send a brief, and how to check it yourself.',
    h1: 'What does this website record about you?',
    lead: 'Daily totals, and what you type into the brief if you send it. There are no cookies on the public pages, no adverts and no analytics company. You can check most of that yourself in a minute.',
    body: `
<h2>When you only visit</h2>
<p>We count how many people came, which pages they opened, where they came from, their country and their kind of device. We also count how far people got on a page and in the brief form, and whether the 3D appeared. We count clicks on our contact and work links, and whether the layout builder was used. We keep the totals of each day.</p>
<p>To count a person once, we turn the IP address and the browser name into a scrambled code with a key that changes every day. Code and key are deleted after 48 hours. We never store the address itself.</p>
<h2>What we do not record</h2>
${list([
  'What you type into a brief that you do not send',
  'Your screen or your mouse',
  'Visit counts of any kind, if your browser sends Do Not Track or Global Privacy Control. A brief you send is still kept',
])}
<h2>When you send a brief</h2>
<p>We keep what you typed, so that we can answer. You can take it back for an hour, unless we have already started on it, and that deletes it from our database. After that, write to us and we will delete it. If you do not become a client, it is deleted a year after we last worked on it.</p>
<h2>Check it yourself</h2>
<ol><li>Open this site and press F12, or right-click and choose Inspect.</li><li>Under Application or Storage, look at Cookies. The list is empty.</li><li>Under Network, load the page again. Everything comes from this address.</li></ol>
<p>Do the same on other sites. It is an education.</p>
<h2>Why we do it like this</h2>
<p>We want to know whether the site works, and daily totals tell us. Following people around would tell us more than we need, and you would have to click a cookie banner for it.</p>
<h2>The full text</h2>
<p>This is the short version. <a href="/privacy.html">The privacy page</a> has every detail and is the one that counts.</p>`,
    next: ['what-we-do-not-do', 'how-the-free-demo-works', 'get-into-ai-answers'],
  },
]
