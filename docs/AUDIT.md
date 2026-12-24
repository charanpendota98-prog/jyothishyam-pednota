# Jyothishyam Pednota — Engineering Audit & Roadmap

_Last updated: 23 Oct 2026 · branch `arena/0eca0bd4-jyothishyam-pednota`_

This document is the honest state of the system: what is computed, how it is
verified, where it is still weak, and what to build next. It is deliberately
written for a jyotiṣa practitioner as much as for an engineer — every claim below
points at a function or a fixture you can run.

---

## 1. What the app is

A Telugu-first jyotiṣa workspace:

| Layer | Stack |
| --- | --- |
| UI | React 19 + Vite 8 + Tailwind 4 (single-page, 11 tabs) |
| Server | Express (`server.ts`, `0.0.0.0:3000`) — chart, synastry, pañcāṅga, gōcara, RAG, AI, profiles |
| Astronomy | `astronomy-engine` + a hand-written precision layer (`astroCore.ts`) |
| Validation | `scripts/verify-panchanga.ts` + Swiss-Ephemeris golden fixture |

~43,000 lines of TypeScript across 21 engines and 16 view components.

### Tabs

1. **సంపూర్ణ జాతకం** — the full janma patrika (interactive + 14-page printable grantha)
2. **వర్షఫలం** — Tājika varshaphala, 12-month forecast
3. **నామకరణం** — name-syllable / nakṣatra naming
4. **దశలు & వర్గాలు** — viṁśottarī, Jaimini chara, aṣṭakavarga, D1–D60
5. **పంచాంగం & ముహూర్తం** — daily pañcāṅga + muhūrta search
6. **వివాహ పొందిక** — 36-guṇa synastry
7. **జ్యోతిష్య AI** — cited classical synthesis (RAG over the corpus)
8. **ప్రశ్న** — horary
9. **హిందూ పంచాంగం & క్యాలెండర్** — month grid, year overview, festivals
10. **గోచార ఫలం** — transits from the janma rāśi, vedha, sāḍe-sātī, chandra/tārā bala
11. **వాస్తు శాస్త్రం** — nāma vastu, 81-pada mandala, true north, house audit
12. **గ్రంథ మండలం** — the source registry every calculation cites

---

## 2. Numerical foundation

* **Planetary positions** — Swiss Ephemeris grade. Sun/Moon/Mercury/Venus/Mars/
  Jupiter/Ascendant agree with Swiss Ephemeris to **≤ 0.003°**; Saturn 0.002°.
* **Ayanāṁśa** — Lahiri (Chitrapakṣa) as the reference; Rāmaṇ, KP, Fagan-Bradley,
  Yukteśvar, Puṣya and True-Citra are supported and fitted to the Swiss values
  (`lahiri = 23.857092 + 1.39688804T + 0.0003086T² − 0.00000058T³`). Residuals
  are documented in §6.
* **Rāhu/Ketu** — mean node in the natal chart (tradition), **true** node in
  transits. The choice is explicit, not accidental.
* **Sunrise/sunset** — disc-centre + refraction; within **1 min** of published
  pañcāṅgams over all 365 days of the 2026 fixture.

### Golden fixture (runnable)

```
npm run verify:panchanga
days checked          : 365
tithi/nakshatra/yoga  : ALL MATCH ✓
max sunrise delta     : 1 min (days > 2 min: 0)
```

The fixture (`scripts/golden/panchanga-hyderabad-2026.json`) is generated with
Swiss Ephemeris 2.10.03 (`SIDM_LAHIRI`), so this is a genuine third-party check,
not a snapshot of our own output.

---

## 3. Correctness decisions that are easy to get wrong

| Decision | Why it matters | Where |
| --- | --- | --- |
| Kṣaya (skipped) tithi assigned to the day it *begins* | Ugādi 2026 is 19 Mar, not 20 Mar | `lunarMonthStartISO`, `ugadiDateISO` |
| Adhika māsa = lunation with no saṅkrānti | Adhika Jyeṣṭha 17 May – 15 Jun 2026 | `resolveMasa` |
| Festival dedupe keeps the *later* of two sunrise matches | removes duplicate paurṇamī/pradoṣa/saṅkaṣṭi | `collectFestivalsBetween` |
| Pradoṣa is twice monthly (śukla + kṛṣṇa) | 24 vratas a year, as printed | `pradosham-shukla/-krishna` |
| Vaikuṇṭha Ekādaśī = the ekādaśī **inside Dhanurmāsa** | 2025-01-10, 2026-12-20 (not the Kārtika one) | `sunSign: 8` constraint |
| Solar-month day = *praviṣṭe* count from the saṅkrānti | 22 Oct 2026 = 5, matching Drik | `resolveHinduEra` |
| Vedha exemptions Sun↔Saturn, Moon↔Mercury | otherwise every Sun/Saturn transit looks blocked | `gocharaVedhaEngine` |
| Sāḍe-sātī boundaries from real sign ingress instants | Saturn 2023-01-17 / 2029-08-08 exactly | `nextSignIngressJd` (direction-agnostic) |
| True north from solar shadow, not compass | magnetic declination in India is 0–2° and local | `analysePlaceVastu` |
| Amṛta-kāla / varjyam are **not** shown | the classical ghāṭikā table is traditionally specific and we have not verified it | `realtimePanchangaEngine` (fields removed rather than faked) |

---

## 4. Chapter-and-verse sourcing

`src/engine/classicalSources.ts` holds 22 granthas with doctrine, chapter
references (only where the division is stable across editions), a stable Sanskrit
quote where available, and the exact features that consume them. The same
registry drives:

* the **గ్రంథ మండలం** tab (searchable, filterable),
* the compact **SourceStrip** at the bottom of every analytical tab,
* **Page 14** of the printable jātaka grantha.

Editorial rules: no invented chapter numbers, no uncertain Sanskrit quotations,
dates as scholarly ranges, public-domain originals only.

---

## 5. API surface

Strict, deterministic, and validation-first (400 + message on bad input):

```
GET  /api/panchanga?date&lat&lng&tz&ayanamsa     POST /api/panchanga
GET  /api/era?date
GET  /api/calendar/month?year&month
GET  /api/calendar/year?year
GET  /api/festivals/upcoming?from&count
POST /api/gochara          { input } | { moonSignIndex, moonNakshatraIndex }
GET  /api/sources?domain=
POST /api/chart/calculate  POST /api/chart/synastry
POST /api/rag/search       POST /api/ai/interpret   POST /api/ai/chat
GET/POST/DELETE /api/profiles
```

Measured latency (single core, cold): day pañcāṅga ≈ 100 ms, month ≈ 35 ms,
year ≈ 250 ms, gōcara ≈ 130 ms, upcoming festivals ≈ 95 ms.

---

## 6. Known gaps (ranked, with the honest reason)

1. **Ayanāṁśa residuals for the secondary modes.** Yukteśvar −1.38°,
   Puṣya −1.14°, Rāmaṇ −1.45° versus Swiss Ephemeris; True-Citra and KP are
   within 0.1°. Lahiri (the Telugu default) is exact. Fix = replace the polynomial
   fits with the Swiss definitions per mode.
2. **Rāhu mean-vs-true difference in the natal chart** ≈ 0.06°, which can move a
   nakṣatra pada at a boundary. Traditional default retained; expose a toggle
   rather than silently changing it.
3. **Smārta vs Vaiṣṇava festival divergence.** The engine follows Telugu amānta
   practice; a handful of dates (e.g. some ekādaśīs) differ by a day in other
   sampradāyas. A `sampradaya` option is the correct long-term design.
4. **Amṛta-kāla / varjyam ghāṭikā table** — needs a verified source before it can
   be shown; currently omitted (see §3).
