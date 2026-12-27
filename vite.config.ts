import type { IncomingMessage, ServerResponse } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { defineConfig, type Plugin } from 'vite'
import { briefDev } from './scripts/brief-dev.mjs'
import { FILES } from './site/files'
import { PAGE_FILES as REST } from './site/pages'
import { CONTENT, MAIN_FILES, renderBody, renderHead } from './site/render'

const PAGE_FILES: Record<string, string> = { ...MAIN_FILES, ...REST }

/** robots.txt, sitemap.xml, llms.txt, the error pages and the service worker. `npm run preview` answers unknown addresses with the 404 page, as the host should. */
function files(): Plugin {
  const serve = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const name = (req.url ?? '').split('?')[0].slice(1).replace(/\/$/, '/index.html')
    if (!(name in FILES)) return next()
    res.setHeader('content-type', name.endsWith('.html') ? 'text/html; charset=utf-8' : name.endsWith('.xml') ? 'application/xml' : name.endsWith('.js') ? 'text/javascript' : 'text/plain; charset=utf-8')
    res.end(FILES[name])
  }
  const lost = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    const path = decodeURIComponent((req.url ?? '/').split('?')[0])
    if (['', '.html', '/index.html'].some((end) => { const f = join(import.meta.dirname, 'dist', path + end); return existsSync(f) && statSync(f).isFile() })) return next()
    res.statusCode = 404; res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(readFileSync(join(import.meta.dirname, 'dist/404.html')))
  }
  return {
    name: 'blok-files',
    generateBundle() { for (const [fileName, source] of Object.entries(FILES)) this.emitFile({ type: 'asset', fileName, source }) },
    configureServer(s) { s.middlewares.use(serve) },
    configurePreviewServer(s) { return () => { s.middlewares.use(lost) } },
  }
}

/** The pages beside the two home pages have no file of their own. Vite treats them as if they had, so they share styles and code with the home page. */
const root = import.meta.dirname
const made = Object.fromEntries(Object.keys(PAGE_FILES).map((name) => [resolve(root, name), name]))
function morePages(): Plugin {
  return {
    name: 'blok-more-pages', enforce: 'pre',
    resolveId: (id) => (id in made ? id : undefined),
    load: (id) => (id in made ? PAGE_FILES[made[id]] : undefined),
    configureServer(s) {
      s.middlewares.use((req, res, next) => {
        const url = (req.url ?? '').split('?')[0], page = req.headers.accept?.includes('text/html') && !/^\/(admin|api|trial|scripts|tr)\/?$|\.\w+$|^\/(admin|api|trial|scripts)\//.test(url)
        const html = PAGE_FILES[url.slice(1) + (url.endsWith('/') ? 'index.html' : '')] ?? (page && url !== '/' ? PAGE_FILES['404.html'] : undefined)
        if (!html) return next()
        if (html === PAGE_FILES['404.html']) res.statusCode = 404
        s.transformIndexHtml(url, html).then((out) => { res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(out) }, next)
      })
    },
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

/** Tells the page which files the opening scene needs, with their size, so that loading can be shown as it happens. */
function firstLoad(): Plugin {
  return {
    name: 'blok-first-load',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!html.includes('id="loader"')) return html
        const list: Record<string, [number, number]> = {}, out = Object.values(ctx.bundle ?? {})
        const add = (url: string, size: number, sent: number) => { list['/' + url] = [size, Math.round(sent)] }
        for (const f of out) if (f.type === 'chunk' && /^(stage|lenis|terrain)$/.test(f.name)) { const b = Buffer.from(f.code); add(f.fileName, b.length, gzipSync(b).length) }
        return html.replace('</body>', `<script type="application/json" id="load">${JSON.stringify(ctx.bundle ? list : {})}</script></body>`)
      },
    },
  }
}

export default defineConfig({
  appType: 'mpa',
  plugins: [morePages(), pages(), files(), firstLoad(), briefDev()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { en: resolve(root, 'index.html'), tr: resolve(root, 'tr/index.html'), ...Object.fromEntries(Object.entries(made).map(([file, name]) => [name.replace(/\/index\.html$/, '').replaceAll('/', '-'), file])) } },
  },
})
