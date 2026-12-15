# Deploying Civil Zones to the Web

The game is a static site after `npm run build` — no server code, no database.
It deploys to any static host; Cloudflare Pages is the recommended target.

## What the build produces

```
npm run build        # vite build + scripts/copy-media.mjs
```

- `dist/index.html` and `dist/game.html` — two identical entry points
  (`/` and `/game.html` both launch the game; both share the same JS chunks)
- `dist/assets/*.js` — content-hashed, cache-forever bundles (with sourcemaps)
- `dist/Media/` — building preview images & videos referenced by the game via
  relative URLs at runtime (not bundled by Vite; copied in by the post-build script)
- `dist/_headers` — Cloudflare Pages caching rules (copied from `deploy/_headers`)

## Local verification before deploying

```bash
npm run build
npm run preview        # serves dist/ at http://localhost:4173
```

Check that `/` loads the game and that a preview asset resolves, e.g.
`http://localhost:4173/Media/Commercial/Barter%20Boulder.jpg`.

## Deploy to Cloudflare Pages (direct upload)

Requires Node 18+ and an API token with **Cloudflare Pages: Edit** permission.

```bash
npm run build
CLOUDFLARE_API_TOKEN=<token> npx wrangler pages deploy --project-name civil-zones --branch main
```

`wrangler.toml` already pins `pages_build_output_dir = "dist"` and the project
name, so `npx wrangler pages deploy` alone works from the repo root.

The first deploy creates the project and prints the live URL. The production
deployment for branch `main` is live at:

**https://civil-zones.pages.dev** (also https://civil-zones.pages.dev/game)

## Syncing GitHub ↔ Cloudflare

1. Commit & push to `main` on GitHub.
2. Run the deploy command above. The deployed site is always built from the
   pushed source, so repo and site stay in sync.

## Updating the live site

Any re-run of the deploy command uploads a new deployment for `main` and
replaces the production URL instantly (atomic switch, old deployment kept for
rollback in the Cloudflare dashboard).