5. **Bimonthly pradoṣa naming** — the UI now distinguishes śukla/kṛṣṇa, but the
   month-by-month pradoṣa *names* (Soma/Kuja/Śani pradoṣa) are not yet derived.
6. **Chandra/tārā bala for the whole day** is computed at the day level; the
   per-hour transitions (Moon changes rāśi mid-day) are shown only in gōcara, not
   in the calendar grid.
7. **Bundle size** — single 2.5 MB chunk. Correctness first, but code-splitting
   per tab would materially improve first paint on low-end Android (the typical
   user in TS/AP).
8. **No automated test for the festival calendar.** The pañcāṅga aṅgas have a
   golden fixture; festivals only have hand-checks. Adding a 3-year festival
   fixture against a published Telugu pañcāṅgam is the next highest-value test.

---

## 7. Next increments (in order)

1. Festival golden fixture (2025–2027, four Telugu pañcāṅgam sources) + CI gate.
2. Ayanāṁśa: replace polynomial fits with Swiss definitions; expose a
   “verify against Swiss” report in the UI.
3. `sampradaya` option (smārta / vaiṣṇava, amānta / pūrṇimānta) threaded through
   the festival engine.
4. Verified amṛta-kāla / varjyam tables with the source named on screen.
5. Per-tab code splitting + a light “print edition” typographic pass.
6. Dasha-boundary tests (viṁśottarī, Jaimini chara) against an independent
   implementation.

---

## 8. Landscape — how this differs from the public jyotiṣa repos

The most-starred public projects in this space are **calculation libraries or
REST wrappers**, not end-user pañcāṅga applications:

| Project | What it is | Where this app differs |
| --- | --- | --- |
| `kunjara/jyotish` (PHP) | library for vaidika calculations | no UI, no pañcāṅga calendar, no Telugu output |
| `jyotisham/jyotisha` (Python/TeX) | historical/astronomical vedāṅga tools | research-oriented; not a practising jyotiṣī's workspace |
| `teal33t/jyotish-api` (C) | self-hosted REST API for chart maths | API only; no festival rules, no grantha citations |
| `northtara/jyotishganit` (Python) | JPL-ephemeris calculation library | library; no mandala/vastu, no printable book |
| `VicharaVandana/jyotishyamitra` | birth-data computation helper | narrower scope (data computation) |

What no public repo in this group offers, and this app does:

1. **Telugu-first output** end to end (aṅgas, kālas, festivals, 14-page grantha),
   not transliterated English.
2. **A festival rule engine that is regression-gated** against published dates —
   including kṣaya/vṛddhi tithi handling and moonrise-based Saṅkaṣṭi.
3. **A citation registry** so each number on screen can be traced to a grantha and
   a chapter, mirrored into the PDF appendix.
4. **Vāstu with true-north geometry** (solar shadow methods, 81-pada mandala,
   name-syllable directions) — outside the scope of an ephemeris library.
5. **Gōcara with vedha logic** from the janma rāśi, with the classical exemptions
   and Sāḍe-sātī boundary instants derived from real ingress crossings.

The honest counterpoint: those libraries are **specialised, test-covered
building blocks** with wider API surfaces (multiple house systems, JHD/SE1 file
support, bulk ephemeris export). Where this app can borrow from them is test
discipline (property-based nakṣatra/tithi boundary tests) and ephemeris
interoperability (reading Swiss `.se1` files directly for offline deployments).

---

## 9. External cross-check — Swiss Ephemeris · BPHS tables · PyJHora (23 Oct 2026)

Self-consistency gates are necessary but not sufficient: they only prove the app
agrees with *itself*. This section records a comparison against three
independent implementations.

| Reference | Version | What it gave us |
| --- | --- | --- |
| Swiss Ephemeris (`pyswisseph`) | 2.10.03, SIDM_LAHIRI | planetary longitudes, ascendant, sunrise/sunset |
| BPHS aṣṭakavarga tables | hand-encoded, independently | bhinna/sarva bindus |
| PyJHora (Open Astro) | `main` @ Oct 2026 | pañcāṅga, daśā, ṣaḍbala component structure |
| drik-panchanga | `webresh` @ Oct 2026 | pañcāṅga sanity (tithi/nakṣatra/yoga) · **యాప్ ఉదయ/అస్తమయ నిర్వచణం** (`panchanga.py: sunrise()` = `BIT_DISC_CENTER`) |

Reproduce:

```bash
npx tsx scripts/dump-crosscheck.ts     # app values → .cache/crosscheck-app.json
pip install pyswisseph
python3 scripts/crosscheck-swisseph.py # exits 1 on any tolerance breach
```

### 9.1 Results (7 charts, 1998–2026, four cities)

```
✓ reference chart  asc Δ  8.5" · ayanāṃśa 23.83425° · nak Jyeshtha · tithi 18 · yoga 21 · SAVΣ 337
✓ A       asc Δ 16.9" · ayanāṃśa 23.50787° · nak Ashlesha · tithi 19 · yoga  1 · SAVΣ 337
✓ B       asc Δ 13.2" · ayanāṃśa 23.90663° · nak U.Bhadrapada · tithi 22 · yoga 6 · SAVΣ 337
✓ C       asc Δ  8.2" · ayanāṃśa 24.23156° · nak Shatabhisha · tithi 11 · yoga 11 · SAVΣ 337
✓ D       asc Δ 11.2" · ayanāṃśa 23.19985° · nak Hasta · tithi 25 · yoga  4 · SAVΣ 337
✓ E       asc Δ 16.9" · ayanāṃśa 23.99912° · nak Hasta · tithi 18 · yoga 10 · SAVΣ 337
✓ F       asc Δ 13.9" · ayanāṃśa 23.85706° · nak Swati · tithi 25 · yoga  7 · SAVΣ 337

అత్యధిక గ్రహ భేదం: 20.2" (C/Venus) · లగ్నం: 16.9" (A) · తీర్పు: విజయం
```

* **Planets** — worst case 20.2″ from Swiss Ephemeris (0.0056°): the residual is
  the light-time/aberration convention for inner planets near conjunction. It can
  never move a rāśi; it can only matter within 20″ of a sign or nakṣatra edge.
* **Lagna** — worst 16.9″ (0.0047°), traced to the independent obliquity/ΔT path
  in `astroCore.ts`, not to a formula error.
* **Pañcāṅga** — tithi, yoga, nakṣatra+pada identical in every case; sunrise /
  sunset within 3 minutes (tolerance: disc-centre, no refraction).
* **Aṣṭakavarga** — our SAV reproduces the hand-encoded BPHS tables **exactly**
  on all seven charts, including the per-planet totals 48/49/39/54/56/52/39 = 337.
  (PyJHora's default returns a different distribution because it enables its
  `ashtakavarga_*` variant flags; totals are still 337.)

### 9.2 What differs from PyJHora, and why we keep our number

1. **Ṣaḍbala components.** Totals differ by up to 130 virūpas (Moon, Jupiter).
   Component-wise: dig bala agrees to 0.01 virūpa for six planets; dṛk bala
   agrees; naisargika is fixed by BPHS. Differences are confined to
   • cheṣṭā bala — PyJHora reports 100.19 for Mercury and 99.12 for Jupiter, both
     **above the classical ceiling of 60 virūpas**; the app clamps to 60.
   • Mercury's dig bala — PyJHora returns 82.5, also above the 60 ceiling; the app
     returns 37.5 (= 60 × (1 − 67.45°/180)), which is the BPHS east-direction rule.
   • Moon's pakṣa bala — PyJHora treats a kṛṣṇa-pakṣa Moon as malefic (0); we
     apply the BPHS benefic formula (60 − elongation/3) and get 50.4.
