/**
 * పఠన మార్గ గేట్ (Reading-path gate)
 *
 * "59 పుటలు ఎవరూ పూర్తిగా చదవరు" — అందుకే గ్రంథంలో రెండు అంతస్తులు:
 *   • ముఖ్య 16 పుటలు (జీవితం అర్థం చేసుకోవడానికి చాలు)
 *   • సూచన పుటలు (వివర పట్టికలు — పండితులకు)
 *
 * ఈ గేట్ నిర్ధారిస్తుంది: పుటలు తీసేయలేదు (59), ముఖ్య పుటల సంఖ్యలు చెల్లుబాటు,
 * సూచికలో "16 పుటలు" బాక్స్ నిజంగా ముద్రితం, ప్రతి పుట ఏదో ఒక అంతస్తులో ఉంది
 * (ఏ పుటా మర్చిపోబడలేదు).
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
import { ClassicalJathakaPdfDocument, JATHAKAM_PDF_PAGES } from '../src/components/ClassicalJathakaPdfDocument';
import { GRANTHA_PAGES } from '../src/engine/granthaPageMap';
import {
  CORE_READING_PAGES,
  GUIDE_PAGES,
  REFERENCE_ONLY_PAGES,
  SECOND_READING_PAGES,
  readingPathLineTe,
} from '../src/engine/readingPath';

let pass = 0;
let fail = 0;
const check = (label: string, cond: boolean, detail = '') => {
  if (cond) pass++;
  else {
    fail++;
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
};

/* ── 1) పఠన మార్గ నిర్వచనం ── */
check(`ముఖ్య పుటలు ${CORE_READING_PAGES.length}`, CORE_READING_PAGES.length === 16, `${CORE_READING_PAGES.length}`);
check('ముఖ్య పుటలు ఆరోహణ క్రమంలో, పునరావృత్తి లేదు', CORE_READING_PAGES.every((n, i, a) => i === 0 || a[i - 1] < n));
check('ముఖ్య పుటలు 1..N పరిధిలో', CORE_READING_PAGES.every((n) => n >= 1 && n <= JATHAKAM_PDF_PAGES));
check('సూచన పుటలు కూడా పరిధిలో', REFERENCE_ONLY_PAGES.every((n) => n >= 1 && n <= JATHAKAM_PDF_PAGES));
check('రెండో అంతస్తు పుటలు పరిధిలో', SECOND_READING_PAGES.every((n) => n >= 1 && n <= JATHAKAM_PDF_PAGES));
check('మార్గదర్శన పుటలు పరిధిలో', GUIDE_PAGES.every((n) => n >= 1 && n <= JATHAKAM_PDF_PAGES));
const all = [...CORE_READING_PAGES, ...GUIDE_PAGES, ...REFERENCE_ONLY_PAGES, ...SECOND_READING_PAGES];
check('అన్ని అంతస్తుల మధ్య పునరావృత్తి లేదు', new Set(all).size === all.length, `${all.length - new Set(all).size} పునరావృత్తి`);
check('ప్రతి పుట ఏదో ఒక అంతస్తులో ఉంది', all.length === JATHAKAM_PDF_PAGES && new Set(all).size === JATHAKAM_PDF_PAGES, `${new Set(all).size}/${JATHAKAM_PDF_PAGES}`);

/* ── 2) ముద్రిత సూచికలో నిజంగా కనిపిస్తోందా ── */
const INPUT: BirthInput = {
  name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India',
  lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign',
};
const chart: any = calculateChart(INPUT);
const jathakam = generateTeluguSampoornaJathakam(chart);
const vr = generateVerificationAndAnalysisReport(chart);
const av = generateAstroVisionMasterReport(chart);
const aa = generateSiddhantaAdvancedAppendices(chart);
const html = renderToStaticMarkup(
  React.createElement(ClassicalJathakaPdfDocument, {
    chart, jathakam, verificationReport: vr, astroVisionReport: av, advancedAppendices: aa,
    upayaReport: generateUpayaPariharaReport(chart),
    lifeChronicle: generateSampoornaLifeChronicle(chart, jathakam, vr, av, aa),
    referrer: null,
  } as any)
);
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
check('సూచికలో ముఖ్య పుటల బాక్స్ ముద్రితం', /తొందర ఉంటే[\s\S]{0,60}?పుటలు చాలు/.test(text), 'బాక్స్ కనిపించలేదు');
check('బాక్స్‌లో ముఖ్య పుటల సంఖ్యలు ఉన్నాయి', text.includes(readingPathLineTe(CORE_READING_PAGES)),
  `కనిపించిన సంఖ్యలు సరిపోలలేదు: ${readingPathLineTe(CORE_READING_PAGES)}`);
check('బాక్స్‌లో రెండో అంతస్తు పుటల సంఖ్యలు ఉన్నాయి', text.includes(readingPathLineTe(SECOND_READING_PAGES)),
  'రెండో అంతస్తు జాబితా లేదు');
check('"సూచన" గుర్తు సూచికలో ఉంది', /సూచన/.test(text));
check(`పుటల సంఖ్య ${JATHAKAM_PDF_PAGES} — ఏ పుటా తీసేయలేదు`, (html.match(/<section id="grantha-p/g) ?? []).length === JATHAKAM_PDF_PAGES);
check(`గ్రంథ పేజీ మ్యాప్‌లో ${JATHAKAM_PDF_PAGES} పుటలు`, (GRANTHA_PAGES as unknown[]).length === JATHAKAM_PDF_PAGES, `${(GRANTHA_PAGES as unknown[]).length}`);

/* ── 3) ముఖ్య పుటలు నిజంగా ఉన్నాయా (శీర్షికలు) ── */
const pages: ReadonlyArray<{ num: number; titleTe: string }> = GRANTHA_PAGES;
for (const n of [1, 2, 4, 21, 23, 24, 34, 45]) {
  const page = pages.find((p) => p.num === n);
  check(`ముఖ్య పుట ${n} శీర్షిక ఉంది`, Boolean(page && page.titleTe.length > 5), String(page?.titleTe));
}

console.log(`\n${fail === 0 ? '✓' : '✗'} పఠన మార్గం: ${pass} పాస్ · ${fail} విఫలం (${CORE_READING_PAGES.length} ముఖ్య · ${GUIDE_PAGES.length} మార్గదర్శన · ${REFERENCE_ONLY_PAGES.length} సూచన · ${SECOND_READING_PAGES.length} తర్వాత)`);
if (fail) process.exit(1);
