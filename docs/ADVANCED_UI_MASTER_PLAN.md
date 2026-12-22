# Jyotishyam — Advanced UI Master Plan (Astro-Vision+ grade)

> Figma నుంచి డిజైన్ ఫైల్ వచ్చిన తర్వాత ఈ ప్లాన్‌లోని ప్రతి స్క్రీన్ Figma frame తో 1:1 మ్యాప్ అవుతుంది.
> Each screen below maps 1:1 to a Figma frame once the design file is shared.

## 1. Design Tokens (Figma Variables → CSS)

| Token | Value | Use |
|---|---|---|
| `--gold-100 → 500` | #F6E7C4 → #B08E4F | Gold buttons, sigil, accents |
| `--obsidian-900 → 50` | #05060E → #232A44 | App shell dark surfaces |
| `--paper-50 → 200` | #FFFCF7 → #E7E4D5 | Reader/book light surfaces |
| `--teal-500 / violet-500 / rose-500` | #5BBFB5 / #8E79D6 / #E2778F | Tool tile gradients |
| Radius | 12 / 16 / 20px | Cards / panels / modals |
| Shadow | 3-tier (rest / hover / glow) | Depth system |
| Motion | 150ms micro · 280ms lift · 400ms enter | Transitions + keyframes |

## 2. App Shell (top-app grade)

- **Header**: glass blur, brand sigil glow, 3 primary nav pills + tools grid + lang + PDF.
- **Tools drawer**: colorful icon tiles grid (gold/teal/violet/rose), search-first.
- **Mobile bottom nav**: glass bar, big icons + labels; "మరిన్ని" opens full menu.
- **Floating "జాతకం తీయండి" FAB**: appears whenever birth details change (dirty-state),
  gold shine button + current-details summary; dismissible per change.

## 3. Core Flows

### A. Birth details wizard (3 steps, progress bar)
1. వ్యక్తి (name · gender cards ♂/♀ · date · time)
2. స్థలం (city search · popular chips · selected-place summary · custom lat/lng)
3. గణన అమరికలు (tradition · ayanamsa · house · method · DST confirm)
- Live progress bar (0→100%), done-steps get ✓, step dots are jump links.
- Sticky action bar (desktop bottom · mobile ABOVE bottom nav):
  **సేవ్ | వెతకండి | ✨ జాతకం చూడండి (gold) | రద్దు** — sub-labels explain each.

### B. Jathaka book (Astro-Vision style)
- Cover (name · actions: PDF / edit) → **sticky chapter tab bar** (7 chapters) →
  sections: జన్మ వివరాలు · చక్రాలు & గ్రహాలు · భావ పరిశీలన · గ్రహ బలాలు ·
  యోగాలు · దశలు · గమనికలు.
- **Quick "కొత్త వివరాలతో జాతకం" panel** on top: name/date/time/place +
  one big "ఈ కొత్త వివరాలతో జాతకం తీయండి" button → whole book regenerates instantly.

### C. Studio (సంపూర్ణ జాతకం)
- KPI chips band → hero + accuracy ledger → left birth form (3 CTA buttons top AND bottom)
  → right chart stage (D1/D9/D10, N/S/Wheel, transit layer, planet inspector).

## 4. Component Inventory (Figma component → code)

| Figma | Code |
|---|---|
| `Button/Gold`, `Button/Ghost`, `Button/Accent` | `.gold-btn`, `.ghost-btn`, `.reader-button.accent` |
| `Card/Astro`, `Card/Premium` | `.astro-card`, `.premium-card` |
| `Input/Birth`, `Select/Birth` | `.birth-input` |
| `Chip/Place`, `Chip/Profile` | `.birth-chip`, profile rows |
| `Tile/Tool` (4 gradients) | `.tool-tile--1…4` |
| `Bar/Action` (4-up) | `.birth-action-bar` |
| `Fab/Generate` | `.details-fab` |
| `Tabs/Chapter` | `.reader-contents` (sticky) |
| `Progress/Wizard` | `.birth-progress` |

## 5. Icon & Motion System

- Icons: lucide (w-5/w-6, tiles 48px), one icon per action — no icon+emoji duplication.
- Shine sweep on gold CTAs, float on hero icons, pulse ring on active step,
  fade-up on cards/nav, hover lift with gold rim. `prefers-reduced-motion` respected.

## 6. Quality Gates

- `npm run lint` (tsc) + `npm run build` after every UI change.
- Screenshot verification (headless Chromium) for: home, wizard (desktop+mobile),
  book + quick panel, studio, tools drawer, FAB states.

## 7. Figma Integration Roadmap

1. **Read** the design file (frames → screens; styles → tokens; components → inventory).
2. **Diff** against the live app; list mismatches per screen.
3. **Implement** tokens/CSS first, then screens top-down (shell → wizard → book → studio).
4. **Verify** with screenshots vs Figma exports side-by-side.
5. **Comment** progress notes back onto the Figma frames (post_comment).
