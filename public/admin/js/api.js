/* Talks to /api. The session is an HttpOnly cookie, so no token is ever held here. */
export class ApiError extends Error {
  constructor(status, body) {
    super(body.message || 'The server did not answer. Check your connection and try again.')
    this.status = status
    this.code = body.error || 'network'
    this.fields = body.fields || {}
    this.withdrawn = body.withdrawn === true
    this.problems = body.problems || []
  }
}

let onSignedOut = () => {}
export const whenSignedOut = (fn) => { onSignedOut = fn }

let writes = 0, writing = 0
/** Runs `read` and returns its answer, or null when something was being saved meanwhile: the answer may be from before that. */
export async function readSteady(read) {
  const before = writes
  if (writing) return null
  const answer = await read()
  return before === writes ? answer : null
}

export async function api(method, path, body) {
  if (method === 'GET') return send(method, path, body)
  writes += 1
  writing += 1
  try { return await send(method, path, body) } finally { writing -= 1 }
}

async function send(method, path, body) {
  let res
  try {
    res = await fetch(`/api${path}`, {
      method, signal: AbortSignal.timeout(20000),
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch { throw new ApiError(0, {}) }
  const data = await res.json().catch(() => ({}))
  if (res.ok && data.ok) return data
  const err = new ApiError(res.status, data)
  if (err.code === 'unauthorized') onSignedOut()
  throw err
}
