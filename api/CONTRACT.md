# Brief API contract

For the front end. Describes `POST /api/brief`, the endpoint that receives the project brief form.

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
  "message": "Brief received."
}
```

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

Local development: `npm run dev` and `npm run preview` serve `/api/brief` with the real function and an in-memory store (`scripts/brief-dev.mjs`).
