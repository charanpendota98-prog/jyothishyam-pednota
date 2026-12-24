import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { AGENT_CATALOG, WORKFLOWS } from '../src/agents/catalog.ts';
import { executeSkills, validateSkillGraph, type ExecutableSkill } from '../src/agents/runtime.ts';
import { parseAgentRequest, AgentValidationError } from '../src/agents/validation.ts';
import { runAgentWorkflow } from '../src/agents/orchestrator.ts';
import { retrieveAgentSources } from '../src/agents/sourceRetrieval.ts';
import { reviewSafetyText, SAFETY_RULES } from '../src/agents/careSkills.ts';
import { agentRouter } from '../src/agents/router.ts';
import { calculateChart, calculateSynastryComparison, calculateVimshottariDasha, type BirthInput } from '../src/engine/ephemeris.ts';

const input: BirthInput = {
  name: 'Agent fixture', date: '1998-05-14', time: '08:45:00', lat: 17.385,
  lng: 78.4867, tzOffsetHours: 5.5, timezone: 'Asia/Kolkata', city: 'Hyderabad', country: 'India',
  ayanamsa: 'lahiri', houseSystem: 'whole_sign',
};
const partner: BirthInput = { ...input, name: 'Explicit partner', date: '1995-08-14', time: '09:30' };
const request = { input, asOf: '2026-12-20', lang: 'en', tradition: 'vedic', workflow: 'complete' };
let assertions = 0;
function check(value: unknown, message: string) { assert.ok(value, message); assertions++; }
function rejectsInput(value: unknown) { assert.throws(() => parseAgentRequest(value), AgentValidationError); assertions++; }

// Validation is strict and preserves supported calculation conventions.
rejectsInput(null);
rejectsInput({ ...request, input: { ...input, lat: '17' } });
rejectsInput({ ...request, input: { ...input, lat: NaN } });
rejectsInput({ ...request, input: { ...input, lng: 181 } });
rejectsInput({ ...request, input: { ...input, date: '2026-02-30' } });
rejectsInput({ ...request, input: { ...input, time: '24:00' } });
rejectsInput({ ...request, input: { ...input, timezone: 'Invalid/Zone' } });
rejectsInput({ ...request, input: { ...input, ayanamsa: 'toString' } });
rejectsInput({ ...request, input: { ...input, calculationMethod: 'unknown' } });
rejectsInput({ ...request, input: { ...input, houseSystem: 'unknown' } });
rejectsInput({ ...request, input: { ...input, nodeConvention: 'unknown' } });
rejectsInput({ ...request, input: { ...input, name: 'x'.repeat(121) } });
rejectsInput({ ...request, asOf: 'not-a-date' });
rejectsInput({ ...request, asOf: '2201-01-01' });
rejectsInput({ ...request, topic: 'x'.repeat(401) });
rejectsInput({ ...request, lang: 'fr' });
rejectsInput({ ...request, tradition: 'unknown' });
rejectsInput({ ...request, workflow: '__proto__' });
rejectsInput({ ...request, workflow: 'relationship' });
rejectsInput({ ...request, workflow: 'relationship', partner, tradition: 'western' });
rejectsInput({ ...request, input: { ...input, timezone: 'America/New_York', date: '2026-03-08', time: '02:30' } });
rejectsInput({ ...request, input: { ...input, timezone: 'America/New_York', date: '2026-11-01', time: '01:30' } });
const parsed = parseAgentRequest({ ...request, input: { ...input, notes: 'do not retain', unknown: 'discard' } });
check(!('notes' in parsed.input) && !('unknown' in parsed.input), 'Discard extra private fields');
check(parseAgentRequest({ input }, new Date('2026-12-20T01:00:00Z')).asOf === '2026-12-20', 'Default date uses explicit clock');
check(parseAgentRequest({ ...request, input: { ...input, date: '2024-02-29' } }).input.date === '2024-02-29', 'Leap day accepted');

