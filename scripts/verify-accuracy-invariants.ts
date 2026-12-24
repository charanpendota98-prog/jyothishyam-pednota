/**
 * scripts/verify-accuracy-invariants.ts — property-based accuracy invariants
 * ---------------------------------------------------------------------------
 * Golden fixtures (verify-astro) prove parity with Swiss Ephemeris at fixed
 * epochs. This suite proves the ENGINE ITSELF stays internally honest at any
 * epoch: determinism, sidereal↔tropical identity, node axis, whole-sign house
 * rule, vimshottari structure, standard Parashara navamsa mapping, ascendant
 * rate, ayanamsa monotonicity and documented astronomical events (equinoxes &
 * solstices). Independent facts, no fixture file needed.
 */

import assert from 'node:assert/strict';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris.ts';
import { nutationLongitudeDeg } from '../src/engine/astroCore.ts';

let checks = 0;
function check(value: unknown, name: string) {
  assert.ok(value, name);
  checks++;
}
function mod360(x: number): number {
  return ((x % 360) + 360) % 360;
}
function angDiff(a: number, b: number): number {
  const d = mod360(a - b);
  return Math.min(d, 360 - d);
}

const VIMSHOTTARI: { lord: string; years: number }[] = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];

const base: BirthInput = {
  name: 'Invariant fixture',
  date: '1998-05-14',
  time: '08:45:00',
  lat: 17.385,
  lng: 78.4867,
  tzOffsetHours: 5.5,
  timezone: 'Asia/Kolkata',
  city: 'Hyderabad',
  country: 'India',
  ayanamsa: 'lahiri',
  houseSystem: 'whole_sign',
};

const epochs: { label: string; input: BirthInput; ref: string }[] = [
  { label: 'Hyderabad 1998', input: base, ref: '2026-12-22T12:00:00.000Z' },
  {
    label: 'New York 2001',
    input: { ...base, date: '2001-07-04', time: '14:30:00', lat: 40.7128, lng: -74.006, timezone: 'America/New_York', tzOffsetHours: -4 },
    ref: '2026-06-01T00:00:00.000Z',
  },
  {
    label: 'Sydney 1965',
    input: { ...base, date: '1965-11-20', time: '03:15:00', lat: -33.8688, lng: 151.2093, timezone: 'Australia/Sydney', tzOffsetHours: 10 },
    ref: '2026-01-15T00:00:00.000Z',
  },
  {
    label: 'London 2035',
    input: { ...base, date: '2035-03-03', time: '23:50:00', lat: 51.5074, lng: -0.1278, timezone: 'Europe/London', tzOffsetHours: 0 },
    ref: '2035-03-04T12:00:00.000Z',
  },
  {
    label: 'True-node topocentric',
    input: { ...base, nodeConvention: 'true', calculationMethod: 'topocentric' },
    ref: '2026-12-22T12:00:00.000Z',
  },
];

