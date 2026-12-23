/* The questions: one open at a time, opening and closing smoothly, and the box beside them that shows something for each answer. */
import type { AnswerBox } from '../world/box'

/** `moved` is called when the section has reached its new height. */
export function setupFaq(moved: () => void) {
  const root = document.getElementById('faq')!, all = [...root.querySelectorAll('details')], host = root.querySelector<HTMLElement>('.faq-toy')!
  let box: AnswerBox | null = null
  const current = () => all.findIndex((d) => d.classList.contains('open'))
  const tell = () => box?.show(all[current()]?.dataset.toy ?? null)
  const timers = new Map<HTMLDetailsElement, number>()

  function set(d: HTMLDetailsElement, open: boolean) {
    if (d.classList.contains('open') === open) return
    clearTimeout(timers.get(d))
    if (open) { d.open = true; void d.offsetHeight }
    d.classList.toggle('open', open)
    // the answer stays in the page until it has folded away
    timers.set(d, window.setTimeout(() => { if (!open) d.open = false; moved() }, 360))
  }
  function pick(i: number, open = true) { all.forEach((d, k) => set(d, k === i && open)); tell() }
  all.forEach((d, i) => {
    d.classList.toggle('open', d.open)
    d.querySelector('summary')!.addEventListener('click', (e) => { e.preventDefault(); pick(i, !d.classList.contains('open')) })
    // the browser opens one by itself when its text is searched for
    d.addEventListener('toggle', () => { if (d.open && !d.classList.contains('open') && !timers.has(d)) pick(i) ; if (!d.open) timers.delete(d) })
  })
  root.classList.add('live')

  return {
    /** Brings the box in shortly before it is needed. */
    toy() {
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return
        io.disconnect()
        import('../world/box').then((m) => m.answerBox(host, () => pick((current() + 1) % all.length))).then((b) => { box = b; host.classList.add('ready'); tell() }).catch((e) => { console.error(e); host.remove() })
      }, { rootMargin: '150% 0px' })
      io.observe(root)
    },
  }
}
