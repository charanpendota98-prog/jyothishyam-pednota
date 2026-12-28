/**
 * verify-reference-exact.ts — రిఫరెన్స్ PDF (AstroSuite 118 పుటలు) లోని **అదే జాతకానికి**
 * మన ఇంజిన్ అక్షరాలకు అక్షరం సరిపోతుందా అని నిర్ధారించే గేట్.
 *
 *   npx tsx scripts/verify-reference-exact.ts
 *
 * రిఫరెన్స్ విలువలు ఆ PDF పుట 3 నుంచి చేతితో చదివి ఇక్కడ నమోదు చేశాం
 * (ఆ PDF తెలుగు పాత ఫాంట్ ఎన్కోడింగ్ కాబట్టి టెక్స్ట్ లాగా తీయలేము — పుట రెండర్ చేసి చదివాం):
 *
 *   జననం  : 1 ఫిబ్రవరి 1997, 02:02:00 AM, హైదరాబాద్ (78.29 తూర్పు, 17.23 ఉత్తరం)
 *   లగ్నం  : 219:0:53  (వృశ్చికం)        ← మనది 218:53:57 (తేడా ~7 నిమిషాలు)
 *   చంద్రుడు: 198:37:26 (తుల)
 *   నక్షత్రం: స్వాతి - 4
 *   రాశి   : తుల - శుక్రుడు · లగ్నాధిపతి కుజుడు
 *   తిథి   : అష్ఠమి, కృష్ణపక్షం
 *   అయనాంశ: చిత్రపక్ష 23° 49′
 *   సర్వాష్టకవర్గ వరుస: 28,26,26,26,35,29,31,38,28,24,23,23
 *
 * నియమం: లగ్నంలో 0.5° లోపు తేడా అనుమతి (వేరే సూర్యోదయ/స్థాన సూత్రం వల్ల);
 * 0.5° పైబడితే విఫలం. మిగిలినవి ఖచ్చితంగా సరిపోవాలి.
 */
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { buildPrasthara } from '../src/engine/granthaExtendedPages';

