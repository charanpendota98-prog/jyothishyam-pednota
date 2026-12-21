# Premium Consultation Studio — v1.0.0

An original Jyothishyam consultation workflow. Not an Astro-Vision product, endorsement, comparison benchmark or claim of predictive superiority. Traditional astrological interpretations are not scientifically established predictions and must not replace medical, legal or financial advice.

## Use

The **Premium / ప్రీమియం** workspace is the initial view. Existing chart tools, Agent Studio and the complete Jathakam Book remain available. **Edit birth details** opens the existing chart/profile workspace. Full-book PDF actions still target the complete book, not this briefing.

1. Select a birth profile and Vedic tradition. Western/hybrid requests are rejected; settings are never silently converted.
2. Select an analysis civil date (1800–2200), interpreted at **12:00 UTC**.
3. Prepare a consultation. Review the D1/D9/D10 charts and four domain cards; choose a card to see all four rule/evidence items.
4. Inspect twelve monthly observations, individual nine-graha conditions, five birth-time samples, calculation provenance and integrity checks.
5. Export JSON or a five-page A4 consultation PDF. This briefing complements, rather than replaces, the full book.

Changing the birth input, tradition, language or analysis date clears the result and cancels any pending request/export. Cancelling the request or leaving the workspace also signals cancellation. Calculations yield between samples; synchronous chart calculations already in progress finish before cancellation can be observed.

## One report, three representations

`src/premium/consultationEngine.ts` builds the canonical `PremiumConsultation` result. The screen, `PremiumConsultationDocument` and JSON export use this same result without recalculating based on the current clock. `generatedAt` records generation time; chart/period calculations use `referenceUtcIso`, not generation time.

- `chart`: complete natal chart, normalized input, timezone-resolved UTC, method and node settings.
- `chain`: active mahadasha / antardasha / pratyantardasha at the analysis instant, or `null`.
- `domains` / `evidence`: four briefs linked by stable evidence IDs to sixteen bilingual evidence items.
- `timeline`: up to twelve monthly observations, each containing nine graha positions and explicit vedha blockers.
- `sensitivity`: actual-instant offsets of −5, −1, 0, +1, +5 minutes.
- `checks`: twelve existing chart-integrity checks; generation stops if any fail.
- `warnings`, `status`, `version`, `asOf`, `referenceUtcIso`, `lang`, `generatedAt`.

A `ready` result describes covered data, not predictive confidence. `limited` means the selected active dasha is unavailable or the year-2200 boundary shortened the calendar. Integrity checks assess internal arithmetic and representation, not independent source editions or predictive validity.

## Domain rules

| Domain | Relevant houses | Primary house | Karaka | Contextual varga |
| --- | --- | --- | --- | --- |
| Career & vocation | 6, 9, 10, 11 | 10 | Saturn | D10 |
| Relationships & partnership | 2, 5, 7, 11 | 7 | Venus | D9 |
| Learning & development | 4, 5, 9 | 5 | Mercury | D24 |
| Home & assets | 2, 4, 11 | 4 | Mars | D4 |

Each card records the primary house lord's natal house, dignity, shadbala ratio to its traditional minimum and sign in the stated varga. The latter is the **lord's varga placement**, not the varga ascendant or a separate full varga assessment.

Four evidence factors:

1. Primary lord dignity: Exalted/Moolatrikona/Own/Friendly is supportive; Enemy/Debilitated is cautionary; otherwise neutral.
2. Shadbala: ratio ≥1 is supportive, <1 cautionary, absent neutral. It is not a success probability.
3. Dasha connection: a running maha/antar lord also rules at least one listed domain house. Such a connection is supportive context, not a promised event. No connection or missing period is neutral.
4. Karaka transit: classical favourable Moon-relative house/vedha classification is supportive, mixed (blocked), or cautionary.

Balance uses an explicit categorical aggregation, not numerical probabilities: supportive and concern factors together → mixed; concern without supportive factors → caution; supportive without concern → supportive; neither → neutral. “Concern” includes blocked/mixed transit evidence. These are deliberately modest rule summaries, not exhaustive life forecasts.

## Timing and conventions

- Month samples are anniversaries of the selected UTC civil date, with day-of-month clamped to each target month. January 31 → February 28/29 → March 31, not a rolling sequence of overflowed dates.
- Every sample is at 12:00 UTC. `intervalEndExclusive` groups the briefing only; it is **not a claim that the sampled state holds throughout the interval**.
- The twelve-observation horizon stops at the supported year-2200 boundary; an exclusive interval label can extend into 2201 without calculating there.
- Active Vimshottari periods are recomputed at each exact reference instant. Before birth or outside the finite generated cycle, the chain is `null`. The first period is never substituted as current.
- Transit positions come from `calculateChart` using the same ayanamsa, mean/true nodes, geocentric/topocentric method and observer coordinates as the natal record, with UTC sample time (no natal timezone reuse).
- Classical favourable-house and vedha tables are reused from `gocharaVedhaEngine`; its separate position calculator is not reused. A favourable planet is blocked if an eligible graha occupies its paired vedha house. Sun↔Saturn and Moon↔Mercury exemptions apply in both directions.
- Nine-graha good + blocked + caution counts always sum to nine. No percentages or event probabilities are inferred.
- Sade Sati phase and eighth-house Saturn are instant classifications only. No ingress dates or continuous event windows are claimed.

