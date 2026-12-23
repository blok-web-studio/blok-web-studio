/*
 * The Redis commands the server uses, in memory, behind the same REST shape as Upstash.
 * For tests and local work only.
 */
import { SWAP_SCRIPT, WITHDRAW_SCRIPT } from '../server/store.js'

export function memoryRedis({ now = () => Date.now() } = {}) {
  const db = new Map(), ends = new Map()
  const live = (k) => { if (ends.has(k) && ends.get(k) <= now()) { db.delete(k); ends.delete(k) } return db.get(k) }
  const make = (k, fresh) => { if (live(k) === undefined) db.set(k, fresh); return db.get(k) }
  const flags = (rest) => { const f = rest.map((x) => String(x).toUpperCase()); return { nx: f.includes('NX'), xx: f.includes('XX'), ex: f.includes('EX') ? Number(rest[f.indexOf('EX') + 1]) : 0 } }
  const range = (k) => [...(live(k) ?? new Map())].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1)).map(([m]) => m)

  const commands = {
    GET: (k) => live(k) ?? null,
    MGET: (...ks) => ks.map((k) => live(k) ?? null),
    SET(k, v, ...rest) {
      const { nx, xx, ex } = flags(rest), had = live(k) !== undefined
      if ((nx && had) || (xx && !had)) return null
      db.set(k, String(v)); ends.delete(k)
      if (ex) ends.set(k, now() + ex * 1000)
      return 'OK'
    },
    DEL: (...ks) => ks.filter((k) => { const had = live(k) !== undefined; db.delete(k); ends.delete(k); return had }).length,
    INCR: (k) => { const n = Number(live(k) ?? 0) + 1; db.set(k, String(n)); return n },
    EXPIRE: (k, s) => { if (live(k) === undefined) return 0; ends.set(k, now() + s * 1000); return 1 },
    ZADD: (k, score, m) => { const z = make(k, new Map()), added = !z.has(m); z.set(m, Number(score)); return Number(added) },
    ZREM: (k, m) => Number(live(k)?.delete(m) ?? false),
    ZREVRANGE: (k, from, to) => range(k).slice(from, to === -1 ? undefined : to + 1),
    SADD: (k, m) => { const s = make(k, new Set()), added = !s.has(m); s.add(m); return Number(added) },
    SREM: (k, ...ms) => ms.filter((m) => live(k)?.delete(m)).length,
    SMEMBERS: (k) => [...(live(k) ?? [])],
    HSET: (k, f, v) => { const h = make(k, new Map()), added = !h.has(f); h.set(f, String(v)); return Number(added) },
    HSETNX: (k, f, v) => { const h = make(k, new Map()); if (h.has(f)) return 0; h.set(f, String(v)); return 1 },
    HGET: (k, f) => live(k)?.get(f) ?? null,
    HMGET: (k, ...fs) => fs.map((f) => live(k)?.get(f) ?? null),
    HDEL: (k, f) => Number(live(k)?.delete(f) ?? false),
    HGETALL: (k) => [...(live(k) ?? [])].flat(),
    HINCRBY: (k, f, n) => { const h = make(k, new Map()), v = Number(h.get(f) ?? 0) + Number(n); h.set(f, String(v)); return v },
    EVAL(script, _n, ...rest) {
      if (script === WITHDRAW_SCRIPT) {
        const [key, index, marker, rev, was, id, hash, seconds] = rest
        if (live(key) !== was) return 0
        commands.DEL(key); commands.ZREM(index, id); commands.SET(marker, hash, 'EX', seconds); commands.INCR(rev)
        return 1
      }
      const [k, rev, before, after] = rest
      if (script !== SWAP_SCRIPT) throw new Error('unknown script')
      if (live(k) !== before) return 0
      db.set(k, after); commands.INCR(rev)
      return 1
    },
  }
  const run = ([cmd, ...args]) => {
    if (!commands[cmd]) throw new Error(`unknown command ${cmd}`)
    return commands[cmd](...args)
  }
  const attempt = (c) => { try { return { result: run(c) } } catch (e) { return { error: e.message } } }

  /** Answers a REST call: one command, /pipeline or /multi-exec. */
  function rest(path, body) {
    if (path === '/pipeline' || path === '/multi-exec') return { status: 200, body: body.map(attempt) }
    const out = attempt(body)
    return { status: out.error ? 400 : 200, body: out }
  }
  return { db, run, rest }
}
