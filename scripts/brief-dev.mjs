/*
 * Local stand-in for the host and the database, used by `npm run dev` and `npm run preview`.
 * Runs the real server code. Its store client talks over HTTP to an in-memory Redis filled with
 * made-up test data. Nothing here ships, and everything resets when the server stops.
 *
 * Dashboard: /admin/   The login below works only here.
 */
import crypto from 'node:crypto'
import { readFileSync } from 'node:fs'
import http from 'node:http'
import { createApp } from '../server/app.js'
import { fakeSocial } from './fake-social.mjs'
import { memoryRedis } from './memory-redis.mjs'
import { seed } from './test-data.mjs'

const LOCAL_LOGIN = { username: 'local-test', password: 'local-test-only' }

async function body(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  return Buffer.concat(chunks)
}

function startRedis() {
  const redis = memoryRedis()
  seed(redis)
  const server = http.createServer(async (req, res) => {
    res.setHeader('content-type', 'application/json')
    if (req.headers.authorization !== 'Bearer local') { res.statusCode = 401; return res.end('{"error":"unauthorized"}') }
    const out = redis.rest(req.url === '/' ? '' : req.url, JSON.parse(await body(req)))
    res.statusCode = out.status
    res.end(JSON.stringify(out.body))
  })
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => { server.unref(); ok(`http://127.0.0.1:${server.address().port}`) }))
}

/** Settings for a local run, with a fresh test database behind them. */
export async function localEnv() {
  const ec = crypto.createECDH('prime256v1')
  ec.generateKeys()
  return {
    KV_REST_API_URL: await startRedis(), KV_REST_API_TOKEN: 'local', BRIEF_IP_SALT: 'local-only-not-a-secret', BLOK_TEST_DATA: '1',
    ZERNIO_API_KEY: 'local', YOUTUBE_API_KEY: 'local', SOCIAL_SYNC_TOKEN: 'local-sync',
    ADMIN_USERNAME: LOCAL_LOGIN.username, ADMIN_PASSWORD: LOCAL_LOGIN.password,
    VAPID_PUBLIC_KEY: ec.getPublicKey('base64url'), VAPID_PRIVATE_KEY: ec.getPrivateKey('base64url'),
  }
}

// The headers and the fallback vercel.json gives the dashboard, so problems with them show up here.
const adminHeaders = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')).headers.find((h) => h.source === '/admin(.*)').headers

function middleware() {
  let app
  return async (req, res, next) => {
    const path = req.url.split('?')[0]
    if (path === '/admin') { res.statusCode = 302; res.setHeader('location', '/admin/'); return res.end() }
    if (path.startsWith('/admin/')) {
      for (const { key, value } of adminHeaders) res.setHeader(key, value)
      if (!path.includes('.')) req.url = '/admin/index.html'
      return next()
    }
    if (!path.startsWith('/api/')) return next()
    try {
      const handle = await (app ??= localEnv().then((env) => createApp({ env, fetchImpl: fakeSocial() })))
      const headers = new Headers(Object.entries(req.headers).filter(([k, v]) => typeof v === 'string' && !k.startsWith(':')))
      const hasBody = !['GET', 'HEAD'].includes(req.method)
      const out = await handle(new Request(`http://${req.headers.host}${req.url}`, { method: req.method, headers, body: hasBody ? await body(req) : undefined }), { ip: req.socket.remoteAddress })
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
