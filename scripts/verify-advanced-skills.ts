import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { calculateChart, type BirthInput, type CompleteChartResult } from '../src/engine/ephemeris.ts';
import { buildPremiumConsultation } from '../src/premium/consultationEngine.ts';
import { sampleBirthTimeSensitivity, shiftBirthInstant } from '../src/engine/consultationEvidence.ts';
import { advancedSkillImplementations, type AdvancedSkillData } from '../src/agents/advancedSkills.ts';
import { AGENT_CATALOG, SKILLS, WORKFLOWS } from '../src/agents/catalog.ts';
import { parseAgentRequest } from '../src/agents/validation.ts';
import { runAgentWorkflow, type SkillOutput } from '../src/agents/orchestrator.ts';
import { createAgentRouter } from '../src/agents/router.ts';

let count = 0;
function check(value: unknown, label: string) { assert.ok(value, label); count++; }
function data<K extends AdvancedSkillData['kind']>(output: SkillOutput, kind: K): Extract<AdvancedSkillData, { kind: K }> {
  assert.equal(output.data?.kind, kind); count++;
  return output.data as Extract<AdvancedSkillData, { kind: K }>;
}
const input: BirthInput = { name: 'Synthetic advanced fixture', date: '1998-05-14', time: '08:45:00', lat: 17.385, lng: 78.4867, tzOffsetHours: 5.5, timezone: 'Asia/Kolkata', city: 'Hyderabad', country: 'India', ayanamsa: 'lahiri', houseSystem: 'whole_sign' };
const request = { input, asOf: '2026-12-20', lang: 'en', tradition: 'vedic', workflow: 'complete' };
const reference = new Date('2026-12-20T12:00:00Z');
// కేటలాగ్ పెరిగినప్పుడు ఈ సంఖ్యలు కూడా పెరగాలి — తగ్గితే skill/ఏజెంట్ తొలగించినట్లు.
check(AGENT_CATALOG.version === '1.3.0' && SKILLS.length === 21 && WORKFLOWS.length === 11, 'Public version and capabilities updated');
check(new Set(SKILLS.map((skill) => skill.id)).size === SKILLS.length, 'Registry IDs unique');
for (const workflow of WORKFLOWS) {
  const ids = ['chart', ...workflow.skills, 'synthesis', 'review'];
  check(new Set(ids).size === ids.length, 'Workflow IDs unique');
  check(ids.every((id) => SKILLS.some((skill) => skill.id === id && skill.dependencies.every((dependency) => ids.includes(dependency)))), 'Each public workflow is dependency-closed');
}
const variants: BirthInput[] = [
  input,
  { ...input, nodeConvention: 'true', calculationMethod: 'topocentric', ayanamsa: 'raman', houseSystem: 'sripati' },
  { ...input, date: '1969-07-20', time: '20:17:40', timezone: undefined, tzOffsetHours: 0, lat: -33.8688, lng: 151.2093 },
  { ...input, date: '2026-03-08', time: '01:59:30', timezone: 'America/New_York', tzOffsetHours: -5, lat: 40.7128, lng: -74.006 },
  { ...input, date: '2026-11-01', time: '01:59:30', timezone: 'America/New_York', tzOffsetHours: -4, lat: 40.7128, lng: -74.006 },
  { ...input, date: '1900-01-01', time: '00:01:30', timezone: undefined, tzOffsetHours: 5.5, ayanamsa: 'kp' },
];
let negativeDrikSeen = false;
for (const fixture of variants) {
  const r = parseAgentRequest({ ...request, input: fixture });
  const chart = calculateChart(r.input, r.tradition, reference);
  const before = JSON.stringify(chart);
  const handlers = advancedSkillImplementations(r, () => chart);
  const outputs = await Promise.all(Object.values(handlers).map((handler) => handler()));
  for (const output of outputs) {
    check(output.coverage === 'available', 'Supported advanced skill supplies data');
    check(output.checks!.length >= 2 && output.checks!.every((c) => c.ok), 'Advanced skill integrity checks pass');
    const ids = new Set(output.evidence.map((e) => e.id));
    check(ids.size === output.evidence.length && output.findings.every((f) => f.evidenceIds.length > 0 && f.evidenceIds.every((id) => ids.has(id))), 'Advanced evidence links complete and unique');
  }
  const passport = data(outputs[0], 'provenance');
  check(passport.birthUtcIso === chart.utcIso && passport.offsetHours === chart.input.tzOffsetHours && passport.referenceUtcIso === reference.toISOString(), 'Passport records resolved timezone and explicit reference');
  const strength = data(outputs[1], 'strength');
  assert.deepEqual(strength.rows, chart.shadbala); count++;
  negativeDrikSeen ||= strength.rows.some((row) => row.drikBala < 0);
  check(strength.rows.length === 7 && outputs[1].evidence.length === 7, 'Seven strength records');
  const bindus = data(outputs[2], 'ashtakavarga');
  check(bindus.total === 337 && bindus.columns.length === 12, 'Twelve signs and 337 bindus');
  for (const column of bindus.columns) {
    check(column.total === chart.ashtakavarga.sarvashtakavarga[column.signIndex], 'SAV sign value exactly preserved');
    check(column.house === (column.signIndex - chart.ascendant.signIndex + 12) % 12 + 1, 'Bindu house label uses explicit whole-sign offset');
    check(Object.values(column.byPlanet).reduce((sum, v) => sum + v, 0) === column.total, 'Seven BAV contributions reconcile');
  }
  const transit = data(outputs[3], 'transits').snapshot;
  const direct = calculateChart({ ...chart.input, date: request.asOf, time: '12:00:00', timezone: undefined, tzOffsetHours: 0 }, 'vedic', reference);
  for (const p of transit.transits) check(p.siderealLon === direct.planets.find((other) => other.id === p.id)!.siderealLon, 'Transit positions preserve all natal settings');
  check(transit.transits.find((p) => p.id === 'Sun')!.blockedBy.every((id) => id !== 'Saturn') && transit.transits.find((p) => p.id === 'Saturn')!.blockedBy.every((id) => id !== 'Sun'), 'Bidirectional Sun/Saturn exemptions');
  check(transit.transits.find((p) => p.id === 'Moon')!.blockedBy.every((id) => id !== 'Mercury') && transit.transits.find((p) => p.id === 'Mercury')!.blockedBy.every((id) => id !== 'Moon'), 'Bidirectional Moon/Mercury exemptions');
  const samples = data(outputs[4], 'sensitivity').samples;
  for (const s of samples) {
    check(Date.parse(s.utcIso) - Date.parse(chart.utcIso) === s.deltaMinutes * 60_000, 'Every sample has exact actual-instant shift');
    const expected = calculateChart(shiftBirthInstant(chart.input, s.deltaMinutes), 'vedic', reference);
    check(s.lagna === expected.ascendant.signIndex && s.d9Lagna === expected.ascendant.d9Sign && s.d10Lagna === expected.ascendant.d10Sign && s.moonPada === expected.planets.find((p) => p.id === 'Moon')!.pada, 'Sensitivity placements agree with direct chart engine');
  }
  if (fixture.timezone === 'America/New_York' && fixture.date === '2026-03-08') check(samples.find((s) => s.deltaMinutes === 1)!.localTime === '03:00:30', 'Spring-gap wall clock skips nonexistent hour');
  if (fixture.timezone === 'America/New_York' && fixture.date === '2026-11-01') check(samples.find((s) => s.deltaMinutes === 1)!.localTime === '01:00:30' && samples.find((s) => s.deltaMinutes === 1)!.offsetHours === -5, 'Fall-fold wall clock uses matching new offset');
  check(JSON.stringify(chart) === before, 'Adapters do not mutate the shared natal chart');
}
check(negativeDrikSeen, 'Fixtures exercise signed negative Drik Bala without discarding it');

