# BLOK API contract

Part 1 is the public brief form. Part 2 is the private API behind the dashboard and the phone app.

| Part | State on 23 December 2026 |
|---|---|
| 1. `POST /api/brief` | Built and tested |
| 2. Everything else | Built and tested |

# Part 1. Brief form

Describes `POST /api/brief`, the endpoint that receives the project brief form.

The form in `src/ui/brief.ts` uses it. The field names below are fixed. Changing one is a breaking change for the form, so talk to the API owner first.

## Request

```
POST /api/brief
Content-Type: application/json
```

```json
{
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "company": "Analytical Engines",
  "phone": "+90 506 781 46 86",
  "projectType": "business",
  "budget": "1k-2k",
  "timeline": "1-month",
  "message": "We need a booking site with three service pages and a gallery.",
  "lang": "en",
  "social": "instagram.com/analytical",
  "code": "INSTA10",
  "website": ""
}
```

| Field | Required | Type | Rule |
|---|---|---|---|
| `name` | yes | string | 2 to 100 characters after trimming. No line breaks or control characters. |
| `email` | yes | string | Address shape `x@y.zz`, at most 254 characters. |
| `company` | no | string | At most 120 characters. |
| `phone` | no | string | 6 to 30 characters from digits, spaces, `+`, `(`, `)`, `-` and `.`. Empty is allowed. |
| `projectType` | yes | enum | One of the values below. |
| `budget` | yes | enum | One of the values below. |
| `timeline` | no | enum or `""` | One of the values below. Empty or missing means no answer. |
| `message` | yes | string | 10 to 2000 characters after trimming. Line breaks allowed. |
| `lang` | no | string | `en` or `tr`, the language to reply in. Anything else is stored as `en`. |
| `social` | no | string | At most 200 characters. A link or a name on a social network. Counts as asking for the small business offer. |
| `code` | no | string | A discount code. Case and spaces do not matter. An unknown or ended code is a `400` with `fields.code`. |
| `website` | no | string | Honeypot. Must stay empty. See below. |

Enum values:

- `projectType`: `one-page`, `business`, `interactive`, `custom`, `redesign`, `other`
- `budget`: `under-500`, `500-1k`, `1k-2k`, `2k-5k`, `5k+`, `not-sure`
- `timeline`: `asap`, `1-month`, `2-3-months`, `3plus`, `flexible`

Limits: the body is at most 8 KB.

Extra keys are ignored.

### Honeypot

Add a visually hidden text input named `website` to the form. Keep it empty. Hide it from keyboard and screen readers (`tabindex="-1"`, `autocomplete="off"`, `aria-hidden="true"`). If it is filled, the server answers `201` with `{ "ok": true, "id": null }` and stores nothing. The form should show success in that case, since the bot should not learn that it was caught.

## Responses

Every response is JSON. Success and error bodies both carry `ok`.

### 201 Created

```json
{
  "ok": true,
  "id": "brief_mjq3x8k2_a1b2c3d4e5f6",
  "createdAt": "2026-12-22T12:00:00.000Z",
  "message": "Brief received.",
  "unsend": { "token": "43 random characters", "seconds": 3600 }
}
```

`unsend.token` is sent once and only its SHA-256 is stored. It lets the sender take the brief back for `seconds` (see Unsend).

`id` is `null` for a honeypot hit (see above). Treat any `201` with `ok: true` as success.

### 400 Validation failed

```json
{
  "ok": false,
  "error": "validation_failed",
  "message": "Some fields need attention.",
  "fields": {
    "email": "Enter an email address, such as name@example.com.",
    "message": "Message must be 10 to 2000 characters."
  }
}
```

`fields` lists only the fields that failed, keyed by the request field name. Show each message beside its field. Field messages are in English. The site shows its own translated text for each field name.

The answer to a good code never says which discount applies, or that others exist.

### 400 Malformed body

`error` is `invalid_json` (body is not a JSON object) or `invalid_body` (body could not be read).

### 405 Wrong method

