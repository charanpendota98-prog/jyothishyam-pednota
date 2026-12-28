/**
 * verify-ashtakavarga-shodhana.ts — అష్టకవర్గ శోధన నియమాల పరీక్ష (BPHS 67–69)
 * ---------------------------------------------------------------------------
 * "పిన్ టు పిన్" అంటే శాస్త్ర నియమాలు అక్షరాలా అమలవుతున్నాయా అని తనిఖీ:
 *   1. త్రికోణ శోధన — సున్నా ఉన్న త్రికోణం మారదు · మూడూ సమానమైతే మూడూ 0 · లేకపోతే min తీసేయాలి
 *   2. ఏకాదిపత్య శోధన — A(a) రెండూ ఆక్రమితం మారదు · A(b) సున్నా మారదు ·
 *      B(a/b/c) ఒకటి ఆక్రమితం · C(a/b) రెండూ ఖాళీ
 *   3. పిండ సాధన — రాశి పిండం + గ్రహ పిండం = శోధ్య పిండం (గుణకారాలు BPHS 69)
 *   4. ఆరు జాతకాలపై — విలువలు ఋణాత్మకం కావు · శోధన తర్వాత విలువ పెరగదు · 7 గ్రహాలకు 7 వరుసలు
 *   5. ఏ "కల్పిత" సర్దుబాటూ లేదు (Math.max(1, …) వంటి fallback తిరిగి రాకూడదు)
 */
import {
  trikonaShodhana,
  ekadhipatyaPair,
  computeShodhana,
  DUAL_LORD_PAIRS,
} from '../src/engine/ashtakavargaShodhana';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices';

let pass = 0;
const fails: string[] = [];
const eq = (label: string, got: unknown, want: unknown) => {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a === b) pass++;
  else fails.push(`${label}: ${a} ≠ ${b}`);
};

console.log('1) త్రికోణ శోధన');
const zeros12 = Array(12).fill(0) as number[];
{
  // ఉదా: 5, 3, 6 → 2, 0, 3 (అగ్ని త్రికోణం)
  const bav = [...zeros12];
  bav[0] = 5; bav[4] = 3; bav[8] = 6;
  const out = trikonaShodhana(bav);
  eq('అగ్ని త్రికోణం 5/3/6', [out[0], out[4], out[8]], [2, 0, 3]);
}
{
  const bav = [...zeros12];
  bav[0] = 4; bav[4] = 4; bav[8] = 4;
  const out = trikonaShodhana(bav);
  eq('మూడూ సమానం → మూడూ 0', [out[0], out[4], out[8]], [0, 0, 0]);
}
{
  const bav = [...zeros12];
  bav[0] = 6; bav[4] = 0; bav[8] = 3;
  const out = trikonaShodhana(bav);
  eq('సున్నా ఉన్న త్రికోణం మారదు', [out[0], out[4], out[8]], [6, 0, 3]);
}
{
  const bav = [...zeros12];
  bav[0] = 8; bav[4] = 2; bav[8] = 5;
  const out = trikonaShodhana(bav);
  eq('max 8 → min 2 తీసేయాలి', [out[0], out[4], out[8]], [6, 0, 3]);
}

console.log('2) ఏకాదిపత్య శోధన');
eq('A(a) రెండూ ఆక్రమితం', ekadhipatyaPair(5, 3, true, true).applied, false);
eq('A(b) సున్నా', ekadhipatyaPair(0, 4, false, false).applied, false);
eq('B(a) ఆక్రమితం పెద్దది → ఖాళీ 0', [ekadhipatyaPair(5, 2, true, false).a, ekadhipatyaPair(5, 2, true, false).b], [5, 0]);
eq('B(b) ఖాళీది పెద్దది → ఆక్రమితానికి సమానం', [ekadhipatyaPair(3, 6, true, false).a, ekadhipatyaPair(3, 6, true, false).b], [3, 3]);
eq('B(c) సమానం → ఖాళీ 0', [ekadhipatyaPair(4, 4, true, false).a, ekadhipatyaPair(4, 4, true, false).b], [4, 0]);
eq('B ఆక్రమితం రెండోవైపు', [ekadhipatyaPair(2, 5, false, true).a, ekadhipatyaPair(2, 5, false, true).b], [0, 5]);
eq('C(a) రెండూ ఖాళీ · సమానం → 0/0', [ekadhipatyaPair(3, 3, false, false).a, ekadhipatyaPair(3, 3, false, false).b], [0, 0]);
eq('C(b) రెండూ ఖాళీ · పెద్దది చిన్నదానికి', [ekadhipatyaPair(6, 2, false, false).a, ekadhipatyaPair(6, 2, false, false).b], [2, 2]);
eq('జతలు 5', DUAL_LORD_PAIRS.length, 5);