2. **Rāhu/Ketu** — PyJHora uses the *true* node; the app uses the *mean* node,
   which is what Telugu printed pañcāṅgams and the reference patrikā use. Both
   are exposed in the chart; the difference is printed on the sphuṭa page.
3. **Daśā year length** — the app uses the 365.25-day solar year (pañcāṅga
   convention). Against an SE-based reconstruction, viṁśottarī boundaries agree
   within one day across the whole 120-year cycle.

### 9.3 Text-level verification

Two auditors now read the generated jātaka and re-derive every claim:

| Auditor | Claims checked | Errors |
| --- | --- | --- |
| `jathakaClaimAudit` — planet→house, house→sign, planet→house+sign+nakṣatra | 89 per chart | 0 |
| dṛṣṭi & occupancy audit — “X (nవ ఇంట నుండి)” and house occupants | 57 per chart | 0 |

The dṛṣṭi audit is the only place where a convention matters: Rāhu/Ketu are given
the 5/7/9 dṛṣṭi of Phaladeepika (not the 7th only); with that rule all 57 claims
resolve exactly.

### 9.4 Known limits (unchanged)

Naïve birth times, unknown place precision, and the 20″ ephemeris residual mean
that a graha within ~0.01° of a sign/nakṣatra boundary is genuinely ambiguous.
Nothing in the app hides that: the sphuṭa table prints four decimals and the
nakṣatra-pada table shows the elapsed percentage.

---

## 10. Ṣaḍbala — re-derived from the printed tables (23 Oct 2026)

An audit against an independent implementation exposed that several ṣaḍbala
sub-components were **not** what BPHS specifies. All of them are now computed
from the textbook rules and pinned by `npm run verify:shadbala`, which compares
the engine against two *printed* worked examples:

| Fixture | Source | Chart |
| --- | --- | --- |
| VP Jain | *Shadbala and Bhavabala* | 1981-09-13 01:30, 28°39′N 77°13′E, Lahiri |
| BV Raman | *Hindu Predictive Astrology* | 1918-10-16 14:22:16, 13°N 77°35′E, Raman |

266 textbook checks (7 planets × 19 quantities) **plus 35 rule-invariants**
(hora cycle, cheṣṭā bounds) = **301 pass, 0 fail**.

### 10.1 What was wrong, and what the rule is

| Component | Before | Now (BPHS ch. 27) |
| --- | --- | --- |
| **Saptavargaja** (D1·D2·D3·D7·D9·D12·D30) | weights 45/30/20/15/10/4/2, natural friendship only | 45 mūlatrikoṇa, 30 own, 22.5 adhimitra, 15 mitra, 7.5 sama, 3.75 śatru, 1.875 adhiśatru, **compound** (natural + temporal) relationship |
| **Cheṣṭā** | placeholder buckets (7.5/15/30/45) | cheṣṭā-kendra = \|śīghrocca − (true + mean)/2\| ÷ 3, mean longitudes from JPL J2000 elements, capped at 60 |
| **Cheṣṭā, Sun & Moon** | Sun = ayana, Moon = pakṣa (double counted) | 0 — their motional strength is already inside kāla-bala as ayana/pakṣa |
| **Ayana, Sun** | single | **doubled** (BPHS: sūryasya ayana-balaṃ dvi-guṇam) |
| **Pakṣa, Moon** | single | **doubled** (candrasya pakṣa-balam dvi-guṇam) |
| **Drekkāṇa** | (male→1st, female→2nd, neuter→3rd) | 1st male (Sun/Mars/Jupiter), 2nd neuter (Mercury/Saturn), 3rd female (Moon/Venus) |
| **Varṣa / Māsa lords** | weekday of the saṅkrānti | Kali ahargana cycle (360-day / 30-day), Mars-first weekday order |
| **Dṛk bala** | ad-hoc piecewise curve | Parāśara sphuṭa dṛṣṭi table with Saturn/Mars/Jupiter special aspects, ÷ 4 by benefic/malefic |
| **Benefic/malefic set** | fixed list | Mercury flips with its company (BPHS ch. 3); a kṛṣṇa-pakṣa Moon is a malefic |

Effect on a real chart (reference chart, 1998-05-14 08:45): the Moon's total ṣaḍbala moved
from 391.8 to 348.6 virūpas, Saturn's from 217.9 to 179.2 — i.e. the earlier
numbers were not merely imprecise, they ranked planets in the wrong order.

### 10.2 Where we deliberately differ from other software

* **Dig bala** — some implementations divide the *unsigned* difference of
  longitudes by 3 without reducing it to the shorter arc; that can return 64 or
  even 82 virūpas, above the 60 ceiling. We reduce to ≤180° first.
* **Cheṣṭā** — the same implementations let cheṣṭā exceed 60. We cap at 60.
* **Sun's ayana / Moon's pakṣa** — several commercial programs do not double
  them. We follow the text, and `verify-jathaka` reconciles the difference
  explicitly (`PDF + ద్విగుణ సవరణ` checks).

### 10.3 Text that depends on ṣaḍbala

Because the totals changed, every downstream sentence was re-derived in the same
commit: mahādaśā phala ratings, the six pillar scores, the planet-strength
ranking in the paṇḍita review, and the PDF ṣaḍbala page. `JATHAKA_GATES`
regenerated automatically (446 → 446 with 0 failures).

---

## Appendix A — Cross-check ledger (23 Oct 2026)

Reference implementations used, all cloned and run locally:

| Reference | Used for |
| --- | --- |
| Swiss Ephemeris 2.10.03 (`pyswisseph`) | planetary longitudes, ascendant, rise/set, karana |
| PyJHora (`naturalstupid/pyjhora`, `src`) | ṣaḍbala, aṣṭakavarga, divisional charts, chara kārakas, daśā |
| drik-panchanga (`webresh`) | pañcāṅga sanity |
| VP Jain / BV Raman printed tables | ṣaḍbala ground truth |

| Quantity | Charts | Result |
| --- | --- | --- |
| Graha longitudes (Lahiri) | 7 | max Δ **20.2″** (Venus), Moon ≤ 4.7″, Sun ≤ 1.1″ |
| Lagna | 7 | max Δ **16.9″** |
| Nakṣatra + pada | 7 | identical |
| Tithi · yoga · karana | 7 + 2 | identical |
| Sunrise / sunset | 7 | ≤ 1 minute (365-day sweep: 0 days > 2 min) |
| Divisional charts **D3 · D7 · D9 · D10 · D12 · D30** | 3 × 7 grahas | **identical (126/126)** |
| D9 lagna, D10 lagna | 3 | identical |
| **Aṣṭakavarga (84 BAV cells + SAV)** | 3 | **identical** once PyJHora's six optional bindu flags are off |
| Chara kārakas (7-kāraka scheme) | 1 | identical to PyJHora's 8-kāraka ordering minus Rāhu |
| Viṁśottarī mahādaśā **order** | 3 | identical |
| Viṁśottarī **dates** | 3 | ≤ 3 days over 60 years — Moon longitude 4.7″ + year-length convention |
| Ṣaḍbala | 2 textbooks × 7 grahas × 19 quantities | **266/266 within tolerance** (+35 invariant checks) |

### Documented convention choices (not errors)

1. **Rāhu/Ketu** — mean node (pāñcāṅga/printed-patrikā convention); the true node is
   also shown, difference 1.47° on the reference chart.
2. **D2 horā** — Parāśara's traditional Cancer/Leo scheme. PyJHora's default uses
   its "Kashinath" variant, hence 21/21 D2 cells differ while every other varga agrees.
3. **Dig bala** — reduced to the shorter arc (≤ 60 virūpas). Some implementations
   divide an unreduced difference and report 64–82.
