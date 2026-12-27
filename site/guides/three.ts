import { WORK_URLS, money } from '../config'
import { T, list, out, table, type Guide } from '../parts'

const S = {
  spline: ['https://spline.design/pricing', 'Spline, prices'], code: ['https://docs.spline.design/exporting-your-scene/web/exporting-as-code', 'Spline, exporting a scene as code'],
  webflow: ['https://webflow.com/pricing', 'Webflow, prices'], native: ['https://webflow.com/integrations/spline', 'Webflow, Spline scenes on a Webflow page'], list: ['https://webflow.com/list/3d', 'Webflow, ten 3D templates'],
  framer: ['https://www.framer.com/pricing', 'Framer, prices'], framer3d: ['https://www.framer.com/blog/3d-objects/', 'Framer, 3D objects on a page'],
  wix: ['https://support.wix.com/en/article/studio-editor-request-adding-3d-models-and-elements', 'Wix Studio, on adding 3D models'], readymag: ['https://blog.readymag.com/3d-in-readymag/', 'Readymag, 3D in Readymag'], readymagPrice: ['https://readymag.com/pricing', 'Readymag, prices'], wixPrice: ['https://www.wix.com/studio/plans', 'Wix Studio, plans'],
  license: ['https://raw.githubusercontent.com/mrdoob/three.js/dev/LICENSE', 'Three.js, its licence'],
  lemon: ['https://lemon.io/hire/three-js-developers/', 'Lemon.io, Three.js developers and rates'], utsubo: ['https://www.utsubo.com/blog/top-threejs-agencies', 'Utsubo, Three.js agencies and budgets'],
  toptal: ['https://www.toptal.com/developers/three-js', 'Toptal, Three.js developers'], forum: ['https://discourse.threejs.org/c/jobs/9', 'Three.js forum, jobs'],
} satisfies Record<string, [string, string]>
const by = (k: keyof typeof S, label: string) => out(S[k][0], label)