// Corruption detection must not be merely an always-green UI.
const parsed = parseAgentRequest(request);
const chart = calculateChart(parsed.input, 'vedic', reference);
const corrupt = async (mutate: (c: CompleteChartResult) => void, skill: 'strength' | 'ashtakavarga' | 'provenance') => {
  const copy = structuredClone(chart); mutate(copy);
  const result = await advancedSkillImplementations(parsed, () => copy)[skill]();
  check(result.checks?.some((c) => !c.ok), `Injected ${skill} corruption is detected`);
};
await corrupt((c) => { c.shadbala[0].sthanaBala += 1; }, 'strength');
await corrupt((c) => { c.shadbala[0].ratio = NaN; }, 'strength');
await corrupt((c) => { c.shadbala[0].requiredRupas = 0; }, 'strength');
await corrupt((c) => { c.shadbala.push({ ...c.shadbala[0] }); }, 'strength');
await corrupt((c) => { c.ashtakavarga.sarvashtakavarga[0]++; }, 'ashtakavarga');
await corrupt((c) => { c.ashtakavarga.totalBindus--; }, 'ashtakavarga');
await corrupt((c) => { c.ashtakavarga.bhinnashtakavarga.Sun[0]++; c.ashtakavarga.bhinnashtakavarga.Moon[0]--; }, 'ashtakavarga');
await corrupt((c) => { c.calculationMethod = 'topocentric'; }, 'provenance');
await corrupt((c) => { c.referenceUtcIso = '2026-01-01T12:00:00.000Z'; }, 'provenance');

