import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculateChart, calculateVimshottariDasha, type BirthInput, type CompleteChartResult } from '../src/engine/ephemeris.ts';
import { auditJathakaQuality, checkChartIntegrity } from '../src/engine/jathakaQuality.ts';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam.ts';

let checks = 0;
function check(ok: unknown, label: string) { assert.ok(ok, label); checks++; }
const golden = JSON.parse(readFileSync('scripts/golden/ephemeris-golden.json', 'utf8')) as { cases: { label: string; utc: string; lat: number; lon: number }[] };
for (const g of golden.cases) {
  const input: BirthInput = { name: g.label, date: g.utc.slice(0, 10), time: g.utc.slice(11), lat: g.lat, lng: g.lon, tzOffsetHours: 0, city: 'Golden fixture', country: 'Fixture', ayanamsa: 'lahiri', houseSystem: 'whole_sign' };
  const c = calculateChart(input, 'vedic', new Date(`${g.utc}Z`));
  const q = auditJathakaQuality(c);
  for (const result of q.chartChecks) check(result.ok, `${g.label}: ${result.id}`);
  check(q.textAudit && q.textAudit.checked >= 40 && q.textAudit.failed === 0, `${g.label}: recognized report claims agree`);
  check(q.scope === 'core-report-whole-sign' && q.ok, `${g.label}: scoped audit passes`);
}

const input: BirthInput = { name: 'Quality fixture', date: '1998-05-14', time: '08:45:00', lat: 17.385, lng: 78.4867, tzOffsetHours: 5.5, timezone: 'Asia/Kolkata', city: 'Hyderabad', country: 'India', ayanamsa: 'lahiri', houseSystem: 'whole_sign' };
const instant = new Date('2026-12-20T12:00:00Z');
const c = calculateChart(input, 'vedic', instant);
const corruptionCases: { id: string; mutate: (chart: CompleteChartResult) => void }[] = [
  { id: 'planet-set', mutate: (x) => { x.planets[1].id = x.planets[0].id; } },
  { id: 'utc-jd', mutate: (x) => { x.julianDay += 0.1; } },
  { id: 'coordinates', mutate: (x) => { x.midheaven.activeLon = NaN; } },
  { id: 'active-frame', mutate: (x) => { x.planets[0].activeLon += 1; } },
  { id: 'signs', mutate: (x) => { x.planets[0].signIndex = (x.planets[0].signIndex + 1) % 12; } },
  { id: 'nakshatra', mutate: (x) => { x.planets[0].pada = (x.planets[0].pada % 4) + 1; } },
  { id: 'vargas', mutate: (x) => { x.planets[0].d9Sign = (x.planets[0].d9Sign + 1) % 12; } },
  { id: 'node-axis', mutate: (x) => { x.planets.find((p) => p.id === 'Ketu')!.siderealLon += 1; } },
  { id: 'houses', mutate: (x) => { x.planets[0].house = (x.planets[0].house % 12) + 1; } },
  { id: 'ashtakavarga', mutate: (x) => { x.ashtakavarga.sarvashtakavarga[0] += 1; } },
  { id: 'shadbala', mutate: (x) => { x.shadbala[0].ratio += 0.5; } },
  { id: 'yoga-links', mutate: (x) => { x.vedicYogas.push({ name: 'Invalid', sanskrit: '', category: 'Raja Yoga', planets: ['UnknownPlanet'], citation: '', summary: '', strength: 'High' }); } },
];
for (const test of corruptionCases) {
  const changed = structuredClone(c);
  test.mutate(changed);
  check(checkChartIntegrity(changed).find((result) => result.id === test.id)?.ok === false, `Detect injected ${test.id} corruption`);
}

