# BLOK main site: redesign plan

## Idea

Lot, the wordmark font, is already a toy block set: B is a slab with two round shoulders, L is a corner piece,
O is a solid disc, K is a notched block, and the full stop is a ball. So the site is one 3D world made from
those pieces, and the full stop is a marble. It leaves the wordmark at the top of the page, runs a track through
every section, and drops back into its place after K when a brief is sent.

The marble is what makes this different from a decorated page: it is the scroll position, it causes the things
that happen (pages stand up as it passes, screens light, numerals tip), and it finishes the story.

## Stops

| # | Stop | World colour | What stands there | What the visitor can do |
|---|---|---|---|---|
| 0 | Hero | red | BLOK letters on a plinth, marble as the full stop | drag, toss and click the letters |
| 1 | One-page site | ivory | one page lying flat; stands up as the marble arrives | hover and click its parts |
| 2 | Business site | ivory | six pages in a row, like doors | same |
| 3 | Interactive 3D | ivory | a page whose shapes float out of the frame | spin them |
| 4 | Shops and web apps | ivory | shelves of products, a small dashboard | same |
| 5 | DEWEN | deep green | a large screen with real captures, glass props | drag the screen through captures, open it |
| 6 | Wrenfield | sand | same screen, block furniture | same |
| 7 | Glyphix | black | same screen, light bars | same |
| 8 | Process | green | giant Lot numerals 1 to 4 | click to tip them |
| 9 | Builder | blue | a baseplate; sections drop onto it | add, remove and drag sections, see the starting price |
| 9b | Care | blue | three stacks of discs, one per plan | tap and toss them |
| 10 | Brief | red | BLOK with an empty seat for the marble | send the form, the marble lands |

Colours come from brand-spec.md (red, ivory, ink, cyan, green), used as whole worlds and not as accents.
Services carry their own starting price, so there is no separate price-card grid. Care plans and the hourly rate
are a short table under the builder.

## Stack

Vite, TypeScript, three, Lenis. No React: DEWEN and Wrenfield are apps, this is a text page with one scene.
The HTML for `/` and `/tr/` is generated from one content file, so all copy is there without JavaScript, first
paint does not wait for 3D, and both languages stay in step. Fonts are self-hosted.

- `site/content/{en,tr}.ts` copy, `site/config.ts` prices, links and facts
- `src/world/*` scene, `src/ui/*` form, builder, menu
- `public/` static files that must keep their URLs (admin, icons, robots, trial rewrites stay in vercel.json)

## Loading

1. HTML, CSS and fonts. The hero shows the wordmark as flat vector shapes on red.
2. After first paint the 3D chunk loads. The first 3D frame puts the letters exactly where the flat ones are,
   then the light comes up and the camera eases to its angle. Nothing pops.
3. No WebGL or reduced motion: the flat wordmark stays, and each stop shows a still image of its scene.

## Performance budget

- First load without 3D under 100 KB gzipped, 3D chunk under 200 KB.
- Under 160 draw calls, one 1024 shadow map, pixel ratio capped at 1.5 and lowered if frames run long.
- Only groups near the camera are drawn. Nothing is drawn while the scene is still or the tab is hidden.
- Target 60 fps on the Radeon 740M in this machine, which is the integrated GPU.

## Brief form

Reuses `claude/brief-form-backend-673f1b`. Fixes found in review:
- `export default` of a web-style function is called with Node's `(req, res)` on Vercel, so `request.headers.get`
  throws on every call. It has to use named method exports.
- Budget values start at "under 1k", which is useless with a $400 starting price.
- Project types include consulting and branding, which BLOK does not sell.

Local dev serves the real function against an in-memory Redis REST stand-in, so the whole path runs.

## Review of the first draft, and what changed

- **Marble going uphill.** A staircase for the process would need the marble to climb first. Changed to numerals on
  the flat with low humps, always lower than the hero plinth.
- **Text contrast during colour changes.** Ivory text over a world turning ivory disappears. Section text now fades
  out before the world changes colour and the next text arrives after it.