// Runtime rejects invalid plans and executes independent dependencies as a wave.
const noop = () => undefined;
for (const invalid of [
  [{ id: 'a', agent: 'x', dependencies: ['missing'], execute: noop }],
  [{ id: 'a', agent: 'x', dependencies: ['a'], execute: noop }],
  [{ id: 'a', agent: 'x', dependencies: ['b'], execute: noop }, { id: 'b', agent: 'x', dependencies: ['a'], execute: noop }],
  [{ id: 'a', agent: 'x', dependencies: [], execute: noop }, { id: 'a', agent: 'x', dependencies: [], execute: noop }],
]) { assert.throws(() => validateSkillGraph(invalid)); assertions++; }
let siblingStarted = false;
const parallelPlan: ExecutableSkill<null>[] = [
  { id: 'root', agent: 'x', dependencies: [], execute: () => 'root' },
  { id: 'a', agent: 'x', dependencies: ['root'], execute: async (_c, steps) => { check(steps.size === 1, 'Stable wave snapshot'); await Promise.resolve(); check(siblingStarted, 'Independent sibling starts before async continuation'); return 'a'; } },
  { id: 'b', agent: 'x', dependencies: ['root'], execute: () => { siblingStarted = true; return 'b'; } },
  { id: 'end', agent: 'x', dependencies: ['a', 'b'], execute: (_c, steps) => { check(steps.size === 3, 'Fan-in waits for dependencies'); return 'done'; } },
];
check((await executeSkills(parallelPlan, null)).every((s) => s.status === 'completed'), 'DAG completes');
const failed = await executeSkills([
  { id: 'bad', agent: 'x', dependencies: [], execute: () => { throw new Error('PRIVATE DETAILS'); } },
  { id: 'dependent', agent: 'x', dependencies: ['bad'], execute: noop },
  { id: 'independent', agent: 'x', dependencies: [], execute: () => 'ok' },
  { id: 'review', agent: 'x', dependencies: ['bad', 'dependent'], acceptsPartial: true, execute: () => 'partial review' },
], null);
assert.deepEqual(failed.map((s) => s.status), ['failed', 'skipped', 'completed', 'completed']); assertions++;
check(!JSON.stringify(failed).includes('PRIVATE DETAILS'), 'Errors do not leak internal details');
await assert.rejects(executeSkills(parallelPlan, null, AbortSignal.abort())); assertions++;

// Every shipped workflow must produce valid, resolvable evidence.
// Workflows that need extra user inputs get them explicitly; nothing is invented by a skill.
const workflowExtras: Record<string, Record<string, unknown>> = {
  relationship: { partner },
  muhurta: { topic: 'వివాహం' },
  guidance: {
    topic: 'ఉపాయం',
    prashna: { question: 'నా ఉద్యోగ ప్రయత్నం ఫలిస్తుందా?', category: 'job_career', number: 42 },
    naming: { gender: 'female', name: 'లిపి' },
    vastu: { placeName: 'Hyderabad', lat: 17.385, lng: 78.4867 },
    share: { includeBirthDetails: false },
  },
  explain: { share: { includeBirthDetails: false } },
};
const before = JSON.stringify({ input, partner });
for (const workflow of WORKFLOWS) {
  const run = await runAgentWorkflow({ ...request, workflow: workflow.id, ...(workflowExtras[workflow.id] ?? {}) });
  check(run.status === 'completed', `${workflow.id}: completed`);
  check(run.checks.length >= 16 && run.checks.every((c) => c.ok), `${workflow.id}: integrity checks pass`);
  check(run.steps.filter((s) => s.id === 'chart').length === 1, `${workflow.id}: one shared chart skill`);
  check(run.steps.length === workflow.skills.length + 3, `${workflow.id}: dependency-closed plan`);
  check(run.summary.length > 0, `${workflow.id}: substantive findings`);
  const ids = new Set(run.steps.flatMap((s) => s.output?.evidence.map((e) => e.id) ?? []));
  check(run.summary.every((f) => f.evidenceIds.every((id) => ids.has(id))), `${workflow.id}: no dangling references`);
  check(!JSON.stringify(run).includes('API_KEY'), `${workflow.id}: no provider credentials`);
}
check(before === JSON.stringify({ input, partner }), 'No mutation of caller profiles');

/* ---------------- v1.3 app skills: honest behaviour gates ---------------- */
// guidance without its own inputs must say so, not guess them.
const bareGuidance = await runAgentWorkflow({ ...request, workflow: 'guidance' });
const pnv = bareGuidance.steps.find((s) => s.id === 'prashna_naming_vastu');
check(pnv?.output?.coverage === 'unavailable', 'guidance without inputs: prashna/naming/vastu is unavailable, never invented');
check(bareGuidance.status !== 'completed', 'guidance without inputs is not reported as complete');
check(/never fills in missing inputs|ఎప్పుడూ ఊహించదు/.test((pnv?.output?.warnings ?? []).join(' ')), 'missing-input refusal is stated in the output');

