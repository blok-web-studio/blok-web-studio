import { money } from '../config'
import { T, list, out, shot, table, type Guide } from '../parts'

export const PLAN: Guide[] = [
  {
    slug: 'how-to-write-a-website-brief', topic: 'plan', name: 'How to write a website brief',
    title: 'How to write a website brief, with a template to copy | BLOK.',
    description: 'A website brief that fits on one page: the eight things to say, an example, a template to copy, and what to leave to the studio.',
    h1: 'How do you write a website brief?',
    lead: 'Say what your business does, who the site is for, and what you want those people to do. One page is enough. Describe the problem and leave the design to the people you are paying for it.',
    body: `
<h2>Eight things to say</h2>
<ol><li><strong>What you do</strong>, in words your customers use.</li><li><strong>Who the site is for.</strong> One or two kinds of people, not "everyone".</li><li><strong>What they should do there.</strong> Call, book, buy, visit, or trust you before a meeting.</li><li><strong>What goes wrong today.</strong> This is the most useful line in a brief.</li><li><strong>What you already have.</strong> Logo, photos, text, a domain, an old site.</li><li><strong>What it has to connect to.</strong> A calendar, a shop, a newsletter.</li><li><strong>Your budget</strong>, as a range.</li><li><strong>Your date</strong>, and what happens on it.</li></ol>
<h2>A weak brief and a better one</h2>
<p><strong>Weak:</strong> "We need a modern, clean website with animations. Something like Apple."</p>
<p><strong>Better:</strong> "We make oak tables to order. People ask us by email whether a table fits their room and what it looks like in the darker oil. It takes four emails before they order. The site should answer those two questions. We have good photos of eleven tables."</p>
<p>The second one has no design in it at all, and any studio could start work on it tomorrow. The example is ours, not a client's.</p>
<h2>A template to copy</h2>
<blockquote><p>We are [name] and we [what you do] for [who].</p><p>The site should get people to [one thing]. Today they [what they do instead, or what goes wrong].</p><p>We have [logo, photos, text, domain, old site]. We still need [what is missing].</p><p>It has to work with [tools], and it has to be in [languages].</p><p>Three sites we like: [address and what you like about it].</p><p>Our budget is [from] to [to]. We would like to be online by [date], because [reason].</p><p>[Name] decides.</p></blockquote>
<h2>Should you say your budget?</h2>
<p>Yes. People worry that the price will rise to meet it. The other risk is larger: you get a proposal for a site you cannot pay for, or for one that is smaller than you need. A range protects you from both.</p>
<p>If you have no idea, look at <a href="/guides/small-business-website-cost/">what studios publish</a> first.</p>
<h2>What to leave out</h2>
${list([
  'Colours and fonts, unless they are already yours',
  'The technology, unless something you own depends on it',
  'A list of thirty features. Mark the three you would open without',
  'The words "modern", "clean" and "professional". Nobody has ever asked for an old, dirty, amateur website',
])}
<h2>Send it to us</h2>
<p>Our <a href="/brief/">brief form</a> asks four questions: what you need, your budget, what your business does and what the site should do for it, and who we should write to. Paste your page into the third one. It takes up to 2,000 characters. You can take the brief back for an hour, unless we have already started on it.</p>`,
    next: ['what-a-small-business-website-needs', 'how-to-choose-a-web-studio', 'how-the-free-demo-works'],
  },
  {
    slug: 'what-a-small-business-website-needs', topic: 'plan', name: 'What a small business site needs',
    title: 'What a small business website needs, and what it can skip | BLOK.',
    description: 'The six things visitors look for on a small business website, an order that works for one page, and the sections you can leave out.',
    h1: 'What does a small business website need?',
    lead: 'Six things: what you do, proof that you do it well, a price or a way to get one, where and when, how to reach you, and an answer to the question everyone asks. Most small businesses can fit that on one page.',
    body: `
<h2>The six things</h2>
${table('What a small business website needs', ['What', 'The question it answers', 'The mistake to avoid'], [
  ['What you do', 'Am I in the right place?', 'A slogan where the answer should be'],
  ['Proof', 'Are they any good?', 'Stock photos of strangers in a meeting'],
  ['Price', 'Can I afford this?', '"Contact us for pricing", and nothing else'],
  ['Where and when', 'Can I get there, and are they open?', 'Hours that changed last summer'],
  ['Contact', 'How do I start?', 'A form with eleven fields'],
  ['The usual question', 'Yes, but what about...?', 'Answering what you wish they asked'],
])}
<h2>An order that works</h2>
<p>A sensible order follows the visitor’s questions: what it is, what it looks like, what it costs, why you, then how to start. Repeat the way to contact you at the top and at the end.</p>
<p>You can try it with your own sections: <a href="/build/">lay out your site</a>, move the blocks around and see what a site like that starts at.</p>
<h2>What you can skip</h2>
${list([
  '<strong>A blog</strong>, unless someone will write it. A last post from two years ago looks like a closed shop.',
  '<strong>A slideshow on the first screen.</strong> Pick the best picture and use that.',
  '<strong>A chat window</strong> nobody answers.',
  '<strong>Counters</strong> such as "500+ happy clients". If it is true, show three of them.',
  '<strong>A page for every service</strong>, if each has two sentences on it. One good page is better than six empty ones.',
])}
<h2>One page or several?</h2>
<p>One page is enough when people only need to find you, trust you and get in touch. Ours holds up to six sections and starts at ${money(T.page)}.</p>
<p>Take several pages when you sell different things that people search for separately. A dentist who does implants and children’s teeth has two kinds of visitor, and each of them wants a page of their own. That is our business site, from ${money(T.business)}.</p>
<h2>What to prepare</h2>
${list([
  'Ten photos of real work, real people or the real place, taken in daylight',
  'The three questions customers ask most, with your honest answers',
  'Prices, or at least where they start',
  'Your address and hours exactly as they are on Google',
  'Two or three customers who agree to be quoted by name',
])}`,
    next: ['how-to-write-a-website-brief', 'small-business-website-cost', 'get-found-on-google'],
  },
  {
    slug: 'how-long-does-a-website-take', topic: 'plan', name: 'How long a website takes',
    title: 'How long does it take to build a website? | BLOK.',
    description: 'Timelines studios publish, from one week to eight, what takes the time, and how to have your website finished sooner.',
    h1: 'How long does it take to build a website?',
    lead: 'Studios publish anything from one week for a few pages to eight weeks for a shop. The building is rarely what takes longest. Waiting for text, photos and decisions is.',
    body: `
<h2>What studios publish</h2>
<p>Read on their own pages on 27 December 2026.</p>
${table('Published website timelines', ['Studio', 'What', 'Time'], [
  [out('https://www.solsticewebco.com/post/website-redesign-cost', 'Solstice Web Co'), 'Two to six pages', 'One week'],
  [out('https://galaxywebstudios.com/small-business-web-design.php', 'Galaxy Web Studios'), 'Most small business sites', '2 to 6 weeks'],
  [out('https://gawebdev.com/ecommerce-website-design-packages-pricing/', 'GA Web Dev'), 'Online shop', '6 to 8 weeks'],
  ['BLOK. (us)', 'Free working demo, before you decide', '1 to 2 weeks'],
])}
<p>We give a time for the demo and not for the finished site, because that part depends on you as much as on us: how large the site is, and what you want changed once you have seen it. We tell you what to expect after you have tried the demo.</p>
<h2>What takes the time</h2>
${list([
  '<strong>Text.</strong> Everyone thinks they will write it this weekend.',
  '<strong>Decisions by several people.</strong> Each extra person who has to agree adds days, not hours.',
  '<strong>Photos</strong> that still have to be taken.',
  '<strong>Other companies.</strong> Payment providers check who you are before you can take money.',
  '<strong>Changes of direction.</strong> A new idea in week three costs more than the same idea in week one.',
])}
<h2>How to be finished sooner</h2>
${list([
  'Name one person who decides.',
  'Collect text, photos and passwords before the start. <a href="/guides/how-to-write-a-website-brief/">The brief template</a> lists what to gather. Keep passwords out of the brief itself.',
  'Give all your comments at once, in one list, in order of importance.',
  'Open with less. A good first page now is better than seven pages in spring.',
  'Start the slow paperwork first: payment accounts, domain transfers, permissions.',
])}
<h2>If you have a fixed date</h2>
<p>Say it in the first message, together with the reason. A trade fair cannot move, and a birthday can. Then agree on what will be online on that day if not everything is ready, so that nobody has to decide it at midnight.</p>
<h2>After launch</h2>
<p>A new site does not show up in search the same day. Google says that crawling can take ${out('https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl', 'a few days to a few weeks')}. Count that in if the date matters.</p>`,
    sources: [['https://www.solsticewebco.com/post/website-redesign-cost', 'Solstice Web Co, packages'], ['https://galaxywebstudios.com/small-business-web-design.php', 'Galaxy Web Studios, small business sites'], ['https://gawebdev.com/ecommerce-website-design-packages-pricing/', 'GA Web Dev, shop packages'], ['https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl', 'Google Search Central, asking Google to read a page again']],
    next: ['how-to-write-a-website-brief', 'how-the-free-demo-works', 'website-launch-checklist'],
  },
  {
    slug: 'website-redesign-checklist', topic: 'plan', name: 'Website redesign checklist',
    title: 'Website redesign checklist: keep your visitors and rankings | BLOK.',
    description: 'What to do before, during and after a website redesign so that old links, search results and forms keep working. In order, and free to copy.',
    h1: 'What should you check in a website redesign?',
    lead: 'Write down every address the old site has before you touch anything, and send each one to its new page. Most of what goes wrong in a redesign is an old link that leads nowhere.',
    body: `
<h2>Before you start</h2>
${list([
  'List every page of the old site with its address. The sitemap is a good start, and your visitor numbers show what is missing from it.',
  'Mark the pages that bring people from search or bring you customers.',
  'Decide for each page: keep, rewrite, merge or drop.',
  'Find out who has the passwords for domain, hosting, email and analytics.',
  'Take a full copy of the old site and check that it opens.',
  'Write down a few numbers from today, so that you can compare: visits, messages, orders.',
])}
<h2>While it is being made</h2>
${list([
  'Keep the text that works. If a page brings customers, move it before you improve it.',
  'Write a title and a description for every page.',
  'Make one list with two columns, old address and new address, and leave no row empty.',
  'Test the forms with real messages, and check that they arrive.',
  'Open everything on an old phone.',
  'Keep the test version out of search engines.',
])}
<h2>On the day</h2>
${list([
  'Turn on the redirects, and try ten old addresses by hand.',
  'Remove the block that kept search engines away. This is the step people forget.',
  'Submit the new sitemap in Google Search Console.',
  'Send yourself a message through every form.',
  'Do it on a Tuesday morning and not on a Friday evening.',
])}
<h2>In the weeks after</h2>
${list([
  'Look at the list of pages that were not found, and redirect what people still ask for.',
  'Expect search results to move about. Google says a medium-sized site can take a few weeks to settle after its addresses change.',
  'Change the links you control: your Google profile, Instagram, email signatures, invoices.',
  'Compare with the numbers you wrote down.',
])}
<h2>How long to keep the redirects</h2>
<p>Google asks for permanent redirects and says to keep them ${out('https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes', 'for at least a year')}. For the people who saved your page, keep them for good. They cost nothing.</p>
<h2>What not to change without a reason</h2>
<p>Your domain, the addresses of your best pages, and your phone number. New ones may look nicer, and each of them has a price.</p>`,
    sources: [['https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes', 'Google Search Central, moving a site to new addresses']],
    next: ['website-redesign-cost', 'website-launch-checklist', 'who-owns-your-website'],
  },
]

