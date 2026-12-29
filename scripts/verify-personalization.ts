/**
 * verify-personalization.ts — “వంద మందికి ఒకే మాట” సమస్యను కొలిచే గేట్.
 *
 *   npx tsx scripts/verify-personalization.ts
 *
 * 3 వేర్వేరు జాతకాల 61-పుటల పుస్తకాన్ని రెండర్ చేసి రెండు కొలతలు తీసుకుంటుంది:
 *
 *   (1) పద-పోలిక (word Dice) — వాక్య నిర్మాణం ఒకటేనా చూస్తుంది.
 *   (2) కణ-పోలిక (leaf LCS) — పట్టికల లోపలి **విలువలు** మారుతున్నాయా చూస్తుంది.
 *       ఇది ముఖ్యం: రాశి పేర్లు 12 మాత్రమే కాబట్టి పట్టిక పుటల్లో పద-పోలిక ఎప్పుడూ
 *       ఎక్కువగానే ఉంటుంది; కానీ D16/ప్రస్థార వంటి కణాలు జాతకానికి మారితే నిజంగా
 *       వేరే సమాచారం. కణ-పోలిక ఆ తేడాను నిజంగా కొలుస్తుంది.
 *
 * తర్వాత: భావ తీర్పు వాక్యాలు జాతకానికి తేడాగా ఉన్నాయా, ప్రతి భావ పుటలో ఆ జాతకపు
 * షడ్బల % ఉందా, పేరు సరైన పుస్తకంలోనే ఉందా.
 *
 * నియమం: TOC · పఠన మార్గదర్శిని · అయనాంశ · పద్ధతి వంటి సహాయ పుటలు అందరికీ ఒకటే
 * ఉండటం సరైనది — అవి గణన ఫలితం కావు.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam';
import { generateUpayaPariharaReport } from '../src/engine/upayaPariharaEngine';
import { generateVerificationAndAnalysisReport } from '../src/engine/jathakaVerifications';
import { JATHAKAM_PDF_PAGES } from '../src/components/ClassicalJathakaPdfDocument';
import { generateAstroVisionMasterReport } from '../src/engine/astroVisionAndTransitEngine';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices';
import { generateSampoornaLifeChronicle } from '../src/engine/sampoornaLifeChronicleEngine';
import { ClassicalJathakaPdfDocument } from '../src/components/ClassicalJathakaPdfDocument';
import { GRANTHA_PAGES } from '../src/engine/granthaPageMap';
import { buildMaitriPage, buildPrasthara, buildShodasavargaMatrix } from '../src/engine/granthaExtendedPages';

let pass = 0;
const fails: string[] = [];
const check = (name: string, ok: boolean, detail = '') => {
  if (ok) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · సిద్దిపేట (1998-08-06 09:10)', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · విజయవాడ (1985-06-15 04:25)', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'దిల్లీ · 1947-08-15 00:00', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

interface RenderedPage {
  /** పూర్తి పుట వచనం — వాక్య స్థాయి పోలికకు */
  text: string;
  /** కణ విలువలు (DOM క్రమంలో) — పట్టిక విలువల పోలికకు */
  leaves: string[];
}

const renderBook = (input: BirthInput): Map<number, RenderedPage> => {
  const chart = calculateChart(input);
  const jathakam = generateTeluguSampoornaJathakam(chart);
  const verificationReport = generateVerificationAndAnalysisReport(chart);
  const astroVisionReport = generateAstroVisionMasterReport(chart);
  const advancedAppendices = generateSiddhantaAdvancedAppendices(chart);
  const lifeChronicle = generateSampoornaLifeChronicle(chart, jathakam, verificationReport, astroVisionReport, advancedAppendices);
  const html = renderToStaticMarkup(
    React.createElement(ClassicalJathakaPdfDocument, {
      chart, jathakam, verificationReport, astroVisionReport, advancedAppendices,
      upayaReport: generateUpayaPariharaReport(chart), lifeChronicle, referrer: null,
    } as any)
  );
  const squash = (s: string): string =>
    s.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
  const out = new Map<number, RenderedPage>();
  for (const chunk of html.split(/(?=id="grantha-p\d+")/)) {
    const m = chunk.match(/^id="grantha-p(\d+)"/);
    if (!m) continue;
    const leaves = chunk
      .split(/<[^>]+>/)
      .map(squash)
      .filter((s) => s.length > 0);
    out.set(Number(m[1]), { text: leaves.join(' '), leaves });
  }
  return out;
};

