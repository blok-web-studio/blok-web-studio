/* The words of the flight on the work page: they arrive when a site stands still and leave before one flies on. */
import { placeOf } from '../../site/dive'

export function setupDive(goTo: (y: number) => void) {
  const section = document.querySelector<HTMLElement>('.dive'); if (!section) return
  const stops = [...section.querySelectorAll<HTMLElement>('.stop')], shots = stops.map((s) => [...s.querySelectorAll<HTMLElement>('[data-shot]')])
  const show = (k: number, shot: number) => { stops.forEach((s, i) => { s.classList.toggle('on', i === k); s.inert = i !== k }); shots[k]?.forEach((b, i) => b.setAttribute('aria-pressed', String(i === shot))) }
  section.addEventListener('dive', (e) => { const d = (e as CustomEvent<{ stop: number; shot: number; off: boolean; light: boolean }>).detail; show(d.stop, d.shot); section.classList.toggle('off', d.off); section.classList.toggle('day', d.light) })
  shots.forEach((list, k) => list.forEach((b, i) => b.addEventListener('click', () => goTo(section.offsetTop + placeOf(k, i) * innerHeight))))
  // the keyboard finds the sites through their list, and flies there
  for (const b of section.querySelectorAll<HTMLElement>('[data-fly]')) b.addEventListener('click', () => goTo(section.offsetTop + placeOf(Number(b.dataset.fly), 0) * innerHeight))
  show(-1, 0)
}