console.log('3) పిండ సాధన (ఉదాహరణ లెక్క)');
{
  const bav = [...zeros12];
  bav[1] = 6; // వృషభం
  const occupied = Array(12).fill(false) as boolean[];
  const planets = [{ id: 'sun', signIndex: 1 }];
  const r = computeShodhana(bav, occupied, planets);
  // త్రికోణం: 1·5·9 త్రికోణంలో 6,0,0 → సున్నా ఉంది కాబట్టి మారదు; ఇతర త్రికోణాలు 0
  eq('శోధన తర్వాత వృషభం 6', r.afterEkadhipatya[1], 6);
  eq('రాశి పిండం = 6 × 10', r.rasiPinda, 60);
  eq('గ్రహ పిండం = 6 × 5 (సూర్యుడు)', r.grahaPinda, 30);
  eq('శోధ్య పిండం = 90', r.shodhyaPinda, 90);
}

console.log('4) ఆరు జాతకాలు');
const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · సిద్దిపేట', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'రాము · హైదరాబాద్', input: { name: 'Ramu', date: '1990-01-01', time: '12:00:00', city: 'హైదరాబాద్', country: 'India', lat: 17.385, lng: 78.4867, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · విజయవాడ', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'వెంకట్ · విశాఖపట్నం', input: { name: 'Venkat', date: '1978-11-20', time: '21:45:00', city: 'విశాఖపట్నం', country: 'India', lat: 17.6868, lng: 83.2185, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'అనన్య · తిరుపతి', input: { name: 'Ananya', date: '2001-03-08', time: '00:05:00', city: 'తిరుపతి', country: 'India', lat: 13.6288, lng: 79.4192, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'దిల్లీ 1947', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

for (const { label, input } of CASES) {
  const chart = calculateChart(input);
  const app = generateSiddhantaAdvancedAppendices(chart);
  const rows = app.ashtakavargaShodhana;
  if (rows.length === 7) pass++; else fails.push(`${label}: శోధన వరుసలు ${rows.length} (7 ఉండాలి)`);

  for (const row of rows) {
    const okNonNeg = row.afterTrikonaShodhana.every((v) => v >= 0) && row.afterEkadhipatyaShodhana.every((v) => v >= 0);
    if (okNonNeg) pass++; else fails.push(`${label}: ${row.planetId} — ఋణాత్మక విలువ`);

    const okShrink = row.afterEkadhipatyaShodhana.every((v, s) => v <= row.afterTrikonaShodhana[s]);
    if (okShrink) pass++; else fails.push(`${label}: ${row.planetId} — శోధన తర్వాత విలువ పెరిగింది`);

    const okSum = row.afterTrikonaShodhana.reduce((a, b) => a + b, 0) <= row.totalRawBindus;
    if (okSum) pass++; else fails.push(`${label}: ${row.planetId} — త్రికోణ శోధన మొత్తం ముడి మొత్తం కంటే ఎక్కువ`);

    if (row.shodhyaPinda === row.rasiPinda + row.grahaPinda) pass++;
    else fails.push(`${label}: ${row.planetId} — పిండం కూడిక తప్పు`);
  }
  const line = rows.map((r) => `${r.planetNameTe.split(' ')[0]}:${r.shodhyaPinda}`).join(' · ');
  console.log(`  ${label} → ${line}`);
}

console.log('5) కల్పిత సర్దుబాట్లు తిరిగి రాలేదు');
import { readFileSync } from 'node:fs';
const codeOnly = (path: string) =>
  readFileSync(path, 'utf8')
    .split('\n')
    .filter((l) => {
      const t = l.trim();
      return !t.startsWith('*') && !t.startsWith('//') && !t.startsWith('/*');
    })
    .join('\n');
eq('engine లో కల్పిత Math.max(1, …) లేదు', /Math\.max\(1,/.test(codeOnly('src/engine/ashtakavargaShodhana.ts')), false);
eq('appendices లో రాశి పిండ fallback లేదు', /Fallback if all triads/.test(codeOnly('src/engine/siddhantaAdvancedAppendices.ts')), false);
eq('appendices లో త్రికోణ కోడ్ నకలు లేదు', /afterTrikona\[i1\]/.test(codeOnly('src/engine/siddhantaAdvancedAppendices.ts')), false);

console.log(`\n${fails.length === 0 ? '✓' : '✗'} అష్టకవర్గ శోధన పరీక్ష: ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) { fails.forEach((f) => console.log(`  ✗ ${f}`)); process.exit(1); }
