# Advanced Jyothishyam: evidence-first improvement plan

## Product commitment

Build a professional, useful Telugu/English astrology workspace with reproducible calculations, documented conventions, transparent interpretation and honest unavailable states. “More features” must not mean more unsupported claims. An original interface/workflow is welcome; competitor branding, copied material, “100% perfect” guarantees and unmeasured Astro-Vision superiority are not product requirements we can substantiate.

**Telugu:** ఎక్కువ skills కంటే ప్రతి skillకు సరైన గణన పద్ధతి, చూపగల ఆధారం, తప్పును పట్టుకునే పరీక్ష ముఖ్యమైనవి. నిరూపించని అంశాన్ని ధృవీకరించినట్లు చూపకూడదు.

This roadmap distinguishes implemented work from planned work. No autonomous agent is authorized to change astrological rules, install arbitrary skills, collect user profiles, publish predictions or deploy changes without review.

## Delivered in this increment

| Capability | Concrete implementation | Verification |
| --- | --- | --- |
| Calculation passport | Exact birth UTC, zone/offset, observer, ayanamsa/houses/method/nodes/reference | Request/chart parity and UTC round-trip checks |
| Six-fold strength laboratory | Seven classical grahas, six components, signed Drik, total/minimum and ratio | Component rounding, unit arithmetic, minimum ratio; injected-corruption tests |
| BAV/SAV laboratory | Seven contributions for each of twelve signs; explicit whole-sign house offsets | Seven classical row totals, twelve column sums, total 337; injected-corruption tests |
| Convention-aligned transit skill | Nine Moon-relative grahas, actual vedha blockers and exemptions | Same-setting chart parity, reconciled counts, before-birth/finite-period coverage |
| Birth-time sensitivity skill | Five actual UTC-instant offsets; D1/D9/D10 Lagna and Moon factors | DST fold/gap, midnight crossing, supported-year boundary, cancellation and Premium parity |
| Three focused workflows | Precision audit; strength/bindu laboratory; dasha–transit cross-check | Registry/DAG closure, complete evidence links, applicable/partial coverage |
| Machine-readable results | Tagged `SkillOutput.data` drives semantic tables and JSON | Localized prose leaves numeric data unchanged; caller data is not mutated |
| Heavier-workload admission | Two active agent jobs/process alongside the 60 admitted-attempt budget | Controlled HTTP concurrency, disconnect cancellation, slot release |
| Daily regression configuration | PR/push/manual/daily GitHub workflow; typed outcome summary, diagnostic artifacts | Same commands run locally; cloud execution is not claimed until an actual Actions run |

Agent Studio now has **six agents, fifteen registered skills and eight workflows**. Complete council runs fourteen skills; partner synastry is intentionally separate and requires explicit second-profile selection. The existing complete Jathakam Book and Premium Consultation remain available. No external AI key is needed for these engine-backed skills.

### Local acceptance results

- Type check and production build pass.
- Full existing verification suite passes.
- Agent workflow gate: 129 checks.
- Advanced-skill gate: 564 checks across six calculation/DST fixtures, structured output parity, intentional corruption detection and capacity/cancellation.
- Existing chart/text quality gate: 790 checks; premium gate: 475 checks.
- Browser smoke: three new workflows; complete fourteen-step council; four semantic tables and calculation passport; Telugu/English; JSON; stale-result clearing; 390px page width with scrolling contained inside tables; no page errors.
- Remaining build warning: large main application chunk. No browser-speed benchmark superiority is claimed.

These checks demonstrate functional/internal consistency, not predictive truth or complete independent ephemeris certification.

## Next priorities and release gates

### P0 — Independent calculation benchmarks (next)

**Goal:** distinguish internal parity from independent correctness.

- Build a consent-safe, versioned fixture corpus with public/synthetic cases and documented licensing/provenance.
- Cover geocentric/topocentric positions separately, mean/true nodes, ayanamsas, each supported house system, historical IANA offsets, latitude extremes and dates near sign/varga/nakshatra boundaries.
- Record the reference software/version, UTC, coordinates, observer altitude assumption, ephemeris/time scale, node/house/ayanamsa conventions and rounding.
- Define angular/time tolerances before evaluating differences. Publish per-field residuals and mismatches instead of a single marketing “accuracy score”.

**Release gate:** every advertised benchmark row has an inspectable independent source, matched conventions and pass/fail residuals. Topocentric exact-degree certification remains **open** until this work is done. Existing same-engine parity must not be relabelled independent validation.

### P1 — Whole-book evidence coverage

**Goal:** every chapter states what is calculated, inferred, editorial or unsupported.