`error`: `method_not_allowed`. Response has `Allow: POST, OPTIONS`.

### 413 Body too large

`error`: `payload_too_large`. Body is over 8 KB.

### 415 Wrong content type

`error`: `unsupported_media_type`. Send `Content-Type: application/json`.

### 429 Rate limited

```json
{
  "ok": false,
  "error": "rate_limited",
  "message": "Too many briefs from this network. Try again in a few minutes.",
  "retry_after_seconds": 412
}
```

Also sent as the `Retry-After` header. Limit: 5 briefs per network per 10 minutes. The limit counts every request that reaches validation, including invalid ones.

### 503 Not accepting briefs

```json
{
  "ok": false,
  "error": "unavailable",
  "message": "Briefs cannot be received right now. Try again later."
}
```

The brief was not saved. Show the message and keep the user's input in the form so they can retry. Do not save the brief locally and report success. That would hide a lost brief from the user.

## Other behaviour

- `OPTIONS /api/brief` returns `204` with CORS headers, for preflight.
- Responses carry `Cache-Control: no-store`.
- The response never echoes the submitted data back. The client keeps what it sent.

## Unsend

`POST /api/brief/unsend` with `{ "id": "brief_...", "token": "..." }`. Public, because the token is the permission. `200`: `{ "ok": true }`. Asking again after it worked also gives `200`.

The brief is deleted, its discount code use is taken off, and it leaves every list and count. A brief sent again is a new one with a new `id`. Limit: 10 tries per network per 10 minutes.

| Status | `error` | When |
|---|---|---|
| 404 | `not_found` | No such brief, or the wrong token. The answer is the same for both. |
| 409 | `in_progress` | The brief has left `new`, or has a note, an order or a referral. Reading it does not count. |
| 410 | `too_late` | More than an hour has passed. |
| 429 | `rate_limited` | With `Retry-After`. |
| 503 | `unavailable` | Nothing was deleted. Try again. |

A marker with no personal details stays for 7 days. Until then `/api/briefs/:id` answers `404 not_found` with `"withdrawn": true` and a message that says the sender took it back.

## Client sketch

```js
async function sendBrief(payload) {
  const res = await fetch('/api/brief', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.ok) return { ok: true, id: data.id };
  return { ok: false, status: res.status, error: data.error, message: data.message, fields: data.fields || {} };
}
```

Local development: `npm run dev` and `npm run preview` serve every route here with the real server code, an in-memory store and made-up test data (`scripts/brief-dev.mjs`, which also holds the local-only login).

# Part 2. Private API

Base URL: the site's origin plus `/api`, so `https://blok.muvex.dev/api` once deployed. All bodies are JSON. Money is a number in US dollars, at most two decimals (`1000`, `49.5`). `price` is the agreed total, `paid` is what has arrived so far. Success is `{ "ok": true, ... }`. Errors are `{ "ok": false, "error": "code", "message": "text" }`, with `fields` on `validation_failed`. Times are ISO 8601 UTC. Ignore keys you do not know: fields may be added, never renamed.

Common errors: `401 unauthorized` (no session, expired or revoked: sign in again), `404 not_found`, `400 validation_failed`, `429 rate_limited` (with `Retry-After`), `503 not_configured` (server settings missing), `503 unavailable` (database down, retry later).

## Sign in

`POST /api/auth/login`

```json
{ "username": "...", "password": "...", "client": "app", "device": "Nothing Phone (3a) Pro" }
```

`200`: `{ "ok": true, "token": "opaque string", "expiresAt": "..." }`

Send it as `Authorization: Bearer <token>` on every other call. `client: "app"` tokens last 180 days and renew when used. The dashboard uses `client: "web"`, which sets an HttpOnly cookie and returns no token. Wrong details: `401 bad_credentials`. Ten failures from one network in 15 minutes: `429`.

- `GET /api/auth/session`: `{ ok, user, expiresAt, changes }`. `changes` is explained under Changes
- `POST /api/auth/logout`: revokes this token