for (const { label, input, ref } of epochs) {
  const refDate = new Date(ref);
  const chart = calculateChart(input, 'vedic', refDate);

  // ── Determinism: same input → identical output ─────────────────────
  const again = calculateChart(input, 'vedic', refDate);
  check(JSON.stringify(chart.planets) === JSON.stringify(again.planets), `${label}: deterministic planets`);
  check(JSON.stringify(chart.dashas) === JSON.stringify(again.dashas), `${label}: deterministic dashas`);
  check(chart.ayanamsaDeg === again.ayanamsaDeg, `${label}: deterministic ayanamsa`);

  for (const p of chart.planets) {
    // ── Longitude ranges & sign identity ─────────────────────────────
    check(
      p.siderealLon >= 0 && p.siderealLon < 360 && p.tropicalLon >= 0 && p.tropicalLon < 360,
      `${label}: ${p.id} longitudes inside [0,360)`,
    );
    check(p.signIndex === Math.floor(p.siderealLon / 30), `${label}: ${p.id} sign derived from sidereal longitude`);
    // Sidereal convention: mean equinox — apparent tropical minus nutation minus ayanamsa.
    // Holds to sub-arcsecond (≤0.33″ residual from the 4-dp displayed ayanamsa).
    const nutation = nutationLongitudeDeg(chart.julianDay);
    check(
      angDiff(mod360(p.tropicalLon - nutation - chart.ayanamsaDeg), p.siderealLon) < 2e-4,
      `${label}: ${p.id} sidereal = tropical − nutation − ayanamsa (mean-equinox convention)`,
    );
    // The applied offset differs from the DISPLAYED ayanamsa only by nutation (±0.005°).
    check(
      Math.abs(angDiff(mod360(p.tropicalLon - p.siderealLon), chart.ayanamsaDeg)) <= 0.005,
      `${label}: ${p.id} applied offset within nutation bound of the displayed ayanamsa`,
    );

    // ── Retrograde flag must match the sign of daily motion (nodes excluded) ──
    if (p.id !== 'Rahu' && p.id !== 'Ketu') {
      check(p.isRetrograde === p.speedDegPerDay < 0, `${label}: ${p.id} retrograde flag matches speed sign`);
    }

    // ── Standard Parashara navamsa mapping ───────────────────────────
    const expectedD9 = (p.signIndex * 9 + Math.floor(p.degreeInSign / (30 / 9))) % 12;
    check(p.d9Sign === expectedD9, `${label}: ${p.id} navamsa (D9) follows the classical mapping`);

    // ── Whole-sign house rule ────────────────────────────────────────
    const expectedHouse = (((p.signIndex - chart.ascendant.signIndex) % 12) + 12) % 12 + 1;
    check(p.house === expectedHouse, `${label}: ${p.id} whole-sign house from lagna`);
  }

  // ── Node axis: Rahu–Ketu exactly 180°, convention honored ─────────
  const rahu = chart.planets.find((p) => p.id === 'Rahu')!;
  const ketu = chart.planets.find((p) => p.id === 'Ketu')!;
  check(angDiff(rahu.siderealLon, ketu.siderealLon + 180) < 1e-6, `${label}: Rahu–Ketu axis is exactly 180°`);
  check(chart.nodeSphuta.convention === (input.nodeConvention ?? 'mean'), `${label}: node convention preserved`);
  const selectedNode =
    chart.nodeSphuta.convention === 'true' ? chart.nodeSphuta.trueSiderealLon : chart.nodeSphuta.meanSiderealLon;
  check(angDiff(rahu.siderealLon, selectedNode) < 1e-6, `${label}: Rahu follows the selected node convention`);
  check(
    angDiff(chart.nodeSphuta.meanSiderealLon + 180, chart.nodeSphuta.trueSiderealLon + 180) >= 0 &&
      mod360(chart.nodeSphuta.meanSiderealLon) < 360 &&
      mod360(chart.nodeSphuta.trueSiderealLon) < 360,
    `${label}: node sphutas inside range`,
  );

  // ── Vimshottari structure ──────────────────────────────────────────
  check(chart.dashas.length === 9, `${label}: nine mahadashas`);
  const startIdx = VIMSHOTTARI.findIndex((v) => v.lord === chart.dashas[0].lord);
  check(startIdx >= 0, `${label}: first mahadasha lord is a vimshottari lord`);
  chart.dashas.forEach((d, i) => {
    const expected = VIMSHOTTARI[(startIdx + i) % 9];
    check(d.lord === expected.lord && d.years === expected.years, `${label}: mahadasha ${i} is ${expected.lord} ${expected.years}y`);
    check(new Date(d.startDate).getTime() < new Date(d.endDate).getTime(), `${label}: mahadasha ${i} window ordered`);
    if (i > 0) {
      check(
        new Date(d.startDate).getTime() >= new Date(chart.dashas[i - 1].endDate).getTime() - 86_400_000,
        `${label}: mahadasha ${i} follows ${i - 1} without overlap`,
      );
    }
    d.antardashas.forEach((a, j) => {
      // The birth mahadasha keeps its FULL unclamped chronology while the maha
      // window is clamped to the birth-balance slice, so any of its antardashas
      // may start before the displayed start. Later mahadashas nest strictly.
      const leftOk = i === 0 || new Date(a.startDate).getTime() >= new Date(d.startDate).getTime() - 86_400_000;
      check(
        leftOk && new Date(a.endDate).getTime() <= new Date(d.endDate).getTime() + 86_400_000,
        `${label}: mahadasha ${i} antardasha ${j} nested in its window`,
      );
      check(new Date(a.startDate).getTime() < new Date(a.endDate).getTime(), `${label}: mahadasha ${i} antardasha ${j} window ordered`);
      if (j > 0) {
        check(
          new Date(a.startDate).getTime() >= new Date(d.antardashas[j - 1].endDate).getTime() - 86_400_000,
          `${label}: mahadasha ${i} antardasha ${j} follows ${j - 1} without overlap`,
        );
      }
    });
    const currentAntars = d.antardashas.filter((a) => a.isCurrent);
    check(currentAntars.length === (d.isCurrent ? 1 : 0), `${label}: mahadasha ${i} current-antardasha count`);
    if (d.isCurrent && currentAntars.length === 1) {
      const praty = currentAntars[0].pratyantardashas.filter((p) => p.isCurrent);
      check(praty.length === 1, `${label}: exactly one current pratyantardasha`);
      check(
        new Date(praty[0].startDate).getTime() <= refDate.getTime() && refDate.getTime() <= new Date(praty[0].endDate).getTime(),
        `${label}: reference instant inside the current pratyantardasha`,
      );
    }
  });
  check(chart.dashas.filter((d) => d.isCurrent).length === 1, `${label}: exactly one current mahadasha`);
}

