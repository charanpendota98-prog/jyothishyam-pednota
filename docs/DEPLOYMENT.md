# Deployment — Jyotishyam

Telugu-first Vedic astrology platform: React 19 + Vite (SPA) served by an
Express API (`server.ts`) from one Node process.

## Requirements

- Node.js ≥ 22.18 (the server runs `server.ts` directly with native
  type-stripping; no bundler or `tsx` needed in production)
- npm (lockfile committed)

## Production start (bare metal / VM)

```bash
npm ci
npm run lint          # tsc --noEmit
npm run build         # vite build → dist/
npm start             # NODE_ENV=production node server.ts
```

The server:

- serves the built SPA from `dist/` with an SPA fallback;
- exposes `GET /health` and `GET /api/health` (`{status:"ok"}`) for probes;
- serves `GET /robots.txt` (with a `Sitemap:` line when `APP_URL` is set)
  and `GET /sitemap.xml`;
- answers unknown `/api/*` and `/v1/*` paths with JSON 404 (never HTML);
- applies security headers on every response (`nosniff`, `X-Frame-Options:
  DENY`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP; plus a strict
  CSP and HSTS when `NODE_ENV=production`);
- binds `127.0.0.1:$PORT` by default (set `HOST=0.0.0.0` deliberately for
  containers / LAN — the image sets it), shuts down gracefully on
  SIGINT/SIGTERM (10 s force-exit), and exits with a clear message when the
  port is busy.

## Docker

```bash
docker build -t jyotishyam .
docker run -p 3000:3000 -v jyotishyam-data:/app/data jyotishyam
```

- Multi-stage build: `npm run build` in the builder stage; runtime image
  contains production `node_modules`, `dist/`, `server.ts` and `src/`.
- Runs as the non-root `node` user; `/app/data` is the profile store — mount
  a volume there to persist visitor profiles.
- Built-in `HEALTHCHECK` polls `/health`.

## Environment variables

See `.env.example`. Summary:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `NODE_ENV` | unset | `production` set by `npm start` / Docker |
| `APP_URL` | unset | origin for robots.txt + sitemap.xml |
| `GEMINI_API_KEY` | unset | AI answers; without it the classical RAG fallback answers |
| `JYOTHISHYA_DATA_DIR` | `./data` | visitor profile store directory |
| `AI_RATE_LIMIT_PER_MIN` | `12` | `/api/ai/*` budget per IP per minute |
| `PROFILE_WRITE_LIMIT_PER_MIN` | `60` | profile save/delete budget per IP per minute |
| `MAX_PROFILES_PER_SESSION` | `200` | per-session profile cap (409 beyond it) |

## Visitor profile privacy

Saved birth profiles are scoped by the `X-Profile-Session` header the SPA
generates per browser (localStorage `jyotishyam-profile-session`): another
session cannot read, overwrite or delete them, demo seeds are read-only, and
profile list responses are `Cache-Control: no-store`.

## Quality gates

```bash
npm run lint      # TypeScript
npm run build     # production bundle
npm run verify    # full suite incl. verify:api (HTTP contract of server.ts)
```

`verify:api` boots the real `app` on an ephemeral port and asserts liveness,
JSON 404s, AI error resilience + budget, DST date-anchored offsets, profile
session isolation, robots/sitemap and request validation.

## Live preview / hosting notes

Any Node ≥22.18 host works (Render, Railway, Cloud Run, Fly, a VM behind
nginx). The app is a single process — scale horizontally only with a shared
`JYOTHISHYA_DATA_DIR` volume (or move the profile store to a managed store
before going multi-replica).
