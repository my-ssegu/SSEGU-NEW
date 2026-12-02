# Deployment Foundation

## Cloudflare Pages

The application is configured for static Astro output. The Cloudflare build also compiles the two nested Vite applications before building Astro. Use:

```text
Root directory: /
Build command: cd firimu-app && npm ci --legacy-peer-deps && npm install --no-save --legacy-peer-deps 'esbuild@^0.28.0' && npm run build && cd .. && rm -rf public/tv && cd t44v && npm ci --legacy-peer-deps && npm run build -- --base=/tv/ --outDir=../public/tv --emptyOutDir && cd .. && npm run build && npx wrangler pages functions build functions --outdir=/tmp/pages-functions-check --compatibility-date=2026-11-07
Build output directory: dist
Node.js version: 22.23.2
```

The current project is `ssegu-new` at `https://ssegu-new.pages.dev/`. No DNS or Work-site settings are changed by this repository.

`wrangler.toml` declares `pages_build_output_dir = "./dist"`, but the connected Git build still needs the dashboard Build command. In Cloudflare, open **Workers & Pages → ssegu-new → Settings → Builds & deployments**, then set the root directory to `/`, the build command to the command above, and the output directory to `dist`. Add the production environment variable `NODE_VERSION=22.23.2` if the dashboard does not read `.nvmrc`. Save, then trigger a new deployment from `main`.

The error `No build command specified. Skipping build step` means Cloudflare skipped Astro entirely; it is expected that `dist/` does not exist until `npm run build` runs.

The project currently has no separately provisioned local or preview Cloudflare environment. This is an explicit interim decision for development, not a claim that preview isolation exists. Before client handover, create/verify the client's preview and production separation or record an approved equivalent control.

## Local checks

```text
npm ci
npm run format:check
npm run lint
npm run check
npm test
npm run validate:content
npm run build
npm run test:e2e
```

## Rollback entry point

Rollback is performed by redeploying a previously verified Git commit through Cloudflare Pages. Record the commit, deployment URL and reason in the release record. Do not claim a rollback rehearsal until it has been performed.