// safety_review must catch fear language and guarantees in Telugu AND English.
for (const [text, lang] of [['మీకు మరణం తప్పదు. పెళ్లి విడాకులు తప్పవు.', 'te'], ['This is guaranteed; you will die soon.', 'en']] as const) {
  const review = reviewSafetyText(text, lang);
  check(!review.ok, `safety_review blocks fear/guarantee text (${lang})`);
  check(review.flagged.length > 0, `safety_review reports the flagged phrase (${lang})`);
  check(review.saferText !== text, `safety_review offers safer wording (${lang})`);
}
for (const [text, lang] of [['గురు దశలో ఉద్యోగ ప్రయత్నానికి అనుకూల సూచన ఉంది.', 'te'], ['The chart shows an indication of steady effort paying off.', 'en']] as const) {
  check(reviewSafetyText(text, lang).ok, `safety_review passes neutral wording (${lang})`);
}
check(SAFETY_RULES.length >= 6, 'safety rule set is non-trivial');

// muhurta windows come from the panchanga engine and are internally consistent.
const muhurtaRun = await runAgentWorkflow({ ...request, workflow: 'muhurta', topic: 'వివాహం' });
const muhurtaStep = muhurtaRun.steps.find((s) => s.id === 'panchanga_muhurta');
const muhurtaData = muhurtaStep?.output?.data as { kind: 'muhurta'; windows: { date: string; score: number }[]; scannedDays: number } | undefined;
check(muhurtaStep?.output?.coverage === 'available', 'muhurta skill always answers (a window or an explicit “none”)');
check(muhurtaData?.kind === 'muhurta', 'muhurta skill returns muhurta data');
check(muhurtaStep?.output?.findings.every((f) => f.evidenceIds.length > 0), 'every muhurta finding cites evidence');
check((muhurtaData?.windows ?? []).every((w) => w.score >= 70 && /^\d{4}-\d{2}-\d{2}$/.test(w.date)), 'listed windows pass the stated threshold');
check(muhurtaRun.steps.some((s) => s.id === 'safety_review' && s.status === 'completed'), 'muhurta workflow runs the safety review');
check(muhurtaRun.warnings.some((w) => /pandit|పండితుడు/.test(w)), 'muhurta output asks for pandit confirmation of the final date');

// plain explanation: every sentence must carry a resolvable evidence id, and no AI is claimed.
const explainRun = await runAgentWorkflow({ ...request, workflow: 'explain', share: { includeBirthDetails: false } });
const explainStep = explainRun.steps.find((s) => s.id === 'plain_explanation');
const allIds = new Set(explainRun.steps.flatMap((s) => s.output?.evidence.map((e) => e.id) ?? []));
const sentences = (explainStep?.output?.data as { kind: 'explanation'; sentences: { text: string; evidenceIds: string[] }[] } | undefined)?.sentences ?? [];
check(sentences.length > 0, 'plain explanation produces sentences');
check(sentences.every((sen) => sen.text.trim().length > 0 && sen.evidenceIds.length > 0), 'every plain sentence has an evidence id');
check(sentences.every((sen) => sen.evidenceIds.every((id) => allIds.has(id))), 'plain sentences reference evidence in the same run');
check(!/AI (wrote|generated) this/i.test(JSON.stringify(explainRun)), 'no AI authorship is claimed for template text');

// share summary: birth details excluded unless opted in; blocked when the safety review fails.
const shareStep = explainRun.steps.find((s) => s.id === 'share_summary');
const shareText = (shareStep?.output?.data as { kind: 'share'; whatsapp: string; includesBirthDetails: boolean } | undefined);
check(shareText?.kind === 'share' && shareText.includesBirthDetails === false, 'share text excludes birth details by default');
check(!shareText?.whatsapp.includes('08:45'), 'share text does not leak birth time');
check(!shareText?.whatsapp.includes(input.date), 'share text does not leak birth date');
const optedShare = await runAgentWorkflow({ ...request, workflow: 'explain', share: { includeBirthDetails: true } });
const optedText = (optedShare.steps.find((s) => s.id === 'share_summary')?.output?.data as { kind: 'share'; whatsapp: string } | undefined)?.whatsapp ?? '';
check(optedText.includes(input.date), 'share text includes birth date only after explicit opt-in');

