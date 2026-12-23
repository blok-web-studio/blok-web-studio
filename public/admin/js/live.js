/*
 * Asks the server now and then whether anything changed. One question is one Redis command and one
 * function call, so the pace is what an open dashboard costs: docs/live-updates.md has the sums.
 */
const IN_USE = 15e3, LEFT_OPEN = 30e3
const LEFT_AFTER = 5 * 60e3 // without a touch, a key or a move of the mouse
const LONGEST = 5 * 60e3 // between tries while the server does not answer
const SHORTEST = 3e3 // between two questions, however often the tab is shown and hidden

/** `ask` does the work and throws when it fails. `quiet` hears the time of the last good answer once two in a row failed, then null. */
export function createLive({ ask, quiet }) {
  let on = false, timer = 0, running = false, failures = 0, asked = 0, good = 0, used = Date.now()

  const pace = () => {
    const usual = Date.now() - used < LEFT_AFTER ? IN_USE : LEFT_OPEN
    return failures ? Math.min(LONGEST, usual * 2 ** failures) : usual
  }
  function plan(ms = pace()) {
    clearTimeout(timer)
    if (on && !document.hidden) timer = setTimeout(round, ms)
  }
  async function round() {
    if (!on || document.hidden || running) return
    running = true
    asked = Date.now()
    try {
      await ask()
      failures = 0
      good = Date.now()
    } catch { failures += 1 }
    running = false
    if (on) quiet(failures > 1 ? good : null)
    plan()
  }
  /** Asks right away, unless it just did. */
  const wake = () => plan(Math.max(0, asked + SHORTEST - Date.now()))

  document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(timer); else { used = Date.now(); wake() } })
  addEventListener('online', wake)
  for (const type of ['pointermove', 'pointerdown', 'keydown']) {
    addEventListener(type, () => {
      const wasLeft = Date.now() - used >= LEFT_AFTER
      used = Date.now()
      if (wasLeft) wake()
    }, { passive: true, capture: true })
  }

  return {
    start() { on = true; failures = 0; good = asked = Date.now(); quiet(null); plan() },
    stop() { on = false; clearTimeout(timer) },
    wake,
  }
}
