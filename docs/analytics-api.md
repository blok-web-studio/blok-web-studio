# Analytics API

Additions to Part 2 of `api/CONTRACT.md`. Everything there keeps working: `GET /api/stats` only gains fields. The private routes need a session, as before.

## GET /api/stats

`GET /api/stats?days=7|30|90|365` returns what it did, plus:

```json
{
  "detailSince": "2026-12-24",
  "sections": [
    { "name": "hero", "visitors": 120 },
    { "name": "craft", "visitors": 88 },
    { "name": "services", "visitors": 71 },
    { "name": "work", "visitors": 60 },
    { "name": "process", "visitors": 44 },
    { "name": "build", "visitors": 41 },
    { "name": "care", "visitors": 30 },
    { "name": "faq", "visitors": 28 },
    { "name": "brief", "visitors": 35 }
  ],
  "briefStops": [
    { "name": "projectType", "visitors": 3 },
    { "name": "budget", "visitors": 5 },
    { "name": "message", "visitors": 9 },
    { "name": "who", "visitors": 4 }
  ],
  "scene": {
    "outcomes": [
      { "name": "shown", "visitors": 101 },
      { "name": "left_early", "visitors": 9 },
      { "name": "load_error", "visitors": 2 },
      { "name": "no_webgl", "visitors": 3 },
      { "name": "reduced_motion", "visitors": 5 }
    ],
    "loadTimes": [
      { "name": "0-2", "visitors": 31 },
      { "name": "2-4", "visitors": 40 },
      { "name": "4-7", "visitors": 18 },
      { "name": "7-12", "visitors": 6 },
      { "name": "12+", "visitors": 2 }
    ],
    "halfWithin": 4
  },
  "links": [
    { "id": "l_mj3k2x9ab1c", "name": "Instagram bio", "tag": "instagram-bio", "page": "en", "url": "https://blok.muvex.dev/?from=instagram-bio", "createdAt": "2026-12-24T09:00:00.000Z", "visitors": 34, "briefs": 2 }
  ],
  "sources": [{ "name": "instagram-bio", "visitors": 34, "briefs": 2, "link": "Instagram bio" }]
}
```

| Field | Meaning |
|---|---|
| `detailSince` | First day in the range that has any of the numbers below, or `null`. `sections`, `briefStops` and `scene` do not cover earlier days, so compare them with each other and not with `totals.visitors`. |
| `sections` | Always all nine, in page order. A visitor counts for a section that was in the middle of the screen for a second. `hero` is everyone who had the page open in front of them, so it is the 100% for the others. A later section can be higher than an earlier one, because a menu link skips what is in between. |
| `briefStops` | Always all four, in form order. Visitors who began the brief and did not send it, by the last question they got to. Someone who sends it later the same day is taken off again. |
| `scene.outcomes` | Always all five, one per visitor. `left_early`: left before the scene appeared. `load_error`: a file or the scene itself failed. `no_webgl`: the browser cannot draw it. `reduced_motion`: the visitor's device asks for less motion, so the scene is not loaded. That one is not a failure. |
| `scene.loadTimes` | Always all five. Seconds from opening the page until the scene appeared. Pages that were in a background tab while loading have no time, so the sum can be lower than `shown`. |
| `scene.halfWithin` | Half of the timed visitors saw the scene within this many seconds: 2, 4, 7 or 12. `null` when it is over 12 or nothing was timed. |
| `links` | Every tracked link, most visitors first, with its numbers for the range. Zeros are included. |
| `sources[].link` | The name of the tracked link behind this source, or `null`. Show it in place of `name`. |

Every visitor counts once a day. `visitors` and `briefs` for a link follow the first source a person had that day. A brief sent on a later day than the visit has the source of that later day, because nothing links the two days.

## Tracked links

| Route | Body | Answer |
|---|---|---|
| `GET /api/links` | | `{ ok, links }` |
| `POST /api/links` | `{ "name": "Instagram bio", "page": "en", "tag": "instagram-bio" }` | `201 { ok, links, link }` |
| `PATCH /api/links/:id` | `{ "name": "..." }` | `{ ok, links, link }` |
| `DELETE /api/links/:id` | | `{ ok, links }` |

A link here is `{ id, name, tag, page, url, createdAt }`, newest first, without numbers. Copy `url` as it is.

- `name`: 1 to 40 characters.
- `page`: `en` or `tr`, the home page the link opens. Default `en`.
- `tag`: optional. Without it the server makes one from the name. 2 to 30 of `a-z`, `0-9` and `-`, with a letter or digit at both ends, unique, not `direct`. It cannot be changed later, because links already shared contain it.
- At most 100 links.

Errors are the usual shape: `400 validation_failed` with `fields.name`, `fields.page`, `fields.tag` or `fields.list`, `404 not_found` for an unknown id, and `409 conflict` when two changes collide.

Deleting a link does not break it. It still opens the site, and its visits stay in `sources` under the tag.

## POST /api/visit (public, sent by /visits.js)

The new message, sent when the page is hidden or closed, and again only if something changed:

```json
{ "type": "leave", "seen": ["craft", "services"], "step": "budget", "scene": "shown", "ms": 3120 }
```

Every field is optional and unknown values are dropped. `view` messages take the tag from `?from=` or `?utm_source=`. The answer is always `204`.

## Cost in Redis commands

`tests/analytics.test.js` checks these. They count every command in a pipeline as one. One command in each write tells an open dashboard that visits changed (`docs/live-updates.md`).

| Visitor | Before | Now |
|---|---|---|
| Opens the page, sees two sections, leaves | 10 | 17 |
| Sees every section and leaves the brief at its last question | 18 | 32 |
| Hides the page again with nothing new | 0 | 0, nothing is sent |

Each server instance adds up to 3 a day, for the day's key and the first day of counting. The free Upstash plan has 500,000 commands a month: about 15,000 visitors who all do everything, or 29,000 short visits, before counting the dashboard and the app. Opening `GET /api/stats` costs 1 more than before, for the links.