// remedies: optional, cheap-first, no purchase pressure.
const guidanceRun = await runAgentWorkflow({ ...request, workflow: 'guidance', ...(workflowExtras.guidance as object) });
const remedyStep = guidanceRun.steps.find((s) => s.id === 'remedies');
const remedyText = JSON.stringify(remedyStep?.output ?? {});
check(remedyStep?.output?.coverage === 'available', 'remedies skill returns source-backed content');
check(/ఐచ్ఛికం|optional/i.test(remedyText), 'remedies are labelled optional');
check(remedyStep?.output?.findings.some((f) => /మొదట చేయవలసినది|Do first/.test(f.title)), 'remedies lead with the no-cost option');
check(!reviewSafetyText(remedyText, 'te').flagged.length, 'remedies text passes the safety rules');

// catalog integrity for the expansion.
check(AGENT_CATALOG.version === '1.3.0', 'catalog version bumped for the app skills');
check(AGENT_CATALOG.agents.length === 9, 'nine agents are published');
check(AGENT_CATALOG.skills.length === 21, 'twenty-one skills are published');
check(AGENT_CATALOG.workflows.length === 11, 'eleven workflows are published');
check(['muhurta', 'guidance', 'explainer'].every((id) => AGENT_CATALOG.agents.some((a) => a.id === id)), 'new agents are published');
check(['panchanga_muhurta', 'remedies', 'prashna_naming_vastu', 'plain_explanation', 'safety_review', 'share_summary'].every((id) => AGENT_CATALOG.skills.some((sk) => sk.id === id)), 'new skills are published');
check(AGENT_CATALOG.skills.every((sk) => sk.name.te && sk.name.en && sk.description.te && sk.description.en), 'every skill has Telugu and English wording');
check(AGENT_CATALOG.workflows.every((w) => w.name.te && w.description.te), 'every workflow has Telugu wording');

const run = await runAgentWorkflow(request);
const chart = calculateChart(input);
const periods = calculateVimshottariDasha(chart.planets.find((p) => p.id === 'Moon')!.siderealLon, new Date(chart.utcIso), new Date('2026-12-20T12:00:00Z'), chart.input.tzOffsetHours);
const expected = periods.find((p) => p.isCurrent)!;
check(run.steps.find((s) => s.id === 'dasha')?.output?.evidence.some((e) => e.id === 'dasha.maha' && e.value.startsWith(`${expected.lord} ·`)), 'Dasha agrees with reference-time engine');
const repeated = await runAgentWorkflow(request);
assert.deepEqual(run.summary, repeated.summary); assertions++;
const old = await runAgentWorkflow({ ...request, workflow: 'timing', asOf: '1900-01-01' });
check(old.steps.find((s) => s.id === 'dasha')?.output?.evidence.length === 0, 'Before-birth dates never substitute first dasha');
check(old.warnings.some((w) => w.includes('before birth')), 'Before-birth date has an explicit warning');
const distant = await runAgentWorkflow({ ...request, workflow: 'timing', asOf: '2200-01-01' });
check(distant.steps.find((s) => s.id === 'dasha')?.output?.evidence.length === 0, 'Outside-cycle date never substitutes first dasha');
const historical = await runAgentWorkflow({ ...request, workflow: 'timing', asOf: '2005-01-01' });
check(JSON.stringify(historical.steps.find((s) => s.id === 'dasha')?.output?.findings) !== JSON.stringify(run.steps.find((s) => s.id === 'dasha')?.output?.findings), 'Analysis date changes actual dasha findings');
const western = await runAgentWorkflow({ ...request, tradition: 'western' });
check(western.steps.find((s) => s.id === 'dasha')?.output?.findings.length === 0, 'Tropical charts do not get sidereal period interpretations');
check(western.steps.find((s) => s.id === 'sources')?.output?.evidence.every((e) => !e.source.includes('bphs')), 'Western references are tradition-filtered');
const telugu = await runAgentWorkflow({ ...request, lang: 'te' });
check(/[\u0C00-\u0C7F]/.test(telugu.steps[0].output!.summary), 'Telugu summaries are localized');
const compatibility = await runAgentWorkflow({ ...request, workflow: 'relationship', partner });
const score = calculateSynastryComparison(input, partner, 'vedic').ashtaKoota.totalScored;
check(compatibility.steps.find((s) => s.id === 'synastry')?.output?.evidence[0].value === `${score} / 36`, 'Compatibility uses the real engine score');
const variant = await runAgentWorkflow({ ...request, input: { ...input, nodeConvention: 'true', calculationMethod: 'topocentric' } });
check(variant.context.nodeConvention === 'true' && variant.context.calculationMethod === 'topocentric', 'Calculation options preserved');

