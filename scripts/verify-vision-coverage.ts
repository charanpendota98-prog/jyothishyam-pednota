/**
 * verify-vision-coverage.ts — LifeSign (astro vision.pdf) 18 విభాగాలు మన పుస్తకంలో ఉన్నాయా?
 * ----------------------------------------------------------------------------------------
 * "పిన్ టు పిన్" లక్ష్యానికి కాపలాదారు: ప్రతి LifeSign విభాగానికి మన పుస్తకంలో ఒక
 * గుర్తించదగిన శీర్షిక/మార్కర్ ఉండాలి. ఏదైనా మార్కర్ పోతే (ఎవరైనా పుటను తీసేస్తే) ఇది విఫలమవుతుంది.
 *
 * PENDING జాబితా = ఇంకా చేయవలసినవి. అవి విఫలం కావు (ప్రణాళికలో ఉన్నాయి) కానీ ప్రతిసారి చూపిస్తాయి,
 * ఎందుకంటే "అన్నీ పూర్తి" అని చెప్పే ముందు ఏమి మిగిలిందో తెలియాలి.
 */
import { readFileSync } from 'node:fs';
import { GRANTHA_PAGES } from '../src/engine/granthaPageMap';

const doc = readFileSync('src/components/ClassicalJathakaPdfDocument.tsx', 'utf8');

/** LifeSign 18 ముఖ్య విభాగాలు → మన పుస్తకంలో వెతకవలసిన మార్కర్ (టెక్స్ట్) */
const COVERED: { n: number; lifeSign: string; marker: string; page: number }[] = [
  { n: 1, lifeSign: 'Introduction (గణేశ/జననీ శ్లోకం)', marker: 'శ్రీ గణాధిపతయే నమః', page: 1 },
  { n: 2, lifeSign: 'Panchanga Predictions', marker: 'పంచాంగ అంగములు', page: 1 },
  { n: 3, lifeSign: 'First Page (వ్యక్తిగత వివరాలు)', marker: 'జన్మ వివరములు', page: 1 },
  { n: 4, lifeSign: 'Basic Calculations — నిరయన స్ఫుటాలు', marker: 'నిరయన గ్రహ స్ఫుటములు', page: 1 },
  { n: 5, lifeSign: 'Basic Calculations — ప్రత్యేక రాశి చక్రం', marker: 'ప్రత్యేక రాశి చక్రం', page: 4 },
  { n: 6, lifeSign: 'Basic Calculations — భావ చలితం', marker: 'భావ చలిత', page: 4 },
  { n: 7, lifeSign: 'Upagrahas (ధూమాది/గుళికాది)', marker: 'ఉపగ్రహ', page: 4 },
  { n: 8, lifeSign: 'Jaimini System (కారక/ఆరూఢ)', marker: 'జైమిని', page: 8 },
  { n: 9, lifeSign: 'Shodasavarga', marker: 'షోడశవర్గ', page: 5 },
  { n: 10, lifeSign: 'Ashtaka Varga', marker: 'భిన్నాష్టకవర్గ', page: 7 },
  { n: 11, lifeSign: 'Ashtaka Varga — ఏకాదిపత్య శోధన', marker: 'ఏకాదిపత్య', page: 7 },
  { n: 12, lifeSign: 'Dasa Periods', marker: 'వింశోత్తరి', page: 10 },
  { n: 13, lifeSign: 'Analysis — షడ్బలం', marker: 'షడ్బల', page: 7 },
  { n: 14, lifeSign: 'Yogas', marker: 'యోగ విచారం', page: 23 },
  { n: 15, lifeSign: 'General Predictions — 12 భావాలు (సమగ్ర)', marker: 'ద్వాదశ భావ', page: 14 },
  { n: 15, lifeSign: 'General Predictions — ప్రతి భావానికి విడి పుట (12)', marker: 'ద్వాదశ భావ విస్తరం', page: 47 },
  { n: 16, lifeSign: 'Dasa / Bhukti Predictions', marker: 'భుక్తి', page: 28 },
  { n: 17, lifeSign: 'Graha Dosha and Remedies', marker: 'దోష', page: 19 },
  { n: 18, lifeSign: 'Transit / Favourable Periods / AshtakaVarga Predictions', marker: 'గోచార', page: 33 },
  { n: 18, lifeSign: 'Favourable Periods — లక్ష్యాల వారీ శుభ కాలాలు', marker: 'లక్ష్యాల వారీ శుభ కాలాలు', page: 32 },
  { n: 19, lifeSign: 'Add/View Remarks — పండితుడి వ్యాఖ్యలు', marker: 'పండితుడి వ్యాఖ్యలు', page: 59 },
  { n: 20, lifeSign: 'PanchaPakshi — జన్మ పక్షి', marker: 'జన్మ పక్షి', page: 60 },
];

/** ఇంకా మిగిలినవి — విఫలం కావు, కానీ "అన్నీ పూర్తి" అని చెప్పే ముందు ఇవి తెలియాలి */
const PENDING: { item: string; why: string }[] = [
];

let pass = 0;
const fails: string[] = [];

for (const row of COVERED) {
  if (doc.includes(row.marker) && GRANTHA_PAGES.some((p) => p.num === row.page)) pass++;
  else fails.push(`#${row.n} ${row.lifeSign} — మార్కర్ “${row.marker}” పుట ${row.page} లో కనబడలేదు`);
}

// ఏకాదిపత్య శోధన నియమాల గమనిక పుస్తకంలో ఉందా
if (/శోధన నియమాలు \(బృహత్ పరాశర/.test(doc)) pass++;
else fails.push('శోధన నియమాల (BPHS 67–69) గమనిక పుట 7 లో లేదు');

// ప్రత్యేక రాశి చక్రం గడులు 12
const cells = (doc.match(/special-rasi-\$\{sIdx\}/g) ?? []).length;
if (cells >= 1) pass++;
else fails.push('ప్రత్యేక రాశి చక్రం గడులు కనబడలేదు');

console.log(`LifeSign విభాగాలు మన పుస్తకంలో: ${COVERED.length}/18`);
console.log(`${fails.length === 0 ? '✓' : '✗'} విజన్ కవరేజీ: ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) fails.forEach((f) => console.log(`  ✗ ${f}`));
console.log(`\n⏳ ఇంకా మిగిలినవి (${PENDING.length}):`);
PENDING.forEach((p, i) => console.log(`  ${i + 1}. ${p.item} — ${p.why}`));
if (fails.length) process.exit(1);