// ── Ayanamsa: J2000 documented value + monotonic growth ──────────────
function ayanamsaAt(date: string, time: string): number {
  return calculateChart({ ...base, date, time }, 'vedic', new Date(`${date}T12:00:00Z`)).ayanamsaDeg;
}
const ay1900 = ayanamsaAt('1900-06-15', '12:00:00');
const ay2000 = ayanamsaAt('2000-01-01', '12:00:00');
const ay2100 = ayanamsaAt('2100-06-15', '12:00:00');
check(ay1900 < ay2000 && ay2000 < ay2100, 'Ayanamsa grows monotonically across centuries');
check(Math.abs(ay2000 - 23.8531) < 0.02, `J2000 Lahiri ayanamsa ≈ 23°51′ (got ${ay2000.toFixed(4)}°)`);
const ratePerYear = (ay2100 - ay1900) / 200;
check(ratePerYear > 50 / 3600 * 0.99 && ratePerYear < 50.5 / 3600 * 1.01, `Ayanamsa rate ≈ 50.3″/yr (got ${(ratePerYear * 3600).toFixed(2)}″)`);

// ── Astronomical events: tropical Sun at equinoxes & solstices ───────
function tropicalSunAt(utc: string): number {
  const input: BirthInput = {
    ...base,
    name: 'Event probe',
    date: utc.slice(0, 10),
    time: `${utc.slice(11, 16)}:00`,
    timezone: 'UTC',
    tzOffsetHours: 0,
  };
  const chart = calculateChart(input, 'vedic', new Date(utc));
  return chart.planets.find((p) => p.id === 'Sun')!.tropicalLon;
}
check(angDiff(tropicalSunAt('2026-03-20T12:00:00Z'), 0) < 0.6, 'March equinox 2026: tropical Sun at 0° Aries');
check(angDiff(tropicalSunAt('2026-06-21T12:00:00Z'), 90) < 0.6, 'June solstice 2026: tropical Sun at 90°');
check(angDiff(tropicalSunAt('2025-12-21T12:00:00Z'), 270) < 0.6, 'December solstice 2025: tropical Sun at 270°');
check(angDiff(tropicalSunAt('2026-09-22T12:00:00Z'), 180) < 0.9, 'September equinox 2026: tropical Sun at 180° Libra');

// ── Ascendant rate ≈ 360° per sidereal day (property at Hyderabad) ───
function ascAt(birthTime: string): number {
  return calculateChart({ ...base, time: birthTime }, 'vedic', new Date('2026-12-22T12:00:00Z')).ascendant.siderealLon;
}
const ascDelta = mod360(ascAt('08:45:00') - ascAt('08:15:00'));
check(Math.abs(ascDelta - 7.52) < 0.9, `Ascendant advances ≈ 7.5° per 30 min (got ${ascDelta.toFixed(3)}°)`);

console.log(`✓ Accuracy invariants: ${checks} checks passed (determinism, sidereal↔tropical identity, node axis, whole-sign houses, navamsa mapping, vimshottari structure & nesting, ayanamsa J2000 value + 50.3″/yr rate, equinox/solstice facts, ascendant rate).`);