- **Fourteen stops is too long.** The four process steps share one stop.
- **Glass.** Real transmission renders the scene twice and looked milky in the build, so the marble and bottles use a
  small glass shader with no extra pass. No backdrop blur over the canvas: it is the most expensive CSS on an integrated GPU.
- **Phone layout.** A wide world in a portrait frame shrinks to nothing. Every stop has its own portrait camera, with
  the model in the top half and text in the bottom half.
- **Builder without invented prices.** Only the four configured starting prices exist, so the builder picks which of
  them applies and says why. It does not add up made-up extras.
- **Floor names.** Dropped. Ground, Lobby and Mezz need decoding, and the stops have plain names.
- **Dead demo links.** The DEWEN and Wrenfield URLs are not live yet. The links stay, in one config file, and the
  hand-over says so.

## Checks

Headless Chromium, one at a time, 1280 and 390: every stop, mid-transition frames, letter drag, builder, form
errors and success over HTTP, Turkish, reduced motion, no WebGL, console errors, frame times on the integrated GPU.

# Round two, after Musa's review

Verdict: "super cool, needs some working on". What he asked for, and the plan for each point.

| Asked | Plan |
|---|---|
| All models far better, better corners | Model everything in Blender (`models/*.py`), real bevels with weighted normals, baked ambient occlusion, one mesh per toy. Lot letters get smooth curves and a finer bevel. New studio lighting with soft boxes to reflect |
| DEWEN's bottles better and much closer | DEWEN's own vessel shapes (thick glass, foot, liquid, ribbed cap, gold collar, printed label), standing in front of the track at the camera, the screen behind them |
| Buttons rebuild the scene | No fast scroll. The current scene comes apart, the world changes colour around the marble, the target assembles piece by piece in the same frame |
| Say that these are demo sites | Two full stops of their own with an h2 and giant 3D letters: "Demo sites" at the loop, "Live client work" before Glyphix. The projects become h3 under them |
| Toys behind the ball more detailed | Each stop gets a real little scene: a page with parts, a rack of six different pages, a floating island coming out of a browser, a shop with goods, a furnished room, a phone with lights, step props, server pucks |
| Better ball, with variants | A ray-traced glass marble with six designs. A new one each visit, and a click hops it and changes the design in a sweep |
| More natural track | A marble run: thin rounded channel on turned posts, long S curves, banked turns, gentle slopes, a teardrop loop |
| Loose toys, magnetic snap, reset on reload | Rigid bodies (cannon-es). A grabbed toy comes loose and tumbles, hits others and stays where it lands. Dragged close to its place it is pulled in and locks |
| Ball always in frame | The camera solves for the marble as well as the model, at every scroll position. No stop is taller than the screen any more, so nothing scrolls the model away |
| New form | Four questions, one at a time. Each answer drops a letter of BLOK into its socket, sending rolls the marble in as the full stop |

## Review of that plan, and what changed

- **Physics weight.** Rapier is over 1 MB of wasm. cannon-es is about 35 KB gzipped, enough for boxes, cylinders and
  spheres. Only the stop in view is simulated, and it sleeps when nothing moves.
- **Losing toys.** Thrown freely they could end up under the text or off screen for good. Invisible walls keep them in
  the visible part of the scene beside the text.
- **Pulling the page away from its own parts.** Parts name what they sit on. Take the support away and they fall too.
- **Real glass on every bottle.** Transmission draws the scene twice. The bottles use a reflective glass with a
  fresnel edge over a solid liquid, no second pass. The marble is one opaque ray-traced sphere.
- **Baked shadows between toys** would stay behind when a toy moves, so occlusion is baked for each toy alone and
  contact shadows stay live.
- **Turkish letters.** Lot has no İ, Ş, Ü or Ç, so the 3D words are DEMO in both languages, LIVE in English and CANLI
  in Turkish. The headings are normal text.
- **A one-question form can hide mistakes.** Each step checks itself, going back keeps answers, the whole form shows as
  one page without JavaScript or 3D, and the same six fields reach the API unchanged.
- **Load size.** Models are compressed and fetched after the first frame, in the order the stops come. Target under
  1.5 MB for all of them.