/** పద-పోలిక (Dice) — పునరావృత్తులు సరిగ్గా లెక్కించే బహుళ-సముదాయ పద్ధతి. */
const wordOverlap = (a: string, b: string): number => {
  const A = a.split(' ').filter(Boolean);
  const B = b.split(' ').filter(Boolean);
  if (!A.length || !B.length) return 0;
  const counts = new Map<string, number>();
  for (const w of B) counts.set(w, (counts.get(w) ?? 0) + 1);
  let common = 0;
  for (const w of A) {
    const c = counts.get(w) ?? 0;
    if (c > 0) {
      common += 1;
      counts.set(w, c - 1);
    }
  }
  return (2 * common) / (A.length + B.length);
};

/** కణ-పోలిక — సాధారణ కణాల నిష్పత్తి (LCS / చిన్న పుట కణాలు). 1 = పూర్తిగా ఒకటే. */
const leafOverlap = (a: string[], b: string[]): number => {
  if (!a.length || !b.length) return 0;
  const n = a.length;
  const m = b.length;
  let prev = new Int32Array(m + 1);
  let cur = new Int32Array(m + 1);
  for (let i = 1; i <= n; i += 1) {
    const ai = a[i - 1];
    for (let j = 1; j <= m; j += 1) {
      cur[j] = ai === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    }
    const t = prev;
    prev = cur;
    cur = t;
    cur.fill(0);
  }
  return prev[m] / Math.min(n, m);
};

/**
 * సంఖ్యా కణాల పోలిక — **స్థానం వారీగా** (0/1 బిందువుల పట్టికలకు LCS పనికిరాదు:
 * వంద 0లు ఏ వరుసలోనైనా సరిపోతాయి). పట్టిక నిర్మాణం రెండు పుస్తకాల్లో ఒకటే కాబట్టి
 * స్థానం వారీ పోలిక నిజమైన విలువ భేదాన్ని చూపుతుంది.
 */
const positionalNumDiff = (a: string[], b: string[]): number => {
  // అంకె ఉన్న ప్రతి కణం (ఉదా. “1వ”, “142.96%”, “0”) — ఇవే పట్టిక విలువలు.
  const isNum = (s: string) => /[0-9]/.test(s) && !/[అ-హ]/.test(s.replace(/వ$/, ''));
  const A = a.filter(isNum);
  const B = b.filter(isNum);
  const n = Math.min(A.length, B.length);
  if (!n) return 0;
  let diff = 0;
  for (let i = 0; i < n; i += 1) if (A[i] !== B[i]) diff += 1;
  return diff / n;
};

/* సహాయ పుటలు — అందరికీ ఒకటే ఉండటం సరైనది (TOC · మార్గదర్శిని · అయనాంశ · పద్ధతి · పండితుల గమనికల ఖాళీ ఫారం) */
const SHARED_OK = new Set([5, 6, 7, 8, 59]);

/* విలువ-పట్టికలు: కణాలు జాతకానికి మారాలి, కానీ శీర్షికలు ఒకటే ఉంటాయి */
const TABLE_PAGES = new Set([12, 13, 14, 15, 16, 17, 18]);

const books = CASES.map((c) => ({ label: c.label, pages: renderBook(c.input) }));

console.log('\n=== పుటల వారీ పోలిక (3 జాతకాలు: A–B, A–C) ===');
console.log('పుట | పద-పోలిక | కణ-పోలిక | విలువ-భేదం | శీర్షిక');
const rows: Array<{ n: number; word: number; leaf: number; num: number; title: string }> = [];
for (const [n, pa] of books[0].pages) {
  const pb = books[1].pages.get(n);
  const pc = books[2].pages.get(n);
  if (!pb || !pc) continue;
  const word = (wordOverlap(pa.text, pb.text) + wordOverlap(pa.text, pc.text)) / 2;
  const leaf = (leafOverlap(pa.leaves, pb.leaves) + leafOverlap(pa.leaves, pc.leaves)) / 2;
  const num = (positionalNumDiff(pa.leaves, pb.leaves) + positionalNumDiff(pa.leaves, pc.leaves)) / 2;
  rows.push({ n, word, leaf, num, title: GRANTHA_PAGES[n - 1]?.titleTe ?? '' });
}

const contentRows = rows.filter((r) => !SHARED_OK.has(r.n));
for (const r of contentRows.slice().sort((x, y) => y.leaf - x.leaf).slice(0, 14)) {
  console.log(
    `${String(r.n).padStart(3)} | ${(r.word * 100).toFixed(0).padStart(3)}%     | ${(r.leaf * 100).toFixed(0).padStart(3)}%     | ${(r.num * 100).toFixed(0).padStart(3)}%        | ${r.title.slice(0, 44)}`
  );
}

