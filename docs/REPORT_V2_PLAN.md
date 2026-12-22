# Jyotishyam Report v2 — LifeSign-parity, then superiority (execution plan)

Goal: the Jyotishyam jathaka report must **come out structured like the
competitor's LifeSign report** (18 top-level sections, 112 nested entries —
see `docs/COMPETITOR_LIFESIGN.md`) and then **beat it** on every axis the
big company cannot match: free, Telugu-first, classically cited, verified,
and interactive.

This is the working plan. Items are ordered; each has an owner file set and
acceptance criteria so execution can start without re-reading the benchmark.

---

## 1. Benchmark snapshot (what "the big company" ships)

- **Structure**: 18 top-level sections, 112 nested entries, one linear
  scrollable report with a TOC.
- **Monetization**: BASIC ₹825/mo → PLATINUM ₹2,359/mo; free tier is a
  teaser (date window locked to one month of 2001, PDF/print paywalled,
  "Get Full Access" overlays).
- **Depth highlights**: Shodasavarga table+charts, Ashtakavarga with Trikona
  /Ekadipathya reductions, Drikbala + Shadbala + Bhava Bala, friendship
  charts (permanent/temporary/five-fold), Graha Yuddha + Combustion,
  dated Dasa/Bhukti timeline (2025–2051 screenshots), 12 house-wise
  predictions, dosha + remedies, four favourable-period windows
  (Career/Marriage/Business/House), transit forecast.

## 2. Why we win (positioning — say this in the product, not just here)

| Axis | LifeSign | Jyotishyam |
| --- | --- | --- |
| Price of the full report | ₹825–₹2,359 **per month** | **Free** (PDF export included, no date-window lock) |
| Language | Telugu offered | Telugu-first UI + native script output |
| Sources | none shown | every chapter cites the grantha (BPHS, …) + provenance engine |
| Trust | screenshots | verification suite (jathaka-quality 790 checks, ephemeris 912/912, accuracy ledger in-product) |
| Delivery | static page screenshots | live charts, dasha scrubber, transit slider, WhatsApp summary, interactive book |
| Depth | 18 sections | 21 chapters + Tajika, Avakahada, Pandita Vicharam, KP sookshma nadi (LifeSign has none of these) |

## 3. Master matrix — LifeSign section → Jyotishyam v2

