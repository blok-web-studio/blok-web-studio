/*
 * A page change keeps the document, so that the music plays on and the 3D engine stays warm. Everything a page has started belongs to its era:
 * when the next page comes, its listeners, timers, frames and observers end with it. What should outlive pages uses `raw`.
 */
const win = window, on = EventTarget.prototype.addEventListener
export const raw = {
  timeout: win.setTimeout.bind(win), every: win.setInterval.bind(win), frame: win.requestAnimationFrame.bind(win),
  on: (t: EventTarget, type: string, f: (e: never) => void, o?: AddEventListenerOptions) => on.call(t, type, f as EventListener, o),
}
let end = new AbortController(), n = 0, clocks: number[] = [], eyes: { disconnect: () => void }[] = []
const frame = win.requestAnimationFrame.bind(win), idle = win.requestIdleCallback?.bind(win)

for (const t of [win, document, document.documentElement, document.body] as EventTarget[]) t.addEventListener = function (type: string, f: EventListenerOrEventListenerObject | null, o?: boolean | AddEventListenerOptions) {
  const w = typeof o === 'object' ? o : { capture: !!o }; on.call(this, type, f, { ...w, signal: w.signal ?? end.signal })
}
win.requestAnimationFrame = (f) => { const e = n; return frame((t) => { if (e === n) f(t) }) }
if (idle) win.requestIdleCallback = (f, o) => { const e = n; return idle((d) => { if (e === n) f(d) }, o) }
win.setTimeout = ((f: () => void, ms?: number) => { const e = n; return raw.timeout(() => { if (e === n) f() }, ms) }) as typeof win.setTimeout
win.setInterval = ((f: () => void, ms?: number) => { const id = raw.every(f, ms); clocks.push(id as unknown as number); return id }) as typeof win.setInterval
win.IntersectionObserver = class extends win.IntersectionObserver { constructor(f: IntersectionObserverCallback, o?: IntersectionObserverInit) { super(f, o); eyes.push(this) } }
win.ResizeObserver = class extends win.ResizeObserver { constructor(f: ResizeObserverCallback) { super(f); eyes.push(this) } }
export const frames = (f: FrameRequestCallback) => win.requestAnimationFrame(f), now = () => performance.now()

/** Ends everything the page has started. */
export function next() {
  // the visit counter runs before this file does, and the head of the page has kept its listeners for us
  const early = win as unknown as { __first?: [EventTarget, string, EventListener, AddEventListenerOptions?][] }; for (const [t, type, f, o] of early.__first ?? []) t.removeEventListener(type, f, o); early.__first = []
  end.abort(); end = new AbortController(); n++; for (const c of clocks) clearInterval(c); for (const e of eyes) e.disconnect(); clocks = []; eyes = []
}