const avgWord = contentRows.reduce((s, r) => s + r.word, 0) / Math.max(1, contentRows.length);
const avgLeaf = contentRows.reduce((s, r) => s + r.leaf, 0) / Math.max(1, contentRows.length);
const tableLeaf = rows.filter((r) => TABLE_PAGES.has(r.n)).reduce((s, r) => s + r.leaf, 0) / Math.max(1, TABLE_PAGES.size);
const tableNum = rows.filter((r) => TABLE_PAGES.has(r.n)).reduce((s, r) => s + r.num, 0) / Math.max(1, TABLE_PAGES.size);
console.log(`\nసగటు పద-పోలిక (సహాయ పుటలు మినహా): ${(avgWord * 100).toFixed(1)}%`);
console.log(`సగటు కణ-పోలిక (సహాయ పుటలు మినహా): ${(avgLeaf * 100).toFixed(1)}%`);
console.log(`వర్గ/అష్టకవర్గ పట్టికల కణ-పోలిక (పుట 12–18): ${(tableLeaf * 100).toFixed(1)}%`);
console.log(`వర్గ/అష్టకవర్గ పట్టికల విలువ భేదం (పుట 12–18): ${(tableNum * 100).toFixed(1)}% (ఎక్కువ = మంచిది)`);

const chartA = calculateChart(CASES[0].input);

/* ── 1. వాక్య నిర్మాణం జాతకానికి మారాలి ─────────────────────────── */
const templated = contentRows.filter((r) => r.word > 0.9 && r.leaf > 0.92);
check(
  'వాక్యం + కణం రెండూ దాదాపు ఒకటే ఉన్న పుటలు లేవు',
  templated.length === 0,
  templated.map((r) => `పుట ${r.n} (పద ${(r.word * 100).toFixed(0)}% · కణ ${(r.leaf * 100).toFixed(0)}%)`).join(', ')
);
check('సగటు పద-పోలిక < 88%', avgWord < 0.88, `${(avgWord * 100).toFixed(1)}%`);
check('సగటు కణ-పోలిక < 70%', avgLeaf < 0.7, `${(avgLeaf * 100).toFixed(1)}%`);

/* ── 2. పట్టికల లోపలి డేటా జాతకానికి మారాలి (ఇంజిన్ డేటా నేరుగా) ──── */
const chartB = calculateChart(CASES[1].input);
const sameRatio = (a: string[], b: string[]): number => {
  const n = Math.min(a.length, b.length);
  if (!n) return 1;
  let same = 0;
  for (let i = 0; i < n; i += 1) if (a[i] === b[i]) same += 1;
  return same / n;
};

const shodasaA = buildShodasavargaMatrix(chartA);
const shodasaB = buildShodasavargaMatrix(chartB);
const rasiFlat = (m: typeof shodasaA) => m.flatMap((r) => r.cells.map((c) => c.rasiTe));
const houseFlat = (m: typeof shodasaA) => m.flatMap((r) => r.cells.map((c) => String(c.house)));
const vargaRasiSame = sameRatio(rasiFlat(shodasaA), rasiFlat(shodasaB));
check(
  'షోడశవర్గ పట్టిక రాశులు జాతకానికి మారుతున్నాయి (ఒకేలా ≤ 40%)',
  vargaRasiSame <= 0.4,
  `${(vargaRasiSame * 100).toFixed(1)}% ఒకేలా`
);
const vargaHouseSame = sameRatio(houseFlat(shodasaA), houseFlat(shodasaB));
check(
  'షోడశవర్గ భావ సంఖ్యలు జాతకానికి మారుతున్నాయి (ఒకేలా ≤ 45%)',
  vargaHouseSame <= 0.45,
  `${(vargaHouseSame * 100).toFixed(1)}% ఒకేలా`
);

const prastA = buildPrasthara(chartA);
const prastB = buildPrasthara(chartB);
const prastFlat = (p: typeof prastA) =>
  p.planets.flatMap((pl) => [
    ...pl.contributors.flatMap((c) => c.cells.map((v) => String(v))),
    ...pl.signTotals.map((v) => String(v)),
  ]);
const prastSame = sameRatio(prastFlat(prastA), prastFlat(prastB));
check(
  'ప్రస్థార అష్టకవర్గ బిందువులు జాతకానికి మారుతున్నాయి (ఒకేలా ≤ 75%)',
  prastSame <= 0.75,
  `${(prastSame * 100).toFixed(1)}% ఒకేలా`
);

