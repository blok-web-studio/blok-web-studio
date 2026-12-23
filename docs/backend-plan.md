# Backend and dashboard: state and deploy steps

Built on 23 December 2026. Shapes are in `api/CONTRACT.md`, files and stored keys in `api/README.md`. Nothing is deployed.

## Before a deploy
1. The host is Cloudflare Workers, chosen on 23 December 2026. Follow `docs/cloudflare-setup.md`, which covers the settings below too.
2. Create an Upstash Redis database and set `KV_REST_API_URL` and `KV_REST_API_TOKEN`. The free tier is 500,000 commands a month. One visit uses about 12.
3. Run `npm run keys` and set `BRIEF_IP_SALT`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` on the host. Sign-in stays off until the first three are valid.
4. Add `<script defer src="/visits.js"></script>` to the public pages. `public/privacy.html` already describes the counting.

## Check on the first preview deploy
- `/api/brief` answers 405 to a GET, and `/admin/` signs in. The Worker was tested in Cloudflare's runtime on this computer, not on Cloudflare. The Vercel and Netlify entries were tested in Node only.
- Turn on notifications in Settings and send a test. Encryption matches the RFC 8291 example, but no real push service has been contacted.

## Removed
`/api/auth`, `/api/contact`, `/api/leads` and `/api/portfolio`, with the `admin`/`admin` fallback and `@vercel/kv`. On the live site `auth` and `leads` returned 500 and `contact` hung. If the database holds an old `blok-leads` key, nothing reads or deletes it.