Status: ✅ already at parity/better · 🔶 exists but not surfaced as its own
report section · ❌ missing → backlog id (G#)

| # | LifeSign top-level | Jyotishyam status | v2 work |
| --- | --- | --- | --- |
| 1 | Introduction | ✅ Sampoorna intro + pramana_pattika | — |
| 2 | Panchanga Predictions (day, birth star, thidhi, karana, yoga) | ✅ panchanga_chapters + PanchangaAdvancedView | surface sub-TOC entries under book chapter |
| 3 | First Page (personal data, sunrise, star qualities, yog karaka aruda) | ✅ panchanga_kundali + jaimini karaka | — |
| 4 | Basic Calculations (sayana/nirayana, star lords, rasi+navamsa, bhava, sudarshana) | 🔶 technical book; SudarshanaChakra only in PDF | **G1** render SudarshanaChakra as live chart in book |
| 5 | Upagrahas (Dhumadi, Gulikadi groups, longitudes, rasi chart) | ✅ upagrahaEngine (Dhuma, Gulika…), shown in avakahada/technical | **G2** dedicated nested block "Upagrahas" in book TOC |
| 6 | Jaimini System (karaka, pada, aruda chakra) | ✅ jaiminiCharaDashaEngine + shodashavarga_jaimini | surface Aruda Chakra as named nested entry |
| 7 | Shodasavarga (table, lords, varga bheda, 16 charts) | ✅ D1–D60 views, vargaVimsopaka | **G3** add **VargaBheda** table (per-planet varga conflicts) |
| 8 | Ashtaka Varga (prasthara, table, chart, trikona, ekadipathya) | ✅ ashtakavargaPhalaEngine (+ reductions in PDF) | surface reductions as nested entries |
| 9 | Dasa Periods (summary, dasa/bhukti, paryanthar) | ✅ maha/antar/pratyantar with dates in DashaVargaView | **G4** add **Paryanthar** level (or relabel pratyantar with classical note) to match TOC |
| 10 | Analysis (conjunctions, aspects, friendships, drikbala, shadbala, bhava bala, combustion, graha yuddha) | ✅ shadbalaDeep, grahaAvastha (combustion+war), pandita friendship | — (already deeper) |
| 11 | Yogas | ✅ yogaVicharaEngine chapter | — |
| 12 | General Predictions (12 house-wise) | ✅ dwadasha_bhava chapter | — |
| 13 | Dasa/Bhukti Predictions (dated timeline) | ✅ dasha_kalachakram + dashaGocharaSamanvaya | — |
| 14 | Graha Dosha and Remedies (kuja, rahu/ketu) | ✅ dosha_parihara (kuja dosha, kala sarpa in engines) | — |
| 15 | Remedies (star remedies, dasa remedies) | 🔶 upaya_pariharas exists as one chapter | **G5** split nested entries: **Star Remedies** (nakshatra) + **Dasa Remedies** (dasha-lord) inside chapter |
| 16 | Transit Forecast | 🔶 GocharaView is a tab, not a book chapter | **G6** add "Transit Forecast (గోచారం)" nested entry in book linking gochara + dashaGocharaSamanvaya |
| 17 | Favourable Periods (Career, Marriage, Business, House) | ✅ shipped via `favourablePeriodsEngine.ts` (dasha-bhukti × Jupiter-transit convergence) — Reader chapter, book ch.12, print p.32; golden-value verify checks added | **G7** (biggest gap) see Phase 1 below |
| 18 | AshtakaVarga Predictions | ✅ phala_vivechana + ashtakavarga chapters | — |

**Score after v2: 18/18 sections covered, with 6 chapters LifeSign does not
have (Tajika, Avakahada, Pandita Vicharam, KP Nadi, Grantha Research,
Siddhanta Verifications).**

## 4. Backlog (G1–G7) — concrete work items

### G7 · Favourable Periods section — **Phase 1, do first** — ✅ Done

**As shipped:** dedicated `src/engine/favourablePeriodsEngine.ts` (career/marriage/business/property; significators + qualifying Vimshottari bhuktis + Jupiter-from-Moon windows + ≥30-day convergences; non-guarantee notes), surfaced in the Reader (`favourable` chapter, 2 purposes/page in PDF), the technical book (`favourable_periods` chapter) and print grantha p.32 (36→37 pages, renumbered). The muhurta-activity route below (items 1–2) was superseded by this engine; items 3–4 landed in that form.
The one structural miss. LifeSign sells four dated windows; we must ship
four (plus extras they lack).

1. `src/engine/muhurtaEngine.ts` — add activity **`udyogam` (Career:
   new job, promotion, interview)** to `MUHURTA_ACTIVITIES`, modelled on
   `vyaparam` config: favour strong Budha/Guru + lagna lord, avoid
   `avoidVaras` of a career-start day, standard panchanga purity filters
   (the engine already applies tithi/nakshatra/yoga purity — reuse).
2. `src/engine/shubhaKalaEngine.ts` — add `{ id: 'udyogam', labelTe:
   'ఉద్యోగం / ప్రమోషన్', whyTe: … }` to `ACTIVITIES`.
3. New section in `SampoornaJathakamView` (chapter id
   `favourable_periods`, shown **after** dosha/upaya): four cards —
   ఉద్యోగం · వివాహం · వ్యాపారం · గృహప్రవేశం — each with the next dated
   windows from `computeShubhaKala(chart)` (6 months), score + why-teaser,
   plus cross-link to `life_domains_deep`.
4. Ripples (must update together):
   - `src/components/jathakaBookMeta.tsx` — new chapter entry →
     `JATHAKAM_SECTION_COUNT` 21 → **22**;
   - `scripts/verify-jathaka.ts` line asserting
     `JATHAKAM_SECTION_COUNT === 21` → 22 (golden value, update
     deliberately with the chapter);
   - `src/engine/granthaPageMap.ts` / `ClassicalJathakaPdfDocument` — if
     the book PDF paginates chapters, add the page(s) or state "web only";
   - `scripts/verify-api.ts` untouched (server-side unaffected).
5. Acceptance: `verify:api`, `verify:jathaka`, `verify:shadbala`,
   `verify:festivals` all green; new checks: career activity exists,
   four windows render non-empty for the golden fixture, count = 22.

### G1 · SudarshanaChakra live chart
Move the SudarshanaChakra rendering from `ClassicalJathakaPdfDocument`
into a shared component so the technical book shows it live (PDF keeps
printing it). Acceptance: chapter renders without NaN (pattern of existing
verify-jathaka SSR checks).

### G2 · Upagrahas nested block
Book TOC entry "ఉపగ్రహాలు (Dhumadi · Gulikadi groups)" rendering the
existing `upagrahaEngine` output (longitudes, star/sub lords, rasi chart).
Acceptance: named groups visible, matches engine output.

### G3 · VargaBheda table
New engine helper (in `vargaVimsopakaEngine.ts`): per planet, list
signs where D1 ≠ D9/D10 placements with conflict notes (classical
varga-bheda rules). Acceptance: table has 9 grahas, no empty rows,
verify script extension.

### G4 · Paryanthar Dasa
Either (a) add paryanthar level to `vimshottariDeepEngine` if classically
defined in our sources, or (b) keep pratyantar and add a note in the dasha
chapter that pratyantar IS the paryanthar band of this tradition (avoid
inventing levels). Decide in Phase 1 review against `classicalSources`.

### G5 · Remedies split (Star + Dasa)
Inside `upaya_pariharas` chapter, two nested headings: నక్షత్ర పరిహారం
(nakshatra lord remedies from `upayaPariharaEngine`) and దశా పరిహారం
(current dasha-lord remedies from `mahadashaPhalaEngine`/dasha balance).
Acceptance: both render for the golden chart.

### G6 · Transit Forecast book entry
Nested entry in the book linking to GocharaView + showing the
`dashaGocharaSamanvaya` summary (dasha × transit concordance). Acceptance:
entry present, renders gochara snapshot for current date.

## 5. Phases

| Phase | Items | Why this order |
| --- | --- | --- |
| **P0** (now) | This plan + G7 (Favourable Periods) | only true structural miss; highest perceived value |
| **P1** | G5, G6, G2 (cheap TOC/engine surfacing) | pure surfacing, no new astrology |
| **P2** | G1, G3, G4 (new chart/table/level) | needs new computation + verify additions |
| **P3** | Product positioning: pricing page tiers echo (free vs their ₹825+), FAQ "why free", report cover matching their numbered-section style | after content parity |

## 6. Definition of done (whole plan)

- [ ] All 18 benchmark sections present in the book TOC (as chapters or
      nested entries), 22 chapters total
- [ ] Four favourable-period windows with real dated results, incl. Career
- [ ] `npm run lint`, `npm run build`, `npm run verify` green (verify
      golden values updated deliberately, not weakened)
- [ ] Live preview shows the new section; PDF print path still works
- [ ] This plan's matrix updated to ✅ row by row as items land

## 7. Explicit non-goals

- Copying LifeSign's pricing or their paywalled behaviour (we stay free)
- Screenshot-style static pages (we stay interactive)
- Any astrology rule not traceable to our `classicalSources` /
  `granthaPageMap` citations — no invented levels (see G4)
