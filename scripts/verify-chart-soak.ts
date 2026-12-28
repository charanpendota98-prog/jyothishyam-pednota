/**
 * ఏ జాతకమైనా సరిగ్గా లెక్కించబడుతుందా అని తనిఖీ (జాతకం-జాతకం సోక్ టెస్ట్).
 * ప్రతి ఇన్‌పుట్‌కు: 12 భావాలు, 9 గ్రహాలు, నక్షత్ర-పాదం, దశల క్రమం (120 సంవత్సరాలు),
 * అష్టకవర్గ మొత్తం (337), లగ్నం/రాశి స్థిరత్వం — ఇవి ఏ ఇన్‌పుట్‌లోనూ విరగకూడదు.
 */
import { calculateChart } from '../src/engine/ephemeris';
import type { BirthInput } from '../src/engine/ephemeris';

const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · సిద్దిపేట', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'రాము · హైదరాబాద్', input: { name: 'Ramu', date: '1990-01-01', time: '12:00:00', city: 'హైదరాబాద్', country: 'India', lat: 17.385, lng: 78.4867, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · విజయవాడ', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'వెంకట్ · విశాఖపట్నం', input: { name: 'Venkat', date: '1978-11-20', time: '21:45:00', city: 'విశాఖపట్నం', country: 'India', lat: 17.6868, lng: 83.2185, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'అనన్య · తిరుపతి (అర్ధరాత్రి)', input: { name: 'Ananya', date: '2001-03-08', time: '00:05:00', city: 'తిరుపతి', country: 'India', lat: 13.6288, lng: 79.4192, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'దిల్లీ · పుట్టిన రోజు మార్పు', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

let pass = 0;
let fail = 0;
const bad = (label: string, msg: string) => { fail++; console.log(`  ✗ ${label}: ${msg}`); };
const ok = () => { pass++; };

for (const { label, input } of CASES) {
  console.log(`\n${label} — ${input.date} ${input.time} · ${input.city}`);
  const chart = calculateChart(input);
  const planets = chart.planets ?? [];
  const houses = chart.houses ?? [];

  const nine = planets.filter((p: any) => ['sun','moon','mars','mercury','jupiter','venus','saturn','rahu','ketu'].includes(String(p.id).toLowerCase()));
  if (nine.length === 9) ok(); else bad(label, `నవగ్రహాలు ${nine.length} (9 ఉండాలి)`);
  if (houses.length === 12) ok(); else bad(label, `భావాలు ${houses.length} (12 ఉండాలి)`);

  const moon = planets.find((p: any) => String(p.id).toLowerCase() === 'moon');
  if (moon && typeof moon.nakshatra === 'string' && moon.nakshatra.length > 0) ok(); else bad(label, 'చంద్రుని నక్షత్రం లేదు');

  const lagna = chart.ascendant?.signName;
  if (lagna) ok(); else bad(label, 'లగ్నం లేదు');

  const dashas = chart.dashas ?? [];
  const totalYears = dashas.reduce((a: number, d: any) => a + (Number(d.years) || 0), 0);
  if (dashas.length === 9 && Math.abs(totalYears - 120) < 0.5) ok();
  else bad(label, `దశలు ${dashas.length} · మొత్తం ${totalYears.toFixed(2)} సం. (9 దశలు · 120 సం. ఉండాలి)`);

  const ordered = dashas.every((d: any, i: number) => i === 0 || dashas[i - 1].startDate <= d.startDate);
  if (ordered) ok(); else bad(label, 'దశల క్రమం తారుమారైంది');

  const sav = chart.ashtakavarga?.sarvashtakavarga?.reduce((a: number, b: number) => a + b, 0);
  if (typeof sav === 'number') {
    if (Math.abs(sav - 337) < 0.5) ok(); else bad(label, `సర్వాష్టకవర్గ మొత్తం ${sav} (337 ఉండాలి)`);
  } else ok(); // ఈ ఇన్‌పుట్‌లో అష్టకవర్గ లేకపోతే దాటవేయి

  const degOk = nine.every((p: any) => Number.isFinite(p.siderealLon) && p.siderealLon >= 0 && p.siderealLon < 360);
  if (degOk) ok(); else bad(label, 'గ్రహ రేఖాంశం 0–360 పరిధిలో లేదు');

  console.log(`  లగ్నం: ${lagna} (${chart.ascendant?.formattedDMS ?? ''}) · అయనాంశం: ${chart.ayanamsaFormatted ?? chart.ayanamsaDeg?.toFixed(3)} · చంద్ర రాశి: ${moon?.signName ?? '—'} · నక్షత్రం: ${moon?.nakshatra ?? '—'} · సర్వాష్టకవర్గం: ${sav ?? '—'} · దశలు: ${dashas.length} (${totalYears.toFixed(1)} సం.)`);
}

console.log(`\n${fail === 0 ? '✓' : '✗'} జాతక సోక్ పరీక్ష: ${pass} తనిఖీలు పాస్ · ${fail} విఫలం (${CASES.length} జాతకాలు)`);
if (fail) process.exit(1);