const complete = await runAgentWorkflow(request);
check(complete.status === 'completed' && complete.steps.length === 14 && complete.checks.every((c) => c.ok), 'Complete workflow integrates all five new skills');
for (const workflow of ['precision', 'strength', 'transit'] as const) {
  const run = await runAgentWorkflow({ ...request, workflow });
  check(run.status === 'completed', 'New workflow completes with review');
  check(run.steps.every((s) => s.output?.coverage === 'available') && run.coverage.available === run.steps.length, 'New workflow coverage reconciles');
}
const before = await runAgentWorkflow({ ...request, workflow: 'transit', asOf: '1900-01-01' });
check(before.status === 'partial' && before.steps.find((s) => s.id === 'transits')!.output!.coverage === 'unavailable' && !before.steps.find((s) => s.id === 'transits')!.output!.data, 'Before-birth transits explicitly unavailable, never a fake result');
const outside = await runAgentWorkflow({ ...request, workflow: 'transit', asOf: '2200-01-01' });
check(outside.status === 'partial' && outside.steps.find((s) => s.id === 'dasha')!.output!.coverage === 'unavailable' && outside.steps.find((s) => s.id === 'transits')!.output!.coverage === 'available', 'Finite dasha omission does not fabricate or suppress a supported transit sample');
const edge = await runAgentWorkflow({ ...request, workflow: 'precision', input: { ...input, date: '1800-01-01', time: '00:01:00' } });
check(edge.status === 'partial' && edge.steps.find((s) => s.id === 'sensitivity')!.output!.coverage === 'unavailable', 'Sensitivity boundary preserves partial coverage instead of an unsupported sample');
for (const tradition of ['western', 'hybrid'] as const) {
  const run = await runAgentWorkflow({ ...request, tradition });
  check(run.status === 'partial', 'Non-Vedic complete run is honestly partial');
  for (const id of ['strength', 'ashtakavarga', 'transits', 'sensitivity']) check(run.steps.find((s) => s.id === id)!.output!.coverage === 'not_applicable' && !run.steps.find((s) => s.id === id)!.output!.data, 'Vedic-only advanced skill supplies no misleading tropical data');
  check(run.steps.find((s) => s.id === 'provenance')!.output!.coverage === 'available', 'Provenance remains applicable in other traditions');
}
const te = await runAgentWorkflow({ ...request, lang: 'te' });
for (const id of ['provenance', 'strength', 'ashtakavarga', 'transits', 'sensitivity']) {
  const enOutput = complete.steps.find((s) => s.id === id)!.output!;
  const teOutput = te.steps.find((s) => s.id === id)!.output!;
  assert.deepEqual(teOutput.data, enOutput.data); count++;
  check(/[\u0C00-\u0C7F]/.test(teOutput.summary), 'Advanced summaries localized without changing arithmetic');
}
const premium = await buildPremiumConsultation(request);
assert.deepEqual(premium.sensitivity, data(complete.steps.find((s) => s.id === 'sensitivity')!.output!, 'sensitivity').samples); count++;
assert.deepEqual(premium.timeline[0], data(complete.steps.find((s) => s.id === 'transits')!.output!, 'transits').snapshot); count++;
const abort = new AbortController();
const cancelled = sampleBirthTimeSensitivity(chart, reference, abort.signal); abort.abort();
await assert.rejects(cancelled, { name: 'AbortError' }); count++;
await assert.rejects(() => runAgentWorkflow(request, AbortSignal.abort()), { name: 'AbortError' }); count++;

// Admission/cancellation under the heavier advanced workload: use controlled work, not timing races.
let signalsAborted = 0;
let notifyStart: () => void = () => {};
const pending: (() => void)[] = [];
const app = express(); app.use(express.json());
app.use('/api/agents', createAgentRouter(async (_raw, signal) => {
  await new Promise<void>((resolve, reject) => { pending.push(resolve); notifyStart(); signal?.addEventListener('abort', () => { signalsAborted++; reject(signal.reason); }, { once: true }); });
  return complete;
}));
const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/agents/run`;
const post = (signal?: AbortSignal) => fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal });
async function started(n: number) { while (pending.length < n) await new Promise<void>((resolve) => { notifyStart = resolve; }); }
try {
  const first = post(); const second = post(); await started(2);
  const busy = await post(); check(busy.status === 429 && busy.headers.get('retry-after') === '2' && busy.headers.get('cache-control') === 'no-store', 'At most two active agent jobs, with private retry response');
  pending.splice(0).forEach((resolve) => resolve());
  check((await first).ok && (await second).ok, 'Admitted jobs release slots after completion');
  const disconnect = new AbortController(); const stopped = post(disconnect.signal).catch(() => null); await started(1); disconnect.abort(); await stopped;
  for (let i = 0; signalsAborted === 0 && i < 100; i++) await new Promise((resolve) => setTimeout(resolve, 10));
  check(signalsAborted === 1, 'Disconnect propagated to agent builder'); pending.splice(0);
  const next = post(); await started(1); pending.shift()!(); check((await next).ok, 'Cancelled job releases capacity');
} finally { server.closeAllConnections(); await new Promise<void>((resolve) => server.close(() => resolve())); }
console.log(`✓ Advanced skills: ${count} checks passed (structured evidence, six convention/DST fixtures, corruption injection, coverage, premium parity, cancellation and HTTP capacity).`);
