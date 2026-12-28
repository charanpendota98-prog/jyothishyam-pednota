/**
 * verify-vastu-three-plans.ts — “మూడు వాస్తు ప్రణాళికలు” శాస్త్ర నియమాల పరీక్ష.
 *
 *   npx tsx scripts/verify-vastu-three-plans.ts
 *
 * చూసేది (మూడు వేర్వేరు ప్లాట్లకు):
 *   • సరిగ్గా 3 ప్రణాళికలు · A/B/C · ముఖాలు వేరు (తూర్పు · ఉత్తర · పశ్చిమ) · పేర్లు వేరు
 *   • ప్రతిదానిలో యజమాని పేరు + గ్రామం + DD-MM-YYYY తేదీ ముద్రితం
 *   • స్కోరు 0–100 · ర్యాంకులు స్కోరుకు సరిపోతాయి · సిఫారసు అత్యధిక స్కోరే
 *   • శాస్త్ర నియమాలు: వంటగది ఆగ్నేయం (NE కాదు) · యజమాని గది నైరుతి · బ్రహ్మస్థానం ఖాళీ
 *   • ఏ పాఠ్యంలోనూ NaN/undefined లేదు · తెలుగు పాఠ్యం ఉంది
 */
import { buildVastuThreePlans } from '../src/engine/vastuThreePlans.ts';
import type { PlotPlanInput } from '../src/engine/vastuPlotPlannerEngine.ts';

let pass = 0;
let fail = 0;
const check = (label: string, value: boolean, detail?: string) => {
  if (value) {
    pass += 1;
    return;
  }
  fail += 1;
  console.log(`  ✗ ${label}${detail ? `: ${detail}` : ''}`);
};

const telugu = /[\u0C00-\u0C7F]/;
const badToken = (text: string) => ['NaN', 'undefined', 'Infinity', 'Invalid Date', '[object Object]'].filter((t) => text.includes(t));

const PLOTS: Array<[string, PlotPlanInput]> = [
  ['1.1 గుంట (33×36) నివాసం', { areaValue: 1.1, unit: 'gunta', widthFt: 33, depthFt: 36, facing: 'E', roadWidthFt: 30, use: 'residential', familySize: 4, bedrooms: 3, parkingCars: 1, clientName: 'చరణ్', village: 'సిద్దిపేట' }],
  ['2 గుంట (40×54) రెండు అంతస్తులు', { areaValue: 2, unit: 'gunta', widthFt: 40, depthFt: 54, facing: 'E', roadWidthFt: 40, use: 'residential', familySize: 6, bedrooms: 4, parkingCars: 2, floors: 2, clientName: 'సీత', village: 'విజయవాడ' }],
  ['150 చ.గజం వ్యాపారం', { areaValue: 150, unit: 'sqyd', facing: 'E', roadWidthFt: 30, use: 'commercial', parkingCars: 1, clientName: 'రమేష్', village: 'హైదరాబాద్' }],
];

