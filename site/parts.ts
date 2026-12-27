/* Pieces the guides and the service pages are written with. */
import { PRICES, SITE, type WorkId } from './config'

export const T = PRICES.tiers
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
export const out = (href: string, label: string) => `<a href="${href}" target="_blank" rel="noopener">${label}</a>`
export const shot = (id: WorkId, n: number, alt: string) => `<img src="/shots/${id}-${n}.webp" alt="${esc(alt)}" width="1280" height="800">`
export const faq = (items: [string, string][]) => items.map(([q, a]) => `<h3>${q}</h3><p>${a}</p>`).join('')
export const list = (items: string[]) => `<ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul>`
export const table = (label: string, head: string[], rows: string[][]) =>
  `<div class="scroll" role="region" aria-label="${esc(label)}" tabindex="0"><table${rows.some((r) => r[r.length - 1].replace(/<[^>]+>/g, '').length > 30) ? ' class="words"' : ''}><thead><tr>${head.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(([first, ...rest]) => `<tr><th scope="row">${first}</th>${rest.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
export const service = (name: string, description: string, from: number) => ({
  '@type': 'Service', name, description, serviceType: name, provider: { '@id': SITE + '/#organization' }, areaServed: 'Worldwide',
  offers: { '@type': 'Offer', priceSpecification: { '@type': 'PriceSpecification', priceCurrency: 'USD', minPrice: from } },
})

/** A name as part of an address. */
export const slug = (s: string) => s.toLowerCase().replace(/<[^>]+>|&[a-z]+;/g, '').replace(/[’']/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** The groups on the page that lists the guides, in their order. */
export const TOPICS = { cost: 'What it costs', who: 'Who should build it', plan: 'Planning your site', depth: '3D on a website', after: 'Once it is online', us: 'How we work' } as const
export type Topic = keyof typeof TOPICS

export interface Guide {
  /** Last part of its address, under /guides/. */
  slug: string
  topic: Topic
  /** Short name, for lists of links and the breadcrumb. */
  name: string
  /** For search results. */
  title: string; description: string
  /** The question it answers. */
  h1: string
  /** The answer, in two or three sentences. Shown under the title and in the list of guides. */
  lead: string
  /** HTML. Every part starts with an h2. */
  body: string
  /** Pages the numbers come from: address and what was read there. */
  sources?: [string, string][]
  /** Guides to read next, by slug or path. */
  next: string[]
}
