import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import { briefDev } from './scripts/brief-dev.mjs'
import { CONTENT, renderBody, renderHead } from './site/render'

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
  plugins: [pages(), briefDev()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900,
    rollupOptions: { input: { en: resolve(import.meta.dirname, 'index.html'), tr: resolve(import.meta.dirname, 'tr/index.html') } },
  },
})