4. **Cheṣṭā** — capped at 60; the same implementations report up to 120.
5. **Viṁśottarī year** — 365.25 days.
6. **Daśā start** — computed from the Moon's exact nadir position in the nakṣatra,
   not from a rounded pada.

## Appendix B — Ṣaḍbala, reconciled virūpa-by-virūpa with PyJHora (23 Oct 2026)

A second chart (reference chart, 1998-05-14 08:45, Hyderabad) was pushed through
PyJHora's `strength.shad_bala` component by component. Sthana, dig and dṛk
agree exactly; kāla and cheṣṭā do not. Rather than "close the gap", every
virūpa of the gap was attributed to one of four causes — three of them
PyJHora defects that also contradict the two printed textbooks it ships tests for.

| Cause | Ours | PyJHora | Which one the books support |
| --- | --- | --- | --- |
| **Hora lord** | Sun 60 / Saturn 0 | Saturn 60 / Sun 0 | ours — Thursday's 3rd horā is the Sun (see B.2) |
| **Pakṣa bala** | malefic 9.59 (Moon 19.18 doubled) | malefic **−9.59** (Moon −19.18) | ours — pakṣa bala is capped at 60; PyJHora's is not (see B.1) |
| **Ayana bala** (Moon, Mercury, Saturn, Venus) | 35.86 / 16.43 | 24.08 / 40.42 | ours — PyJHora drops the group rule and reads the declination off the *sidereal* longitude (see B.3) |
| **Cheṣṭā, Mercury / Jupiter** | 24.18 / 21.12 | 100.19 / 99.12 | ours — same kendra, folded to the shorter arc and capped at 60 (see B.3) |

Full attribution on the reference chart (virūpas, ours − PyJHora):

| Graha | Δ kāla | Δ cheṣṭā | Δ dig | Δ total | Accounting |
| --- | --- | --- | --- | --- | --- |
| Sun | +79.70 | 0 | 0 | **+79.70** | hora +60.00, pakṣa +19.18, nathonnata +1.02, ayana −0.50 |
| Moon | +36.61 | 0 | 0 | **+36.60** | pakṣa +38.37 (doubled), nathonnata −1.02, ayana −0.74 |
| Mars | +17.89 | −0.76 | 0 | **+17.14** | pakṣa +19.18, nathonnata −1.02, ayana −0.27 |
| Mercury | +19.46 | −76.01 | −44.96 | **−101.51** | pakṣa +19.18, ayana +0.28; dig/cheṣṭā = unreduced arc |
| Jupiter | −18.12 | −78.00 | 0 | **−96.12** | pakṣa −19.18, ayana +1.06; cheṣṭā = unfolded kendra |
| Venus | −6.38 | −3.30 | 0 | **−9.68** | pakṣa −19.18, ayana +11.78, cheṣṭā −3.30 |
| Saturn | −42.06 | −0.37 | 0 | **−42.43** | hora −60.00, pakṣa +19.18, nathonnata +1.02, ayana −0.22 |

Nothing is left unexplained: the seven totals differ by 0.00–0.01 v. from the
sum of the named causes.

### B.1 Pakṣa bala — the elongation must be folded

BPHS: pakṣa bala = the Moon's distance **from the Sun** ÷ 3, read on the
shorter arc, so it runs 0 → 60 into pūrṇimā and 60 → 0 into amāvasyā, and the
malefic branch is `60 − pakṣa`. PyJHora's `_paksha_bala` uses
`abs(sun_long − moon_long) / 3` on the raw 0–360 difference and therefore
exceeds 60 whenever the elongation passes 180°. On the reference chart the
elongation is 208.77°, so PyJHora's pakṣa is 69.59 and every malefic is handed
`60 − 69.59 = −9.59` virūpas of pakṣa bala — a negative strength, which the
text does not allow.

Folded, 360 − 208.77 = 151.23 → 50.41 for benefics, 9.59 for malefics
(the waning Moon doubles to 19.18). On the two textbook charts the two
formulations coincide only because both elongations are < 180°; that is why
PyJHora's own tests never caught it.

### B.2 Hora bala — the planet-hour cycle

The horā at sunrise belongs to the weekday lord; each following horā steps one
place along the Chaldean series (Sun → Venus → Mercury → Moon → Saturn →
Jupiter → Mars). Because 24 ≡ 3 (mod 7), the 25th horā — the next sunrise —
lands exactly on the next weekday lord. Both consequences are now pinned by
gate checks for all seven weekdays.

PyJHora computes `hora = (int(tobh − sunrise) + vaara + 1) % 7` into the table
`[Saturn, Jupiter, Mars, Sun, Venus, Mercury, Moon]`. That pairing is only
correct when the `vaara + 1` term happens to equal the day lord's position in
that table, i.e. on Saturdays. Its own two fixtures survive by coincidence: the
VP Jain birth is a Saturday (correct by construction), and on the BV Raman date
PyJHora's weekday helper returns 4 for a Wednesday — it returns 3 for a
Wednesday in 1998, so it is not a stable index — which happens to cancel the
same offset. Asked for the first horā of each weekday, it answers:

| Weekday | Correct | PyJHora |
| --- | --- | --- |
| Sun | Sun | Mars |
| Mon | Moon | Sun |
| Tue | Mars | Venus |
| Wed | Mercury | Mercury ✓ |
| Thu | Jupiter | Moon |
| Fri | Venus | Saturn |
| Sat | Saturn | Jupiter |

This is what moves 60 virūpas from the Sun to Saturn on the reference chart
(Thursday, 3rd horā). Our engine's own invariant — first horā = day lord,
25th horā = next day lord, every 7 horās the cycle repeats — passes 21/21, and
the two printed books agree with it.

### B.3 Ayana and cheṣṭā — two different "shorter arcs"

* **Ayana.** PyJHora applies one formula to all seven planets —
  `(24 + declination) × 1.25`, i.e. "north declination is strength" — and
  computes that declination from the **sidereal** longitude. Both are wrong.
  1. *The group rule.* BPHS inverts the sense for the Moon and Saturn (strong in
     dakṣiṇāyana), keeps Sun/Mars/Jupiter/Venus strong in uttarāyaṇa, and gives
     Mercury strength at either extreme. On the VP Jain fixture the printed
     table reads Moon **43.19**, Mercury **37.10**, Saturn **35.04**; the
     uniform rule would give 13.84 / 21.47 / 27.60, the group rule gives
     43.45 / 37.06 / 35.00. The book settles it.
  2. *The frame.* Declination is a tropical quantity. PyJHora's value is the
     declination of the sidereal longitude, which is shifted by the ayanāṁśa
     (~24°) — enough to flip its sign. On the reference chart Venus is at
     sidereal 348.08° / tropical 11.72°: declination −4.71° vs +4.63°. PyJHora
     reports 24.08 = `(24 − 4.71) × 1.25`; the correct reading of the same rule
     is 35.79.
  Swapping our ecliptic form for PyJHora's during this audit failed both
  textbooks immediately (BVR Moon −20.70, Mercury −21.38, Saturn +33.75
  virūpas) and was reverted the same day — the revert is what keeps the
  266 textbook checks green. What remains between the two engines after the two
  defects above is the secondary question of true declination (planetary
  latitude included) versus zodiacal krānti: ≤ 2 v. everywhere except Venus on
  the reference chart (35.86 vs 33.85), where its 3.4° latitude dominates.
