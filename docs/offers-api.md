# Offers API

For anyone building against offers, such as the phone app. `api/CONTRACT.md` covers the rest of the API, including sign-in and the common errors.

Base URL: the site's origin plus `/api`. Every route here except `GET /offers` needs `Authorization: Bearer <token>` or the dashboard's cookie. Success is `{ "ok": true, ... }`.

## Rules

- One discount per brief, the highest. Nothing stacks.
- `percent` is a whole number from 1 to 60. Send numbers as numbers, not text.
- Days are `YYYY-MM-DD` in Europe/Istanbul. An offer runs through the end of its last day.
- The early client offer and the codes are private. Never show them on the public site.

## Routes

| Route | Body | Answer |
|---|---|---|
| `GET /offers` | | Public offers, see below |
| `GET /offers/settings` | | Settings |
| `PATCH /offers/settings` | Any part of `smallBusiness`, `earlyClient`, `referral` | Settings |
| `POST /offers/campaigns` | Campaign | Settings |
| `PATCH /offers/campaigns/:id` | Any campaign fields | Settings |
| `DELETE /offers/campaigns/:id` | | Settings |
| `POST /offers/codes` | Code | Settings |
| `PATCH /offers/codes/:id` | Any code fields | Settings |
| `DELETE /offers/codes/:id` | | Settings |

Every private route answers `200` with the whole of the settings, so a screen can redraw from any answer. A new campaign or code comes first in its list.

## Settings

```json
{
  "ok": true,
  "smallBusiness": { "on": true, "percent": 20, "followers": 10000 },
  "earlyClient": { "on": true, "percent": 25, "upTo": 10, "clients": 2, "left": 8 },
  "referral": { "on": true, "percent": 30 },
  "campaigns": [
    { "id": "c_christmas2026", "kind": "event", "name": { "en": "Christmas offer", "tr": "Yılbaşı indirimi" }, "percent": 15, "starts": "2026-12-24", "ends": "2026-12-31", "on": false, "state": "off" }
  ],
  "codes": [
    { "id": "k_1", "code": "INSTA10", "percent": 10, "ends": null, "on": true, "state": "on", "uses": 3 }
  ],
  "banner": null
}
```

Worked out by the server, and ignored when sent: `left`, `state`, `uses`, `banner`.

- `state`: `off` (switched off), `waiting` (before its first day), `on` (running), `ended`.
- `banner`: the id of the campaign the site shows now, or `null`. It is the highest running one, then the one that ends first.
- `earlyClient.clients` goes up by one when a brief moves to `ordered` or `live`, and down again if it moves back. It can also be set by hand.

### Changing the standing offers

Send only what changed:

```json
{ "earlyClient": { "clients": 3 } }
```

| Field | Allowed |
|---|---|
| `smallBusiness.followers` | 1 to 10,000,000 |
| `earlyClient.upTo`, `earlyClient.clients` | 0 to 10,000 |
| `on` | `true` or `false` |

### Campaign

```json
{ "kind": "season", "name": { "en": "Summer offer", "tr": "Yaz indirimi" }, "percent": 15, "starts": "2027-06-01", "ends": "2027-06-14", "on": false }
```

All fields are required except `on`, which starts as `false`. Names hold up to 30 characters. `kind` is `event` or `season`, and a season has to start in June or December. In a `PATCH`, `name` replaces both languages, so send both.

### Code

```json
{ "code": "INSTA10", "percent": 10, "ends": null, "on": true }
```

3 to 24 letters, digits or hyphens. Case and spaces do not matter, and it comes back in capitals. `ends` may be `null`. `on` starts as `false`, so send `true` for a code that should work at once.

## Errors

`400 validation_failed` has one message per field in `fields`, ready to show beside it:

```json
{ "ok": false, "error": "validation_failed", "message": "Some fields need attention.", "fields": { "earlyClient.percent": "Enter a whole number from 1 to 60." } }
```

| Route | Keys in `fields` |
|---|---|
| Settings | `part.field`, such as `earlyClient.upTo` |
| Campaigns | `nameEn`, `nameTr`, `kind`, `percent`, `starts`, `ends`, `on` |
| Codes | `code`, `percent`, `ends`, `on` |
| Either list when it holds 100 | `list` |

`404 not_found`: the campaign or code was deleted. `409 conflict`: someone else is changing the offers, so try again.

## Offers on a brief

Every brief carries these:

```json
{
  "social": "@test.candles",
  "code": "INSTA10",
  "eligible": [{ "key": "early", "name": "Early client", "percent": 25 }],
  "offer": { "key": "early", "name": "Early client", "percent": 25 },
  "referral": { "by": "brief_...", "name": "Test Kafe", "percent": 30, "reward": null, "referrerReward": null }
}
```

- `eligible`: what it qualified for when it arrived.
- `offer`: the one that applies, or `null`. `key` is `early`, `small`, `campaign:<id>`, `code:<CODE>` or `referral`. `percent` is 0 when the referral reward is the free year of Care Basic.
- `referral`: who brought this client, or `null`. `reward` is for this client and `referrerReward` for the one who brought them. Each is `care`, `discount` or `null` while undecided.

`GET /briefs/:id` also answers with `brought`, the clients this one referred (empty unless it is `ordered` or `live`): `[{ "id", "name", "reward", "percent" }]`. There, `reward` is what this client gets for it.

Change them with `PATCH /briefs/:id`, which answers `{ ok, brief }`:

| Body | Effect |
|---|---|
| `{ "offer": "small" }` | Applies a key from `eligible`, or one running now. Clears `referral.reward`. |
| `{ "offer": null }` | No discount |
| `{ "referral": { "by": "brief_..." } }` | Records who brought them. `by` has to be `ordered` or `live`. |
| `{ "referral": { "reward": "care" } }` | This client's reward. It becomes `offer`, since only one applies. |
| `{ "referral": { "referrerReward": "discount" } }` | The other client's reward |
| `{ "referral": null }` | Takes the referral off |

Naming a different `by` clears both rewards. Taking the referral or this client's reward away puts back the best offer in `eligible`.

`discount` is refused for a site that is paid in full. Errors are keyed `offer`, `referral`, `by`, `reward` or `referrerReward`.

`POST /briefs` takes `social` and `code`. A wrong or ended code is a `400` with `fields.code`.

Choices to list for a brief: the early client offer if `on` and `left` is above 0, small business if `on`, campaigns and codes whose `state` is `on`, everything in `eligible`, and the current `offer`, without repeating a `key`.

## Public offers

`GET /offers`, cached for 60 seconds. Each of the three is `null` when it is off.

```json
{
  "ok": true,
  "banner": { "name": { "en": "Christmas offer", "tr": "Yılbaşı indirimi" }, "percent": 15, "ends": "2026-12-31", "endsAt": "2026-12-31T21:00:00.000Z" },
  "smallBusiness": { "percent": 20, "followers": 10000 },
  "referral": { "percent": 30 }
}
```