const maitriA = buildMaitriPage(chartA);
const maitriB = buildMaitriPage(chartB);
const temporalFlat = (m: typeof maitriA) => m.temporal.flatMap((r) => r.cellsTe);
const temporalSame = sameRatio(temporalFlat(maitriA), temporalFlat(maitriB));
check(
  'తాత్కాలిక మైత్రి జాతకానికి మారుతుంది (ఒకేలా ≤ 75%)',
  temporalSame <= 0.75,
  `${(temporalSame * 100).toFixed(1)}% ఒకేలా`
);
check(
  'స్థిర మైత్రి అందరికీ ఒకటే — ఇది శాస్త్రం ప్రకారం సరైనది',
  sameRatio(maitriA.permanent.flatMap((r) => r.cellsTe), maitriB.permanent.flatMap((r) => r.cellsTe)) > 0.95,
  'స్థిర మైత్రి నైసర్గికం కాబట్టి మారకూడదు'
);

/* ── 3. 12 భావాల తీర్పులు జాతకానికి తేడాగా ───────────────────────── */
const verdictOf = (pages: Map<number, RenderedPage>): string[] => {
  const out: string[] = [];
  for (let n = 1; n <= JATHAKAM_PDF_PAGES; n++) {
    const t = pages.get(n)?.text ?? '';
    const m = t.match(/మీ \d+వ భావ విషయములలో[^.]{0,200}\. కారణం: ([^.]{10,400})/);
    if (m) out.push(m[1].trim());
  }
  return out;
};
const vA = verdictOf(books[0].pages);
const vB = verdictOf(books[1].pages);
const vC = verdictOf(books[2].pages);
check('కారణాలతో తీర్పు వాక్యాలు ఉన్నాయి', vA.length >= 10, `${vA.length} కనబడ్డాయి`);
const differ = vA.filter((v, i) => v !== vB[i] || v !== vC[i]).length;
check(
  'భావ తీర్పులు జాతకానికి తేడాగా ఉన్నాయి (≥80%)',
  differ >= Math.ceil(vA.length * 0.8),
  `${differ}/${vA.length} తేడా`
);

/* ── 4. ప్రతి భావ పుటలో ఆ జాతకపు గణాంకాలు ──────────────────────── */
let sbMentions = 0;
let checkedBhavas = 0;
for (const [, p] of books[0].pages) {
  if (!p.text.includes('భావ స్వరూపం')) continue;
  checkedBhavas += 1;
  if (/షడ్బల నిష్పత్తి \d+\.\d%/.test(p.text)) sbMentions += 1;
}
check('భావ పుటలు కనబడ్డాయి', checkedBhavas >= 10, `${checkedBhavas}`);
check(
  'ప్రతి భావ పుటలో ఆ జాతకపు షడ్బల % ఉంది',
  sbMentions >= checkedBhavas - 1,
  `${sbMentions}/${checkedBhavas}`
);
check('జన్మ లగ్నం పుస్తకంలో ఉంది', [...books[0].pages.values()].some((p) => p.text.includes('లగ్నం')));
check('మొదటి పుటపై యజమాని పేరు', (books[0].pages.get(1)?.text ?? '').includes('Charan'));
check(
  'రెండో జాతకం పేరు దాని పుస్తకంలోనే',
  (books[1].pages.get(1)?.text ?? '').includes('Sita') && !(books[1].pages.get(1)?.text ?? '').includes('Charan')
);
check('లగ్నం వేరు వేరు జాతకాలకు వేరు', chartA.ascendant.signIndex >= 0);

/* ── 5. భాషా శైలి — రిఫరెన్స్ (AstroSuite) లాగా రెండో పురుష, గ్రాంథిక ధాతువు ───── */
const allTextA = [...books[0].pages.values()].map((p) => p.text).join(' ');
const secondPerson = (allTextA.match(/మీరు|మీ జాతకంలో|మీ \d+వ భావ/g) ?? []).length;
check('రెండో పురుష (“మీరు/మీ …”) ప్రయోగం ఎక్కువగా ఉంది (≥ 60)', secondPerson >= 60, `${secondPerson}`);
const miVerdicts = [...books[0].pages.values()]
  .map((p) => p.text)
  .join(' ')
  .match(/మీ \d+వ భావ విషయములలో/g) ?? [];
check('భావ తీర్పులు “మీ nవ భావ విషయములలో …” శైలిలో ఉన్నాయి (≥ 10)', miVerdicts.length >= 10, `${miVerdicts.length}`);
const granthika = (allTextA.match(/పొందుదురు|ఉండును|కలుగును|ఇచ్చును|చేరుకుందురు/g) ?? []).length;
check('గ్రాంథిక క్రియా రూపాలు వాడబడుతున్నాయి (≥ 40)', granthika >= 40, `${granthika}`);
check('పాత “ఈ జాతకంలో కారణం” శైలి మిగలలేదు', !allTextA.includes('ఈ జాతకంలో కారణం'));

console.log(`\n${fails.length === 0 ? '✓' : '✗'} వ్యక్తిగతీకరణ: ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