- Inventory every book chapter and appendix; map factual placement claims to stable chart/source IDs.
- Extend structured claim generation/audits chapter by chapter. Retain explicit skipped/ambiguous/unrecognized counts.
- Distinguish natal facts from transit facts and sampled timing from continuous windows throughout the book.
- Review deterministic language for unsupported guarantees, contradictory outcomes and sensitive advice.
- Expand source records with edition/translation provenance and verification status; do not invent verse IDs.

**Release gate:** a chapter-level coverage matrix reports actual audited/unaudited scope. “Full book verified” is prohibited while only the recognized core Vedic whole-sign placement parser is audited.

### P2 — Professional consultation/reporting

- Implement searchable/selectable Telugu PDF with correct script shaping and tagged accessible structure; retain screen/JSON/PDF parity tests.
- Add chart layout and font-size/readability checks across long names, mixed scripts and large warnings. The present consultation PDF is rasterized and fits source pages to A4.
- Add explicit consultant annotations, separate from deterministic calculations; require consent and deliberate persistence/export choices.
- Consider configurable birthplace vs current observer location for topocentric transits, never silently infer residence.

**Release gate:** Telugu shaping, readable layout, no clipped paragraphs, accessible content and identical result identity across exports. No private annotation is sent to external AI by default.

### P3 — More advanced timing and research skills

- Compute exact ingress/period-boundary candidates with explicit reference instants, tolerances and root/bracket checks instead of treating monthly samples as windows.
- Expand varga work to evidence-linked domain cross-checks with documented variant rules and time sensitivity.
- Add disagreement explanations: which natal/dasha/transit rules differ, with IDs and conventions, rather than fabricated consensus percentages.
- If an uncertainty range is supplied, distinguish sampled stability from exhaustive interval bounds. A future rectification feature would need explicit observed-event evidence, uncertainty accounting and human review; the current five samples are not rectification.

**Release gate:** finite-period and before-birth handling, matched calculation conventions, DST/date crossings, failure/partial paths, exact-event fixtures and no invented certainty or guaranteed event dates.

### P4 — Scale, privacy and daily operations

- Isolate CPU work in bounded workers/queues; share workload limits across agent and premium endpoints.
- Add authenticated per-user quotas, distributed limits and reviewed transport/origin policies before public multi-tenant deployment.
- Measure real target-device load/render/export latency, split the main bundle, and set regression budgets using recorded baselines.
- Add sanitized structured operational metrics without birth payloads. Document retention/deletion for optional saved results.
- Add repeatable browser/export tests to CI once a supported runner/browser setup is maintained; current scheduled CI runs type/engine/workflow/build gates, not the local scratch browser harness.

**Release gate:** measurable performance under bounded load, cancellation/failure isolation, no private-birth-data leakage and operator-visible failures. Current process-local counters are not a complete production security or availability boundary.

## Daily improvement loop

Configured workflow: `.github/workflows/quality.yml`.

1. On PR, main/arena push, manual dispatch or scheduled daily run: install locked dependencies, type-check, run the full verification suite and build.
2. Publish real step outcomes to the Actions summary and retain diagnostic logs for 14 days. The workflow has read-only repository permission, does not retain checkout credentials and does not deploy or edit rules.
3. Review failures and add a minimal synthetic regression fixture before fixing a defect. Never hide a failed check to preserve a green label.
4. Re-run affected gates plus the complete suite; record limitations and seek review before merging formula or interpretation changes.
5. Periodically inspect flaky tests, uncovered conventions, skipped prose and performance measurements; choose the next roadmap item from evidence, not from feature counts.

**Activation:** the scheduled workflow must be merged onto the repository's default branch and GitHub Actions must be enabled. The schedule is 03:00 UTC / 08:30 IST, subject to GitHub delays/disablement policies. A checked-in configuration is not proof that any hosted run has occurred. Required merge checks/branch protection are separate repository settings and have not been automatically configured.

**Non-goal:** unattended daily “AI learning” from private birth charts, self-modifying astrology rules, unreviewed deployments or promises that daily tests make future predictions perfect.

## Definition of done for every new skill

- [ ] Registered bilingual purpose, supported traditions/settings and dependencies.
- [ ] Canonical structured output with stable, resolvable evidence IDs and computation/source provenance.
- [ ] Correct unavailable/not-applicable/failed distinctions; no first-period or unrelated-source fallbacks.
- [ ] Tests for direct calculation parity, boundaries, intentional corruption where applicable, non-mutation and localization invariance.
- [ ] Human-readable uncertainty/limitations; no invented probability scores, guarantees or competitor claims.
- [ ] Reproducible fixtures and documented independent references where an independent accuracy claim is made.
- [ ] Safe cancellation/admission, no arbitrary code execution or hidden private-data persistence.
- [ ] Semantic mobile UI, readable export where applicable, and regression evidence.
- [ ] Documentation, review and passing full quality gates before release.
