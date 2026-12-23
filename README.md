# Jyotishyam — సంపూర్ణ తెలుగు జాతక చక్రం

A production-grade Vedic astrology web app in Telugu (and English): complete jathaka book,
kundali studio, panchangam, dashas, marriage matching, vastu, varshaphala and more —
built on a pure TypeScript calculation engine (Lahiri ayanamsa, traditional conventions).

**The core promise:** whoever walks in with any question, they give their birth **date, time
and place** — the home screen turns that into a complete jathakam in one click.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000  (Express + Vite)
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server (`server.ts` + Vite) |
| `npm run build` | Production client build into `dist/` |
| `npm start` | Production server (`NODE_ENV=production`) |
| `npm run lint` | TypeScript type check (`tsc --noEmit`, strict) |
| `npm run verify` | **Full regression suite** — 20 scripts, thousands of calculation & workflow checks |
| `npm run verify:reader` | Reader/book contract checks only |

CI (`.github/workflows/quality.yml`) runs **lint → verify → build** on every push/PR and
daily at 03:00 UTC.

## Features

- **Home launcher** — quick birth-details card (date/time/place + popular cities), saved
  profiles with search & one-tap load, colorful tools grid.
- **పూర్తి జాతకం** — book-style horoscope (7 chapters): birth details, charts & planets,
  house analysis, planetary strengths, yogas, dashas, notable points. Sticky chapter tabs,
  print/PDF export.
- **జన్మ వివరాలు** — 3-step wizard: name/gender/date/time, place search over 98+ cities
  (all AP & Telangana districts + world cities), calculation settings, Save vs
  Generate actions kept distinct.
- **సంపూర్ణ జాతకం studio** — D1/D9/D10 charts (North/South/Wheel), transit layer, planet
  inspector, accuracy ledger.
- **Panels** — panchangam & Hindu calendar, marriage matching (36 guna), vastu (plan +
  engineering), varshaphala, dasha vargas, prashna, namakarana, career/marriage/future
  readings, grantha sources, classical AI (RAG over classical corpus; Gemini optional).
- **Family profiles** — session-scoped saved profiles (server-side, atomic writes, limits).
- **Telugu-first UI** with English toggle everywhere.

## Architecture

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — directory map, data flow
(`BirthInput → calculateChart → views`), and how to add a workspace.

- `src/engine/` — pure calculation (ephemeris, dashas, yogas, panchang, places). No UI.
- `src/components/` — one view per workspace (code-split; primary screens stay eager).
- `src/reports/` — book/PDF layer + primary navigation config.
- `server.ts` — Express API: AI interpret/chat (rate-limited, classical fallback without a
  key), profile store, robots.txt/sitemap.xml.

## Configuration

Copy `.env.example` and read it — `GEMINI_API_KEY` (optional; classical RAG fallback
without it), `APP_URL`, `PORT`, rate limits, `JYOTHISHYA_DATA_DIR` (persistent volume for
profiles in production).

## Docker

```bash
docker build -t jyotishyam .
docker run -p 3000:3000 -v jyotishyam-data:/var/lib/jyotishyam jyotishyam
```

## Quality bar

- TypeScript **strict** mode, zero `console.log` in `src/`.
- 20 automated verification suites covering calculation accuracy (fixture epochs,
  convention/DST cases, corruption injection), localization, HTTP limits and the
  customer-report contract.
- Lighthouse-minded shell: PWA manifest, SEO/OG meta, code-split routes, print styles.