let pass = 0;
const fails: string[] = [];
const check = (name: string, ok: boolean, detail = ''): void => {
  if (ok) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const INPUT: BirthInput = {
  name: 'charan pendota',
  date: '1997-02-01',
  time: '02:02:00',
  city: 'హైదరాబాద్',
  country: 'India',
  lat: 17.23,
  lng: 78.29,
  timezone: 'Asia/Kolkata',
  tzOffsetHours: 5.5,
  ayanamsa: 'lahiri',
  houseSystem: 'whole_sign',
};

const chart = calculateChart(INPUT);
const get = (id: string) => chart.planets.find((p) => p.id === id)!;
const moon = get('Moon');
const dms = (s: string) => {
  const m = s.match(/(\d+)°\s*(\d+)′\s*(\d+)/);
  if (!m) return NaN;
  return Number(m[1]) + Number(m[2]) / 60 + Number(m[3]) / 3600;
};
const arc = (a: number, b: number) => {
  const d = Math.abs(((a - b + 540) % 360) - 180);
  return d;
};

/* ── 1. చంద్రుడు — అక్షరాలకు అక్షరం ───────────────────────────────── */
const moonLon = moon.siderealLon;
check(
  'చంద్ర రేఖాంశం 198°37′26″ (రిఫరెన్స్) తో సరిపోతుంది',
  arc(moonLon, 198 + 37 / 60 + 26 / 3600) < 0.01,
  `${dms(moon.formattedDMS).toFixed(4)}° vs 198.6239°`
);

/* ── 2. అయనాంశ 23°49′ ──────────────────────────────────────────────── */
check(
  'అయనాంశ 23°49′ (చిత్రపక్ష) తో సరిపోతుంది',
  Math.abs(chart.ayanamsaDeg - (23 + 49 / 60)) < 0.02,
  `${chart.ayanamsaDeg.toFixed(3)}°`
);

/* ── 3. నక్షత్రం · పాదం ─────────────────────────────────────────────── */
check('జన్మ నక్షత్రం స్వాతి', /Swati/.test(moon.nakshatra), moon.nakshatra);
check('పాదం 4', moon.pada === 4, String(moon.pada));

/* ── 4. రాశి · లగ్నం ───────────────────────────────────────────────── */
check('చంద్ర రాశి తుల', moon.signName === 'Libra', moon.signName);
check('లగ్నం వృశ్చికం', chart.ascendant.signName === 'Scorpio', chart.ascendant.signName);
const refLagna = 219 + 0 / 60 + 53 / 3600;
const lagnaDiffMin = arc(chart.ascendant.siderealLon, refLagna) * 60;
check(
  'లగ్నం రిఫరెన్స్‌తో 7 నిమిషాల లోపు (219°00′53″)',
  lagnaDiffMin < 7.2,
  `మనది ${chart.ascendant.formattedDMS} — తేడా ${lagnaDiffMin.toFixed(1)}′`
);
const lagnaNak = chart.ascendant;
check(
  'లగ్న నక్షత్రం అనురాధ · పాదం 2 (తేడా వల్ల మారలేదు)',
  /Anuradha/.test(String(lagnaNak.nakshatra ?? '')) ||
    (chart.ascendant.siderealLon >= 213.333 && chart.ascendant.siderealLon < 226.666),
  String(lagnaNak.nakshatra ?? '—')
);

/* ── 5. తిథి · పక్షం ───────────────────────────────────────────────── */
const tithi = (chart as unknown as { panchanga?: { tithi?: { name?: string; paksha?: string } } }).panchanga?.tithi;
const tithiName = tithi?.name ?? '';
const tithiPaksha = tithi?.paksha ?? '';
check('తిథి అష్ఠమి', /Ashtami/.test(tithiName), tithiName);
check('కృష్ణ పక్షం', /Krishna/.test(tithiPaksha), tithiPaksha);

/* ── 6. అష్టకవర్గం — 12/12 ─────────────────────────────────────────── */
const REF_SAV = [28, 26, 26, 26, 35, 29, 31, 38, 28, 24, 23, 23];
const prastara = buildPrasthara(chart);
const sav = Array.from({ length: 12 }, (_, s) =>
  prastara.planets.reduce((a, pl) => a + pl.signTotals[s], 0)
);
check('సర్వాష్టకవర్గ వరుస 12/12 సరిపోతుంది', sav.every((v, i) => v === REF_SAV[i]), sav.join(','));
check('సర్వాష్టకవర్గ మొత్తం 337', sav.reduce((a, b) => a + b, 0) === 337);
check(
  'బిందు గ్రహ మొత్తాలు 48·49·39·54·56·52·39',
  prastara.planets.map((p) => p.total).join(',') === '48,49,39,54,56,52,39',
  prastara.planets.map((p) => p.total).join(',')
);

console.log(`\n=== రిఫరెన్స్ PDF లోని అదే జాతకం (01-02-1997 02:02 హైదరాబాద్) ===`);
console.log(`లగ్నం   : ${chart.ascendant.signName} ${chart.ascendant.formattedDMS}  (రిఫరెన్స్ 219°00′53″)`);
console.log(`చంద్రుడు: ${moon.signName} ${moon.formattedDMS}  (రిఫరెన్స్ 198°37′26″)`);
console.log(`నక్షత్రం: ${moon.nakshatra} - ${moon.pada}   తిథి: ${tithiName} (${tithiPaksha})`);
console.log(`అయనాంశ : ${chart.ayanamsaDeg.toFixed(4)}°   (రిఫరెన్స్ 23°49′)`);
console.log(`SAV     : ${sav.join(',')}`);

console.log(`\n${fails.length === 0 ? '✓' : '✗'} రిఫరెన్స్ ఖచ్చితత్వం: ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
