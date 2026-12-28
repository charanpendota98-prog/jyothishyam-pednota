/**
 * audit-random-personalization.ts — యాదృచ్ఛిక జాతకాల పోలిక (వాక్యం వారీగా).
 *
 *   npx tsx scripts/audit-random-personalization.ts [జాతకాల సంఖ్య]
 *
 * ఏమి కొలుస్తుంది:
 *   1. N వేర్వేరు (యాదృచ్ఛిక) జాతకాల 61-పుటల పుస్తకాలను రెండర్ చేస్తుంది.
 *   2. ప్రతి పుటలో **అక్షరాలకు అక్షరం ఒకటేగా వచ్చిన వాక్యాలు** ఎన్ని అని లెక్కిస్తుంది
 *      (అన్ని జంటల సగటు). ఇదే “వంద మందికి ఒకే మాట” సమస్యకు నేరుగా కొలమానం.
 *   3. అన్ని జాతకాల్లోనూ వచ్చిన వాక్యాలను (top repeats) చూపుతుంది — అవే సరిచేయాల్సినవి.
 *   4. పట్టికల డేటా (సర్వాష్టకవర్గ వరుస) జాతకానికి మారుతోందా అని విడిగా నిర్ధారిస్తుంది.
 *
 * నియమం: విషయ సూచిక · పద్ధతి · స్థిర మైత్రి వంటి శాస్త్ర స్థిర పుటలు ఒకటే ఉండటం సరైనది.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam';
import { generateUpayaPariharaReport } from '../src/engine/upayaPariharaEngine';
import { generateVerificationAndAnalysisReport } from '../src/engine/jathakaVerifications';
import { generateAstroVisionMasterReport } from '../src/engine/astroVisionAndTransitEngine';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices';
import { generateSampoornaLifeChronicle } from '../src/engine/sampoornaLifeChronicleEngine';
import { ClassicalJathakaPdfDocument } from '../src/components/ClassicalJathakaPdfDocument';
import { GRANTHA_PAGES } from '../src/engine/granthaPageMap';
import { buildPrasthara } from '../src/engine/granthaExtendedPages';

const N = Math.max(3, Math.min(12, Number(process.argv[2] ?? 6)));

/* ── నిర్ణీత (deterministic) యాదృచ్ఛికత — ప్రతి సారీ ఒకే ఫలితం ─────────── */
let seed = 20261222;
const rnd = (): number => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)];

const PLACES = [
  { city: 'సిద్దిపేట', lat: 18.1019, lng: 78.8521 },
  { city: 'విజయవాడ', lat: 16.5062, lng: 80.648 },
  { city: 'హైదరాబాద్', lat: 17.385, lng: 78.4867 },
  { city: 'తిరుపతి', lat: 13.6288, lng: 79.4192 },
  { city: 'విశాఖపట్నం', lat: 17.6868, lng: 83.2185 },
  { city: 'వరంగల్', lat: 17.9689, lng: 79.5941 },
  { city: 'కర్నూలు', lat: 15.8281, lng: 78.0373 },
  { city: 'నెల్లూరు', lat: 14.4426, lng: 79.9865 },
  { city: 'రాజమండ్రి', lat: 17.0005, lng: 81.804 },
  { city: 'కరీంనగర్', lat: 18.4386, lng: 79.1288 },
  { city: 'బెంగళూరు', lat: 12.9716, lng: 77.5946 },
  { city: 'చెన్నై', lat: 13.0827, lng: 80.2707 },
] as const;

