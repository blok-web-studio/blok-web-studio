# How the dashboard and the app keep themselves current

An open page asks `GET /api/changes` whether anything it shows has changed, and fetches again only then. The question is one Redis command: the numbers are read together with the session. The app reads the same numbers from `GET /api/auth/session`, at the same cost.

## Pace

| | Asks every |
|---|---|
| Dashboard, touched in the last 5 minutes | 15 seconds |
| Dashboard, left open and visible | 30 seconds |
| App on screen | 20 seconds, 60 seconds after 5 minutes without a touch |
| Hidden tab, or the app in the background | Not at all. Both ask right away when they come back |
| Server does not answer | Twice as long each time, up to 5 minutes |

New visits alone refresh the statistics at most every 2 minutes. The app's alerts for new briefs are separate and still check about every 15 minutes.

## Redis commands

Measured with the local test data. Upstash Free has 500,000 a month.

| | Commands | Function calls |
|---|---|---|
| Asking | 1 | 1 |
| Overview after a visit | 6 | 1 |
| Overview after a brief changed | 15 | 4 |
| Brief list, and with a brief open | 3, 11 | 1, 4 |
| Offers | 3 | 1 |

One dashboard left open and visible for 30 days:

| | Commands a month | Function calls a month |
|---|---|---|
| Day and night, untouched | 86,400 | 86,400 |
| 10 hours a day, in use throughout | 72,000 | 72,000 |
| Refreshing for 50 visits and 5 brief changes a day | up to 13,000 more | up to 3,000 more |
| Most that visits can add, on a site that never goes quiet | 130,000 more | 21,600 more |

Vercel Hobby has 1,000,000 function calls a month and 4 hours of CPU. A question takes well under a millisecond of the API's own time once it is warm, measured on this computer.

Every write adds one command, `INCR rev:<kind>`, in the same transaction or right after the data. A write that skips it is not seen by open pages until something else of that kind changes, so new code that writes needs `bump()` or `store.swap()` (`server/changes.js`).

## On the page

`public/admin/js/live.js` keeps the pace. `main.js` compares the numbers with those the open page was read at. `update.js` changes the elements already on the page, so typed text, focus, scroll position and open lists stay, and moves only what changed. An answer that was read while something was being saved is thrown away and asked for again.

When the sign-in runs out, a sign-in page covers the dashboard. What was typed is still there afterwards.

## In the app

`AppModel.kt` keeps the pace, `Motion.kt` holds the movement. An app that was on screen for 2 hours a day in constant use asks 10,800 times a month. A server that does not send the numbers yet is asked for the open tab once per round instead, and an open brief is left alone.
