import { api } from './api.js'
import { h, passwordInput } from './dom.js'
import { enter } from './update.js'

export function signIn(done, title = 'Dashboard') {
  const note = h('div', { class: 'form-note', role: 'alert' })
  const button = h('button', { class: 'btn', type: 'submit' }, 'Sign in')
  const user = h('input', { id: 'user', autocomplete: 'username', autocapitalize: 'none', spellcheck: 'false', required: true })
  const password = passwordInput({ id: 'pass', autocomplete: 'current-password', required: true }), pass = password.input
  async function submit(e) {
    e.preventDefault()
    note.replaceChildren()
    if (!user.value || !pass.value) { note.textContent = 'Enter your username and password.'; (user.value ? pass : user).focus(); return }
    password.hide()
    button.disabled = true
    try {
      await api('POST', '/auth/login', { username: user.value.trim(), password: pass.value, client: 'web', device: browserName() })
      await done()
    } catch (err) {
      note.replaceChildren(h('p', {}, err.message), err.problems?.length ? h('ul', {}, err.problems.map((p) => h('li', {}, p))) : '')
      if (err.code === 'bad_credentials') { pass.value = ''; pass.focus() }
      button.disabled = false
    }
  }
  return h('main', { class: 'sign-in' }, h('p', { class: 'wordmark', 'aria-hidden': 'true' }, 'BLOK.'),
    h('form', { onsubmit: submit, novalidate: true }, h('h1', {}, title),
      h('div', { class: 'field' }, h('label', { for: 'user' }, 'Username'), user),
      h('div', { class: 'field' }, h('label', { for: 'pass' }, 'Password'), password.el), note, button))
}

/** The same page over the dashboard, until it is signed in again. */
export function signInAgain(done) {
  let through = false
  const dialog = h('dialog', { class: 'again', 'aria-label': 'Sign in again', oncancel: (e) => e.preventDefault(),
    // A browser may close a dialog on a second Escape whatever the page says.
    onclose: () => (through ? dialog.remove() : dialog.showModal()) },
  signIn(async () => { await done(); through = true; dialog.close() }, 'Sign in again'))
  document.body.append(dialog)
  dialog.showModal()
  enter(dialog)
}

export function browserName() {
  const ua = navigator.userAgent
  const browser = /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser'
  const system = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : ''
  return system ? `${browser} on ${system}` : browser
}
