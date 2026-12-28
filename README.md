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

## Run it locally like a desktop app (సొంత కంప్యూటర్‌లో సాఫ్ట్‌వేర్‌లా)

Works on Windows, macOS and Linux — everything (charts, dashas, PDF export) runs on your own
machine; no cloud account needed. AI interpretation is optional (see Configuration).

**One-time setup**

```bash
git clone <repo-url> && cd jyothishyam-pednota
npm install
```

**Then, every time — double-click**

| OS | File to double-click |
|---|---|
| Windows | `Jyotishyam.bat` |
| macOS | `Jyotishyam.command` (first time: right-click → Open) |
| Linux | `jyotishyam.sh` |

Or from a terminal:

```bash
npm run app              # builds if needed, starts the server, opens an app-style window
npm run app -- --rebuild # force a fresh build first
npm run app -- --no-open # server only (no browser window)
PORT=8080 npm run app    # run on a different port
```

`npm run app` starts the production server (mode `NODE_ENV=production`, serving `dist/`),
waits until it answers, then opens the app in a **chromeless app window** (Chrome/Edge/Brave
`--app=` mode) so it looks like installed software rather than a browser tab. Closing the
window and pressing `Ctrl + C` stops the server cleanly. If the default port is busy, the next
free port (3001, 3002 …) is picked automatically.

**Data location:** saved birth profiles live in `data/profiles.json` inside the project folder
(override with `JYOTHISHYA_DATA_DIR=/path/to/folder`), and PDF downloads go to your normal
Downloads folder — nothing leaves the machine.

### Privacy — one person, one machine (ప్రైవేట్, ఒక్కరే వాడేది)

Both `npm run app` and `npm run dev` bind to **127.0.0.1** only, so nobody else on your
Wi‑Fi/office network can open it (and the dev server's known RCE advisory never applies). Everything (charts, dashas, PDF rendering) runs in your browser; without
`GEMINI_API_KEY` nothing leaves the machine. To put a password in front of the whole app:

```bash
JYOTHISHYA_AUTH='user:<your-strong-password>' npm run app
```

`HOST=0.0.0.0` opts into network exposure (only do this behind a firewall/proxy). VM and
cloud setups — Cloudflare Tunnel, Caddy HTTPS, systemd auto-start, backup and a security
checklist — are in **[`docs/PRIVATE-DEPLOYMENT.md`](docs/PRIVATE-DEPLOYMENT.md)** (Telugu).

### Make it feel permanent

- **Windows:** right-click `Jyotishyam.bat` → *Send to* → *Desktop (create shortcut)*, then
  rename it "జ్యోతిష్యం" and change the icon.
- **macOS:** drag `Jyotishyam.command` to the Dock.
- **Linux:** create a `.desktop` launcher pointing at `jyotishyam.sh`.
- Optional: the app ships a web manifest, so Chrome/Edge → ⋮ → *Install app* also works
  once the server is running.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Development server (`server.ts` + Vite) |
| `npm run app` | **Local desktop app** — build if needed, production server, app-style window |
| `npm run app:rebuild` | Same, forcing a fresh build |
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

## Agents & skills (in-app, deterministic)

The Agent Studio runs **9 agents · 21 skills · 11 workflows** on the existing
calculation engines. No model computes positions or dates; every finding cites
an evidence id, and a review skill checks the run before it is shown.

| New in v1.3.0 | What it does |
|---|---|
| ముహూర్త నిపుణుడు (`muhurta`) | Panchanga/muhurta windows for a purpose and place; “no suitable window” is a valid answer |
| సలహా నిపుణుడు (`guidance`) | Optional, source-backed remedies plus prashna, naming and vastu — never fills in missing inputs |
| తెలుగు వివరణకర్త (`explainer`) | Plain Telugu/fact-only sentences (one evidence id per sentence) and a WhatsApp/PDF share summary |

`ఆధార సమీక్షకుడు` also runs a **safety review**: certainty claims, death/disease
predictions and purchase pressure are flagged in Telugu and English, with safer
wording; a high-severity flag blocks the share text. Share text excludes birth
details unless the reader ticks the option.

Reports: `docs/AGENTS-SKILLS-AUDIT.md` (audit + expansion) and
`docs/P1-DEPLOY.md` (container bind + rate limits).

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
docker run -p 3000:3000 -v jyotishyam-data:/app/data jyotishyam
```

## Quality bar

- TypeScript **strict** mode, zero `console.log` in `src/`.
- 20 automated verification suites covering calculation accuracy (fixture epochs,
  convention/DST cases, corruption injection), localization, HTTP limits and the
  customer-report contract.
- Lighthouse-minded shell: PWA manifest, SEO/OG meta, code-split routes, print styles.