Changing the admin password revokes every session. There is no default login. Missing settings give `503 not_configured`.

## Changes

`GET /api/changes`: `{ ok, changes: { briefs, offers, links, visits, social, devices, day } }`

One number per kind of data, which grows with every write to it, and today's date at the studio. Keep the last answer and ask again now and then. Fetch a page again only when a number it depends on, or `day`, is different. `devices` covers sign-ins and browsers that get notifications. Asking costs one Redis command, the same as any signed-in request. How often the dashboard and the app ask: `docs/live-updates.md`.

## Brief object

```json
{
  "id": "brief_mjq3x8k2_a1b2c3d4e5f6",
  "createdAt": "2026-12-22T12:00:00.000Z",
  "updatedAt": "2026-12-22T14:10:00.000Z",
  "readAt": null,
  "status": "new",
  "source": "web",
  "name": "...", "email": "...", "company": "", "phone": "",
  "projectType": "business", "budget": "1k-2k", "timeline": null,
  "message": "...", "lang": "en",
  "notes": [{ "id": "n_1", "at": "...", "text": "..." }],
  "history": [{ "at": "...", "from": "new", "to": "replied" }],
  "order": { "price": 1000, "paid": 500, "due": "2027-01-20" },
  "visit": { "source": "google.com", "country": "TR", "device": "mobile" },
  "social": "", "code": "INSTA10",
  "eligible": [{ "key": "early", "name": "Early client", "percent": 25 }, { "key": "code:INSTA10", "name": "Code INSTA10", "percent": 10 }],
  "offer": { "key": "early", "name": "Early client", "percent": 25 },
  "referral": { "by": "brief_...", "name": "Test Kafe", "percent": 30, "reward": "care", "referrerReward": null }
}
```

`eligible` is what the brief qualified for when it arrived. `offer` is the one discount that applies, the highest of them unless changed by hand, or `null`. `key` is `early`, `small`, `campaign:<id>`, `code:<CODE>` or `referral`. The small business offer rests on a social link that someone still has to check. `referral` is `null` or says which client brought this one. Rewards are `care` (1 free year of Care Basic), `discount`, or `null` while undecided. The new client's reward is their one discount, so it replaces `offer`.

`status`: `new`, `replied`, `demo`, `ordered`, `live`, `closed` (did not go ahead). An order is a brief with status `ordered` or `live`, not a separate object. `order` is `null` until set, and its values may be `null`. `visit` may be `null`. `source`: `web`, or for briefs added by hand `whatsapp`, `instagram`, `fiverr`, `email`, `other`. In that case `email` may be empty. Enum values for the form fields are in Part 1.

## Briefs

- `GET /api/briefs`: newest first. Query, all optional: `status` (comma separated), `unread=1`, `since` (ISO time, only briefs created after it), `q` (text search), `limit` (1 to 100, default 50), `cursor`.
  Returns `{ ok, briefs: [...], nextCursor: "..." or null, counts: { "new": 2, "replied": 1, ... }, unread: 2 }`. `counts` and `unread` cover all briefs, not only this page.
- `GET /api/briefs/:id`: `{ ok, brief, brought: [{ id, name, reward, percent }] }`. `brought` lists the clients this one referred. Does not mark it read.
- `PATCH /api/briefs/:id`: any of `{ "status": "replied", "read": true, "order": { "price": 1000 } }`. `order` keys merge. Returns `{ ok, brief }`.
  - `"offer": "small"` takes a key from `eligible` or one running now. `null` means no discount.
  - `"referral": { "by": "brief_...", "reward": "care", "referrerReward": "discount" }`, any of the three, or `null`. `by` must be an order. `discount` is refused for a site that is paid in full.
  - Moving a brief to `ordered` or `live` adds one to the early client count. Moving it back takes that one off.
- `POST /api/briefs/:id/notes`: `{ "text": "1 to 2000 characters" }`. Returns `{ ok, brief }`.
- `DELETE /api/briefs/:id/notes/:noteId`: returns `{ ok, brief }`.
- `POST /api/briefs`: add one by hand. `name`, `source` and `message` required. `social` and `code` work as in Part 1.
- `DELETE /api/briefs/:id`: permanent.

