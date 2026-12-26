/* The main pages and their address in each language. */
export const KEYS = ['services', 'work', 'process', 'build', 'pricing', 'brief'] as const
export type Key = (typeof KEYS)[number]
export type Where = Key | 'home'
export const ROUTES: Record<string, Record<Where, string>> = {
  en: { home: '/', services: '/services/', work: '/work/', process: '/process/', build: '/build/', pricing: '/pricing/', brief: '/brief/' },
  tr: { home: '/tr/', services: '/tr/hizmetler/', work: '/tr/isler/', process: '/tr/surec/', build: '/tr/sitenizi-kurun/', pricing: '/tr/fiyatlar/', brief: '/tr/bize-yazin/' },
}
/** The home page used to hold everything. Its old section links still arrive at the right place. */
export const moved = (lang: string) => {
  const r = ROUTES[lang]
  return { services: r.services, 's-page': r.services + '#s-page', 's-business': r.services + '#s-business', 's-interactive': r.services + '#s-interactive', 's-custom': r.services + '#s-custom', process: r.process, craft: r.process + '#craft', work: r.work, build: r.build, care: r.pricing + '#care', faq: r.brief + '#faq', brief: r.brief }
}
