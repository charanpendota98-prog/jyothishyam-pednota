# Agent Studio: skills and specialist workflows

## Open it

Run `npm ci`, then `npm run dev`. In the workspace choose **Agent Studio & Skills** / **ఏజెంట్లు** (also available in All tools and the mobile navigation menu).

1. Select or edit the active birth profile in the existing workspace.
2. Choose Complete, Career, Relationship, Period Explorer or Classical Evidence Audit.
3. Set an analysis date and, optionally, English source-search keywords or supported common Telugu terms.
4. Relationship comparison requires an explicitly selected second saved profile and the Vedic tradition. No arbitrary partner is substituted.
5. Run the workflow. Expand each execution step to inspect findings, evidence IDs, calculation paths and source records. Export the result as JSON.

This feature is a **deterministic specialist-agent workflow**, not an LLM conversation or an autonomous external-action agent. It does not call Gemini, browse external sources, install skills, execute user-supplied code or require API keys. Topic text ranks existing corpus references; it is never executed or used to invent predictions. Existing Classical AI features remain separate.

## Capabilities

Six roles coordinate ten reusable skills (catalog v1.1.0):

| Agent | Skills |
| --- | --- |
| Chart analyst | Chart foundation, focus-specific house/lord/strength evidence, D1/D9/D10 cross-check, detected yogas |
| Dasha specialist | Reference-date Mahadasha, Antardasha and Pratyantardasha |
| Source researcher | Tradition-filtered, topic-ranked bundled corpus retrieval |
| Compatibility analyst | Explicit two-profile Ashta Koota comparison |
| Synthesis coordinator | Combines findings with evidence links, without new prediction claims |
| Evidence reviewer | Evidence-ID resolution, data coverage, twelve arithmetic/representation checks, and recognized core-report text claims |

Five workflow presets select the relevant skills. Every preset automatically includes chart foundation, synthesis and review.

- **Complete:** all twelve houses, dasha, varga, yoga, sources and core Jathakam text audit.
- **Career:** houses 2/6/9/10/11, dasha, varga, sources.
- **Relationship:** houses 2/5/7/11, varga, explicit synastry, sources.
- **Timing:** dasha, house strength context, sources.
- **Research:** detected yoga conditions and corpus references.

### Timing and tradition conventions

The date picker represents **12:00 UTC on the selected date**, not local noon or a whole-day forecast. The dasha skill calls `calculateVimshottariDasha` with that exact reference instant and uses its computed flags. It does not compare rounded display dates or reuse chart-generation-time flags. It does not substitute the first period for dates before birth or outside the engine's finite cycle. Such dates produce an explicit warning, unavailable coverage and no period evidence. The run is marked partial, not fully complete.

The shared chart engine accepts an optional third `referenceDateUTC` argument, records it as `referenceUtcIso` and uses it for all dasha flags. Agent workflows pass their selected reference instant to both chart generation and period inspection. The existing engine uses a 365.25-day dasha year. Displayed period boundary dates use the resolved birth UTC offset; exact period selection uses the reference instant.

Vedic-only dasha, varga and yoga skills are explicitly omitted with warnings for Western/hybrid (tropical) charts. Source retrieval filters Vedic/Western references, allowing both for hybrid. Ashta Koota requires Vedic mode. The agent aligns the partner’s ayanamsa, house system, calculation method and node convention with the primary chart, preserves both profiles’ birth data/timezones, and discloses adjustments. Core calculations retain the selected ayanamsa, house system, node convention and geocentric/topocentric method.

## Architecture and extension points

- `src/agents/catalog.ts`: public, bilingual skill/agent/workflow metadata.
- `src/agents/validation.ts`: strict request validation and field allowlisting.
- `src/agents/runtime.ts`: generic dependency-aware executor, independent of astrology.
- `src/agents/orchestrator.ts`: adapters over existing engines, evidence, synthesis and review.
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

Returns version, mode, six agents, ten skills and five workflow definitions. No birth data is included.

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

The response includes `version`, `mode`, `workflow`, `status` (`completed`, `partial`, `failed`), timestamps, duration, normalized calculation context, ordered execution `steps`, evidence-linked `summary`, `warnings`, coverage counts and integrity/coverage `checks`. Each output declares `coverage` (`available`, `unavailable`, `not_applicable`). Missing or inapplicable requested data makes the run partial even when the underlying skill function executed successfully. Counts include the complete plan, including synthesis and review. Each step has agent ID, dependencies, status, duration and, on execution success, structured output. Execution completion and applicable data coverage are separate concepts. Evidence records include stable IDs, labels, values, calculation/corpus kind and source paths.

- `200`: structured workflow result; inspect run and step statuses for partial/failed execution.
- `400`: invalid request, with a user-readable error.
- `429`: per-process budget exhausted, with `Retry-After`.
- `500`: unexpected orchestration error, without internal exception details.

All agent endpoints return `Cache-Control: no-store`. There is a global **60 POST attempts/minute/process** admission budget, including invalid attempts. This is deliberately bounded in-memory state, not an authentication boundary, per-user quota or distributed production limiter. The existing application's deployment/authentication boundary is unchanged. Add authenticated per-user quotas, a shared limiter and worker isolation before exposing heavy multi-tenant workloads.

The agent feature does not persist run inputs or results, does not log birth payloads and does not send them to external AI providers. The UI retains the current run only while mounted and the context remains unchanged. User-triggered JSON exports contain personal names and evidence; store/share them carefully. Existing saved-profile persistence is unchanged.

## Verification

```sh
npm run verify:agents  # 108 checks: validation, DAG, failure isolation, five workflows,
                       # engine parity, date conventions, localization, HTTP, budget
npm run verify:jathaka-quality # 790 checks: 30 epochs, 28 calculation variants,
                              # injected corruption detection and core-report text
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
