# Studio Macaya

Vite + React + TypeScript site with **Live** (production) and **Dev** branches.

## Cloudflare Workers

[www.studiomacaya.com](https://www.studiomacaya.com/) runs on Cloudflare.
A zone redirect sends the apex and HTTP traffic to HTTPS on www, preserving
paths and queries. [preview.studiomacaya.com](https://preview.studiomacaya.com/)
uses the same Worker, assets and **real inquiry form** with indexing disabled.

Use Node 22.19+ and `npm ci`. Wrangler manages the three custom domains.
The Cloudflare target serves static assets directly and routes
`/api/inquiry` to the Worker. A deployment updates all three addresses.

- `npm run build:cloudflare` generates the deployable site in `dist/`.
- `node --test worker/index.test.js` tests submissions locally with an
  in-memory database and simulated Turnstile and email responses.
- `npx wrangler d1 migrations apply studiomacaya-inquiries --remote` applies
  pending migrations to the Studio Macaya database.
- `npm run deploy:cloudflare` builds and deploys with Wrangler using the
  Studio Macaya account in `wrangler.jsonc`. Authenticate with an authorized
  Cloudflare account or supply a scoped token through the environment.

The live inquiry form loads Turnstile on demand. The widget's public site key
is in `openings/turnstile.js`. Store its secret as `TURNSTILE_SECRET` via
`npx wrangler secret put TURNSTILE_SECRET`. Keep that value out of the client
bundle and the repository. The Worker checks the hostname and action before
writing to D1. A saved note triggers a notification to Lisa. Every 15 minutes
the Worker retries up to ten due notifications, including interrupted sends.
The `inquiries` table contains private client correspondence.
Check delivery status without displaying messages using
`SELECT status, count(*) FROM inquiries GROUP BY status`.

Cloudflare Email Sending uses `notes.studiomacaya.com`. The recipient in
`worker/index.js` must be verified on the free plan. Incoming domain mail
stays with Private Email. Preview and local draft pages under `/light/` and
`/light-*/` do not submit inquiries.

## Branches

Work on `Dev` and merge approved changes into `Live`. Publish the intended
revision with `npm run deploy:cloudflare`. Git pushes alone do not update
Cloudflare. The previous Netlify deploy is retained for rollback.

## Opening comparison

Share `https://www.studiomacaya.com/preview/` to compare the cabinet, bowl,
candlesticks and current vase. The arrows on the opening screen cycle through
the four draft pages. Each has its own URL and the form only saves a local
draft. These pages are public by link with indexing disabled. The separate
preview subdomain still has a live form at its root.

Edit `openings/preview/` and run `node openings/build.mjs` to regenerate the
local comparison. The opening and return animation share the photo layout
in `room.js`. The desktop bowl layout mirrors the portrait photograph.

## Local development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` for local overrides:

```bash
cp .env.example .env.local
```

## Homepage and inquiries

The homepage and all four opening previews use the Eyes Adjusting entrance
and Still lighting. The window shadows stay fixed while the foliage moves
slightly. The portrait and lamp transitions live in `openings/rooms.js`. Edit `openings/study.html` for the shared page. The
root `index.html` is generated. The previous React homepage is still available
at `/original.html` in local development.

The production homepage uses `openings/inquiry.html` and `openings/inquiry.js`.
For the Cloudflare build, `openings/build.mjs` adds `openings/turnstile.js` and
sets the form action to `/api/inquiry`. The Netlify fallback build keeps the
previous form definition in `public/__forms.html`.

Local development, `/light/` and the five `/light-*/` comparison pages use
a local draft download. The five older entrance studies keep their original motion.

`npm run dev` and `npm run build` generate these pages. When the dev server is
already running, run `node openings/build.mjs` after editing the study.

The build fingerprints the files in `openings/media/` for long-lived browser
caching. The homepage and `/light/` use `olive-hero` and `olive-phone`. For each
crop, keep the AVIF, WebP fallback and 640px `-lens.webp` preview aligned.
Eyes Adjusting uses the preview while the full photo downloads. The renderer
multiplies the moving shade directly over the full-resolution photo. The
comparison entrances retain their original photos and separate shade images.
The gallery, portrait and lamp load as visitors approach each section.

Still Air starts the olive cuttings moving as the opening sharpens.
`openings/cuttings.js` listens for stronger turns in the outdoor shadows
and plays a smaller response after half a second. Still lighting stays below
that threshold. Tapping the vase still moves the branches. Reduced motion
keeps the photo still.
The build bundles `openings/sprigs.js` and `openings/leaf-motion.js` into a
fingerprinted worker. The worker separates the branches and their shadows
from the selected photo. If either olive crop changes, check the masks and
pivots in `sprigs.js`. The timing draws on
[Itai Perelman Nasich's olive footage](https://www.pexels.com/video/olives-on-a-tree-5659505/).

## Build

```bash
npm run build   # outputs to dist/
npm run preview # preview production build locally
```