export const THREE: Guide[] = [
  {
    slug: '3d-website-builders', topic: 'depth', name: '3D website builders',
    title: '3D website builders compared: prices and limits | BLOK.',
    description: 'Spline, Webflow, Framer, Wix Studio, Readymag and Three.js compared: what each can do in 3D, what it costs, and when a template is enough.',
    h1: 'Which 3D website builder should you use?',
    lead: 'Spline to make the scene, and Webflow or Framer to build the page around it. That is the shortest way to a 3D website without code, and it costs from about $22 a month, paid by the year. If visitors should change a product or order it, you need code.',
    body: `
<h2>The tools compared</h2>
<p>We build with Three.js and sell custom sites, so weigh that as you read. We read the prices on the makers' own pages on 27 December 2026.</p>
${table('Tools for making a 3D website', ['Tool', 'What it does in 3D', 'Price', 'Good to know'], [
  [by('spline', 'Spline'), 'You model, light and animate a scene in the browser', 'Free, or from $12 a month paid by the year', 'Free exports carry a watermark, which Hobby at $12 removes. Code to download starts with Pro at $25'],
  [by('webflow', 'Webflow'), `Has ${by('native', 'an element for Spline scenes')}, and can move them as you scroll`, 'From $15 a month paid by the year', 'Webflow passes on Spline’s advice: one or two scenes on a page'],
  [by('framer', 'Framer'), `Shows ${by('framer3d', 'a Spline scene in an embed')}`, 'From $10 a month paid by the year', 'Pro costs $30'],
  ['Wix Studio', `${by('wix', 'No 3D element of its own')}. A scene goes in as an embedded page`, 'From 100.79 TL a month paid by the year, as shown to us in Turkey', 'The scene lives in a frame, apart from the rest of the page'],
  ['Readymag', `${by('readymag', 'A row of pictures that turns as you scroll')}, or a Spline embed`, 'Free, or from $14 a month paid by the year', 'The pictures look like 3D but cannot be turned freely'],
  ['Three.js', 'Everything a browser can draw', `${by('license', 'Free')}`, 'It is a code library. You need a developer'],
])}
<h2>A 3D editor is not a website builder</h2>
<p>People search for one tool and need two. Spline makes the object. Webflow, Framer or Wix make the page it stands on, with the text, the menu and the form. So count both prices.</p>
<p>Spline Hobby with Framer Basic comes to $22 a month, paid by the year. With Webflow Basic it is $27. Spline Pro, which adds code to download, costs $13 more.</p>
<h2>Template or your own design?</h2>
<p>${by('list', 'Webflow’s own list of 3D templates')} runs from $29 to $79. For that you get a finished layout and a scene that somebody else thought of.</p>
${list([
  '<strong>Take a template</strong> if the 3D is there for mood: a floating shape, a slow background. Nobody will ask what it means.',
  '<strong>Make your own scene in Spline</strong> if you have a simple object, some patience and a weekend.',
  '<strong>Have it built</strong> if the 3D is your product. A template cannot know what your chair looks like.',
])}
<h2>Where the builders stop</h2>
${list([
  'Products with many versions. Forty sofas in twelve fabrics have to come from a list and not from forty scenes.',
  'Rules. "This door does not fit that frame" is a program.',
  'Prices that change with the choice, and an order at the end.',
  'Phones. You need a lighter scene for them, and control over when it loads.',
])}
<h2>What built 3D sites weigh</h2>
<p>We opened our two demo sites on 27 December 2026 and added up what the browser received in the first few seconds.</p>
${table('Weight of our demo sites', ['Site', 'What is in 3D', 'Size', 'Of that, 3D models'], [
  [out(WORK_URLS.dewen, 'DEWEN'), 'Skincare bottles made by code', '0.61 MB', 'None'],
  [out(WORK_URLS.wrenfield, 'Wrenfield'), 'Rooms full of modelled furniture', '3.9 MB', '3.1 MB'],
])}
<p>The models are the weight. Before you publish a scene from any tool, open the page, press F12, look at Network and read the total. <a href="/guides/does-3d-slow-a-website/">Does 3D slow a website?</a> explains what a good number is.</p>
<h2>When you do not need us</h2>
<p>If one scene for mood is all you want, use Spline and a builder. It costs less than our ${money(T.interactive)}, and you can change it yourself. Write to us when the 3D has to do something: turn into a price, follow a rule, take an order.</p>`,
    sources: [S.spline, S.code, S.webflow, S.native, S.list, S.framer, S.framer3d, S.wix, S.wixPrice, S.readymag, S.readymagPrice, S.license],
    next: ['does-3d-slow-a-website', 'website-builder-or-custom', '/3d-website-cost/'],
  },
  {
    slug: 'hire-a-threejs-developer', topic: 'who', name: 'Hire a Three.js developer',
    title: 'How to hire a Three.js developer: rates and checks | BLOK.',
    description: 'What Three.js developers and 3D web studios charge, where to find them, and seven checks you can do on your own phone before you hire one.',
    h1: 'How do you hire a Three.js developer?',
    lead: 'Published rates run from about $50 to $250 an hour, depending on whether you hire a person or an agency. Ask for a link to something they built and open it on your own phone. That tells you more than a portfolio video.',
    body: `
<h2>Who you need</h2>
${table('Three kinds of help with 3D on the web', ['Who', 'What they do', 'Hire them when'], [
  ['3D artist', 'Makes the models and materials, in Blender or similar', 'You have a developer and no models'],
  ['Three.js developer', 'Puts models on a page and makes them react', 'You have models and a design'],
  ['Studio', 'Design, models and code together', 'You have a product and an idea'],
])}
<p>Few people are good at all three. A beautiful render does not show that somebody can make it run on a phone, and good code does not make an ugly model better.</p>
<h2>What they charge</h2>
<p>We read these on the companies' own pages on 27 December 2026. Both writers sell this work themselves, so take the numbers as what sellers say.</p>
${table('Published rates for Three.js work', ['Who', 'Published figure', 'Where'], [
  ['Freelancer on a general platform', '$50 to $120 an hour', by('lemon', 'Lemon.io')],
  ['Senior developer through a matching service', 'From $55 an hour', by('lemon', 'Lemon.io')],
  ['Agency, by the hour', '$150 to $250 an hour', by('lemon', 'Lemon.io')],
  ['Agency, one or two 3D scenes', '$20,000 to $40,000', by('utsubo', 'Utsubo')],
  ['Agency, a site that is mostly 3D', '$50,000 to $200,000', by('utsubo', 'Utsubo')],
  ['BLOK. (us), site with one interactive scene', `From ${money(T.interactive)}`, '<a href="/pricing/">Our prices</a>'],
])}
<p>An hourly rate says little until you know how many hours. Ask for a fixed price for one small, finished thing first.</p>
<h2>Where to look</h2>
${list([
  `<strong>${by('forum', 'The jobs board of the Three.js forum')}.</strong> Developers post there that they are free, and you can post a job.`,
  `<strong>Matching services</strong> such as ${by('toptal', 'Toptal')} and Lemon.io. They choose for you, and Toptal prints no rate.`,
  '<strong>The credits of sites you like.</strong> The name is often in the footer or in humans.txt.',
])}
<h2>Seven checks on your own phone</h2>
<ol>
<li>Open something they built. If the only proof is a video, ask why.</li>
<li>Count until you can read the first sentence. The words should not wait for the 3D.</li>
<li>Scroll quickly up and down. It should not stutter.</li>
<li>Turn the phone sideways and back.</li>
<li>Tap everything ten times in a row. Weak work falls apart here.</li>
<li>Leave it open for three minutes. The phone should not get hot.</li>
<li>Switch on "reduce motion" in the phone's settings and load it again. A careful developer has thought of that.</li>
</ol>
<p>Try them on us. ${out(WORK_URLS.wrenfield, 'Wrenfield')} and ${out(WORK_URLS.dewen, 'DEWEN')} are demos we built, for companies that we made up.</p>
<h2>What to put in the brief</h2>
${list([
  'What a visitor should be able to do, in one sentence: turn it, open it, change its colour, order it',
  'What you have: CAD files, 3D models, or only photos',
  'What the site runs on now',
  'The oldest phone it has to work on',
  'Your budget, even a rough one',
])}
<p><a href="/guides/what-to-send-for-a-3d-model/">What to send for a 3D model</a> covers the files.</p>
<h2>Who owns the models</h2>
<p>Settle it in writing before the work begins. Ask for the source files as well as the compressed ones the site uses, because only the source can be changed later. Ask which parts were bought, since a stock model comes with a licence of its own. <a href="/guides/who-owns-your-website/">Who owns your website</a> has the other questions.</p>
<h2>When we are the wrong choice</h2>
<p>If you need somebody inside your team for six months, hire a person. If you have finished models and only need them on a page, a freelancer will be cheaper. We are useful when nothing exists yet. We design, model and code the whole site, and you <a href="/guides/how-the-free-demo-works/">see a working demo</a> before you decide.</p>`,
    sources: [S.lemon, S.utsubo, S.toptal, S.forum],
    next: ['/3d-website-cost/', 'what-to-send-for-a-3d-model', 'freelancer-agency-or-studio'],
  },
]
