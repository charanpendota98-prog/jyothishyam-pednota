# In-app additions
Existing: 6 agents and 15 skills, deterministic, in src/agents (catalog.ts, runtime.ts,
orchestrator.ts, validation.ts). Extend the same types and pattern. scripts/verify-agents.ts
may assert the current catalog; update it deliberately and keep its old checks.

## Agents
| id | Telugu name | Skills |
|---|---|---|
| muhurta | ముహూర్త నిపుణుడు | panchanga_muhurta |
| guidance | సలహా నిపుణుడు | remedies, prashna_naming_vastu |
| explainer | తెలుగు వివరణకర్త | plain_explanation, share_summary |
The existing reviewer agent also gets safety_review.

## Skills: input -> output (acceptance)
1. plain_explanation: evidence list -> summary, reason, source per finding.
   Every sentence maps to an evidence id. Works without an LLM (templates).
2. safety_review: any user-facing text -> pass, or flagged phrases with safer wording.
   Runs after explanation and AI answers. Tests for Telugu and English.
3. panchanga_muhurta: date range, place, purpose -> windows with reasons and exclusions,
   using muhurtaEngine and annualMuhurtaEngine. "No suitable window" is a valid result.
4. remedies: chart evidence -> optional remedies with source, using upayaPariharaEngine.
5. prashna_naming_vastu: wraps prashnaEngine, namakaranaEngine, vastuShastraEngine with
   their own inputs; never fills in missing inputs.
6. share_summary: reviewed findings -> short PDF or WhatsApp text; birth details excluded
   unless the user ticks to include them.

LLM use: explainer only, optional, facts passed in as data, output checked against
evidence ids and safety_review; on failure show the template text and say AI was not used.
