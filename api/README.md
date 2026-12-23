# API

Shapes: [CONTRACT.md](CONTRACT.md). Settings: [.env.example](../.env.example).

The site is set up for Cloudflare, where `cloudflare/worker.js` answers every `/api` path. `index.js` does the same on Vercel, through `vercel.json`, and `netlify/functions/api.mjs` on Netlify. All three pass the request to `server/app.js`, which holds every route.

| File in `server/` | Holds |
|---|---|
| `app.js` | Routes and error handling |
| `config.js` | Reads the settings and lists what is missing |
| `auth.js` | Sign-in and sessions |
| `brief-form.js` | The public brief form |
| `briefs.js` | Briefs, notes and orders |
| `visits.js`, `stats.js` | Visit counts and the numbers built from them |
| `push.js` | Browser notifications |
| `store.js` | Client for the Upstash Redis REST API |

## What is stored

| Key | Holds | Kept |
|---|---|---|
| `brief:<id>`, `briefs:index` | Each brief as JSON, and their order | Until deleted |
| `session:<hash>`, `sessions` | Signed-in devices. Only a hash of each token | 14 days (browser) or 180 days (app) after last use |
| `day:<date>` | Visit totals for a day | Kept |
| `seen:<date>`, `salt:<date>` | Scrambled visitor codes and that day's key | 48 hours |
| `push:devices` | Browsers that get notifications | Until removed |
| `brief:rl:*`, `login:fail:*` | Rate limit counters | Under 30 minutes |

Changing `BRIEF_IP_SALT` or the admin login signs every device out.

## Local work

`npm run dev` or `npm run preview` runs the real server code on an in-memory store with made-up data. Open `/admin/`. The local login is at the top of `scripts/brief-dev.mjs` and works nowhere else. `npm test` runs every test.
