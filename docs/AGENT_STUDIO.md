# Agent Studio: skills and specialist workflows

## Open it

Run `npm ci`, then `npm run dev`. In the workspace choose **Agent Studio & Skills** / **ఏజెంట్లు** (also available in All tools and the mobile navigation menu).

1. Select or edit the active birth profile in the existing workspace.
2. Choose Complete, Career, Relationship, Period Explorer, Classical Evidence Audit, Birth-data & Precision Audit, Strength & Bindu Laboratory, or Dasha–Transit Cross-check.
3. Set an analysis date and, optionally, English source-search keywords or supported common Telugu terms.
4. Relationship comparison requires an explicitly selected second saved profile and the Vedic tradition. No arbitrary partner is substituted.
5. Run the workflow. Expand each execution step to inspect findings, evidence IDs, calculation paths and source records. Export the result as JSON.

This feature is a **deterministic specialist-agent workflow**, not an LLM conversation or an autonomous external-action agent. It does not call Gemini, browse external sources, install skills, execute user-supplied code or require API keys. Topic text ranks existing corpus references; it is never executed or used to invent predictions. Existing Classical AI features remain separate.

## Capabilities

Six roles coordinate fifteen reusable skills (catalog v1.2.0):

| Agent | Skills |
| --- | --- |
| Chart analyst | Chart foundation, focus-specific house/lord/strength evidence, D1/D9/D10 cross-check, detected yogas, six-fold strength breakdown and BAV/SAV audit |
| Period & transit specialist | Reference-date Mahadasha/Antardasha/Pratyantardasha and convention-aligned nine-graha transit evidence |
| Source researcher | Tradition-filtered, topic-ranked bundled corpus retrieval |
| Compatibility analyst | Explicit two-profile Ashta Koota comparison |
| Synthesis coordinator | Combines findings with evidence links, without new prediction claims |
| Evidence reviewer | Evidence-ID resolution, data coverage, twelve arithmetic/representation checks, recognized core-report text claims, calculation passport and five-sample birth-time sensitivity |

Eight workflow presets select the relevant skills. Every preset automatically includes chart foundation, synthesis and review.

- **Complete:** all twelve houses, dasha, varga, yoga, sources, core Jathakam text audit, provenance, six-fold strengths, BAV/SAV, transits and five-sample sensitivity. Fourteen steps including foundation/synthesis/review; explicit two-profile synastry remains a separate workflow.
- **Career:** houses 2/6/9/10/11, dasha, varga, sources.
- **Relationship:** houses 2/5/7/11, varga, explicit synastry, sources.
- **Timing:** dasha, house strength context, sources.
- **Research:** detected yoga conditions and corpus references.
- **Precision:** calculation passport, five actual-instant birth-time samples, D9/D10 and scoped core-text audit.
- **Strength:** calculation passport, all twelve houses, seven six-fold strengths, BAV/SAV and vargas.
- **Transit:** calculation passport, selected-date dasha, nine Moon-relative transit samples and house context.

### Timing and tradition conventions

The date picker represents **12:00 UTC on the selected date**, not local noon or a whole-day forecast. The dasha skill calls `calculateVimshottariDasha` with that exact reference instant and uses its computed flags. It does not compare rounded display dates or reuse chart-generation-time flags. It does not substitute the first period for dates before birth or outside the engine's finite cycle. Such dates produce an explicit warning, unavailable coverage and no period evidence. The run is marked partial, not fully complete.

The shared chart engine accepts an optional third `referenceDateUTC` argument, records it as `referenceUtcIso` and uses it for all dasha flags. Agent workflows pass their selected reference instant to both chart generation and period inspection. The existing engine uses a 365.25-day dasha year. Displayed period boundary dates use the resolved birth UTC offset; exact period selection uses the reference instant.

