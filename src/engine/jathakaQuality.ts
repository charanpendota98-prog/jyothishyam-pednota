/** Independent arithmetic/representation checks. Not a second ephemeris and
 * not a certification of predictive accuracy. Tolerances reflect chart fields
 * rounded to four decimal degrees and strength values rounded by the engine. */
import { birthInputToUTCDate, NAKSHATRAS, type CompleteChartResult, type ZodiacTradition } from './ephemeris.ts';
import { auditJathakaClaims, type ClaimAuditResult } from './jathakaClaimAudit.ts';
import { generateTeluguSampoornaJathakam, type CompleteTeluguJathakamReport } from './teluguJathakam.ts';

export interface QualityCheck { id: string; name: string; nameTe: string; ok: boolean }
const classical = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
const nine = [...classical, 'Rahu', 'Ketu'];
const mod = (v: number, n: number) => ((v % n) + n) % n;
const near = (a: number, b: number, tolerance: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance;
const angleDistance = (a: number, b: number) => Math.abs(mod(a - b + 180, 360) - 180);
const validLon = (n: number) => Number.isFinite(n) && n >= 0 && n < 360;
// Accept either neighbour ONLY within the serialized longitude's rounding interval.
const matchesRounded = (longitude: number, expected: number, derive: (n: number) => number) =>
  validLon(longitude) && [longitude - 0.000051, longitude, longitude + 0.000051].some((n) => derive(mod(n, 360)) === expected);
const d9 = (n: number) => Math.floor(n * 3 / 10) % 12;
const d10 = (n: number) => { const sign = Math.floor(n / 30); return (sign + (sign % 2 ? 8 : 0) + Math.floor((n % 30) / 3)) % 12; };

export function checkChartIntegrity(c: CompleteChartResult, tradition: ZodiacTradition = c.tradition ?? 'vedic'): QualityCheck[] {
  const checks: QualityCheck[] = [];
  const add = (id: string, name: string, nameTe: string, ok: boolean) => checks.push({ id, name, nameTe, ok });
  const ids = c.planets.map((p) => p.id);
  add('planet-set', 'Nine classical planets are present exactly once', 'నవగ్రహాలు ఒక్కొక్కసారి ఉన్నాయి', new Set(ids).size === ids.length && nine.every((id) => ids.includes(id)));
  let resolved = NaN;
  try { resolved = birthInputToUTCDate(c.input).getTime(); } catch { /* recorded as failure */ }
  add('utc-jd', 'Birth UTC and Julian day agree', 'జన్మ UTC, జూలియన్ దినం సరిపోతున్నాయి', near(Date.parse(c.utcIso), resolved, 1) && near(c.julianDay, resolved / 86_400_000 + 2440587.5, 1e-7));
  add('coordinates', 'Finite, normalized planetary and angle coordinates', 'గ్రహ, లగ్న స్ఫుటాలు చెల్లుబాటులో ఉన్నాయి', [c.ascendant, c.midheaven, ...c.planets].every((p) => [p.activeLon, p.siderealLon, p.tropicalLon].every(validLon)));
  add('active-frame', 'Active longitude follows the selected tradition', 'ఎంచుకున్న సంప్రదాయానికి స్ఫుటాలు సరిపోతున్నాయి', [c.ascendant, c.midheaven, ...c.planets].every((p) => near(p.activeLon, tradition === 'vedic' ? p.siderealLon : p.tropicalLon, 0.000101)));
  add('signs', 'Rasi indices agree with active longitudes', 'స్ఫుటాలకు రాశి సూచికలు సరిపోతున్నాయి', [c.ascendant, c.midheaven, ...c.planets].every((p) => matchesRounded(p.activeLon, p.signIndex, (n) => Math.floor(n / 30))));
  add('nakshatra', 'Nakshatra and pada agree with sidereal positions', 'నిరయన స్ఫుటాలకు నక్షత్రం, పాదం సరిపోతున్నాయి', [c.ascendant, ...c.planets].every((p) => matchesRounded(p.siderealLon, NAKSHATRAS.findIndex((n) => n.name === p.nakshatra), (n) => Math.floor(n / (360 / 27))) && matchesRounded(p.siderealLon, p.pada, (n) => Math.floor((n % (360 / 27)) / (360 / 108)) + 1)));
  add('vargas', 'D1, D9 and D10 agree with subdivision arithmetic', 'D1, D9, D10 విభజన గణితంతో సరిపోతున్నాయి', c.planets.every((p) => matchesRounded(p.siderealLon, p.d1Sign, (n) => Math.floor(n / 30)) && matchesRounded(p.siderealLon, p.d9Sign, d9) && matchesRounded(p.siderealLon, p.d10Sign, d10)) && matchesRounded(c.ascendant.siderealLon, c.ascendant.d9Sign, d9) && matchesRounded(c.ascendant.siderealLon, c.ascendant.d10Sign, d10));
  const rahu = c.planets.find((p) => p.id === 'Rahu');
  const ketu = c.planets.find((p) => p.id === 'Ketu');
  add('node-axis', 'Rahu and Ketu are 180 degrees apart', 'రాహు, కేతువుల మధ్య 180 డిగ్రీల దూరం ఉంది', Boolean(rahu && ketu && near(angleDistance(rahu.siderealLon, ketu.siderealLon), 180, 0.000201)));
  add('houses', 'Twelve unique houses and valid planetary assignments', 'పన్నెండు ప్రత్యేక భావాలు, గ్రహ భావ స్థానాలు సరైనవి', c.houses.length === 12 && c.houses.every((h, i) => h.house === i + 1) && c.planets.every((p) => Number.isInteger(p.house) && p.house >= 1 && p.house <= 12) && (c.input.houseSystem !== 'whole_sign' || c.planets.every((p) => p.house === mod(p.signIndex - c.ascendant.signIndex, 12) + 1)));
  const av = c.ashtakavarga;
  const rows = classical.map((id) => av.bhinnashtakavarga[id]);
  add('ashtakavarga', 'Ashtakavarga rows, columns and total reconcile', 'అష్టకవర్గ వరుసలు, నిలువు మొత్తాలు సరిపోతున్నాయి', rows.every((row) => row?.length === 12 && row.every((v) => Number.isInteger(v) && v >= 0 && v <= 8)) && av.sarvashtakavarga.length === 12 && av.sarvashtakavarga.every((v, i) => v === rows.reduce((sum, row) => sum + (row?.[i] ?? NaN), 0)) && av.totalBindus === 337 && av.sarvashtakavarga.reduce((sum, v) => sum + v, 0) === av.totalBindus);
  add('shadbala', 'Seven Shadbala rows and strength units reconcile', 'సప్తగ్రహ షడ్బల వరుసలు, ప్రమాణాలు సరిపోతున్నాయి', c.shadbala.length === 7 && new Set(c.shadbala.map((s) => s.planet)).size === 7 && classical.every((id) => c.shadbala.some((s) => s.planet === id)) && c.shadbala.every((s) => s.requiredRupas > 0 && near(s.totalVirupas / 60, s.totalRupas, 0.006) && near(s.totalRupas / s.requiredRupas, s.ratio, 0.006)));
  add('yoga-links', 'Detected yoga planets resolve to the chart', 'యోగాల్లో పేర్కొన్న గ్రహాలు చక్రంలో ఉన్నాయి', c.vedicYogas.every((y) => y.planets.length > 0 && y.planets.every((id) => ids.includes(id))));
  return checks;
}

export interface JathakaQuality {
  chartChecks: QualityCheck[];
  textAudit: ClaimAuditResult | null;
  scope: 'core-report-whole-sign' | 'unsupported-report-convention';
  ok: boolean;
}
/** Existing prose claim parser assumes a sidereal, whole-sign report. Never
 * label other conventions audited by applying that parser indiscriminately. */
export function auditJathakaQuality(c: CompleteChartResult, report?: CompleteTeluguJathakamReport, tradition: ZodiacTradition = c.tradition ?? 'vedic'): JathakaQuality {
  const chartChecks = checkChartIntegrity(c, tradition);
  const applicable = tradition === 'vedic' && c.input.houseSystem === 'whole_sign';
  const textAudit = applicable ? auditJathakaClaims(report ?? generateTeluguSampoornaJathakam(c), c) : null;
  return { chartChecks, textAudit, scope: applicable ? 'core-report-whole-sign' : 'unsupported-report-convention', ok: chartChecks.every((check) => check.ok) && Boolean(textAudit && textAudit.checked > 0 && textAudit.failed === 0) };
}