for (const [label, input] of PLOTS) {
  console.log(`\n${label}`);
  const result = buildVastuThreePlans(input, { lagnaTe: 'కన్య', moonSignTe: 'వృషభ', fourthLordTe: 'గురువు' });

  check('సరిగ్గా 3 ప్రణాళికలు', result.plans.length === 3, String(result.plans.length));
  check('కోడ్‌లు A · B · C', result.plans.map((p) => p.code).join('') === 'ABC', result.plans.map((p) => p.code).join(''));
  const facings = new Set(result.plans.map((p) => p.facing));
  check('ముఖాలు వేర్వేరు (తూర్పు · ఉత్తర · పశ్చిమ)', facings.size === 3 && facings.has('E') && facings.has('N') && facings.has('W'), [...facings].join(','));
  const names = new Set(result.plans.map((p) => p.nameTe));
  check('పేర్లు వేర్వేరు', names.size === 3, [...names].join(' | '));

  for (const plan of result.plans) {
    const tag = `${label} · ${plan.code}`;
    check(`${tag}: స్కోరు 0–100`, plan.score >= 0 && plan.score <= 100, String(plan.score));
    check(`${tag}: స్కోరు వివరణ ఉంది`, plan.scoreBreakdownTe.includes(`${plan.score}/100`), plan.scoreBreakdownTe);
    check(`${tag}: యజమాని పేరు ముద్రితం`, plan.titleBlockTe.some((l) => l.includes(input.clientName ?? '')), plan.titleBlockTe[0]);
    check(`${tag}: గ్రామం ముద్రితం`, plan.titleBlockTe.some((l) => l.includes(input.village ?? '')), plan.titleBlockTe[1]);
    check(
      `${tag}: తేదీ DD-MM-YYYY`,
      plan.titleBlockTe.some((l) => /\b\d{2}-\d{2}-\d{4}\b/.test(l)),
      plan.titleBlockTe.find((l) => l.includes('తేదీ')) ?? '—'
    );
    check(`${tag}: గదులు ≥ 5`, plan.plan.rooms.length >= 5, String(plan.plan.rooms.length));
    check(`${tag}: పోలిక పంక్తిలో స్కోరు ఉంది`, result.compareTe.some((l) => l.startsWith(plan.code) && l.includes(`${plan.score}/100`)));

    const kitchen = plan.plan.rooms.find((r) => r.key === 'kitchen');
    if (kitchen) {
      check(`${tag}: వంటగది ఆగ్నేయం/తూర్పు — ఈశాన్యం కాదు`, kitchen.zone !== 'NE', `zone ${kitchen.zone}`);
    }
    const master = plan.plan.rooms.find((r) => r.key === 'master');
    if (master) {
      check(`${tag}: యజమాని గది నైరుతి/దక్షిణం — ఈశాన్యం కాదు`, master.zone === 'SW' || master.zone === 'S', `zone ${master.zone}`);
    }

    // బ్రహ్మస్థానం (భవన కేంద్రం) ఏ గదిలోనూ ఇరుక్కోకూడదు.
    const b = plan.plan.building;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const insideCentre = plan.plan.rooms.filter((r) => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h);
    // నియమం: కేంద్రం ఖాళీ అయితే అలా చెప్పాలి; గది ఇరుక్కుంటే **దోషం + పరిహారం**
    // తప్పనిసరిగా ప్రకటించాలి (దాచకూడదు) మరియు స్కోరులో శిక్ష పడాలి.
    check(
      `${tag}: బ్రహ్మస్థానం స్థితి నిజాయితీగా ప్రకటితం`,
      plan.brahmasthan.clear === (insideCentre.length === 0),
      `clear=${plan.brahmasthan.clear} · centreRooms=${insideCentre.map((r) => r.labelTe).join(',')}`
    );
    check(`${tag}: బ్రహ్మస్థానం నిబంధన వచనం ఉంది`, plan.brahmasthan.textTe.length > 10 && plan.brahmasthan.remedyTe.length > 10);
    if (!plan.brahmasthan.clear) {
      check(`${tag}: దోషమైతే పరిహారం జాబితాలో ఉంది`, plan.pariharaTe.includes(plan.brahmasthan.remedyTe), plan.pariharaTe.slice(0, 2).join(' | '));
      check(`${tag}: దోషమైతే జాగ్రత్తల్లో కనిపిస్తుంది`, plan.watchoutsTe.some((w) => w.includes('బ్రహ్మస్థానం')));
    }

    const allText = [
      plan.brahmasthan.textTe,
      plan.brahmasthan.remedyTe,
      plan.nameTe,
      plan.bestForTe,
      plan.applicableWhenTe,
      plan.entranceTe,
      plan.scoreBreakdownTe,
      plan.jathakaFitTe,
      ...plan.titleBlockTe,
      ...plan.strengthsTe,
      ...plan.watchoutsTe,
      ...plan.pariharaTe,
    ].join(' ');
    check(`${tag}: NaN/undefined లేదు`, badToken(allText).length === 0, badToken(allText).join(', '));
    check(`${tag}: తెలుగు పాఠ్యం`, telugu.test(plan.nameTe) && telugu.test(plan.jathakaFitTe));
  }

  const best = Math.max(...result.plans.map((p) => p.score));
  const recommended = result.plans.find((p) => p.code === result.recommendedCode);
  check('సిఫారసు అత్యధిక స్కోరుకే', Boolean(recommended && recommended.score === best), `${result.recommendedCode} vs ${best}`);
  const ranksOk = [...result.plans].sort((a, b) => a.rank - b.rank).every((p, i, arr) => i === 0 || arr[i - 1].score >= p.score);
  check('ర్యాంకులు స్కోరు క్రమానికి సరిపోతాయి', ranksOk, result.plans.map((p) => `${p.code}:${p.rank}`).join(' '));
  check('పోలిక పంక్తులు 3', result.compareTe.length === 3, String(result.compareTe.length));
  check('గమనికలు ఉన్నాయి', result.notesTe.length >= 3, String(result.notesTe.length));
  check('తూర్పు/ఉత్తర ముఖం పశ్చిమం కంటే తక్కువ కాదు', (result.plans.find((p) => p.facing === 'E')?.score ?? 0) > (result.plans.find((p) => p.facing === 'W')?.score ?? 0));
}

console.log(`\n${fail === 0 ? '✓' : '✗'} మూడు వాస్తు ప్రణాళికలు: ${pass} పాస్ · ${fail} విఫలం (${PLOTS.length} ప్లాట్లు × 3 ప్రణాళికలు)`);
if (fail > 0) process.exit(1);
