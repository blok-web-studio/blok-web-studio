/* What the page and its scenes know about each other from frame to frame. */
import type { Sound } from './voices'

/** How something was touched. All of it is optional, and every sound takes from it what it understands. */
export interface How {
  /** over: the pointer came on to it, out: left it, down: pressed, up: let go. */
  phase?: 'over' | 'out' | 'down' | 'up'
  /** Which one it is, where a sound has a version for each. */
  name?: string
  /** Its place among its neighbours, and how many there are. */
  n?: number; of?: number
  /** Where inside it the pointer is, -1 to 1, right and up. */
  x?: number; y?: number
  /** How high on the screen, 0 to 1. */
  high?: number
  /** How fast the pointer or the page moves, 0 to 1. */
  fast?: number
  /** How large it is, 0 to 1. */
  big?: number
  /** 1 on, up or forwards, -1 off, down or back. */
  way?: number
}
/** A sound that is due in so many milliseconds. */
export type Later = [ms: number, what: Sound, strength: number, pan: number, how: How]
export const feel = {
  /** How far the page is stretched past its top (positive) or its end (negative), in pixels. */
  pull: 0,
  /** Raised by every sound that is heard, and lowered by whoever has shown it. */
  kick: 0,
  /** Set by the sound module once it has loaded. Called for every small thing that can be heard. `pan` is -1 to 1. */
  play: (_what: Sound, _strength?: number, _pan?: number, _how?: How) => {},
  /** Lays down a whole row of sounds ahead of time, so that they keep their beat while the page is busy. A new row, or an empty one, silences what is left of the last. */
  ahead: (_row: Later[]) => {},
  /** Set by the stage: lifts the paper of the page at a place on the screen. */
  tap: (_x: number, _y: number, _strength: number) => {},
}
