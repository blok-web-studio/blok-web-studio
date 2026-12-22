# Backend and dashboard: plan and state

State on 22 December 2026: contract written (`api/CONTRACT.md`). No code changed yet. `POST /api/brief` is the only working route.

## Found
- Live site: `/api/auth` and `/api/leads` return 500, `/api/contact` hangs until it times out. They use a default export with a web `Request`, which Vercel calls with Node `(req, res)`. `/api/portfolio` has the same shape and was not probed. `/api/brief` is 404 live because it is not deployed.
- `api/_shared.js` still falls back to `admin`/`admin` and a known token secret. Remove this before any deploy.
- Vercel Hobby is "personal or non-commercial use" only (vercel.com/legal/terms, section 4). Netlify says its Free plan can deploy commercial projects (netlify.com/blog/introducing-netlify-free-plan). The binding Netlify agreement was not readable, so check it.
- Upstash free tier: 500K commands a month, 250 MB.

## Build
1. `server/`: one router with web `Request`/`Response`. Thin adapters: `api/index.js` with a rewrite of `/api/*` for Vercel, `netlify/functions/api.mjs` and `netlify.toml` for Netlify. The adapter supplies client IP and country.
2. Delete `auth`, `contact`, `leads`, `portfolio`, `_shared` and the `@vercel/kv` dependency. Site work is in code now, so the portfolio editor has no use. An old `blok-leads` key, if one exists, stays untouched.
3. Sessions: random tokens, stored hashed in Redis, revocable, tied to the current password. No `TOKEN_SECRET`. Refuse to start sign-in on missing, placeholder or short settings.
4. Briefs: compare-and-set on update so the app and dashboard cannot overwrite each other.
5. Visits: one hash per day in Redis. Visitor id is an HMAC of IP and browser with a random salt that expires after 48 hours. No cookies, honours Do Not Track and Global Privacy Control, skips bots and signed-in owners. `public/visits.js` is one script tag, to be added by the site session. `public/privacy.html` says there are no analytics: change it in the same release.
6. Dashboard in `public/admin`: Overview, Briefs, Orders, Visits, Settings. Solid site colours, Lot wordmark, Gabarito, self-hosted Phosphor icons, no eyebrow text. Chart colours that passed the check on `#fffcf6`: `#c8202f`, `#1279a0`, `#5f7f1f`.
7. `scripts/brief-dev.mjs`: keep the `briefDev` export (vite.config.ts uses it), add the new Redis commands, marked test data and a local login.
8. Tests per module, then one headless browser at 1280 and 390 px.

## Environment
Now: `KV_REST_API_URL`, `KV_REST_API_TOKEN`, `BRIEF_IP_SALT`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`. Optional: `BRIEF_NOTIFY_WEBHOOK_URL`, and FCM service account settings later.