- **Speed.** Physically based materials cost more per pixel. Merging each toy into one mesh cuts draw calls to pay for
  it, and frame times are measured on the integrated GPU before anything is called done.

## What was built, and how it differs from the plan

- Models are simplified and Draco-compressed: 1.8 MB for all of them with their shading maps, a little over the
  target. They load after the first frame, one stop at a time. The page is usable after about 500 KB.
- The decoder is bundled by Vite from three itself, so there is no copy of it in `public/`.
- The lamp in the Wrenfield room shines from one light that is always in the scene. A light that joins or leaves
  makes every material compile again, which froze scrolling for about 250 ms.
- Knocks depend on weight. A bag thrown at the shelf does not take the whole shop down, throwing the shelf does.
- In the builder a carried row passes through the others while they make room, and it is pulled in from further away.
- The marble's design is remembered in the browser (`blok-marble`, one number) so the next visit shows another one.
- `?stats` in the address exposes frame facts as `window.__blok`, `?ball=0` to `?ball=5` picks a marble in development.
- Rebuild a model with `models/build.sh <name>`, look at it in `models/view.html`.

## Round three

Musa's review: track too complex, toys too detailed, camera too close, no devices, props overlapping the numbers, slow and overlapping builder animations. What changed:

- Track: one chunky block on the floor with one soft bend per stop. No posts except at the plinth, no banking, a plain round loop.
- Models: few big shapes, plain colours, one or two details each. The phone, speaker, earbuds, laptop and clipboard are gone. Glyphix has music notes and level bars.
- Camera: 20% further back on wide screens, 10% on phones (`BACK`, `BACK_TALL` in `src/world/world.ts`).
- Builder: a block shrinks out in 0.13 s, the rest close up, and a new one pops into its gap in 0.18 s.

## Search, answer engines and error pages

- `site/files.ts` writes `robots.txt`, `sitemap.xml`, `llms.txt`, the error pages and `sw.js` at build time from the site's own content.
- The head and JSON-LD come from `renderHead` in `site/render.ts`. The FAQ markup uses the same strings as the visible FAQ.
- There are no breadcrumbs, because the site has no levels to show.
- What the host has to do is in `docs/hosting.md`.

## Review fixes after round three

- Hero: the camera ends with the whole scene in view. The red slab is now a toy table with round legs, and the stacked letters rest on each other without a bar between them.
- Numbers (404, 500 and the four steps) use Gabarito Black, because Lot's 4 and 5 are hard to read. The digits are in `models/gabarito-digits.ttf`.
- "DEMO" stands clear of the track, which makes its loop to the right of the word.
- Only the steps that fit in the picture stand at one time.
- DEWEN: one bottle on each side of the board and the jar in front, each on its own stone.
- Phones: the builder's choices wrap, and the hero and builder scenes are sized to the room above the words.

## Loading screen

- A dark screen of its own (`src/ui/loader.ts`, `.loader`). The wordmark fills from left to right with a number in the corner. 0 to 90 follow the bytes of the opening scene's files (`firstLoad` in `vite.config.ts`), the last tenth is building the scene.
- When the scene is ready the wordmark grows into its place in the hero and the dark fades. The first frame is drawn once behind the screen, so shaders do not stall the opening move.
- It cannot trap anyone. It leaves after 7 seconds without progress or 12 seconds in total, and the scene joins later. If the script never runs, CSS removes it after 9 seconds. Failed files and no WebGL end in the flat page. Reduced motion never sees it.

## How we build a site

- Stop `craft`, straight after the hero (`src/world/craft.ts`, `models/craft.py`). One toy page goes through four steps: plain blocks, colour, a 3D boat, the narrow layout. "First message to launch" is the client's path, this is the making.
- Scrolling, step names, arrows and swipes all move through the steps. Tapping a block flips it, and everything can be thrown.
- The text states a model size under 1.5 MB. Check it when models are added: `du -cb public/models/*.glb public/models/*.webp`.

## Sideways swipes

- `src/ui/swipe.ts`. A finger moving sideways scrolls the page as one moving up or down does: left goes on, right goes back, pixel for pixel, with a run-out that follows the phone's own curve. Up and down is left to the browser (`touch-action: pan-y`).
- A finger on a toy that can be taken, in a text field or in the screen switcher keeps its own meaning. Arrows and buttons still step.

