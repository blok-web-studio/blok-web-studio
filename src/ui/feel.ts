/* What the page and its scenes know about each other from frame to frame. */
export const feel = {
  /** How far the page is stretched past its top (positive) or its end (negative), in pixels. */
  pull: 0,
  /** Raised by every sound that is heard, and lowered by whoever has shown it. */
  kick: 0,
  /** Set by the sound module once it has loaded. Called for every small thing that can be heard. */
  play: (_what: Noise, _strength?: number, _pan?: number) => {},
}
export type Noise = 'block' | 'tick' | 'hover' | 'press' | 'open' | 'close' | 'go' | 'turn' | 'drop' | 'done' | 'pull'
