/* Whether this browser gets the blocks, and what it gets when it does not. */
import type { Stage } from '../stage'

export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
/** `?flat` in the address shows the page as it is without 3D. */
export const flat = new URLSearchParams(location.search).has('flat')

export function canDraw() {
  if (reduced || flat) return false
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}
/** Pictures of the blocks in place of the blocks. */
export function showStills() {
  document.documentElement.classList.add('no-world')
  for (const img of document.querySelectorAll<HTMLImageElement>('img.still[data-src]')) { img.loading = 'lazy'; img.src = img.dataset.src! }
}
/** Measures the page again once a change of its size has settled. */
export function follow(stage: () => Stage | null) {
  let settle = 0
  const later = () => { clearTimeout(settle); settle = window.setTimeout(() => stage()?.measure(), 120) }
  new ResizeObserver(later).observe(document.getElementById('main')!); addEventListener('resize', later)
}