Vedic-only dasha, varga, yoga, strength, Ashtakavarga, transit and sensitivity skills are explicitly omitted with warnings for Western/hybrid (tropical) charts. Source retrieval filters Vedic/Western references, allowing both for hybrid. Ashta Koota requires Vedic mode. The agent aligns the partner’s ayanamsa, house system, calculation method and node convention with the primary chart, preserves both profiles’ birth data/timezones, and discloses adjustments. Core calculations retain the selected ayanamsa, house system, node convention and geocentric/topocentric method.

## Architecture and extension points

- `src/agents/catalog.ts`: public, bilingual skill/agent/workflow metadata.
- `src/agents/validation.ts`: strict request validation and field allowlisting.
- `src/agents/runtime.ts`: generic dependency-aware executor, independent of astrology.
- `src/agents/orchestrator.ts`: adapters over existing engines, evidence, synthesis and review.
- `src/agents/advancedSkills.ts`: five structured calculation/evidence adapters with per-skill checks.
- `src/engine/consultationEvidence.ts`: common finite-dasha, transit and DST-aware birth-time sampling primitives, shared with Premium Consultation.
- `src/components/AdvancedSkillPanel.tsx`: semantic bilingual strength/bindu/transit/sensitivity tables and calculation passport.
- `src/agents/sourceRetrieval.ts`: whole-token source matching, explicit-query semantics and common Telugu aliases.
- `src/engine/jathakaQuality.ts`: twelve arithmetic/representation checks and a scoped core-report claim audit.
- `src/components/JathakaQualityPanel.tsx`: the same audit visible in the Full Jathakam Book.
- `src/agents/router.ts`: Express endpoints, private cache policy and admission budget.
- `src/components/AgentStudioView.tsx`: workflow UI integrated with the active profile and language.

The runtime validates unique IDs, missing dependencies and cycles before execution. It runs dependency-ready skills in waves; independent asynchronous skills may overlap. Synchronous astronomy work still runs on Node's event loop, **not worker threads**. The foundation chart is calculated once and shared by its dependants. The existing synastry engine independently computes the two comparison charts.

A failed skill cannot stop independent siblings. Its required dependants are skipped. Synthesis and review accept partial evidence and expose incomplete execution rather than silently reporting success. Runtime exceptions are replaced with generic client-safe errors. Cancellation is cooperative between waves; it cannot interrupt synchronous engine calculations already in progress. The UI cancels obsolete requests, clears stale results when context changes and times out requests after 45 seconds. Results appear after the full HTTP response, not as fabricated streamed progress.

To add a skill, register metadata, implement its adapter with stable evidence IDs, declare dependencies and include it in a workflow. Add tests for its engine parity, conventions and failure behavior. Synthesis's dependencies are expanded to all selected skills; review waits for the complete plan.

## API

### `GET /api/agents/catalog`

Returns version, mode, six agents, fifteen skills and eight workflow definitions. No birth data is included.

### `POST /api/agents/run`

```json
{
  "workflow": "career",
  "lang": "en",
  "tradition": "vedic",
  "asOf": "2026-12-20",
  "topic": "Jupiter D10",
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
  }
}
```

For `relationship`, supply a `partner` object with the same birth-input schema. Date/time, finite numeric coordinate/offset bounds, enum allowlists and IANA timezones are validated before expensive calculations. DST gaps and unresolved ambiguous times are rejected. Dates must be in 1800–2200, names at most 120 characters and source-search text at most 400. Extra profile fields, including notes, are discarded.

The response includes `version`, `mode`, `workflow`, `status` (`completed`, `partial`, `failed`), timestamps, duration, normalized calculation context, ordered execution `steps`, evidence-linked `summary`, `warnings`, coverage counts and integrity/coverage `checks`. Each output declares `coverage` (`available`, `unavailable`, `not_applicable`). Missing or inapplicable requested data makes the run partial even when the underlying skill function executed successfully. Counts include the complete plan, including synthesis and review. Each step has agent ID, dependencies, status, duration and, on execution success, structured output. Execution completion and applicable data coverage are separate concepts. Evidence records include stable IDs, labels, values, calculation/corpus kind and source paths. Advanced outputs additionally include a typed `data` object discriminated by `kind` (`provenance`, `strength`, `ashtakavarga`, `transits`, `sensitivity`). These are the exact table values used on screen and exported in JSON, not numbers reconstructed by parsing prose.

