# https://qwq.sh/
My website :D

Built with [Astro](https://astro.build) and served by a single [Cloudflare Worker](https://developers.cloudflare.com/workers/):

- Pages, blog posts and feeds are prerendered and served as Workers static assets.
- `/api/*` routes run in the Worker.
- The visitor counter is stored in [D1](https://developers.cloudflare.com/d1/) (`migrations/`).
- Discord presence and GitHub stars are cached with the Workers Cache API.

## Development

```sh
pnpm install
pnpm db:migrate   # create the local D1 database
pnpm dev          # astro dev, running inside workerd
pnpm preview      # production build served by wrangler dev
```

## Deployment

Pushes to `main` deploy through `.github/workflows/deploy.yml` (D1 migrations, then `wrangler deploy`).
Pull requests from this repository get a preview URL in the job summary.

Repository secrets: `CLOUDFLARE_API_TOKEN` (Workers Scripts, D1 and Workers Routes edit) and `CLOUDFLARE_ACCOUNT_ID`.
