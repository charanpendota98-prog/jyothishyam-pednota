import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import type { AddressInfo } from 'node:net';
import { buildPremiumConsultation, monthSampleDates, shiftBirthInstant } from '../src/premium/consultationEngine.ts';
import { createPremiumRouter } from '../src/premium/router.ts';
import { AgentValidationError } from '../src/agents/validation.ts';
import { birthInputToUTCDate, calculateChart, type BirthInput } from '../src/engine/ephemeris.ts';
import { GOCHARA_FAVOURABLE_HOUSES, GOCHARA_VEDHA_HOUSES } from '../src/engine/gocharaVedhaEngine.ts';

let checks = 0;
function check(value: unknown, label: string) { assert.ok(value, label); checks++; }
const input: BirthInput = { name: 'Consultation fixture', date: '1998-05-14', time: '08:45:00', lat: 17.385, lng: 78.4867, tzOffsetHours: 5.5, timezone: 'Asia/Kolkata', city: 'Hyderabad', country: 'India', ayanamsa: 'lahiri', houseSystem: 'whole_sign' };
const request = { input, asOf: '2026-12-20', lang: 'en', tradition: 'vedic' };
check(monthSampleDates('2024-01-31', 3).join() === '2024-01-31,2024-02-29,2024-03-31', 'Leap-year month-end clamping');
check(monthSampleDates('2023-01-31', 3).join() === '2023-01-31,2023-02-28,2023-03-31', 'Non-leap month-end clamping');
check(monthSampleDates('2024-02-29', 13)[12] === '2025-02-28', 'Leap anniversary');
check(monthSampleDates('2026-12-20')[1] === '2027-01-20', 'Year crossing');

for (const [date, time, offset, delta, expectedTime, expectedOffset] of [
  ['2026-03-08', '01:59:30', -5, 1, '03:00:30', -4],
  ['2026-11-01', '01:59:30', -4, 1, '01:00:30', -5],
  ['2026-11-01', '01:00:30', -5, -1, '01:59:30', -4],
] as const) {
  const original = { ...input, date, time, timezone: 'America/New_York', tzOffsetHours: offset };
  const shifted = shiftBirthInstant(original, delta);
  check(shifted.time === expectedTime && shifted.tzOffsetHours === expectedOffset, 'DST civil time and offset preserved');
  check(birthInputToUTCDate(shifted).getTime() - birthInputToUTCDate(original).getTime() === delta * 60000, 'DST actual instant delta');
}
const midnight = shiftBirthInstant({ ...input, time: '00:01:00' }, -5);
check(midnight.date === '1998-05-13' && midnight.time === '23:56:00', 'IANA date crossing');
const fixed = shiftBirthInstant({ ...input, timezone: undefined, time: '23:59:00' }, 5);
check(fixed.date === '1998-05-15' && fixed.time === '00:04:00', 'Fixed-offset date crossing');
for (const bad of [null, {}, { ...request, tradition: 'western' }, { ...request, input: { ...input, time: '24:01' } }, { ...request, input: { ...input, timezone: 'America/New_York', date: '2026-03-08', time: '02:30' } }, { ...request, input: { ...input, date: '1800-01-01', time: '00:01' } }, { ...request, input: { ...input, date: '2200-12-31', time: '23:59' } }]) {
  await assert.rejects(() => buildPremiumConsultation(bad), AgentValidationError); checks++;
}
const aborted = new AbortController(); aborted.abort();
await assert.rejects(() => buildPremiumConsultation(request, aborted.signal), { name: 'AbortError' }); checks++;
const during = new AbortController();
const running = buildPremiumConsultation(request, during.signal); during.abort();
await assert.rejects(() => running, { name: 'AbortError' }); checks++;