- `200`: structured workflow result; inspect run and step statuses for partial/failed execution.
- `400`: invalid request, with a user-readable error.
- `429`: per-process budget exhausted, with `Retry-After`.
- `500`: unexpected orchestration error, without internal exception details.

All agent endpoints return `Cache-Control: no-store`. There is a global **60 admitted POST attempts/minute/process** budget, including invalid admitted attempts, and a maximum of **two active agent jobs/process**. Capacity refusals do not execute work. Disconnect/failure/completion release the active slot in `finally`; busy responses include `Retry-After`. Premium Consultation has its own separate admission counters, so these are not a cross-endpoint global workload limit. This is deliberately bounded in-memory state, not an authentication boundary, per-user quota or distributed production limiter. The existing application's deployment/authentication boundary is unchanged. Add authenticated per-user quotas, a shared limiter and worker isolation before exposing heavy multi-tenant workloads.

The agent feature does not persist run inputs or results, does not log birth payloads and does not send them to external AI providers. The UI retains the current run only while mounted and the context remains unchanged. User-triggered JSON exports contain personal names and evidence; store/share them carefully. Existing saved-profile persistence is unchanged.

## Verification

```sh
npm run verify:agents  # 129 checks: validation, DAG, failure isolation, eight workflows,
                       # engine parity, date conventions, localization, HTTP, budget
npm run verify:jathaka-quality # 790 checks: 30 epochs, 28 calculation variants,
                              # injected corruption detection and core-report text
npm run verify:advanced # 564 checks: six convention/DST fixtures, structured-data parity,
                        # corruptions, coverage, cancellation and HTTP concurrency
npm run lint
npm run build
npm run verify         # includes agent checks and the existing astronomy suite
```

Browser smoke checklist: desktop/mobile navigation; run completion; evidence expansion; JSON download; clearing results after profile/date/language/topic changes; explicit partner requirement; skill filtering; API error/retry display. Automated browser smoke during implementation exercised navigation, execution, expansion, download, stale-result clearing, partner selection, explicit unmatched-query partial states, skill filtering, and the live Full Jathakam Book quality panel without browser exceptions. Mobile content fits a 390px viewport without horizontal page overflow.

## Important limitations

Internal checks establish calculation/result integrity, not the scientific validity of astrology, predictive accuracy or independent source verification. Bundled corpus translations and verse numbers are editorial material, not independently checked source editions. A traditional match score is not evidence of consent, safety, health or future marriage success. This feature must not replace qualified medical, legal or financial advice.

English and Telugu interface/summary labels are available. Existing engine planet names, sign names and corpus translations may remain English; the feature does not claim fully translated external source material.

## Accuracy hardening and audit scope

The reviewer checks unique classical planet IDs, birth UTC/Julian-day agreement, normalized coordinates, active sidereal/tropical frame, sign indices, nakshatra/pada, independent D9/D10 subdivision arithmetic, Rahu/Ketu opposition, house assignments, Ashtakavarga arithmetic, Shadbala unit/ratio consistency and yoga-to-planet links. Subdivision checks account for the engine's four-decimal-degree serialization; they do not pretend to have a higher coordinate accuracy.

The new `jathaka` skill and book panel audit **recognized placement statements in the core Telugu report**, using the existing claim parser. This parser supports Vedic whole-sign reports only. Other conventions are explicitly marked not applicable; ambiguous/skipped statements are counted and never called verified. This is not a claim that every chapter, appendix, prediction or source edition has been validated.

