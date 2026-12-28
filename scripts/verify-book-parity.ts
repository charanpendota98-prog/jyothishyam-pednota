/**
 * గ్రంథ పరిటీ పరీక్ష — “అందరి జాతకానికీ అన్ని పుటలు, అదే నిర్మాణం వస్తున్నాయా?”
 *
 * ప్రతి జాతకానికి పుస్తకాన్ని నిజంగానే రెండర్ చేసి (server-side), 59 పుటలు ఉన్నాయా,
 * ప్రతి పుటకు id · శీర్షిక · సరిపడా తెలుగు పాఠ్యం ఉందా, ఎక్కడా undefined/NaN/□ లేదా అని చూస్తుంది.
 *
 * ఇది “నమూనా జాతకానికి మాత్రమే పుస్తకం బాగుంది” అనే లోపాన్ని పడగొడుతుంది.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { GRANTHA_PAGES } from '../src/engine/granthaPageMap';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam';
import { generateUpayaPariharaReport } from '../src/engine/upayaPariharaEngine';
import { generateVerificationAndAnalysisReport } from '../src/engine/jathakaVerifications';
import { generateAstroVisionMasterReport } from '../src/engine/astroVisionAndTransitEngine';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices';
import { generateSampoornaLifeChronicle } from '../src/engine/sampoornaLifeChronicleEngine';
import { ClassicalJathakaPdfDocument, JATHAKAM_PDF_PAGES } from '../src/components/ClassicalJathakaPdfDocument';

const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · సిద్దిపేట 09:10', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · విజయవాడ అర్ధరాత్రి 04:25', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'దిల్లీ · 1947-08-15 00:00', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

let pass = 0;
let fail = 0;
const bad = (label: string, msg: string) => {
  fail++;
  console.log(`  ✗ ${label}: ${msg}`);
};
const ok = () => {
  pass++;
};

/** HTML ట్యాగ్‌లు తీసేసి నిజమైన కనిపించే పాఠ్యం మాత్రం లెక్కించడం. */
const visibleText = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();

const teluguCount = (s: string) => (s.match(/[\u0C00-\u0C7F]/g) ?? []).length;

type PageStat = { num: number; telugu: number; title: string };
const baseline = new Map<number, PageStat>();