## Steps

- One step is open at a time, the one the scene shows. The others are a number and a name, and can be pressed. The same list on phones.

## The platform

- `models/platform.py`: a bridge of building blocks in the hero's reds, one for the word in a line and one for the word in two rows. Lot's capitals are .8304 of the type size, which is what `models/letters.py` divides by. With the wrong share the letters sink into whatever they stand on.

## Dominoes and glass

- The six pages of the business site (`businessSite`) go over at a touch, in turn, away from what touched them. Each can be put back like any other toy.
- DEWEN's bottles are `brittle`. A hard enough landing splits the shell (`src/world/shatter.ts`), frees the cap and spills the liquid. They are whole again after a reload.

## Nothing inside anything

- What stands on something else arrives after it has landed (`Toy.share`). The scene was checked at a few hundred scroll positions by testing points of every object against the inside of every other.

## Lira estimates

- Turkish page only. Rate and date are `LIRA` in `site/config.ts`, change both together. The FAQ answer on prices says the figures are estimates and gives the date. Structured data offers stay in USD.

## The ending

- The brief is a screen of its own. One question at a time, and the question is the heading. The section's own title stays in the page for screen readers and for the version without 3D.
- Questions (`#faq`) are a plain ivory section before the brief, outside the 3D stops. The scene flies on behind it, and the header takes its colours (`overFaq` in `src/main.ts`). The structured data uses the same strings.
- Direct links and the small print are in the dark footer.

## Offers

- `src/ui/offers.ts` asks `GET /api/offers` once the page is open. The banner, crossed-out prices and the small business and referral notes appear only from that answer, so the built page always holds the normal prices.
- The banner shows over the opening scene only. A page left open drops it when the offer ends.
- Rules and settings: `server/offers.js` and `api/CONTRACT.md`.

## Marbles on the track

- `src/world/runners.ts`. Each stop from "How we build a site" to "After the first year" has a few marbles lying in the groove, set in `ROWS` in `world.ts`. They roll along the track in one dimension, with equal weight, so in a row that touches only the last one leaves. The big marble follows the page and is never slowed.
- At the end of a stop they hop over the front rim and roll away, so they never disturb the next row. A row is laid out again once its place is out of the picture. Scrolling back sets it off the other way.
- A tap sends one off, and so does a toy that hits it. All of them are one instanced mesh.

## Room for the toys

- Only the depth has walls, and they have no friction. To the sides and up there are none. A toy that is out of the picture for 1.3 seconds flies back to its place, or drops in from above when what it stands on is gone (`Physics.fetch`).

## The marble in the budget question

- `src/world/rider.ts`. When the budget question opens, the marble jumps off the track into the rail and is its handle. The form lies over the 3D canvas, so the marble is drawn into a corner of that canvas, copied to a small one above the form, and the scene is drawn over the corner. Same marble, same renderer.
- `slot()` in `src/ui/brief.ts` says where it belongs. The answer itself is still the radio group, so keyboard and screen readers are unchanged. With nothing picked, or "Not sure yet", it waits on the block at the end of the rail.
- Without 3D the drawn bead (`.bead`) does the job as before.

## Builder, servers and question box

- Builder (`src/world/builder.ts`, `models/rows.py`): a page with two blocks to a line. A block slides within its line. To another line it shrinks away and comes back, so no block crosses another. Dragged off the page it is taken out, and `onOrder` then hands back a shorter list. Block sizes are written in both files.
- `public/tiles/block-*.webp` are renders of the same blocks from `models/view.html` with `bg=none`. Render them again when `rows.py` changes.
- After the first year (`src/world/servers.ts`, `models/care.py`): one server per plan, in the order of the prices.
- Questions (`src/ui/faq.ts`, `src/world/box.ts`, `models/faq.py`): the box has its own small renderer that draws only while something moves. `FAQ_TOYS` in `site/config.ts` pairs each question with what springs out, in the same order as the questions.
- The main scene stops drawing while the questions cover it (`World.cover`).