Polling for new briefs: `GET /api/briefs?since=<createdAt of the newest one seen>&limit=20`. Notify once per `id`.

## Offers

One discount per brief, the highest. Percentages are whole numbers from 1 to 60. Days are Europe/Istanbul days, and an offer runs through the end of its last day.

`GET /api/offers` is public and cached for a minute. It never holds codes or the early client offer.

```json
{
  "ok": true,
  "banner": { "name": { "en": "Christmas offer", "tr": "Yılbaşı indirimi" }, "percent": 15, "ends": "2026-12-31", "endsAt": "2026-12-31T21:00:00.000Z" },
  "smallBusiness": { "percent": 20, "followers": 10000 },
  "referral": { "percent": 30 }
}
```

Each of the three is `null` when it is off. The rest is private, and every call returns the whole of the settings:

```json
{
  "ok": true,
  "smallBusiness": { "on": true, "percent": 20, "followers": 10000 },
  "earlyClient": { "on": true, "percent": 25, "upTo": 10, "clients": 2, "left": 8 },
  "referral": { "on": true, "percent": 30 },
  "campaigns": [{ "id": "c_christmas2026", "kind": "event", "name": { "en": "...", "tr": "..." }, "percent": 15, "starts": "2026-12-24", "ends": "2026-12-31", "on": false, "state": "off" }],
  "codes": [{ "id": "k_1", "code": "INSTA10", "percent": 10, "ends": null, "on": true, "state": "on", "uses": 3 }],
  "banner": null
}
```

`state` is `off`, `waiting`, `on` or `ended`. `banner` is the id of the campaign the site shows now: the highest one running, then the one that ends first. A campaign of kind `season` has to start in June or December.

- `GET /api/offers/settings`
- `PATCH /api/offers/settings`: any part of `smallBusiness`, `earlyClient` and `referral`. Errors are keyed `earlyClient.upTo`.
- `POST /api/offers/campaigns`, `PATCH` and `DELETE /api/offers/campaigns/:id`
- `POST /api/offers/codes`, `PATCH` and `DELETE /api/offers/codes/:id`

The settings live under one key, `offers`. Until something is changed the defaults in `server/offers.js` apply, with the Christmas offer as a draft.

## Stats

`GET /api/stats?days=7|30|90|365` (default 30). Days are Europe/Istanbul days.

```json
{
  "ok": true,
  "days": 30,
  "trackingSince": "2026-12-23",
  "totals": { "visitors": 0, "views": 0, "briefs": 0, "orders": 0, "orderedValue": 0, "medianReplyMinutes": null },
  "previous": { "visitors": 0, "views": 0, "briefs": 0, "orders": 0, "orderedValue": 0, "medianReplyMinutes": null },
  "series": [{ "date": "2026-12-22", "visitors": 0, "views": 0, "briefs": 0 }],
  "sources": [{ "name": "google.com", "visitors": 0, "briefs": 0 }],
  "pages": [{ "name": "/", "views": 0 }],
  "countries": [{ "name": "TR", "visitors": 0 }],
  "devices": [{ "name": "mobile", "visitors": 0 }],
  "actions": [{ "name": "whatsapp", "visitors": 0 }],
  "briefTypes": [{ "name": "business", "briefs": 0 }],
  "briefBudgets": [{ "name": "1k-2k", "briefs": 0 }],
  "funnel": [{ "step": "visited", "visitors": 0 }, { "step": "saw_brief", "visitors": 0 }, { "step": "started_brief", "visitors": 0 }, { "step": "sent_brief", "visitors": 0 }]
}
```

`trackingSince` is `null` while no visit has been recorded. Show "no visits recorded yet" then, not a zero. `visitors` counts each person once per day. `orderedValue` is the sum of agreed prices, in US dollars, for orders that reached `ordered` in the range. `medianReplyMinutes` is the time from a web brief arriving to its status first leaving `new`, `null` when none has. `previous` is the same length of time just before the range.

