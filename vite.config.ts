import type { IncomingMessage, ServerResponse } from 'node:http'
import { existsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { briefDev } from './scripts/brief-dev.mjs'
import { FILES } from './site/files'
import { CONTENT, renderBody, renderHead } from './site/render'

/** robots.txt, sitemap.xml, llms.txt, the error pages and the service worker. `npm run preview` answers unknown addresses with the 404 page, as the host should. */
function files(): Plugin {
  const serve = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const name = (req.url ?? '').split('?')[0].slice(1)
    if (!(name in FILES)) return next()
    res.setHeader('content-type', name.endsWith('.html') ? 'text/html; charset=utf-8' : name.endsWith('.xml') ? 'application/xml' : name.endsWith('.js') ? 'text/javascript' : 'text/plain; charset=utf-8')
    res.end(FILES[name])
  }
  const lost = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0])
    if (['', '.html', '/index.html'].some((end) => { const f = join(import.meta.dirname, 'dist', path + end); return existsSync(f) && statSync(f).isFile() })) return next()
    res.statusCode = 404; res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(FILES['404.html'])
  }
  return {
    name: 'blok-files',
    generateBundle() { for (const [fileName, source] of Object.entries(FILES)) this.emitFile({ type: 'asset', fileName, source }) },
    configureServer(s) { s.middlewares.use(serve) },
    configurePreviewServer(s) { return () => { s.middlewares.use(lost) } },
  }
}

function pages(): Plugin {
  return {
    name: 'blok-pages',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const c = CONTENT[/[\\/]tr[\\/]index\.html$/.test(ctx.filename) ? 'tr' : 'en']
        return html.replace('<!--head-->', () => renderHead(c)).replace('<!--body-->', () => renderBody(c))
      },
    },
  }
}

export default defineConfig({
  appType: 'mpa',
  plugins: [pages(), files(), briefDev()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { en: resolve(import.meta.dirname, 'index.html'), tr: resolve(import.meta.dirname, 'tr/index.html') } },
  },
})
