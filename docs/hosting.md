# What the host has to do

The host is not chosen yet. Everything the public site expects from it is listed here. `vercel.json` is the only host config in the repo and belongs to the backend work, so nothing below was added to it.

## Assumptions

- The site is served from the root of `https://blok.muvex.dev`. That address is in `site/config.ts` as `SITE`. The canonical links, hreflang, share images, sitemap and `robots.txt` all follow it.
- `/tr/` serves `tr/index.html`, and `/tr` answers with the same page or redirects to `/tr/`.
- `POST /api/brief` runs on the same origin.

## Error pages

| File | When | Wiring |
|---|---|---|
| `404.html` | Unknown address | Vercel, Netlify, Cloudflare Pages and GitHub Pages serve this file name for a static site. On your own server, for example nginx: `error_page 404 /404.html;`. It has to keep status 404 |
| `500.html` | The server fails | Usually needs setting up: `error_page 500 502 503 504 /500.html;` in nginx. Check whether the chosen host allows a custom 500 page |
| `offline.html` | The visitor has no connection | Nothing. `sw.js` keeps it in the browser |

Each file holds English and Turkish and picks by address, then by browser language, so one file per error is enough.

## Headers

- `/assets/*`: cache for a year, `immutable`. File names change with their content. Already in `vercel.json`.
- `/sw.js`: must not be cached for long. `Cache-Control: no-cache`.
- `/admin/*`, `/api/*`, `/trial/*`: `X-Robots-Tag: noindex, nofollow`. Already in `vercel.json`. `robots.txt` also blocks them.
- If the Content-Security-Policy stops being report-only, it has to allow the inline scripts in the page head and on the error pages, or list their hashes.

## Redirects

- `http` to `https`, and any second domain to `blok.muvex.dev`, both permanent.

## After the first deploy

1. Open an address that does not exist and check that it answers 404, not 200.
2. Add the site to Google Search Console and Bing Webmaster Tools and submit `/sitemap.xml`.
3. When the text of a page changes, give that page its new date in `DATES` in `site/config.ts`. It is the date in the sitemap and on the guides.