const CASES: Array<{ name: string; input: BirthInput }> = [];
for (let i = 0; i < N; i += 1) {
  const place = pick(PLACES);
  const year = 1940 + Math.floor(rnd() * 70);
  const month = 1 + Math.floor(rnd() * 12);
  const day = 1 + Math.floor(rnd() * 28);
  const hour = Math.floor(rnd() * 24);
  const minute = Math.floor(rnd() * 60);
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`;
  CASES.push({
    name: `జాతకం ${i + 1}`,
    input: {
      name: `Chart${i + 1}`,
      date: iso,
      time,
      city: place.city,
      country: 'India',
      lat: place.lat,
      lng: place.lng,
      timezone: 'Asia/Kolkata',
      tzOffsetHours: 5.5,
      ayanamsa: 'lahiri',
      houseSystem: 'whole_sign',
    },
  });
}

/* ── రెండర్: పుట → వాక్యాలు (అక్షరాలకు అక్షరం పోల్చడానికి) ───────────────── */
const renderBook = (input: BirthInput): Map<number, { sentences: string[]; text: string }> => {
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
  const out = new Map<number, { sentences: string[]; text: string }>();
  for (const chunk of html.split(/(?=id="grantha-p\d+")/)) {
    const m = chunk.match(/^id="grantha-p(\d+)"/);
    if (!m) continue;
    const flat = chunk
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&[a-z#0-9]+;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    // వాక్య విభజన: పూర్ణ విరామం · దండ · “—” తర్వాత కొత్త వాక్యం
    const sentences = flat
      .split(/(?<=[.।])\s+|—\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 18);
    out.set(Number(m[1]), { sentences, text: flat });
  }
  return out;
};

const fmt = (n: number) => `${(n * 100).toFixed(0)}%`.padStart(4);

console.log(`\n=== ${N} యాదృచ్ఛిక జాతకాలు ===`);
for (const c of CASES) console.log(`  ${c.name}: ${c.input.date} ${c.input.time} · ${c.input.city}`);

const books = CASES.map((c) => ({ label: c.name, pages: renderBook(c.input) }));
const charts = CASES.map((c) => calculateChart(c.input));

/* ── 1. పుటల వారీ ఒకేలా వచ్చిన వాక్యాల శాతం (అన్ని జంటలు) ─────────────── */
const pageStats = new Map<number, { sum: number; pairs: number }>();
const sentenceCount = new Map<string, number>();
for (let a = 0; a < books.length; a += 1) {
  for (let b = a + 1; b < books.length; b += 1) {
    for (const [n, pa] of books[a].pages) {
      const pb = books[b].pages.get(n);
      if (!pb || !pa.sentences.length) continue;
      const setB = new Set(pb.sentences);
      const shared = pa.sentences.filter((s) => setB.has(s)).length;
      const st = pageStats.get(n) ?? { sum: 0, pairs: 0 };
      st.sum += shared / pa.sentences.length;
      st.pairs += 1;
      pageStats.set(n, st);
      for (const s of pa.sentences) if (setB.has(s)) sentenceCount.set(s, (sentenceCount.get(s) ?? 0) + 1);
    }
  }
}

const rows = [...pageStats.entries()]
  .map(([n, st]) => ({ n, ratio: st.sum / st.pairs, title: GRANTHA_PAGES[n - 1]?.titleTe ?? '' }))
  .sort((x, y) => y.ratio - x.ratio);

console.log('\n=== పుటల వారీ: ఒకేలా వచ్చిన వాక్యాల సగటు శాతం (ఎక్కువ = ఎక్కువ పునరావృత్తి) ===');
console.log('పుట | పునరావృత్తి | శీర్షిక');
for (const r of rows.slice(0, 15)) console.log(`${String(r.n).padStart(3)} | ${fmt(r.ratio)}      | ${r.title.slice(0, 54)}`);
console.log('...');
const best = rows.slice(-6).reverse();
for (const r of best) console.log(`${String(r.n).padStart(3)} | ${fmt(r.ratio)}      | ${r.title.slice(0, 54)}`);

const overall = rows.reduce((s, r) => s + r.ratio, 0) / rows.length;
const pagePairs = (N * (N - 1)) / 2;
console.log(`\nమొత్తం సగటు పునరావృత్తి: ${(overall * 100).toFixed(1)}%  (${pagePairs} జంటలు × ${rows.length} పుటలు)`);
const over50 = rows.filter((r) => r.ratio > 0.5);
console.log(`సగానికి పైగా ఒకేలా ఉన్న పుటలు: ${over50.length} → ${over50.map((r) => r.n).join(', ') || '—'}`);

/* ── 2. అన్ని జాతకాల్లోనూ వచ్చిన వాక్యాలు (సరిచేయాల్సినవి) ──────────────── */
const maxPairs = pagePairs;
const repeats = [...sentenceCount.entries()]
  .filter(([, c]) => c >= maxPairs * 0.5)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 20);
console.log(`\n=== ${Math.round(maxPairs * 0.5)}+ జంటల్లో అక్షరాలకు అక్షరం ఒకటేగా వచ్చిన వాక్యాలు ===`);
if (!repeats.length) console.log('  (ఏమీ లేవు — మంచిది)');
for (const [s, c] of repeats) console.log(`  [${c}/${maxPairs}] ${s.slice(0, 110)}`);

/* ── 3. డేటా నిజంగా జాతకానికి మారుతోందా (సర్వాష్టకవర్గ వరుస) ─────────────── */
const savRows = charts.map((c) => {
  const p = buildPrasthara(c);
  return Array.from({ length: 12 }, (_, s) => p.planets.reduce((a, pl) => a + pl.signTotals[s], 0)).join(',');
});
const uniqueSav = new Set(savRows).size;
console.log(`\n=== సర్వాష్టకవర్గ వరుసలు ===`);
console.log(`వేర్వేరు వరుసలు: ${uniqueSav}/${N}`);
savRows.forEach((r, i) => console.log(`  ${CASES[i].name}: ${r}`));

/* ── 4. లగ్నం · రాశి పంపిణీ — యాదృచ్ఛికత సరిగా ఉందా ───────────────────── */
const signs = ['మేషం', 'వృషభం', 'మిథునం', 'కర్కాటకం', 'సింహం', 'కన్య', 'తులా', 'వృశ్చికం', 'ధనుస్సు', 'మకరం', 'కుంభం', 'మీనం'];
console.log('\n=== జన్మ లగ్నాలు ===');
for (const c of charts) process.stdout.write(`${signs[c.ascendant.signIndex].padEnd(9)}`);
console.log('');

const fail = overall > 0.4 || uniqueSav < N;
console.log(`\n${fail ? '✗' : '✓'} యాదృచ్ఛిక జాతక పరీక్ష: సగటు పునరావృత్తి ${(overall * 100).toFixed(1)}% · వేర్వేరు SAV వరుసలు ${uniqueSav}/${N}`);
