/*
 * Local stand-in for Vercel and Upstash, used by `npm run dev` and `npm run preview`.
 * Runs the real api/brief.js over HTTP. Its store client talks to a small in-memory
 * server that answers the four Redis REST commands the function sends.
 * Nothing here ships: briefs sent locally disappear when the server stops.
 */
import http from 'node:http'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

function startKv() {
  const db = new Map()
  const run = ([cmd, key, ...a]) => {
    if (cmd === 'INCR') { const n = Number(db.get(key) ?? 0) + 1; db.set(key, String(n)); return n }
    if (cmd === 'EXPIRE') return db.has(key) ? 1 : 0
    if (cmd === 'SET') { db.set(key, a[0]); return 'OK' }
    if (cmd === 'GET') return db.get(key) ?? null
    if (cmd === 'ZADD') { const z = db.get(key) ?? []; z.push(a); db.set(key, z); return 1 }
    throw new Error(`unknown command ${cmd}`)
  }
  const server = http.createServer(async (req, res) => {
    let raw = ''
    for await (const c of req) raw += c
    res.setHeader('content-type', 'application/json')
    if (req.headers.authorization !== 'Bearer local') { res.statusCode = 401; return res.end('{"error":"unauthorized"}') }
    try { res.end(JSON.stringify({ result: run(JSON.parse(raw)) })) } catch (e) { res.statusCode = 400; res.end(JSON.stringify({ error: e.message })) }
  })
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => { server.unref(); ok(`http://127.0.0.1:${server.address().port}`) }))
}

async function load() {
  process.env.KV_REST_API_URL = await startKv()
  process.env.KV_REST_API_TOKEN = 'local'
  process.env.BRIEF_IP_SALT = 'local-only'
  return import(pathToFileURL(resolve(import.meta.dirname, '../api/brief.js')).href)
}

function middleware() {
  let mod
  return async (req, res, next) => {
    if (!req.url.startsWith('/api/brief')) return next()
    try {
      const api = await (mod ??= load())
      const handler = api[req.method]
      if (!handler) { res.statusCode = 405; return res.end() }
      const headers = new Headers(Object.entries(req.headers).filter(([, v]) => typeof v === 'string'))
      const chunks = []
      for await (const c of req) chunks.push(c)
      const body = req.method === 'GET' || req.method === 'HEAD' ? undefined : Buffer.concat(chunks)
      const out = await handler(new Request(`http://localhost${req.url}`, { method: req.method, headers, body }))
      res.statusCode = out.status
      out.headers.forEach((v, k) => res.setHeader(k, v))
      res.end(Buffer.from(await out.arrayBuffer()))
    } catch (e) { next(e) }
  }
}

export function briefDev() {
  return {
    name: 'blok-brief-dev',
    configureServer: (s) => { s.middlewares.use(middleware()) },
    configurePreviewServer: (s) => { s.middlewares.use(middleware()) },
  }
}
