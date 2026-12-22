# API

Vercel functions for BLOK. Each file in this folder is one route. Files starting with `_` are shared code and are not routes.

| Route | File | Purpose |
|---|---|---|
| `POST /api/brief` | `brief.js` | Public project brief form. Stores the brief and rate limits by IP. Shapes: [CONTRACT.md](CONTRACT.md) |
| `/api/portfolio` | `portfolio.js` | Portfolio items. Admin only. |
| `/api/leads` | `leads.js` | Lead list. Admin only. |
| `/api/auth` | `auth.js` | Admin login. |
| `/api/contact` | `contact.js` | Older contact form endpoint. Still live. The brief form should move to `/api/brief`. |

Files:

- `_brief-core.js`: validation, honeypot, rate limit, storage and notification logic. No platform imports, so it runs under plain node.
- `_brief-store.js`: a small client for the Upstash Redis REST API.
- `brief.js`: wires the core to the environment.

## Brief storage

Each brief is written to its own key, so two submissions at once cannot overwrite each other.

- `brief:<id>`: JSON record with `id`, `createdAt` (ISO 8601), `status` (`new`), `source` (`web`), the submitted fields, and `ipHash`.
- `briefs:index`: sorted set. Member is the brief id, score is the submission time in ms. Use it to list briefs, newest first with `ZREVRANGE`.
- `brief:rl:<ipHash>:<window>`: rate limit counter. Expires after two windows.

The IP address itself is never stored. `ipHash` is `HMAC-SHA256(BRIEF_IP_SALT, ip)` in hex. Without the salt, the hash cannot be matched back to an address. Changing the salt resets the rate limit and breaks the link between old and new hashes.

To read briefs before an admin view exists, use the Upstash console or a Redis client:

```bash
ZREVRANGE briefs:index 0 19
GET brief:brief_<id>
```

## Environment variables

Set these in the Vercel project (Settings, Environment Variables). Locally, put them in `.env.local`, which is git-ignored.

| Variable | Required | Purpose |
|---|---|---|
| `KV_REST_API_URL` | yes | Upstash Redis REST URL. Same name as the existing KV variables. |
| `KV_REST_API_TOKEN` | yes | Upstash Redis REST token. Treat as a secret. |
| `BRIEF_IP_SALT` | yes | Secret used to hash client IPs. Generate a random value, for example `openssl rand -hex 32`. Without it, `/api/brief` returns 503 and stores nothing. |
| `BRIEF_NOTIFY_WEBHOOK_URL` | no | Off when unset. When set to an `https://` URL, each new brief is POSTed to it as JSON: `{ "event": "brief.created", "brief": { ... } }`. The brief contains no IP hash. |

No email provider is set up. Notifications are off by default. To get email, point `BRIEF_NOTIFY_WEBHOOK_URL` at a small relay that calls the provider you choose. The relay can be a Vercel function of its own. A notifier failure or timeout does not fail the submission. The brief is already saved.

Existing variables used by the other routes: `TOKEN_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `KV_REST_API_URL`, `KV_REST_API_TOKEN`.

## Limits

| Check | Value |
|---|---|
| Body size | 8 KB |
| Rate limit | 5 requests per IP per 10 minutes |
| Message | 10 to 2000 characters |
| Name | 2 to 100 characters |

The client IP is the first entry of `x-forwarded-for`, which Vercel sets. The `unknown` fallback shares one bucket for every request that has no IP header.

## Tests

```bash
npm test
```

Runs `tests/brief.test.js` with `node --test`. Uses an in-memory store and needs no network access or dependencies.

## Note on `@vercel/kv`

`_shared.js` (used by the portfolio, leads and auth routes) imports `@vercel/kv`. The package is deprecated, and Vercel's KV product is no longer offered. It still works with a Redis instance whose REST variables are set, but it will need replacing. `brief.js` does not use it. Its REST client is `_brief-store.js`, which can serve the other routes too.