Core report corrections also remove first-period current-dasha fallbacks, separate natal placements from transits, stop labelling natal Saturn as a current Sade Sati diagnosis, preserve Janma Tara's mixed/caution classification and remove a categorical age-32 success claim. The current-period prose no longer guarantees employment, money or marriage outcomes. Natal-only Saturn context has `isPresent: null`, not a false diagnosis of either presence or absence.

Explicit source searches override workflow hints. No match means no citations, an unavailable skill coverage marker and a partial run—not unrelated fallback references. Repeated keywords do not artificially increase ranking, and whole-token matching prevents `remarks` from matching `Mars`.


## Advanced skill contracts (v1.2)

- **Calculation passport (`provenance`)**: resolved birth UTC, IANA zone or fixed offset, resolved birth offset, observer coordinates, ayanamsa, houses, geocentric/topocentric method, node convention and exact analysis instant. Applies across traditions. Checks compare the record with the request and chart; this is not an independent ephemeris certification.
- **Six-fold strengths (`strength`)**: seven classical planets, six component values in virupas, total/minimum rupas and the ratio to a traditional minimum. Signed negative Drik Bala is retained. Rounding reconciliation allows 0.04 virupa across six two-decimal components; unit/ratio checks allow 0.006. No probability conversion is made.
- **Bindu matrix (`ashtakavarga`)**: twelve sign columns, seven BAV contributions per sign and SAV sum. Checks require row totals Sun 48, Moon 49, Mars 39, Mercury 54, Jupiter 56, Venus 52, Saturn 39; each SAV column reconciles; total equals 337. House labels are explicitly whole-sign offsets from Lagna even when another house system is selected, never relabelled as unequal-house cusps. No “wealth chance” thresholds are invented.
- **Transit evidence (`transits`)**: nine classical grahas at the analysis date's UTC noon using the natal settings and observer coordinates, plus Moon-relative houses, classical favourable/vedha rules, actual blockers and Sun↔Saturn / Moon↔Mercury exemptions. Before-birth interpretation returns unavailable coverage. Beyond finite dasha coverage, a supported transit sample can still be available while the dasha skill is unavailable, making the workflow partial. This is an instant snapshot, not a continuous forecast, current-residence calculation or event guarantee.
- **Time sensitivity (`sensitivity`)**: −5, −1, 0, +1, +5 minute actual-instant shifts, reconstructed through the IANA zone/DST or fixed offset. D1/D9/D10 Lagna and Moon nakshatra/pada changes are recorded. If the civil-date window exceeds 1800–2200, only this skill becomes unavailable and the run remains partial; no out-of-range sample is substituted. Stable samples do not certify intermediate instants or the birth time itself. This is not rectification.

The same `consultationEvidence` primitives supply the Premium Consultation report; its original type/helper exports remain available for compatibility. The premium API keeps its existing validation/status rules and five-page PDF contract.

Advanced browser smoke exercised all three new workflows, a complete fourteen-step run, four structured tables, calculation passport, Telugu/English output, typed JSON download, stale-result clearing and table-contained scrolling without page overflow at 390px. No browser page errors were observed.

## Daily quality, not automatic predictions

`.github/workflows/quality.yml` configures type checks, the full regression suite and production build on pull requests, pushes to main/arena branches, manual dispatch and a daily 03:00 UTC (08:30 IST) schedule. It retains logs for 14 days and reports actual step outcomes. **Scheduled runs require the workflow on the default branch and GitHub Actions enabled**; adding the file does not prove a hosted run occurred. Schedules can be delayed or disabled by GitHub. This workflow does not edit rules, deploy code, harvest user birth data or claim self-improving predictive accuracy. Configure branch-protection required checks separately.

See [Advanced roadmap](ADVANCED_ROADMAP.md) for prioritized future work and explicit release gates. Existing limitations (scoped prose audit, editorial corpus, independent topocentric fixture gate, raster PDF and large main bundle) remain open rather than being rebranded as “perfect”.
