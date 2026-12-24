# Jyotishyam — Architecture & Contributor Guide

Quick map of the repo so the next change stays clean and scalable.

## Directory map

| Path | What lives there |
|---|---|
| `src/engine/` | **Pure calculation & data** — ephemeris, dashas, yogas, panchang, place atlas. No UI. Every engine file exports plain functions over `BirthInput`. |
| `src/components/` | **Views** — one file per screen/workspace (`HomeView`, `ReaderBirthDetails`, `ReaderJathakamView`, `VastuEngineeringPlanView`…). Co-located CSS allowed (`home.css`). |
| `src/reports/` | Book/PDF layer — `reader.css` (book + birth-form styles), `readerNavigation.ts` (primary workspace ids), `readerReport.ts`. |
| `src/premium/` | Consultation styling + premium shell CSS. |
| `src/agents/`, `src/utils/` | Agent validation, PDF export helpers. |
| `docs/` | Design + architecture documents. |

## Data flow

```
BirthInput (name, date, time, place → lat/lng/tz)
   └─ calculateChart(input, tradition)   [src/engine/ephemeris.ts]
        └─ chart object → every view reads it
```

- `birthInput` state lives in `src/App.tsx` and is the **single source of truth**.
- Any screen that edits details calls `setBirthInput` (see `HomeView.onQuickGenerate`,
  `ReaderBirthDetails.onApply`, `ReaderJathakamView.onUpdate`).
- The dirty-state FAB compares `birthInput` against the last-applied JSON.

## Adding a new workspace (4 steps)

1. Add the id to the `ActiveWorkspaceTab` union in `src/App.tsx`.
2. Add a `navItems` entry (labelTe/shortTe/labelEn/icon) in `src/App.tsx`.
3. Render it: `{activeTab === 'your_id' && <YourView … />}` next to the other tabs.
4. Optional: add it to `CUSTOMER_WORKSPACES` (`src/reports/readerNavigation.ts`) to make it
   a primary nav pill / bottom-nav tab, or to `QUICK_TOOLS` in `HomeView.tsx` to show it
   on the home tools grid.

## Styling conventions

- Tokens & utilities: `src/index.css` (Tailwind v4 + premium polish layer).
- Book & birth form: `src/reports/reader.css` (`birth-*`, `reader-*`).
- Home screen: `src/components/home.css` (`home-*`), loaded via `@import` in `index.css`.
- Reuse before adding: `.gold-btn`, `.ghost-btn`, `.birth-input`, `.birth-chip`,
  `.tool-tile--1…4`, `.premium-shine`, `.gradient-text-animated`.

## Home screen content

`HomeView.tsx` owns all home copy and the quick tools grid (`QUICK_TOOLS`). The top card is
the product promise: **date + time + place → jathakam in one click**. Keep it the first
thing a visitor sees; keep the Save-vs-Generate note accurate.

## Verification workflow

```bash
npm install
./node_modules/.bin/tsc --noEmit     # never `npx tsc`
npm run build
npm run dev                          # http://localhost:3000
```

Screenshot-audit recipe (headless Chromium): `npm i -D puppeteer-core @sparticuz/chromium`,
extract `al2023.tar.br` libs to `/tmp/al2023-lib/lib`, run puppeteer with
`LD_LIBRARY_PATH=/tmp/al2023-lib/lib`. Remove the tooling from `package.json` afterwards.
