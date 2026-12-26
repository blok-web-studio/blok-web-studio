/* An experiment: the whole site in the dark, with glass and northern lights. The small round button switches it, and it is remembered. */
import { feel } from './feel'
import { raw } from './era'

const root = document.documentElement, KEY = 'blok-mood'
/** Read by the 3D scenes. 0 is the ordinary light, 1 the dark one. */
export const mood = { value: 0 }
export const dark = () => root.classList.contains('aurora')
/** The lights behind the page. They hang on every page anew. */
export function hang() {
  document.querySelector('.sky')?.remove(); if (!dark()) return
  const s = document.createElement('div'); s.className = 'sky'; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i><i></i><i></i><i></i>'; document.body.prepend(s)
}
export function setupMood(changed: () => void) {
  mood.value = +dark(); hang()
  raw.on(document, 'click', ((e: MouseEvent) => {
    if (!(e.target as Element).closest?.('.mood-btn')) return
    const on = !dark(); root.classList.add('moving-mood'); raw.timeout(() => root.classList.remove('moving-mood'), 900)
    root.classList.toggle('aurora', on); root.classList.toggle('dark', on || root.dataset.own === '1'); hang(); feel.play(on ? 'open' : 'close', 0.8)
    try { localStorage.setItem(KEY, on ? 'aurora' : 'day') } catch { /* for this visit only */ }
    changed()
  }) as (e: never) => void)
}