export const DEPTH: Guide[] = [
  {
    slug: 'is-a-3d-website-worth-it', topic: 'depth', name: 'Is a 3D website worth it?',
    title: 'Is a 3D website worth it? When it pays and when it does not | BLOK.',
    description: 'What the studies on 3D and sales measured, which products gain from it, a test you can do without spending anything, and when photos are better.',
    h1: 'Is a 3D website worth it?',
    lead: 'It is when seeing the product from one side leaves the buyer with a question. It is not when a good photo already answers it. We build 3D sites, so here is also the case against.',
    body: `
<h2>What the numbers say, and who says them</h2>
<p>You will see large numbers for 3D. Look at who published them and what was compared.</p>
${table('Published studies on 3D and sales', ['Source', 'What it says', 'What to know'], [
  [out('https://changelog.shopify.com/posts/shop-adds-3d-and-augmented-reality-ar-previews', 'Shopify, 2022'), 'Shops that add 3D see 94% more conversion on average', 'Shopify sells 3D features. No method is given'],
  [out('https://www.shopify.com/blog/3d-ecommerce', 'Shopify on Rebecca Minkoff'), 'People who viewed a bag in 3D were 44% more likely to add it to the cart', 'People who open a 3D view may already be more interested'],
  [out('https://ama.org/2021/04/20/augmented-reality-in-retail-and-its-impact-on-sales-2', 'Journal of Marketing, 2022'), 'Trying cosmetics on with a phone camera was linked to higher sales. The effect was small overall', 'Independent. Stronger for expensive and less popular products'],
])}
<p>So there is reason to believe that it helps, mostly where people are unsure. Nobody can tell you the percentage for your shop, and that includes us.</p>
<h2>A test that costs nothing</h2>
<p>Read the last twenty questions customers sent you. Count the ones that a photo cannot answer. How big is it? What does the back look like? Will it go with that one? What happens when it opens?</p>
<p>If it is half of them, 3D has a job. If they ask about delivery and price, write a better page.</p>
<h2>Where it helps</h2>
${list([
  '<strong>Things that have to fit</strong>: <a href="/furniture-website-design/">furniture</a>, kitchens, equipment',
  '<strong>Things with choices</strong>: colours, materials and parts that would need hundreds of photos',
  '<strong>Things that move or open</strong>: machines, cases, devices',
  '<strong>Things that have to be remembered</strong> after one visit, when all your competitors look the same',
])}
<h2>Where it does not</h2>
${list([
  'Services, where people want to know who you are',
  'Food. A photo makes people hungry and a model does not',
  'Clothes, where the cloth and the fit matter and both are hard to model well',
  'A site whose text is still wrong. Fix that first, because it is cheaper',
])}
<h2>How to start small</h2>
<p>Put one product in 3D on one page, the one that sells most. Leave the rest as it is. After two months, look at whether people turn it, and whether they ask fewer questions. Then decide about the others.</p>
<figure>${shot('dewen', 2, 'A bottle in the DEWEN demo with its ingredients, price and an Add to bag button beside it')}<figcaption>DEWEN is our demo of a skincare shop. The company is made up. You can turn the bottles.</figcaption></figure>
<h2>What it costs</h2>
<p>Ours starts at ${money(T.interactive)}. <a href="/3d-website-cost/">What a 3D website costs</a> compares that with other studios, some of them many times higher, and explains why.</p>`,
    sources: [['https://ink.library.smu.edu.sg/lkcsb_research/6696', 'Singapore Management University, the paper by Tan, Chandukala and Reddy'], ['https://changelog.shopify.com/posts/shop-adds-3d-and-augmented-reality-ar-previews', 'Shopify, 3D previews in Shop, May 2022'], ['https://www.shopify.com/blog/3d-ecommerce', 'Shopify, 3D in online shops'], ['https://ama.org/2021/04/20/augmented-reality-in-retail-and-its-impact-on-sales-2', 'American Marketing Association, on Tan, Chandukala and Reddy']],
    next: ['/3d-website-cost/', 'does-3d-slow-a-website', '/3d-product-configurator/'],
  },
  {
    slug: 'does-3d-slow-a-website', topic: 'depth', name: 'Does 3D slow a website?',
    title: 'Does 3D make a website slow? Our own page, measured | BLOK.',
    description: 'What 3D adds to a page, with the size of our own home page beside the web’s median, the three things that make 3D slow, and what to ask a studio.',
    h1: 'Does 3D make a website slow?',
    lead: 'It can, and it does not have to. Our home page is about 370 KB with its 3D. The median home page on the web is 2,862 KB on a computer. What slows a page is large files and careless loading, with or without 3D.',
    body: `
<h2>Our own page, measured</h2>
<p>We loaded our pages on 27 December 2026 and added up everything the browser received in the first few seconds, compressed the way a server sends it.</p>
${table('Page weight compared', ['Page', 'What is on it', 'Size'], [
  ['Our home page', 'About 5,000 moving blocks, three screenshots', '370 KB'],
  ['Of that, the 3D engine and scenes', 'Three.js and our own code', '150 KB'],
  [out('https://almanac.httparchive.org/en/2025/page-weight', 'Median home page, computer'), 'July 2025, all kinds of site', '2,862 KB'],
  [out('https://almanac.httparchive.org/en/2025/page-weight', 'Median home page, phone'), 'July 2025, all kinds of site', '2,559 KB'],
])}
<p>Our blocks are small because they are drawn by a formula and not loaded as models. A site with real products in it needs model files, and those weigh more. Our furniture demo, ${out('https://blok-web-studio.github.io/blok-demos/wrenfield/', 'Wrenfield')}, loads 3.9 MB, and 3.1 MB of that is models. <a href="/guides/3d-website-builders/">3D website builders compared</a> has the other two.</p>
<h2>Weight is only half of it</h2>
<p>A page can be light and still feel slow, because the phone has to draw it. Google calls a page good when it does three things for at least three visits out of four:</p>
${table('Google’s limits for a good page', ['What', 'In plain words', 'Limit'], [
  ['LCP', 'The largest thing on the screen has appeared', '2.5 seconds'],
  ['INP', 'The page answers a tap', '200 milliseconds'],
  ['CLS', 'Things do not jump about', '0.1'],
])}
<p>3D puts the second one at risk. If the browser is busy building a scene, a tap has to wait.</p>
<h2>What makes 3D slow</h2>
${list([
  '<strong>Models made for film.</strong> They have far more detail than a phone screen can show, and all of it has to be downloaded.',
  '<strong>Large pictures wrapped around them.</strong> These often weigh more than the model.',
  '<strong>Loading everything first.</strong> The visitor stares at a counter for something at the bottom of the page.',
])}
<h2>How we keep it quick</h2>
${list([
  'The words are ordinary HTML and can be read before the 3D arrives.',
  'Each scene loads when you come near it, and stops when nobody is looking.',
  'A slower device gets fewer pixels, without being asked.',
  'Phones get lighter scenes. Where 3D cannot run, there are pictures.',
  `Visitors who asked their device for ${out('https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion', 'less motion')} get a page that stands still.`,
])}
<h2>Does speed matter for sales?</h2>
<p>A ${out('https://www.deloitte.com/ie/en/services/consulting/research/milliseconds-make-millions.html', 'study by 55 and Deloitte')}, paid for by Google, watched the phone versions of 37 brand sites in Europe and the United States for 30 days at the end of 2019. On shops, being a tenth of a second faster on four speed measures went together with 8.4% more conversions. It shows that the two move together, and not that you will get the same number.</p>
<h2>What to ask a studio</h2>
${list([
  'How many kilobytes is the page, and how many of those are 3D?',
  'What can I read before the 3D has loaded?',
  'Can I try it on a phone that is three years old?',
  'What does somebody see if 3D does not work?',
])}`,
    sources: [['https://almanac.httparchive.org/en/2025/page-weight', 'HTTP Archive, Web Almanac 2025, page weight'], ['https://web.dev/articles/vitals', 'Google, Web Vitals'], ['https://web.dev/case-studies/milliseconds-make-millions', 'Google, on the study Milliseconds Make Millions'], ['https://www.deloitte.com/ie/en/services/consulting/research/milliseconds-make-millions.html', 'Deloitte, Milliseconds Make Millions'], ['https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion', 'MDN, reduced motion']],
    next: ['is-a-3d-website-worth-it', '/interactive-3d-websites/', 'website-launch-checklist'],
  },
  {
    slug: 'what-to-send-for-a-3d-model', topic: 'depth', name: 'What to send for a 3D model',
    title: 'How to prepare your product for a 3D model on the web | BLOK.',
    description: 'The photos, measurements and files a studio needs to model your product, a list to work through in an afternoon, and what each file type is good for.',
    h1: 'What do you need for a 3D model of your product?',
    lead: 'Photos from every side, three measurements and a close picture of each material. If you have CAD files, send those too. With that, nobody has to post a sofa across the world.',
    body: `
<h2>The photos to take</h2>
${list([
  'Front, back, both sides, top and underneath. Stand far away and zoom in, so the lines stay straight.',
  'One from each corner, slightly above.',
  'Close pictures of joints, handles, seams and labels.',
  'Every material on its own, in daylight, filling the picture.',
  'One with a ruler or a sheet of A4 beside it.',
  'If it opens or moves: closed, half open and open.',
])}
<p>A phone is good enough. Turn the flash off, and wipe the lens.</p>
<h2>The measurements</h2>
<p>Height, width and depth, in one unit. Then whatever people notice when it is wrong: the thickness of a table top, the gap between two doors, the diameter of a lid. Write them on a printed photo and take a picture of that. It is faster than any drawing.</p>
<h2>The files, if you have them</h2>
${table('File types for 3D models', ['File', 'Where it comes from', 'How useful it is'], [
  ['STEP, IGES', 'CAD, from your engineer or factory', 'Very. The shape is exact, and we make a light version of it'],
  ['GLB, glTF', 'A 3D artist or an older web project', 'May be ready to use'],
  ['FBX, OBJ, BLEND', 'A 3D artist', 'Good. Send the picture files that belong to it too'],
  ['STL', '3D printing', 'Shape only, with no colours or materials'],
  ['PDF drawing', 'A catalogue or a manual', 'Good for measurements'],
  ['Label or artwork, as AI, PDF or SVG', 'Your designer or printer', 'Very, for packaging. Photos of labels never look sharp'],
])}
<p>Factories often have CAD files and do not think to mention them. Ask.</p>
<h2>Decide before the modelling starts</h2>
${list([
  'Which versions you need. Another colour is quick. Another shape is another model.',
  'What visitors should be able to do: turn it, open it, change it, or put it in a room.',
  'What must be exactly right. A logo and a colour usually are. The inside of a drawer usually is not.',
])}
<h2>Who keeps the model?</h2>
<p>Ask before you begin. A model made for the web can also be used in adverts, in a catalogue or in the next website, if you have the file and the right to use it. <a href="/guides/who-owns-your-website/">Who owns your website</a> has the questions for the contract.</p>`,
    next: ['/3d-product-configurator/', 'is-a-3d-website-worth-it', '/3d-website-cost/'],
  },
]

