# Studio Macaya

Vite + React + TypeScript site deployed on Netlify with **Live** (production) and **Dev** branches.

## Branches

| Branch | Role | Netlify |
|--------|------|---------|
| `Live` | Production — what others call `main` | Production site |
| `Dev` | Staging / development | Dev site |

### Workflow

1. Do day-to-day work on `Dev` and push to GitHub.
2. When ready for production, merge `Dev` → `Live` and push.

```bash
git checkout Live
git merge Dev
git push origin Live
```

## Local development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` for local overrides:

```bash
cp .env.example .env.local
```

## Netlify setup (GitHub)

Create **two Netlify sites** connected to the same GitHub repo — one for each environment.

### 1. Production site (Live)

1. [app.netlify.com](https://app.netlify.com) → **Add new site** → **Import from Git**
2. Select this repository
3. **Production branch:** `Live`
4. Build settings are read from `netlify.toml` automatically
5. Deploy

### 2. Dev site

1. **Add new site** → **Import from Git** → same repository
2. **Production branch:** `Dev`
3. Give the site a distinct name (e.g. `studiomacaya-dev`)
4. Deploy

Each push to the matching branch triggers a deploy on that site.

### Environment variables

Non-secret config can live in `netlify.toml` deploy contexts. Secrets belong in the Netlify UI:

**Site settings → Environment variables**

Set per-site values as needed. Use the `VITE_` prefix for client-side variables:

```
VITE_APP_ENV=live   # on the Live site (also set via netlify.toml)
```

Access in code via `import.meta.env.VITE_*`.

## Homepage and inquiries

The homepage uses the Eyes Adjusting entrance and the portrait and lamp motion
from `openings/rooms.js`. Edit `openings/study.html` for the shared page. The
root `index.html` is generated. The previous React homepage is still available
at `/original.html` in local development.

On the production `Live` deploy, the homepage uses `openings/inquiry.html`
and `openings/inquiry.js`. Submissions go to the Netlify form named `inquiry`.
Keep its field names in sync with `public/__forms.html`. Manage the recipient
through the site's form submission notifications in Netlify. The submitter's
`email` field supplies the reply address.

Local development, deploy previews, `/light/` and the five `/light-*/`
comparison pages use a local draft download. The five comparisons keep their
original motion. To inspect a production build locally, run
`VITE_APP_ENV=live npm run build`. A local static server cannot deliver inquiries.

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
and plays a smaller response after half a second. Add `?gusts=off` to
compare the opening and return motion alone. Reduced motion keeps the photo still.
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
