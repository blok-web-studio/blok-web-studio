/*
 * Every price, link and contact detail on the site. Change them here only.
 *
 * Musa approved these prices on 23 December 2026.
 */
export const SITE = 'https://blok.muvex.dev'
/** The day the public text last changed. */
export const UPDATED = '2026-12-27'
/**
 * The day a page's own text last changed in a way a reader would notice. It shows on the guides and goes into the sitemap.
 * Add a page here when you rewrite it, and leave the others alone: a new date on an old text misleads people.
 */
const DATES: Record<string, string> = {}
export const dateOf = (path: string) => DATES[path] ?? '2026-12-27'

export const PRICES = {
  currency: '$',
  tiers: { page: 400, business: 1000, interactive: 1800, custom: 3000 },
  care: { hosting: 8, basic: 25, plus: 79 },
  hourly: { rate: 45, minimumHours: 5 },
}
export type Tier = keyof typeof PRICES.tiers

/** Sections a one-page site covers before the business site is the better starting point. */
export const PAGE_SECTIONS = 6

export const money = (n: number, locale = 'en-US') => PRICES.currency + n.toLocaleString(locale)

/**
 * For the estimates in lira on the Turkish page. Prices are set and charged in dollars.
 * Central Bank of the Republic of Türkiye (tcmb.gov.tr), USD selling rate. Change both together.
 */
export const LIRA = { perDollar: 51.49, date: '2026-12-23' }
/** About how much that is in lira, rounded so that it reads as the estimate it is. */
export const lira = (n: number) => {
  const v = n * LIRA.perDollar, step = v >= 100000 ? 1000 : v >= 10000 ? 100 : 10
  return `~${(Math.round(v / step) * step).toLocaleString('tr-TR')}\u00a0TL`
}

export const LINKS = {
  email: 'blok@muvex.dev',
  whatsapp: 'https://wa.me/905067814686',
  whatsappLabel: '+90 506 781 46 86',
  instagram: 'https://instagram.com/blok.webdev',
  fiverr: 'https://www.fiverr.com/musa_murad/design-and-build-a-custom-website-for-your-startup',
}

export const WORK_URLS = {
  dewen: 'https://blok-web-studio.github.io/blok-demos/dewen/',
  wrenfield: 'https://blok-web-studio.github.io/blok-demos/wrenfield/',
  glyphix: 'https://glyphix.site',
}
export type WorkId = keyof typeof WORK_URLS

/** Values accepted by POST /api/brief. Keep in step with server/brief-form.js (api/_brief-core.js before the backend branch is merged). */
export const PROJECT_TYPES = ['one-page', 'business', 'interactive', 'custom', 'redesign', 'other'] as const
export const BUDGETS = ['under-500', '500-1k', '1k-2k', '2k-5k', '5k+', 'not-sure'] as const
export const TIER_TO_TYPE: Record<Tier, (typeof PROJECT_TYPES)[number]> = {
  page: 'one-page', business: 'business', interactive: 'interactive', custom: 'custom',
}

/** Sections offered in the builder, in the order they are listed. */
export const PARTS = ['about', 'menu', 'gallery', 'reviews', 'map', 'contact', 'booking', 'shop', 'scene', 'pages'] as const
export type PartId = (typeof PARTS)[number]
export const START_PARTS: PartId[] = ['about', 'gallery', 'contact']

export function tierFor(parts: readonly PartId[]): Tier {
  if (parts.includes('shop') || parts.includes('booking')) return 'custom'
  if (parts.includes('scene')) return 'interactive'
  // the opening section every site has counts as one
  if (parts.includes('pages') || parts.length + 1 > PAGE_SECTIONS) return 'business'
  return 'page'
}

/** What comes out of the box beside the questions, one for each of them in their order. Parts of models/faq.py. */
export const FAQ_TOYS = ['page', 'tag', 'gift', 'clock', 'server', 'wrench', 'letter'] as const
