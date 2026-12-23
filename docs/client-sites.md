# BLOK Client Sites

## Domain

- `muvex.dev` DNS: Namecheap, moving to Cloudflare. After the move, add the records below in Cloudflare with the grey cloud.
- Main studio: `blok.muvex.dev` -> Vercel today, moving to a Cloudflare Worker. Steps: `docs/cloudflare-setup.md`.

## URL rules

| Stage | Primary URL | Notes |
|---|---|---|
| Trial, before payment | `https://blok.muvex.dev/trial/<slug>/` | Noindex. Self-contained static build. Remove or redirect after decision. |
| Paid, static | `https://<slug>.muvex.dev` or `https://blok.muvex.dev/<slug>/` | Pick per client (price/customer preference). Subdomain is default-clean. |
| Paid, dynamic | `https://<slug>.muvex.dev` | Vercel-hosted. Path hosting only when base paths are controlled. |

## Hosting split

- Static: GitHub Pages.
- Dynamic: Vercel.

## DNS records (Namecheap)

Main site (Vercel custom domain - confirm exact target in Vercel dashboard):

```text
Type: CNAME
Host: blok
Value: cname.vercel-dns.com
TTL: Automatic
```

Paid static subdomain (GitHub Pages):

```text
Type: CNAME
Host: <slug>
Value: blok-web-studio.github.io
TTL: Automatic
```

Then set the custom domain in the GitHub repo Pages settings.

Paid dynamic subdomain (Vercel):

```text
Type: CNAME
Host: <slug>
Value: cname.vercel-dns.com
TTL: Automatic
```

Then add the custom domain in the Vercel project settings.

## Trial workflow

1. Pick slug: lowercase, hyphenated, no spaces. Example: `sade-firin`.
2. Build a self-contained static preview. All assets relative, or built for base `/trial/<slug>/`.
3. Put it in the trials host repo: `blok-web-studio/blok-trials/<slug>/`.
4. Verify at `https://blok.muvex.dev/trial/<slug>/`.
5. Keep noindex on. Do not deploy until the preview is ready to show.

Current Vercel rewrite rule (in `vercel.json`):

```json
{
  "source": "/trial/:path*",
  "destination": "https://blok-web-studio.github.io/blok-trials/:path*"
}
```

## Paid workflow

1. Confirm URL choice with customer/price: subdomain or path.
2. Static: create/prepare GitHub repo, enable Pages, add DNS/custom domain.
3. Dynamic: create Vercel project, add env vars, add DNS/custom domain.
4. Move trial to redirect or remove it.
5. Record the client in the log below.

## Vercel env vars (main BLOK site)

- `ADMIN_USERNAME`
- `ADMIN_PASSWORD`
- `TOKEN_SECRET`
- `KV_REST_API_URL`
- `KV_REST_API_TOKEN`
- `KV_REST_API_READ_ONLY_TOKEN`
- `KV_URL`

KV vars are set when you connect a Vercel KV store to the project.

## Client log template

```text
- name:
  slug:
  type: static | dynamic
  status: trial | active | finished | declined
  trial_url:
  paid_url:
  repo:
  deploy:
  notes:
```