## Birth-time sensitivity

Each sample shifts the **actual UTC birth instant**, then converts it back to the recorded IANA zone (including DST folds/gaps) or recorded fixed offset. This preserves date crossings and exact seconds. Compare D1/D9/D10 ascendants and Moon nakshatra/pada with the zero-shift baseline.

A missing IANA zone retains the fixed offset and produces a warning; historical timezone rules are not guessed. An ambiguous fold requires a valid recorded offset; nonexistent wall times are rejected by the shared birth validator. If the ±5-minute civil birth-date window extends outside 1800–2200, the request returns a descriptive validation error instead of silently calculating beyond the supported boundary.

Five stable samples are not proof that every intermediate instant is unchanged. Changed samples are not birth-time rectification.

## API

`POST /api/premium/report`

```json
{
  "input": {
    "name": "Example",
    "date": "1998-05-14",
    "time": "08:45:00",
    "lat": 17.385,
    "lng": 78.4867,
    "tzOffsetHours": 5.5,
    "timezone": "Asia/Kolkata",
    "city": "Hyderabad",
    "country": "India",
    "ayanamsa": "lahiri",
    "houseSystem": "whole_sign",
    "calculationMethod": "geocentric",
    "nodeConvention": "mean"
  },
  "asOf": "2026-12-20",
  "lang": "te",
  "tradition": "vedic"
}
```

Birth input validation/normalization is shared with Agent Studio. Unknown private input fields are discarded. Unrelated `workflow`, `partner` and `topic` fields do not affect this fixed consultation plan. Dates, finite coordinates, enums and timezone resolution are strictly validated before chart calculations. The endpoint defaults omitted language to Telugu and tradition to Vedic; an omitted analysis date uses the current UTC date.

| Status | Meaning |
| --- | --- |
| 200 | Canonical report; inspect `status` and `warnings` |
| 400 | Invalid input, unsupported tradition or sensitivity boundary |
| 429 | At most two active jobs or twenty admitted attempts/minute/process; `Retry-After` supplied |
| 500 | Generic calculation failure; internal error details are not returned |

Router responses include `Cache-Control: no-store`. Disconnection aborts the builder at the next cancellation checkpoint. Job slots are released in `finally`, including failure/cancellation. `createPremiumRouter` supports an injected builder/clock for deterministic admission/cancellation tests.

This feature introduces no database/run storage or external AI calls. It is **not an authentication, billing, authorization or distributed rate-limiting layer**. The limits are shared across users of each process. Deploy appropriate authentication, transport security, origin policy and distributed admission control before operating an untrusted multi-user public service. Existing application profile storage is separate. Downloaded PDF/JSON includes personal birth information and should be protected accordingly.

## PDF and local fonts

The five-page briefing contains overview/charts; career/relationships; learning/home; monthly observations; sensitivity/settings/limits. Both Telugu and English use the selected report's data. Technical evidence IDs/source paths are retained for traceability.

Fonts are bundled from installed Fontsource packages, including Telugu sans/serif, Latin display/sans and mono. Google Fonts network links have been removed; the mono stack includes a Telugu fallback to avoid missing-glyph boxes in existing header labels.

`premiumPdfExporter.ts` dynamically loads jsPDF/html2canvas and the existing CSS-colour sanitizer. It waits for document fonts, rasterizes one page at a time, fits all content to A4 without cropping, releases each canvas, includes page outlines and observes cancellation before saving. Source pages can grow for unusually long profile text and are scaled to fit; the default fixture sources remain close to A4 proportions. Screen quality is scale 2; print quality scale 3. The hidden export source has viewport-independent layout, so mobile export uses the same page composition.

**Known limitation:** PDF pages are raster images; text is not searchable/selectable or screen-reader-accessible. JSON and the semantic screen view preserve machine-readable information. Very long profile names/warnings can reduce the fitted font size. The existing main application bundle still emits a large-chunk warning; no performance superiority is claimed.

## Verification

```sh
npm run lint
npm run verify:premium
npm run verify
npm run build
```

The premium gate covers month-end/leap/year clamping; DST spring gaps/fall folds and civil-date crossings; invalid requests and boundary years; cancellation before/during work; twelve integrity checks; four domains/sixteen evidence references; exact UTC sensitivity deltas; twelve nine-graha reconciliations; favourable/vedha rules; geocentric/mean and topocentric/true/alternate-ayanamsa parity with the main chart engine; before-birth/outside-cycle dasha states; year-2200 truncation; localization/calculation parity; HTTP privacy/errors/capacity/window reset and disconnect propagation.

Browser checks performed during implementation: Telugu and English five-page PDF downloads, exact screen-response/JSON equivalence, three chart renderings, all tabs and per-month evidence, five-page preview, stale-result clearing, 390px mobile overflow check and navigation to the existing full book. This is internal functional verification, **not an independent topocentric ephemeris fixture certification or a predictive accuracy assessment**.

## Shared primitives

Monthly sampling, finite period selection, convention-aligned transit positions and actual-instant birth-time sensitivity now live in `src/engine/consultationEvidence.ts`, shared with Agent Studio v1.2. The original premium helper/type exports are retained. This is an internal extraction, not a change to the premium report/PDF schema or a new accuracy certification. See [Advanced roadmap](ADVANCED_ROADMAP.md) for the continuous-quality plan.