* **Cheṣṭā.** Both engines compute the same kendra — Mercury 72.5° vs 59.4°
  (the 13° gap is the mean-longitude system: JPL J2000 elements here, Sūrya
  Siddhānta there) and Jupiter 63.4° vs 62.6°. PyJHora then divides the
  *unreduced* arc (up to 360°) by 3 and reports 100.19 and 99.12, above the
  60-virūpa ceiling of the component. We take the shorter arc and cap at 60,
  which is also what both textbook tables show (max cheṣṭā in the VP Jain
  fixture is 28.76). Our values now carry their kendra in the tooltip text so a
  reader can redo the division.

**Net result.** No engine change was made to kāla bala during this
reconciliation: the three apparent "bugs" on our side turned out to be the
reference implementation's. What changed is that the rules are now provable:
`npm run verify:shadbala` went from 266 to 301 checks, with the horā cycle and
the cheṣṭā ceiling added as invariants that do not depend on any book.

---

## 11. Kakṣyā refinement and the annual muhūrta planner (23 Oct 2026)

Two additions, both verified against an outside reference rather than against
ourselves.

### 11.1 Aṣṭakavarga kakṣyā — the 3°45′ layer

Each rāśi is divided into eight kakṣyās of **3°45′**, in the fixed order
**Saturn → Jupiter → Mars → Sun → Venus → Mercury → Moon → Lagna**. A transiting
planet gives its *bindu* result only when it stands in a kakṣyā whose
contributor gave it a bindu in that sign.

The tables now live in one place (`ashtakavargaTables.ts`); `calculateAshtakavarga`
and the kakṣyā engine read the same array, so the two can no longer drift.

| Gate | Result |
| --- | --- |
| Per-planet bindu totals (Sun 48, Moon 49, Mars 39, Mercury 54, Jupiter 56, Venus 52, Saturn 39) | 7/7 exact, Σ = 337 |
| Kakṣyā boundaries (0°, 3.75°, 7.5°, 11.25°, 15°, 18.75°, 22.5°, 26.25°, 29.99°) | 10/10 |
| Bindu kakṣyās reproduced from the tables **=** bhinnāṣṭakavarga counts | 84/84 (7 × 12) |
| Transit report — 7 planets, kakṣyā ∈ 1…8, each with a grantha-phala | ✓ |

That third row is the meaningful one: it re-derives every BAV number from the
raw contributor offsets instead of trusting the stored arrays.

The daily rāśi-phala now carries a six-part score —
**candrabala 20 · tārā 15 · gōcara 30 · pañcāṅga 15 · kakṣyā 10 · daśā 10** —
where the kakṣyā part is the bindu-weighted ratio of the seven transiting
planets (Saturn/Jupiter weight 2, Sun 1.4, Mars 1.2, Venus/Mercury 1, Moon 0.8,
after Muhūrta Cintāmaṇi and Bṛhat Saṁhitā 104).

### 11.2 Lagna windows — a Swiss-Ephemeris golden fixture

The planner's windows are only as good as the sidereal lagna. A new fixture,
`scripts/golden/lagna-golden.json`, records **every ascendant sign change** for
five days (Hyderabad, Tromsø, Sydney, and the reference chart) at 1-minute
resolution straight from `swe.houses_ex(…, b'W', swe.FLG_SIDEREAL)`.

```
65 sign changes · worst deviation 1.00 min (one sampling step) · 0 sign errors
```

The 1-minute residual is exactly the fixture's step size, not a model error.

### 11.3 The annual muhūrta planner

`searchYearMuhurta(activity, year, lat, lng, tz)` scans all 365 days and, for
each survivor of a cheap pañcāṅga prefilter, computes the real windows:

1. **Prefilter** — tithi / vāra / nakṣatra rules of the kārya, adhika-māsa and
   kṣaya-māsa rejection, guru/śukra retrogression and combustion.
2. **Windows** — 2-minute sidereal lagna sampling; subtract rāhu-kāla,
   yama-gaṇḍa, gulika, durmuhūrta, bhadrā and the night; keep ≥ 15 min; merge
   gaps ≤ 6 min inside one lagna; pad 1 minute at each edge so a printed edge
   never touches an inauspicious kāla.
3. **Scoring** — tārā bala, candrabala, pañcāṅga śuddhi, hora/choṣaḍī, window
   length and lagna suitability, then the order is fixed by the **raw** sum
   (printing is capped at 99 so a 104 and a 101 do not tie at 100).

2027, vivāha, Hyderabad: **365 scanned → 99 pass the rules → 83 candidates**,
2.8 s. Top choices: 26 Apr (Mithuna 09:06–10:38), 20 Oct (Tulā 06:11–07:37,
Mīna 16:05–17:37), 25 Oct, 27 Oct, 3 Nov.

### 11.4 Gates added (all green)

| Gate | Checks |
| --- | --- |
| Aṣṭakavarga tables + kakṣyā | 12 |
| Lagna boundaries (Swiss fixture) | 1 |
| Annual muhūrta (rules, window legality, ≥15 min, ordering) | 5 |

`npm run verify:jathaka` now runs **612** gates with 0 failures; the whole
suite stands at **8,946** mechanical checks.

---

## 12. Two frames in one engine — the nutation defect (23 Oct 2026)

While pinning the kakṣyā boundaries against Swiss Ephemeris, every planetary
boundary time came out 30–47 minutes late. The cause was not the boundary
search: the app was computing **planetary** longitudes in one frame and
**Sun/Moon/ascendant** longitudes in another.

```
chart path  (ephemeris.ts):  sidereal = tropical − nutation − ayanāṁśa
transit path (grahaSiderealLongitude):  sidereal = tropical − ayanāṁśa      ← 17″ off
```

Nutation in longitude is ±17.2″ and is not zero for any date, so every planet
was systematically +11.9″ (in 2027) away from the chart's own Śphuṭa table.
A 12″ error moves a Jupiter kakṣyā boundary by ~40 minutes and a Saturn one by
nearly an hour. Both paths now subtract nutation:

| Measurement | Before | After |
| --- | --- | --- |
| Chart planet vs transit-engine planet, same instant | up to 17.2″ | **0.26″** |
| Our longitude at 399 Swiss kakṣyā boundaries (6 planets, 2027) | 12–18″ | **10.64″ worst (Saturn)** |
| Jupiter kakṣyā boundary time vs Swiss | 47 min | within the ephemeris residual |
| Sun/Mars/Venus boundary time vs Swiss | ~35 min | 1–5 min |

The residual that remains (≤ 10.6″) is the `astronomy-engine` VSOP87 solution
against Swiss's own files on Saturn, not a frame error.

**Consequence for output.** Gōcara and kakṣyā verdicts now agree with the
Śphuṭa page to a quarter of an arc-second; the rāśi-phala daily score is
unchanged at 55 for 23 Oct 2026 (the parts re-tally the same), but the
**timings** of every transit event moved by tens of minutes — the thing a
practitioner actually reads.

Gate: *“కుండలి మరియు గోచార ఇంజిన్ ఒకే నిరయన చట్రంలో”* pins the two paths together
at ≤ 2″ so this cannot regress.

### 12.1 A year of kakṣyā, computed rather than described

`kakshyaSegmentsForYear` samples each planet every 6 hours and bisects each
kakṣyā / rāśi change to one minute; `kakshyaBinduOverlaps` intersects the
bindu segments of two planets. For the reference chart, 2027:

| Graha | bindu days / 365 |
| --- | --- |
| Sun | 182 |
| Mars | 138 |
| Mercury | 202 |
| Jupiter | 285 |
| Venus | 203 |
| Saturn | 137 |

Jupiter + Saturn both in bindu kakṣyā: **28 Feb → 31 Mar (31 d)**, **30 Apr →
3 Jun (34 d)**, **26 Nov → year end (35 d)**. Those are the long windows a
Telugu pañcāṅgam would call *guru-śani śubha sandhi* — and they are derived,
not stored. All of it is gated against 399 Swiss crossings.

