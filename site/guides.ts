/* All guides, and the page that lists them. The guides themselves are in site/guides/, each group in a file of its own. */
import { TOPICS, esc, type Guide, type Topic } from './parts'
import { COST, WHO } from './guides/cost'
import { DEPTH, PLAN } from './guides/plan'
import { THREE } from './guides/three'
import { AFTER, US } from './guides/after'

export interface Entry { path: string; name: string; topic: Topic; h1: string; lead: string }
export const GUIDES: Guide[] = [...COST, ...WHO, ...PLAN, ...DEPTH, ...AFTER, ...US, ...THREE]
export const pathOf = (slug: string) => (slug.startsWith('/') ? slug : `/guides/${slug}/`)

const TONE: Record<Topic, string> = { cost: 'red', who: 'ink', plan: 'ivory', depth: 'sand', after: 'ink', us: 'ivory' }
const ORDER = Object.keys(TOPICS) as Topic[]
/** Everything on the shelf, topic by topic. `more` are pages with an address of their own that belong there too. */
export const shelve = (more: Entry[]): Entry[] => ORDER.flatMap((t) => [...more, ...GUIDES.map((g) => ({ ...g, path: pathOf(g.slug) }))].filter((g) => g.topic === t))

/** What the scene in src/acts/shelf.ts needs to know. */
export const books = (list: Entry[]) => `data-books="${esc(JSON.stringify(list.map((g) => [g.name, TONE[g.topic], ORDER.indexOf(g.topic), g.path])))}"`

const row = (g: Entry, i: number) => `<li><a class="look" href="${g.path}" data-book="${i}"><span class="look-q">${g.h1}</span><span class="look-a">${g.lead}</span></a></li>`
/** The list under the shelf: the question, and its answer in short. */
export const index = (list: Entry[]) => ORDER.map((t) => `<section class="part looks" id="${t}"><h2 data-rise>${TOPICS[t]}</h2><ul>${list.map((g, i) => (g.topic === t ? row(g, i) : '')).join('')}</ul></section>`).join('\n')
export const related = (list: Entry[]) => `<section class="part looks" id="next"><h2 data-rise>Read next</h2><ul>${list.map((g) => row(g, -1).replace(' data-book="-1"', '')).join('')}</ul></section>`