const baseline = await buildPremiumConsultation(request);
check(baseline.status === 'ready' && baseline.checks.length === 12 && baseline.checks.every((c) => c.ok), 'Ready with twelve integrity checks');
check(baseline.domains.length === 4 && baseline.evidence.length === 16, 'Four domains and sixteen evidence items');
check(baseline.timeline.length === 12 && baseline.sensitivity.length === 5, 'Twelve monthly and five time samples');
check(baseline.referenceUtcIso === '2026-12-20T12:00:00.000Z', 'Explicit analysis instant');
for (const d of baseline.domains) {
  check(d.evidenceIds.every((id) => baseline.evidence.some((e) => e.id === id)), 'Every domain references existing evidence');
  check(d.lord === baseline.chart.houses[d.houses.includes(10) ? 9 : d.id === 'relationship' ? 6 : d.id === 'learning' ? 4 : 3].lord, 'Domain primary lord matches chart');
}
check(baseline.sensitivity.find((s) => s.deltaMinutes === 0)!.changed.length === 0, 'Zero shift has no changes');
for (const s of baseline.sensitivity) check(Date.parse(s.utcIso) - Date.parse(baseline.chart.utcIso) === s.deltaMinutes * 60_000, 'Sensitivity UTC delta exact');
for (const row of baseline.timeline) {
  check(row.good + row.blocked + row.caution === 9, 'Transit counts sum to nine');
  check(new Set(row.transits.map((p) => p.id)).size === 9, 'Nine unique grahas');
  check(Date.parse(row.sampleISO) < Date.parse(`${row.intervalEndExclusive}T12:00:00Z`), 'Exclusive sample interval is ordered');
  for (const p of row.transits) {
    const good = GOCHARA_FAVOURABLE_HOUSES[p.id as keyof typeof GOCHARA_FAVOURABLE_HOUSES].includes(p.houseFromMoon);
    check(good === (p.verdict !== 'bad'), 'Favourable table used');
    check(p.vedhaHouse === (good ? GOCHARA_VEDHA_HOUSES[p.id as keyof typeof GOCHARA_VEDHA_HOUSES][p.houseFromMoon] ?? null : null), 'Vedha table used');
    check((p.verdict === 'blocked') === (p.blockedBy.length > 0), 'Blocking evidence reconciles');
    if (p.id === 'Sun') check(!p.blockedBy.includes('Saturn'), 'Sun/Saturn exemption');
    if (p.id === 'Moon') check(!p.blockedBy.includes('Mercury'), 'Moon/Mercury exemption');
  }
}
for (const [calculationMethod, nodeConvention, ayanamsa] of [['geocentric', 'mean', 'lahiri'], ['topocentric', 'true', 'raman']] as const) {
  const r = await buildPremiumConsultation({ ...request, input: { ...input, calculationMethod, nodeConvention, ayanamsa } });
  const direct = calculateChart({ ...r.chart.input, date: request.asOf, time: '12:00:00', timezone: undefined, tzOffsetHours: 0 }, 'vedic', new Date(r.referenceUtcIso));
  check(r.chart.calculationMethod === calculationMethod && r.chart.nodeSphuta.convention === nodeConvention && r.chart.input.ayanamsa === ayanamsa, 'Natal settings preserved');
  for (const p of r.timeline[0].transits) check(Math.abs(p.siderealLon - direct.planets.find((x) => x.id === p.id)!.siderealLon) < 1e-10, 'Transit convention parity with chart engine');
}
const beforeBirth = await buildPremiumConsultation({ ...request, asOf: '1990-01-01' });
check(beforeBirth.chain === null && beforeBirth.status === 'limited' && beforeBirth.timeline.every((r) => r.chain === null), 'Before-birth never substitutes first dasha');
const outside = await buildPremiumConsultation({ ...request, asOf: '2190-01-01' });
check(outside.chain === null && outside.status === 'limited', 'Beyond finite dasha coverage');
const boundary = await buildPremiumConsultation({ ...request, asOf: '2200-12-31' });
check(boundary.timeline.length === 1 && boundary.status === 'limited', 'Supported-year horizon shortened');
const te = await buildPremiumConsultation({ ...request, lang: 'te', workflow: 'invalid', partner: 'discard', topic: 'discard' });
check(te.lang === 'te' && JSON.stringify(te.domains) === JSON.stringify(baseline.domains), 'Language and unrelated fields do not alter calculation');
check(te.warnings.every((w) => w.en && w.te), 'All warnings bilingual');

// Real HTTP server, controlled builder: deterministic capacity, disconnect and reset checks.
let clock = 1_000;
const waits: { resolve: () => void; signal?: AbortSignal }[] = [];
let sawAbort = false;
const app = express(); app.use(express.json());
app.use('/api/premium', createPremiumRouter(async (raw, signal) => {
  if ((raw as { invalid?: boolean }).invalid) throw new AgentValidationError('Invalid fixture');
  if ((raw as { failure?: boolean }).failure) throw new Error('private internals');
  await new Promise<void>((resolve, reject) => {
    waits.push({ resolve, signal });
    signal?.addEventListener('abort', () => { sawAbort = true; reject(signal.reason); }, { once: true });
  });
  return baseline;
}, () => clock));
const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/premium/report`;
const post = (body = {}, signal?: AbortSignal) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
const waitFor = async (predicate: () => boolean) => { for (let i = 0; i < 100 && !predicate(); i++) await new Promise((resolve) => setTimeout(resolve, 10)); assert.ok(predicate(), 'HTTP condition reached'); };
try {
  const invalid = await post({ invalid: true }); check(invalid.status === 400 && invalid.headers.get('cache-control') === 'no-store', 'Validation error and privacy header');
  const failure = await post({ failure: true }); check(failure.status === 500 && !(await failure.text()).includes('private internals'), 'Generic internal error');
  const first = post(); const second = post(); await waitFor(() => waits.length === 2);
  const full = await post(); check(full.status === 429 && full.headers.get('retry-after') === '2', 'Two-job capacity enforced');
  waits.splice(0).forEach((w) => w.resolve());
  check((await first).status === 200 && (await second).status === 200, 'Active slots released after completion');
  const cancel = new AbortController(); const cancelled = post({}, cancel.signal).catch(() => null);
  await waitFor(() => waits.length === 1); cancel.abort(); await cancelled; await waitFor(() => sawAbort);
  check(sawAbort, 'Disconnect abort propagated to builder'); waits.splice(0);
  clock += 60_001;
  for (let i = 0; i < 20; i++) check((await post({ invalid: true })).status === 400, 'Attempts counted in reset window');
  const limit = await post({ invalid: true }); check(limit.status === 429 && limit.headers.has('retry-after'), 'Twenty-attempt process limit');
  clock += 60_001; check((await post({ invalid: true })).status === 400, 'Window expires and failed jobs release slots');
} finally { server.closeAllConnections(); await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }
console.log(`Premium consultation verification passed: ${checks} checks.`);