const report = generateTeluguSampoornaJathakam(c);
const wrong = structuredClone(report);
const mercury = c.planets.find((p) => p.id === 'Mercury')!;
wrong.dwadashaBhavaPhalitalu[0].predictionTe += ` బుధుడు ${(mercury.house % 12) + 1}వ భావంలో ఉన్నాడు.`;
check((auditJathakaQuality(c, wrong).textAudit?.failed ?? 0) > 0, 'Injected false book statement is detected');
for (const tradition of ['western', 'hybrid'] as const) {
  const tropical = calculateChart(input, tradition, instant);
  check(checkChartIntegrity(tropical, tradition).every((r) => r.ok), `${tradition}: correct active frame passes`);
  const q = auditJathakaQuality(tropical, undefined, tradition);
  check(q.textAudit === null && !q.ok && q.scope === 'unsupported-report-convention', `${tradition}: never claim a Vedic prose audit`);
}
const quadrant = calculateChart({ ...input, houseSystem: 'sripati' }, 'vedic', instant);
check(auditJathakaQuality(quadrant).textAudit === null, 'No whole-sign prose verification for Sripati');

// Cross-method/convention matrices; quality checks do not silently assume Lahiri, mean nodes or geocentric mode.
for (const ayanamsa of ['lahiri', 'raman', 'kp', 'fagan_bradley', 'yukteshwar', 'true_citra', 'pushya'] as const) {
  for (const nodeConvention of ['mean', 'true'] as const) {
    for (const calculationMethod of ['geocentric', 'topocentric'] as const) {
      const variant = calculateChart({ ...input, ayanamsa, nodeConvention, calculationMethod }, 'vedic', instant);
      for (const result of checkChartIntegrity(variant)) check(result.ok, `${ayanamsa}/${nodeConvention}/${calculationMethod}: ${result.id}`);
    }
  }
}

check(c.referenceUtcIso === instant.toISOString(), 'Chart records the analysis instant');
const historical = calculateChart(input, 'vedic', new Date('2005-01-01T12:00:00Z'));
check(historical.dashas.find((d) => d.isCurrent)?.lord !== c.dashas.find((d) => d.isCurrent)?.lord, 'Explicit reference instant changes period flags');
check(historical.planets[0].siderealLon === c.planets[0].siderealLon, 'Reference date does not move natal planets');
const birth = Date.parse(c.utcIso);
const moon = c.planets.find((p) => p.id === 'Moon')!;
for (const ref of [new Date(birth - 1), new Date('2200-01-01T00:00:00Z')]) {
  const periods = calculateVimshottariDasha(moon.siderealLon, new Date(birth), ref, c.input.tzOffsetHours);
  check(periods.every((d) => !d.isCurrent && d.antardashas.every((a) => !a.isCurrent && a.pratyantardashas.every((p) => !p.isCurrent))), 'No active period outside covered lifetime');
  const unavailable = generateTeluguSampoornaJathakam({ ...c, referenceUtcIso: ref.toISOString(), dashas: periods });
  check(!unavailable.currentDashaPhalamTe.available, 'Report marks uncovered period unavailable');
  check(unavailable.currentDashaPhalamTe.mahadashaTe === 'మహాదశ అందుబాటులో లేదు', 'Report never substitutes first Mahadasha');
  check(!unavailable.currentDashaPhalamTe.phalamTe.includes('నడుస్తున్నది'), 'No invented current-period prediction');
}
const atBirth = calculateVimshottariDasha(moon.siderealLon, new Date(birth), new Date(birth), c.input.tzOffsetHours);
check(atBirth.filter((d) => d.isCurrent).length === 1, 'Exactly one active Mahadasha at birth');
assert.throws(() => calculateChart(input, 'vedic', new Date('invalid'))); checks++;
check(report.currentDashaPhalamTe.available && report.currentDashaPhalamTe.phalamTe.includes('ప్రస్తుత గోచార స్థానాలు కావు'), 'Report separates natal positions from transits');
check(report.tarabalaChakraTe[0].natureTe === 'మిశ్రమ / జాగ్రత్త కాలం', 'Janma Tara is not overwritten as auspicious');
const natalSaturn = report.doshaParikshana.find((d) => d.nameTe.startsWith('జన్మ శని'));
check(natalSaturn && natalSaturn.isPresent === null && natalSaturn.severityTe === 'జన్మ స్థితి మాత్రమే', 'Natal Saturn is not reported as a current Sade Sati diagnosis');
console.log(`✓ Jathakam quality: ${checks} checks passed (30 fixture epochs, injected corruptions, reference-time boundaries, 28 calculation variants, core text and truthful unavailable states).`);