## Social

Every private route answers with the whole page: `GET /api/social`.

`{ ok, posts, totals, accounts, days, checkedAt, problems, connected: { zernio, youtubeNumbers }, timeZone }`

- `posts[]`: `{ id, source: "zernio"|"plan", platform: "instagram"|"tiktok"|"youtube", status: "planned"|"scheduled"|"posted"|"failed", at, late, title, kind, audience: "devs"|"owners"|"both"|null, concept, reel, sound, note, caption, url, error, numbers, canMove, canDelete, canEdit }`. The same `id` can appear once per platform. `at` is null for a plan without a day.
- `numbers`: `{ views, likes, comments, shares, saves, reach, watch }` or null. A number the platform does not give is null.
- `days[]`: `{ date, views, followers }`, new views per day in `BLOK_TIMEZONE`.
- `problems[]`: a sentence for each platform that did not answer. Its last known figures stay.

| Route | Does |
| --- | --- |
| `POST /api/social/refresh` | Reads the platforms now instead of the stored copy (10 minutes) |
| `POST /api/social/plans`, `PATCH`/`DELETE /api/social/plans/:id` | Plans. They are reminders and never post |
| `PATCH /api/social/posts/:id` `{ at }` | Moves a scheduled Instagram or TikTok post at Zernio |
| `DELETE /api/social/posts/:id` | Cancels it at Zernio |
| `PUT /api/social/sync` | For scripts, with `Authorization: Bearer SOCIAL_SYNC_TOKEN`: `{ plans: [], remove: [] }` |
| `GET /api/social/tick` | Public, answers 204. Called once a day so a day nobody opens the page is still counted |

## Notifications

The phone app polls (see Briefs) and needs nothing here. Browser notifications for the dashboard use Web Push, which needs a VAPID key pair on the server but no account.

- `GET /api/push/key`: `{ ok, publicKey }`, or `503 push_not_configured`
- `POST /api/push/devices`: `{ "name": "Laptop", "subscription": { "endpoint": "https://...", "keys": { "p256dh": "...", "auth": "..." } } }`. Registering the same endpoint again updates it. Returns `{ ok, id }`
- `GET /api/push/devices`: `{ ok, devices: [{ id, name, createdAt }] }`
- `DELETE /api/push/devices/:id`
- `POST /api/push/test`: `{ ok, sent, failed }`

When a brief is unsent, the payload is `{ "type": "brief.withdrawn", "id", "title", "body" }` with the same `id`, so it replaces the first notification.

When a brief is saved, the server sends one encrypted message per device before it answers the form, with a 4 second limit. A failed message never fails the brief. Devices the push service reports as gone are removed. Payload: `{ "type": "brief.created", "id": "brief_...", "title": "...", "body": "..." }`. Title and body hold the name, project type and budget, never the email, phone or message.

`BRIEF_NOTIFY_WEBHOOK_URL`, when set, also receives every brief as `{ "event": "brief.created", "brief": { ... } }`, and `{ "event": "brief.withdrawn", "brief": { "id": "brief_..." } }` when one is unsent.

## Sign-ins and setup

- `GET /api/auth/sessions`: `{ ok, sessions: [{ id, client, device, createdAt, lastSeenAt, current }] }`
- `DELETE /api/auth/sessions/:id`: signs that device out
- `GET /api/setup`: `{ ok, checks: [{ name, ok, detail }] }`

`GET /api/stats` also takes `Authorization: Bearer <STATS_KEY>` (an environment value of 32 characters or more). That key reads these totals and opens nothing else.

## Visits (public)

Scroll depth, brief stops, 3D loading and tracked links (`/api/links`): `docs/analytics-api.md`.

`POST /api/visit`, sent by `/visits.js` on the public site. Same-origin only. `{ "type": "view", "path": "/", "referrer": "", "utm": "" }` or `{ "type": "event", "name": "saw_brief" }`. Always answers `204`.
