# Moving BLOK to Cloudflare

The site runs as one Cloudflare Worker with the built files beside it, and Upstash Redis holds the briefs. Both are on free plans. Settings are in `wrangler.jsonc`, the code in `cloudflare/worker.js`.

Merge the site redesign and this branch before you start, then run every command from that checkout after `npm install`.

## 1. Note your email forwarding

`muvex.dev` receives mail through Namecheap's free forwarding. Namecheap offers it only for domains on [its own nameservers](https://www.namecheap.com/support/knowledgebase/article.aspx/308/2214/how-to-set-up-free-email-forwarding/), so expect it to stop when DNS moves. Step 4 replaces it.

In Namecheap, open Domain List, `muvex.dev`, and write down each forwarding address and where it goes. That list is not public, so it is not in this file.

## 2. Add muvex.dev to Cloudflare

1. Create a Cloudflare account, choose **Onboard a domain**, enter `muvex.dev` and pick the Free plan.
2. Cloudflare scans for records and can miss some. Compare with this table and with Namecheap's Advanced DNS page, which is the full list.
3. Set every A and CNAME record to **DNS only** (grey cloud). GitHub needs that to renew its certificates.

Public lookups on 23 December 2026 found:

| Type | Name | Value | For |
|---|---|---|---|
| A | `@` | `185.199.108.153` | GitHub Pages |
| A | `@` | `185.199.109.153` | GitHub Pages |
| A | `@` | `185.199.110.153` | GitHub Pages |
| A | `@` | `185.199.111.153` | GitHub Pages |
| CNAME | `www` | `m-uvex.github.io` | GitHub Pages |
| CNAME | `loaf` | `m-uvex.github.io` | Loaf |
| CNAME | `readme` | `m-uvex.github.io` | Expressive Readme |
| CNAME | `blok` | `cname.vercel-dns.com` | The current BLOK site. Copy it now, delete it in step 7 |
| CNAME | `brevo1._domainkey` | `b1.muvex-dev.dkim.brevo.com` | Sending through Brevo |
| CNAME | `brevo2._domainkey` | `b2.muvex-dev.dkim.brevo.com` | Sending through Brevo |
| TXT | `@` | `brevo-code:d93c1384ab5b5de96106749104cc14c8` | Brevo ownership |
| TXT | `_dmarc` | `v=DMARC1; p=none; rua=mailto:rua@dmarc.brevo.com` | Mail policy |
| TXT | `@` | `v=spf1 include:spf.efwd.registrar-servers.com ~all` | Namecheap forwarding. Replaced in step 4 |
| MX | `@` | `eforward1.registrar-servers.com` (10), `eforward2` (10), `eforward3` (10), `eforward4` (15), `eforward5` (20) | Namecheap forwarding. Replaced in step 4 |

A public lookup only finds names someone thinks to ask for. A record in Namecheap that is missing here still needs copying.

## 3. Change the nameservers

1. Cloudflare shows two nameservers. In Namecheap, open Domain List, `muvex.dev`, Nameservers, choose **Custom DNS** and paste both.
2. Wait until Cloudflare lists the domain as **Active**. It can take up to a day. DNSSEC is off today, so there is nothing to turn off first.
3. Open `muvex.dev`, `www`, `loaf`, `readme` and `blok`. All five should look the same as before.

To undo this, set Namecheap back to **Namecheap BasicDNS**. Its old records may need entering again, so keep a screenshot of the Advanced DNS page.

## 4. Move the email forwarding

Do this as soon as the domain is active. [Cloudflare Email Routing](https://developers.cloudflare.com/email-service/configuration/domains/) is free.

1. In Cloudflare, open Email Routing for `muvex.dev`. Add your real inbox as a destination and confirm the message it sends.
2. Add the addresses from step 1.
3. Let it replace the old MX records.
4. Keep only one TXT record that starts with `v=spf1`: `v=spf1 include:_spf.mx.cloudflare.net ~all`. Leave the Brevo and `_dmarc` records alone.
5. Send a test from an inbox other than the destination.

## 5. Create the database

1. In [Upstash](https://console.upstash.com), create a Redis database on the Free plan. Choose Frankfurt (`eu-central-1`) and leave eviction off, so briefs are never dropped.
2. Under REST API, copy the URL and the standard token, not the read-only one.

## 6. Write the settings and try a test copy

```bash
node scripts/make-keys.mjs > .env.live
```

Git ignores `.env.live`. Open it and add these three lines, then save the username and password in your password manager:

```text
ADMIN_USERNAME=the name you want, not admin
KV_REST_API_URL=the URL from Upstash
KV_REST_API_TOKEN=the token from Upstash
```

`.env.example` explains every setting. Sign in and deploy the test copy:

```bash
npx wrangler login
```

```bash
npm run deploy:test -- --secrets-file .env.live
```

It prints an address ending in `workers.dev`. Check there:

- The home page, `/tr/`, `/trial/sosundatavuk/` and `/sosun` open, and a made-up address shows the 404 page.
- `/admin/` signs in.
- A brief sent from the form appears in the dashboard. Delete it afterwards: the test copy uses the real database.
- Settings, notifications: turn them on and send a test.

## 7. Switch blok.muvex.dev

1. In Cloudflare DNS, delete the `blok` CNAME. Cloudflare [cannot attach a Worker](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/) while it exists. The site is down from here until the next command finishes and its certificate is ready, usually a few minutes.
2. Deploy:

```bash
npm run deploy -- --secrets-file .env.live
```

3. Repeat the checks from step 6 on `https://blok.muvex.dev`.
4. Delete `.env.live` and the test copy:

```bash
npx wrangler delete --env test
```

If it goes wrong, remove the custom domain from the Worker in Cloudflare and add the `blok` CNAME back. Keep the Vercel project for a week for that reason.

## Later deploys

```bash
npm run deploy
```

Settings stay on Cloudflare between deploys. To change one:

```bash
npx wrangler secret put ADMIN_PASSWORD --env=""
```

`npm run cloudflare` runs the built site in Cloudflare's runtime on this computer with made-up data, without an account.

## Limits to know

- **Workers Free:** 100,000 Worker requests a day and 10 ms of CPU for each. Files are free and do not count. The API, trials, `/privacy.html` and missing pages do.
- **CPU:** on this computer the API's own code takes 1 to 5 ms once warm. The first statistics request after a quiet spell took 8 ms for 30 days and 12 ms for a year, tested with two years of visits. The year view may therefore fail now and then once there is that much history. Waiting on the database does not count.
- **Upstash Free:** 500,000 commands a month. A visit uses about 17, a dashboard left open all day about 90,000 a month (`docs/live-updates.md`), and past days are kept in memory so an open dashboard does not read them again each minute.
