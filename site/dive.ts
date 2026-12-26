/* The plan of the flight on the work page, in screen heights of scrolling. The page is built from it and the scene flies by it. */
import type { WorkId } from './config'

export const DIVE: { id: WorkId; shots: number }[] = [{ id: 'glyphix', shots: 3 }, { id: 'wrenfield', shots: 4 }, { id: 'dewen', shots: 5 }]
const START = 0.12, FLY = 1.5, SHOT = 0.72
/** Where each site is reached and left again. */
export const STOPS = DIVE.map(({ shots }, k) => { const from = START + FLY * (k + 1) + DIVE.slice(0, k).reduce((a, d) => a + d.shots * SHOT, 0); return { from, to: from + shots * SHOT } })
export const LENGTH = STOPS[STOPS.length - 1].to
/** The place on the way where a picture stands still. */
export const placeOf = (k: number, shot: number) => STOPS[k].from + (shot + 0.5) * SHOT
const soft = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * x * (x * (x * 6 - 15) + 10) }

export interface Where { /** How far one has flown, in stops: 0 at the first, below 0 on the way to it. */ way: number; /** The stop one is at or on the way to. */ stop: number; /** The picture in front, with fractions on the way to the next. */ shot: number; held: boolean }
export function whereAt(s: number): Where {
  let k = STOPS.findIndex((x) => s < x.to); if (k < 0) k = STOPS.length - 1
  const { from } = STOPS[k], before = k ? STOPS[k - 1].to : START - 0.35
  if (s < from) return { way: k ? k - 1 + soft((s - before) / (from - before)) : -0.74 + 0.74 * soft((s - before) / (from - before)), stop: k, shot: 0, held: s > from - 0.12 }
  const x = Math.min(DIVE[k].shots - 1, Math.max(0, (s - from) / SHOT - 0.5)), i = Math.floor(x)
  return { way: k, stop: k, shot: i + soft((x - i - 0.16) / 0.68), held: s < STOPS[k].to - 0.06 || k === STOPS.length - 1 }
}