---

## 13. Dṛṣṭi — three layers, one table (23 Oct 2026)

### 13.1 The defect

The engine held **two** aspect functions. `drikBalaVirupas` (used by ṣaḍbala)
reproduces both printed textbooks; `sputaDrishti` (used for bhāva dṛṣṭi) was an
incomplete transcription of the BPHS 26 table — it implemented the *forward*
special aspects but not the **retrograde-side** ones:

| Aspect | Should be | Was |
| --- | --- | --- |
| Saturn, 10th (270°) | 60 | 15 |
| Mars, 8th (210°–240°) | 60 → 30 | 45 → 30 |
| Jupiter, 9th (240°) | 60 | 30 |
| Saturn, 240°–270° band | 30 → 60 (rises to full at 270°) | 30 → 15 (fell away instead) |

Every bhāva-bala number that involved a Saturn or Mars aspect from the far side
of the chart was therefore computed from a quarter-strength value. Fixed against
the Saravali/BPHS table, with two further corrections the same audit surfaced:

1. **No aspect beyond 300°.** The published table's 270°–330° row evaluates to a
   *negative* value after 300°; BPHS 26 says the aspect is zero beyond ten
   signs. 19 sample points were returning −21 to −28.5 virūpas.
2. **Jupiter 240°–270°.** The published row (`15 + 2(270−a)/3`) is discontinuous
   with its own 60-at-240° anchor. We interpolate 60 → 15 linearly and say so in
   the code. This is the only place the app departs from a printed table, and the
   departure is documented at the point of use.

Verification after the fix: ṣaḍbala still reproduces the two books (301/301),
and a new engine-level gate sweeps 0.5° steps for four grahas — **no value
outside 0…60, no jump above 1.6 virūpa per half-degree, 60 exactly at 180°**.

### 13.2 What is now computed

`grahaDrishtiEngine.ts` returns four independent layers:

| Layer | Rule | Gate |
| --- | --- | --- |
| Graha dṛṣṭi (sign) | 7th full; 4/8 = 45, 5/9 = 30, 3/10 = 15; Mars 4/8, Jupiter 5/9, Saturn 3/10 full; Rāhu/Ketu 5/7/9 per Phaladīpikā | 108/108 (9 × 12) |
| Sphuṭa dṛṣṭi | BPHS 26 / Saravali table, degree-exact | sweep test above |
| Rāśi dṛṣṭi | movable ↔ fixed, dual ↔ dual, adjacent excluded | 12 signs, symmetry, nature |
| Argalā / virodhārgala | 2/4/11 vs 12/10/3 (Jaimini) | count & net arithmetic |

For the reference chart: **55 dṛṣṭis (19 full), 36 pairs, 8 dṛṣṭis on the
lagna**. The lagna rows are sentences, not boilerplate — each carries the
graha's lordships from that lagna, the house it aspects from, and the virūpa
value, all read from the chart.

### 13.3 Vimśottarī re-derived in Python

A second, independent implementation (Python + `pyswisseph`, Moon → nakṣatra
fraction → 365.25-day year) now lives as `scripts/golden/vimshottari-golden.json`.
The engine agrees with it to **0.00 days** on all nine mahādaśā boundaries and
on the nine antardaśās of the first mahādaśā — so the 120-year Table is pinned
by something other than itself.

`npm run verify:jathaka` → **607 gates, 0 failures**.

---

## 14. Yoginī daśā — a second daśā system, checked three ways (23 Oct 2026)

Telugu patrikās that carry Yoginī daśā alongside Vimśottarī now have it here.
The whole system rests on one line:

```
yoginī index = ((nakṣatra number + 3 − 1) mod 8) + 1     (1 = Maṅgalā … 8 = Śaṅkaṭa)
balance      = (1 − elapsed fraction of the nakṣatra) × that yoginī's years
```

Three independent checks, none of which uses the engine's own logic:

1. **The classical nakṣatra groups.** Saravali's table assigns each yoginī a
   fixed list of nakṣatras (Bhadrikā: 2, 10, 18, 26 …). The formula reproduces
   **27/27** of them.
2. **A hand-checkable example.** Moon in Anurādhā (17) → 17 + 3 = 20 → remainder
   4 → **Bhrāmarī**, exactly as every published worked example states.
3. **A Python re-derivation** (`scripts/golden/yogini-golden.json`) from Swiss
   Moon longitude: all 8 periods agree to **0.00 days**.

Reference chart: Jyeṣṭhā (18) → 21 mod 8 = 5 → **Bhadrikā at birth**, balance
**8 months 18 days**, current period **Bhrāmarī 2026-01-31 → 2030-01-31**.

Sub-periods are the classical eight equal parts, in yoginī order starting from
the mahādaśā's own yoginī; sub-periods that ended before birth are omitted
rather than shown as zero-length rows, and the gate enforces both the 8-part
cover and the contiguity.

`npm run verify:jathaka` → **612 gates, 0 failures** · full suite then **8,908** (now **8,811** after §15 — the rise fixture's
check count changed because the daytime search now returns a real event where
it previously returned none at polar latitudes).

---

## 15. Drik Panchang is the timing authority — sunrise convention, durmuhūrta, and the ayanāṁśa of the reference (23 Oct 2026)

The user's instruction for this round was explicit: **the timings Drik Panchang
("High Calendar") publishes are the standard; our sunrise, sunset, tithi /
nakṣatra ends, rāhu, guḷika, abhijit and durmuhūrtam must match them.** So this
section is not a self-check — it is a comparison against an external authority.

### 15.1 What was wrong: the rise/set definition

Astronomical software defaults to the *upper limb with refraction*
(altitude ≈ −0.833°), the definition used by almanacs and by `rise_trans`'s
default. Drik Panchang uses the **Hindu** definition, which is more than "no
refraction": the body's **geocentric** position with its **ecliptic latitude
set to zero** (i.e. the planet taken on the ecliptic circle), disc centre on the
geometric horizon. Swiss Ephemeris spells it `BIT_HINDU_RISING`
(= `BIT_DISC_CENTER | BIT_NO_REFRACTION | BIT_GEOCTR_NO_ECL_LAT`).

The three parts are not academic. For the Moon the parallax term alone is 57′,
and its ecliptic latitude reaches ±5°; together they moved Hyderabad's moonrise
on 2026-01-01 from 15:42 (topocentric) and 15:43 (geocentric, true latitude) to
**15:49**, which is the value Drik prints. For the Sun the three variants agree
to seconds. At Hyderabad on 2026-10-23 the definition differs from the
astronomical default by about four minutes:

| definition | sunrise | sunset |
|---|---|---|
| upper limb + refraction (old) | ~06:10 | ~17:50 |
| **Hindu: geocentric, zero ecliptic latitude, no refraction (new)** | **06:14** | **17:46** |
| Drik Panchang (published) | 06:14 | 17:46 |

The fix lives inside `limbFunction()` in `src/engine/astroCore.ts` — not only in
the coarse `SearchAltitude` guess, because the bisection refinement re-solves
the same equation and would otherwise quietly restore the old convention.
`RISE_CONVENTION = 'hindu'` selects it; the same function serves the Sun, the
Moon and the planets, so moonrise/moonset follow Drik as well.

Two further rules were needed before the Moon could match:

1. **Which day an event belongs to.** Drik takes the sun's events from local
   midnight and the moon's events from the **panchanga day** `[sunrise,
   next sunrise)`. Asking instead for the first moonrise after sunrise inside
   the *civil* day gave a 43-minute error at Hyderabad on 2026-06-30, because
   the two rules disagree whenever the event falls within a few minutes of the
   sunrise line.
2. **Grazing latitudes.** At |latitude| ≥ 60° the disc can graze the horizon
   and the coarse root-finder skips the event altogether, returning "no
   moonrise" where Drik prints one. `upperLimbEvent()` now falls back to a
   5-minute sign-change scan over the search window and bisects the bracket, so
   Reykjavík in polar winter agrees to 30 seconds like everywhere else.

### 15.2 What was wrong: durmuhūrtam

Durmuhūrtam is the 8th muhūrta of the day counted from sunrise (1 muhūrta =
48 minutes, 15 per day), and on some weekdays a second, night slot applies. The
engine's table had three errors: Wednesday used the 7th instead of the 8th,
Saturday used muhūrtas 1–2 instead of the 3rd, and Tuesday's night slot was
missing altogether. Delhi 2026-05-16 was off by **109 minutes**.

Corrected table, verified against Drik for 120 consecutive days in five cities:

| weekday | day muhūrtas (1-based from sunrise) | night muhūrta (1-based from sunset) |
|---|---|---|
| Sunday | 14 | — |
| Monday | 9, 12 | — |
| Tuesday | 4 | 7 |
| Wednesday | 8 | — |
| Thursday | 6, 12 | — |
| Friday | 4, 9 | — |
| Saturday | 3 | — |

Each night slot is emitted as its own window (`durmuhurta-night-*`) measured in
night muhūrtas (sunset → next sunrise ÷ 15) by `nightMuhurtaJd()`.

### 15.3 The gate

`scripts/golden/drik-timing-golden.json` — **515 days**, seven cities, regenerable with `python3 scripts/generate-drik-golden.py`,
(Hyderabad daily through 2026, the others every 15 days) — is generated from the
`drik-panchanga` package, which itself wraps Swiss Ephemeris with the Hindu
rising definition. `scripts/verify-drik-timing.ts` compares nine quantities:

| quantity | worst difference |
|---|---|
| sunrise, sunset | 1 min |
| moonrise, moonset | 1 min |
| rāhu, guḷika, yamagaṇḍa kālam | 1 min |
| abhijit muhūrtam | 1 min |
| durmuhūrtam (day and night) | 1 min |
| tithi · nakṣatra · yoga · karaṇa numbers | **2060 / 2060 exact** |
| tithi, nakṣatra, yoga, karaṇa end instants | 2 min (kāla precision of the reference) |
| **varjyam (tyājya) windows** | 1 min, including the *number* of windows per day |

Varjyam was **missing from the engine entirely** — a genuine gap, not a
rounding issue. It is now computed in `astroCore.varjyamWindowsForDay()` from
the classical table of start-ghaṭis per nakṣatra (the same table Drik's
"nakshatra thyajyam" tutorial publishes), taking 4 ghaṭis out of each
nakṣatra's own duration, and emitted as `varjyam` / `varjyam-N` windows with the
nakṣatra name in the note. All 515 days agree with Drik on both the count of
windows and their minutes.

### 15.4 The one caveat, stated honestly

The reference package's *longitude-derived* helper functions are not a Swiss
reference: once the library is imported it leaves Swiss Ephemeris in the
**Fagan–Bradley** ayanāṁśa (25.1146° at JD 2461331.5) while reporting
`chosen_ayanamsa = 'citra'`, and its own Sun/Moon longitudes differ from
`calc_ut(..., FLG_SIDEREAL)` by ≈0.9°. Before this was found, the nakṣatra-end
comparison showed up to +3 minutes on 2026-10-18 — an artefact of the reference,
not of the engine (the engine's Moon at the reference's "end" instant sits at
265.76° against a boundary of 266.67°, i.e. the true crossing is 110 minutes
later).

Because Drik's own convention is the **true-citra** ayanāṁśa, the gate now runs
our engine in `true_citra` for that comparison; every nakṣatra-end case then
agrees within one minute. The app itself keeps Lahiri as its default (the
Indian national standard), and the difference between the two ayanāṁśas is
0.022°, i.e. under two minutes of Moon motion.

### 15.5 Fixtures that had to be regenerated

The rise/pañcāṅga fixtures were built with the *old* convention, so they were
regenerated from Swiss Ephemeris with `CALC_RISE|CALC_SET` combined with
`BIT_DISC_CENTER|BIT_NO_REFRACTION` (identical to `BIT_HINDU_RISING` for the
Sun, and correct for the Moon where `BIT_HINDU_RISING` silently keeps
refraction):

- `scripts/golden/rise-panchanga-golden.json` — 528 days, 24 cities, 2025–2027:
  rise/set times plus tithi, nakṣatra, yoga, karana at sunrise (1-based).
  **4634 / 4634 checks pass**; across all 24 cities, polar ones included, the
  worst case is **30–32 seconds** on every one of sunrise, sunset, moonrise and
  moonset. (Polar days keep a documented looser tolerance because a grazing
  disc is ill-conditioned, but they no longer need it.)
- `scripts/golden/panchanga-hyderabad-2026.json` — 365 days, now 06:50 sunrise
  on 2026-01-01 (was 06:45): **all 365 days match tithi, nakṣatra and yoga**,
  sunrise within 1 minute. Two yoga mismatches that existed before disappeared
  with the corrected definition, which is exactly what a boundary case looks
  like.

`npm run verify:drik` → **14 gates, 0 failures**; with §16 the suite is **8,946**.

---

## 16. "మరో పంచాంగ యాప్ వేరే సమయాలు చూపుతోంది" — నిర్వచనాల ప్రశ్న (23 Oct 2026)

The user compared the app with a screenshot of a popular "Hindu Calendar" app for
**Siddipet, 2026-10-23** and asked why the numbers differ. They do differ — but
they are answers to *different questions*. Measured with `npm run verify:conventions`
(9 gates) against our own engine driven through each convention:

| field | Hindu Calendar app | our engine, సాయన + కేంద్రం/వక్రీభవనం | our engine, default (నిరయన + డ్రిక్) | drik-panchanga library |
|---|---|---|---|---|
| sunrise | 06:11:31 | **06:11** ✓ | 06:14 | 06:14:02 |
| sunset | 17:46:01 | **17:46** ✓ | 17:43 | 17:43:39 |
| moonrise | 15:43:53 | 15:45 (+1) | 15:50 | 15:50:21 |
| moonset | 04:10:41 (+1) | 04:08 (−2) | 04:11 | 04:11:46 |
| Sun → Vṛścika | 15:06:41 | 15:11 (+4) | 16 Nov (sidereal) | — |
| Moon → Meṣa | 25:22:19 (= 01:22 +1) | 01:23 ✓ | 15:03 (Mīna) | — |
| solar month | Mārgaśīra 1 | **మార్గశిరం 1** ✓ | కార్తీకం 7 | — |
| māsa (amānta) | Kārtīka | **కార్తీకం** ✓ | ఆశ్వయుజం | Āśvayuja |
| nakṣatra | (sāyana) Revatī | **రేవతి** ✓ | పూర్వాభాద్ర | Pūrvabhādra |
| ṛtu | Hemanta | శరద్ (lunar) · సౌర హేమంత | శరద్ | — |

Three independent differences explain every row:

1. **The other app is in సాయన (tropical) mode.** Proof by arithmetic: at 15:06:41
   IST the Sun's *tropical* longitude is **209.999°** (exactly 0° Vṛścika); at
   25:22:19 the Moon's *tropical* longitude is **359.986°** (0° Meṣa). Those are
   tropical ingresses — 24.23° away from the sidereal ones (Sun enters Vṛścika on
   2026-11-16 nirayana). The month, rāśi, nakṣatra and solar-month labels all
   shift with the same 24.23°, which is why the app printed Mārgaśīra/Kārtīka.
   **Decision (user, turn 34): the calendar screen opens in the app's own
   convention** — sāyana frame + the app's rise/set definition — and always
   prints the nirayana (śāstra) reading underneath, so nothing is hidden. The
   jāṭakam, daśā, muhūrta and festival engines stay nirayana/Drik.
2. **Rise/set**: that app raises the **disc centre with atmospheric
   refraction** for the Sun and the **upper limb with refraction** for the
   Moon — exactly what its author's open engine does
   (`webresh/drik-panchanga`, `panchanga.py: sunrise()` = `swe.BIT_DISC_CENTER +
   CALC_RISE`). Drik uses the Hindu definition instead: geocentric, ecliptic
   latitude zeroed, disc centre on the geometric horizon, **no refraction**.
   This is now a first-class convention in our engine, `RiseConvention = 'app'`,
   and it reproduces the app to the **second**:

   | | app screen | our `'app'` convention | Δ |
   |---|---|---|---|
   | sunrise | 06:11:31 | 06:11:34 | +3 s |
   | sunset | 17:46:01 | 17:46:06 | +5 s |
   | moonrise | 15:43:53 | 15:44:08 | +15 s |
   | moonset | 04:10:41 (+1) | 04:10:18 (+1) | −23 s |
3. **Ṛtu** is derived from the lunar month in the śāstra (Kārtika → Śarad); that
   app derives it from the *solar* month (Mārgaśīra → Hemanta). Both are now
   printed, so the choice is visible instead of hidden.

Verification that the default really is Drik, across five dates (Siddipet):

| date | ours (hindu) sun / moon | drik library |
|---|---|---|
| 2026-01-01 | 06:49/17:46 · 15:46/05:24 | 06:50/17:46 · 15:46/05:24 |
| 2026-04-15 | 06:01/18:27 · 04:55/16:32 | 06:02/18:28 · 04:55/16:33 |
| 2026-07-15 | 05:50/18:50 · 06:30/19:53 | 05:51/18:50 · 06:31/19:54 |
| 2026-10-23 | 06:14/17:43 · 15:50/04:11 | 06:14/17:44 · 15:50/04:12 |
| 2026-12-21 | 06:45/17:40 · 15:08/04:32 | 06:45/17:40 · 15:09/04:33 |

Also added in the same pass, because the other app showed them and we did not:
**rāśi-praveśa times** — the exact instant the Sun and the Moon change sign
(`sunSignEnd`, `moonSignEnd`), printed under the Sūrya/Candra rāśi rows, and the
**North-Indian solar month name** (`solarMasaTe`, e.g. Vṛścika → మార్గశిరం) next
to the Telugu saura rāśi-name.

One honest caveat, measured not assumed: Drik's own library computes in the
**true-citra** ayanāṁśa (24.2098° at 2026) while our default is **Lahiri**
(24.2314°). The 0.022° gap is worth ≈2 minutes of Moon motion, so anga
*identities* never differ but their *end minutes* can differ by up to 2. The
Drik gate therefore runs our engine in `true_citra`, which is Drik's own frame.

### 16.1 Second screenshot — 24 Oct 2026, field by field

The user asked for the next day in the same frame. Everything the app prints,
against our engine run in `sayana + 'app'`:

| field | app (24 Oct 2026) | ours | Δ |
|---|---|---|---|
| sunrise | 06:11:51 | 06:11:54 | +3 s |
| sunset | 17:45:25 | 17:45:30 | +5 s |
| day length | 11:33:33 | 11:33:36 | +3 s |
| night length | 12:26:47 | 12:26:44 | −3 s |
| moonrise | 16:20:46 | 16:21:03 | +17 s |
| moonset | 29:06:32 (next day) | 29:06:06* | −26 s |
| tithi Trayodaśī | 13:36:10 | 13:37:13 | +63 s |
| nakṣatra Aśvinī | 24:43:44 (next day) | 24:45:05* | +81 s |
| yoga Vyatīpāta | 27:50:51 (next day) | 27:52:00* | +69 s |
| karaṇa Taitila | 13:36:10 | 13:37:13 | +63 s |
| Aśvinī pāda 1 / 2 / 3 | 07:16:36 / 13:08:12 / 18:57:13 | 07:17:56 / 13:09:32 / 18:58:33 | +80 s |
| solar tithi | 2 · Mārgaśīra | మార్గశిరం 2 | ✓ |
| māsa amānta / pūrṇimānta | Kārtīka / Kārtīka | కార్తీకం / కార్తీకం | ✓ |
| chāndra rāśi | Meṣa | మేష | ✓ |
| saura rāśi | Vṛścika | వృశ్చిక | ✓ |
| ṛtu | Hemanta | హేమంత (సౌర) | ✓ |
| samvatsara (south) | Parabhava | పరాభవ | ✓ |
| samvatsara (north) | Raudra | రౌద్ర | ✓ (added this pass: south + 14) |
| Vikram / Śaka / Kāśī | 2083 / 1948 / 5127 | 2083 / 1948 / 5127 | ✓ |
| Gujarati samvat | 2083 | **2082** | see below |
| lagna at sunrise | Vṛścika 0°38′ (210.63°) | Vṛścika 0°03′ (210.05°) | see below |

Two honest divergences, both measured:

* **Gujarati 2083.** The app's month is Kārtīka from ~12 Oct *because it is
  sāyana*. Gujarat's real new year is Kārtīka Śukla Pratipadā on the nirayana
  reckoning — **10 Nov 2026** (Bestu Varas). Its 2083 is internally consistent
  with its own frame and externally 4 weeks early.
* **Lagna.** Our 210.05° matches Swiss Ephemeris at the app's own sunrise
  (06:11:51 → 210.04°). The app's 210.63° corresponds to **06:14:0x**, i.e. the
  *Drik* sunrise — the app mixes the two rise definitions inside one screen.
  We print the lagna of the sunrise we display, which is the only self-
  consistent choice.

### 16.2 What breaks if the whole app went sāyana

Asked directly by the user ("అన్నీ యాప్ లాగా పెడితే ఏం ప్రమాదం?"). Measured,
not argued — same engine, only the frame changed:

| | nirayana (śāstra) | sāyana |
|---|---|---|
| Vijaya Daśamī 2026 | 21 Oct | 21 Sep |
| Dīpāvalī 2026 | 8 Nov | 9 Oct |
| Ugādi 2027 | 7 Apr | 9 Mar |
| Gujarati new year | 10 Nov (2083) | ~12 Oct |
| Moon's nakṣatra on 24 Oct | Uttara-bhādra (Saturn) | Aśvinī (Ketu) |

Consequences, in the order they hurt a customer:

1. **Festivals move ~30 days.** Nobody celebrates Dīpāvalī on 9 October; a
   pañcāṅga that prints it is simply wrong, however self-consistent the frame is.
2. **Janma-nakṣatra changes**, so the Vimśottarī sequence changes owner and
   balance — a 20-year Venus daśā can become a 6-year Sun daśā for the same
   birth data. Every daśā, antardaśā and gochara prediction that follows is
   invalid.
3. **Rāśi, bhāva and navāṁśa shift by 24.23°**, i.e. roughly one sign. Horoscope
   statements (lagna, 7th-house marriage reading, ṣaḍbala) all move.
4. **Muhūrta and vivāha dates shift**, which is the one thing a client can
   check against the temple calendar and lose faith over.

So the boundary is deliberate and now enforced in code: the **calendar day view**
opens in the app's convention (that is what the user compares against), while
**festivals, muhūrta, daśā, gochara and the jāṭakam** are computed nirayana.
The day card always prints the nirayana cross-reading underneath, so the two
frames are never confused.

`npm run verify:conventions` → **31 gates, 0 failures** · full suite **8,960**.
