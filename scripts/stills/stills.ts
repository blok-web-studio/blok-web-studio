/*
 * Draws one act on its own, to be saved as a picture. Only for making files, never part of the site.
 * `npm run dev`, open /scripts/stills/?act=terrain&w=0.9&h=0.8&bg=f2ede7 at the size the picture should have. Anything else in the address becomes a data attribute.
 */
import '@fontsource-variable/host-grotesk'
import { createStage } from '../../src/stage'

const q = new URLSearchParams(location.search), w = Number(q.get('w') ?? 0.9), h = Number(q.get('h') ?? 0.9)
if (q.get('bg')) document.body.style.background = '#' + q.get('bg')
const box = document.createElement('div')
for (const [k, v] of q) if (!['w', 'h', 'bg', 'tell'].includes(k)) box.dataset[k] = v
box.style.cssText = `position:absolute;left:${(innerWidth * (1 - w)) / 2}px;top:${(innerHeight * (1 - h)) / 2}px;width:${innerWidth * w}px;height:${innerHeight * h}px`
document.getElementById('main')!.append(box)
document.fonts.add(new FontFace('LOT', "url('/fonts/lot.woff2')", { weight: '100 900' }))
const stage = await createStage(document.getElementById('world')!)
for (const t of q.getAll('tell')) { const [what, value] = t.split(':'); stage.tell(box, what, value.includes(',') ? value.split(',') : value) }
setTimeout(() => { document.title = 'ready' }, 3200)
