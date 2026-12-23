/* Runs the built site in Cloudflare's own runtime on this computer, with made-up test data. No account needed.
   Run with: npm run cloudflare. Address: http://127.0.0.1:8787, or set PORT. */
import { spawn } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { localEnv } from './brief-dev.mjs'

const dir = mkdtempSync(join(tmpdir(), 'blok-cloudflare-'))
const file = join(dir, 'env')
writeFileSync(file, Object.entries(await localEnv()).map(([k, v]) => `${k}=${v}`).join('\n'))
const run = spawn('npx', ['wrangler', 'dev', '--ip', '127.0.0.1', '--port', process.env.PORT || '8787', '--env-file', file], {
  stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
})
const stop = () => run.kill('SIGINT')
process.on('SIGINT', stop).on('SIGTERM', stop)
run.on('exit', (code) => { rmSync(dir, { recursive: true, force: true }); process.exit(code ?? 0) })