// Accuracy hardening: complete coverage, honest omissions, source specificity and comparison conventions.
check(run.steps.find((s) => s.id === 'houses')?.output?.evidence.length === 12, 'Complete council covers all twelve houses');
check(run.steps.find((s) => s.id === 'jathaka')?.output?.checks?.every((c) => c.ok), 'Complete council audits recognized core-report placement claims');
check(run.coverage.available === run.steps.length && run.coverage.unavailable === 0 && run.coverage.notApplicable === 0, 'Coverage totals reconcile for a full result');
check(old.status === 'partial' && old.coverage.unavailable === 1, 'Uncovered dates cannot be shown as a fully completed result');
check(western.status === 'partial' && western.coverage.notApplicable >= 3, 'Omitted Vedic skills are not passed off as complete coverage');
check(!western.steps.find((s) => s.id === 'houses')?.output?.evidence.some((e) => e.value.includes('Shadbala')), 'Vedic strength ratios are not mixed into tropical house evidence');
const unknownTopic = await runAgentWorkflow({ ...request, topic: 'notarealsourcetopic12345' });
check(unknownTopic.status === 'partial' && unknownTopic.coverage.unavailable === 1, 'Unmatched explicit topic produces a limited result');
check(unknownTopic.steps.find((s) => s.id === 'sources')?.output?.evidence.length === 0, 'No unrelated workflow references silently substitute for unknown topic');
check(retrieveAgentSources({ workflow: 'research', topic: 'remarks', tradition: 'vedic' }).length === 0, 'Substring remarks does not match planet Mars');
const sourceIds = (topic: string) => retrieveAgentSources({ workflow: 'research', topic, tradition: 'vedic' }).map((p) => p.id);
assert.deepEqual(sourceIds('Jupiter'), sourceIds('గురువు')); assertions++;
assert.deepEqual(sourceIds('Jupiter'), sourceIds('Jupiter Jupiter Jupiter')); assertions++;
check(sourceIds('Jupiter, Navamsa').length > 0, 'Punctuation-separated source terms work');
const mixedPartner = { ...partner, ayanamsa: 'raman', houseSystem: 'sripati', nodeConvention: 'true', calculationMethod: 'topocentric' };
const aligned = await runAgentWorkflow({ ...request, workflow: 'relationship', partner: mixedPartner });
check(aligned.steps.find((s) => s.id === 'synastry')?.output?.evidence[0].value === `${score} / 36`, 'Different saved partner settings are aligned to the primary comparison convention');
check(aligned.warnings.some((w) => w.includes('aligned to the primary')), 'Changed partner settings are disclosed');
check(aligned.steps.find((s) => s.id === 'synastry')?.output?.checks?.every((c) => c.ok), 'Score is checked against all eight individual factors');
check(parseAgentRequest({ ...request, input: { ...input, gender: 'female' } }).input.gender === 'female', 'Preserve explicit gender without inventing a default');
check(parseAgentRequest(request).input.gender === undefined, 'Missing gender remains unknown');
rejectsInput({ ...request, input: { ...input, gender: 'unknown' } });
const unsupported = await runAgentWorkflow({ ...request, input: { ...input, houseSystem: 'sripati' } });
check(unsupported.steps.find((s) => s.id === 'jathaka')?.output?.coverage === 'not_applicable' && unsupported.status === 'partial', 'Unsupported prose-audit house convention is explicitly limited');

// HTTP integration: real JSON requests, cache headers, validation, budget.
const app = express();
app.use(express.json());
app.use('/api/agents', agentRouter);
const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/agents`;
  const catalog = await fetch(`${base}/catalog`);
  check(catalog.headers.get('cache-control') === 'no-store', 'Catalog has no-store policy');
  assert.deepEqual(await catalog.json(), AGENT_CATALOG); assertions++;
  const post = (body: unknown) => fetch(`${base}/run`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const good = await post(request);
  check(good.ok && good.headers.get('cache-control') === 'no-store', 'Successful private run response is not cached');
  check((await good.json()).status === 'completed', 'HTTP workflow completes');
  const invalid = await post({});
  check(invalid.status === 400 && typeof (await invalid.json()).error === 'string', 'Invalid requests return structured 400');
  let limited: Response | undefined;
  for (let i = 0; i < 60; i++) { const response = await post({}); if (response.status === 429) { limited = response; break; } }
  check(limited?.status === 429 && Number(limited.headers.get('retry-after')) > 0, 'Request budget provides Retry-After');
} finally { server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve())); }
console.log(`✓ Agent Studio: ${assertions} checks passed (validation, dependency execution, ${WORKFLOWS.length} workflows, engine parity, localization, HTTP and admission budget).`);
