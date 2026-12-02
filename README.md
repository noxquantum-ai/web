# NoxQuantum — website

A single-page thesis for NoxQuantum, at [noxquantum.com](https://noxquantum.com). Static HTML, one small
TypeScript module and one stylesheet, built with Vite. No framework, no third-party requests, no cookies.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173/
```

## What's where

| File             | What it is                                                                                   |
| ---------------- | -------------------------------------------------------------------------------------------- |
| `index.html`     | All copy, meta tags (title, description, Open Graph, Twitter) and structured data            |
| `src/style.css`  | Layout, type and the scroll-driven "ink" fill on each statement (pure CSS, no JS)            |
| `src/field.ts`   | The canvas: a drifting cloud of points that condenses into the logo mark as the page scrolls |
| `src/main.ts`    | Entry point                                                                                  |
| `vite.config.ts` | Build plugin: host rewriting, robots tags, robots.txt, sitemap, inlined CSS, font preload    |
| `public/`        | Favicons, `og-image.png` (1200×630 social preview), web manifest, 404 page                   |

The contact address (`founders@noxquantum.com`) appears in `index.html` three times: the header link, the
closing link and the structured data.

Fonts are self-hosted from Fontsource, Latin subset only: Newsreader (display) and Geist Mono (everything else).

## Behaviour worth knowing

- Without JavaScript the page is complete: all text is in the HTML; only the canvas and the rented → owned meter
  are missing.
- `prefers-reduced-motion`: the field stops drifting and only redraws on scroll; the ink fill is off.
- The ink fill uses CSS scroll-driven animations. Browsers without them show the text at full contrast.

## Check and build

```bash
npm run typecheck
npm run lint
npm run format:check
npm run build    # typecheck, then vite build into dist/
npm run preview
```

## Deploy

Vercel, as a static site. `vercel.json` sets the build, security headers (including a strict CSP), long-lived
caching for `/assets`, and redirects the retired `/research`, `/blog` and `/privacy` pages to `/`.

Absolute URLs in `index.html` are written for `https://noxquantum.com`. On Vercel preview deployments the build
rewrites them to the deployment's URL, marks the page `noindex` and publishes a robots.txt that disallows
everything and no sitemap. `SITE_URL` overrides the host; `GOOGLE_SITE_VERIFICATION` adds the Search Console tag.