for (const { label, input } of CASES) {
  console.log(`\n${label}`);
  const chart = calculateChart(input);
  const jathakam = generateTeluguSampoornaJathakam(chart);
  const verificationReport = generateVerificationAndAnalysisReport(chart);
  const astroVisionReport = generateAstroVisionMasterReport(chart);
  const advancedAppendices = generateSiddhantaAdvancedAppendices(chart);
  const upayaReport = generateUpayaPariharaReport(chart);
  const lifeChronicle = generateSampoornaLifeChronicle(
    chart,
    jathakam,
    verificationReport,
    astroVisionReport,
    advancedAppendices
  );

  const started = Date.now();
  const html = renderToStaticMarkup(
    React.createElement(ClassicalJathakaPdfDocument, {
      chart,
      jathakam,
      verificationReport,
      astroVisionReport,
      advancedAppendices,
      upayaReport,
      lifeChronicle,
      referrer: null,
    })
  );
  const ms = Date.now() - started;

  // 1) పుటల సంఖ్య
  const pageOpenings = (html.match(/class="[^"]*classical-grantha-page/g) ?? []).length;
  if (pageOpenings === JATHAKAM_PDF_PAGES) ok();
  else bad(label, `పుటలు ${pageOpenings} (${JATHAKAM_PDF_PAGES} ఉండాలి)`);

  // 1b) ముఖచిత్ర పుట — శ్రీ గణేశ చిత్రం, గ్రంథ నామం, జాతక పరిచయం
  const cover = html.split(/(?=id="grantha-p\d+")/).find((c) => c.startsWith('id="grantha-p1"')) ?? '';
  const coverNeeds = [
    '/ganesha-vignette.jpg',
    'alt="శ్రీ గణేశ"',
    'శ్రీ గణాధిపతయే నమః',
    'శ్రీ సంపూర్ణ దృగ్గణిత జాతక మహాగ్రంథం',
    'జాతక పరిచయం',
    'జననీ శ్లోకం',
    `పుట 1 / ${JATHAKAM_PDF_PAGES}`,
  ];
  const coverMiss = coverNeeds.filter((n) => !cover.includes(n));
  if (coverMiss.length === 0) ok();
  else bad(label, `ముఖచిత్ర పుట లోపం: ${coverMiss.join(' · ')}`);

  // 2) ప్రతి పుటకు id ఒకే ఒకసారి
  const missing: number[] = [];
  for (const p of GRANTHA_PAGES) {
    const n = (html.match(new RegExp(`id="${p.id}"`, 'g')) ?? []).length;
    if (n !== 1) missing.push(p.num);
  }
  if (missing.length === 0) ok();
  else bad(label, `id లోపం/పునరావృత్తి ఉన్న పుటలు: ${missing.join(', ')}`);

  // 3) ముఖ్య ముద్రలు (undefined / NaN / tofu) ఏవీ లేకూడదు
  const text = visibleText(html);
  const junk = [/undefined/, /\bNaN\b/, /\[object Object\]/, /\u25A1/, /null కాదు/].filter((re) => re.test(text));
  if (junk.length === 0) ok();
  else bad(label, `అనవసర పాఠ్యం: ${junk.map((r) => r.source).join(' ')}`);

  // 4) ప్రతి పుటకు తెలుగు పాఠ్యం + శీర్షిక
  const chunks = html.split(/(?=id="grantha-p\d+")/);
  const stats = new Map<number, PageStat>();
  for (const chunk of chunks) {
    const m = chunk.match(/^id="grantha-p(\d+)"/);
    if (!m) continue;
    const num = Number(m[1]);
    const body = chunk;
    const txt = visibleText(body);
    const titleMatch =
      body.match(/<[a-z]+ class="[^"]*grantha-headline-chapter[^"]*">([\s\S]*?)<\/[a-z]+>/) ??
      body.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
    stats.set(num, {
      num,
      telugu: teluguCount(txt),
      title: visibleText(titleMatch?.[1] ?? ''),
    });
  }
  if (stats.size === JATHAKAM_PDF_PAGES) ok();
  else bad(label, `పాఠ్యం విశ్లేషించిన పుటలు ${stats.size} (${JATHAKAM_PDF_PAGES} ఉండాలి)`);

  const thin = [...stats.values()].filter((s) => s.telugu < 60).map((s) => s.num);
  if (thin.length === 0) ok();
  else bad(label, `పాఠ్యం చాలా తక్కువ ఉన్న పుటలు: ${thin.join(', ')}`);

  const untitled = [...stats.values()].filter((s) => s.title.length < 4).map((s) => s.num);
  if (untitled.length === 0) ok();
  else bad(label, `శీర్షిక లేని పుటలు: ${untitled.join(', ')}`);

  // 5) జాతకం-జాతకం మధ్య పుట నిర్మాణం మారకూడదు (baseline తో పోల్చడం)
  if (baseline.size === 0) {
    for (const s of stats.values()) baseline.set(s.num, s);
    ok();
  } else {
    const drifted: string[] = [];
    for (const [num, s] of stats) {
      const b = baseline.get(num);
      if (!b) continue;
      // పాఠ్యం పరిమాణం సగానికి పడిపోవడం/రెట్టింపు కావడం = ఏదో బ్లాక్ ఆ జాతకానికి రెండర్ కాలేదు
      if (s.telugu < b.telugu * 0.5 || s.telugu > b.telugu * 2) {
        drifted.push(`పుట ${num} (${b.telugu}→${s.telugu})`);
      }
    }
    if (drifted.length === 0) ok();
    else bad(label, `పుట నిర్మాణం మారింది: ${drifted.join(', ')}`);
  }

  console.log(
    `  పుటలు ${pageOpenings} · తెలుగు అక్షరాలు ${teluguCount(text).toLocaleString('en-IN')} · శీర్షికలు ${stats.size} · ${ms} ms`
  );
}

console.log(
  `\n${fail === 0 ? '✓' : '✗'} గ్రంథ పరిటీ: ${pass} పాస్ · ${fail} విఫలం (${CASES.length} జాతకాలు · ${JATHAKAM_PDF_PAGES} పుటలు)`
);
if (fail) process.exit(1);
