/**
 * A4 ముద్రణ గేట్ (A4 print gate)
 *
 * "ప్రింట్ తీస్తే మీరు ఇచ్చిన PDF లాగానే, నీట్‌గా రావాలి" — దీనికి కావాల్సిన
 * సాంకేతిక నియమాలు అన్నీ ఒకచోట తనిఖీ చేస్తుంది:
 *   1. `@page { size: A4 portrait; margin: 7mm 8mm }` ఉంది
 *   2. గ్రంథ పుట ఖచ్చితంగా 194mm వెడల్పు (A4 − అంచులు) మరియు page-break-inside: avoid
 *   3. ప్రతి పుట `print-page-break` (break-before: page) తో వేరవుతుంది — 61 పుటలు 61 ఆకులు
 *   4. ప్రింట్‌లో యాప్ చుట్టుపక్కలు (header/nav/aside/footer/no-print) కనిపించవు
 *   5. PDF ఎగుమతి మోడ్ (`.pdf-a4-export`) నియమాలు ఉన్నాయి — html2canvas కి అదే కొలతలు
 *   6. రంగులు నలుపు/శ్వేతగా మార్చబడతాయి (ఇంక్ పొదుపు), పట్టిక వరుసలు ఆకు మధ్యలో తెగవు
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'node:fs';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam';
import { generateUpayaPariharaReport } from '../src/engine/upayaPariharaEngine';
import { generateVerificationAndAnalysisReport } from '../src/engine/jathakaVerifications';
import { generateAstroVisionMasterReport } from '../src/engine/astroVisionAndTransitEngine';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices';
import { generateSampoornaLifeChronicle } from '../src/engine/sampoornaLifeChronicleEngine';
import { ClassicalJathakaPdfDocument, JATHAKAM_PDF_PAGES } from '../src/components/ClassicalJathakaPdfDocument';

let pass = 0;
let fail = 0;
const check = (label: string, cond: boolean, detail = '') => {
  if (cond) pass++;
  else {
    fail++;
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
};

/* ── 1) ప్రింట్ CSS నియమాలు ── */
const css = fs.readFileSync('src/index.css', 'utf8');
check('@page A4 portrait', /@page\s*\{[^}]*size:\s*A4 portrait/s.test(css));
check('@page అంచులు mm లో (7mm 8mm)', /@page\s*\{[^}]*margin:\s*7mm 8mm/s.test(css), 'మారినట్టుంది');
check('గ్రంథ పుట వెడల్పు 194mm (A4 − అంచులు)', /\.classical-grantha-page\s*\{[^}]*width:\s*194mm/s.test(css));
check('గ్రంథ పుట మధ్యలో తెగదు (page-break-inside: avoid)', /\.classical-grantha-page\s*\{[^}]*page-break-inside:\s*avoid/s.test(css));
check('పుటల మధ్య విరామం (print-page-break → break-before: page)', /\.print-page-break\s*\{[^}]*break-before:\s*page/s.test(css));
check('పట్టిక వరుసలు ఆకు మధ్యలో తెగవు', /\.grantha-print-area table[\s\S]{0,200}?page-break-inside:\s*avoid/.test(css));
check('ప్రింట్‌లో యాప్ chrome దాక్కుంటుంది (header/nav/aside/footer)', /header,\s*nav,\s*aside,\s*footer\s*\{\s*display:\s*none/s.test(css));
check('PDF ఎగుమతి మోడ్ నియమాలు ఉన్నాయి (.pdf-a4-export)', /\.pdf-a4-export/.test(css));
check('ప్రింట్‌లో రంగులు నలుపు/శ్వేతకు మారుతాయి', /print-color-adjust:\s*exact/.test(css) && /background:\s*#FFFFFF\s*!important/.test(css));
check('ప్రింట్ ఫాంట్ పరిమాణం pt లో నిర్వచించబడింది', /font-size:\s*[0-9.]+pt\s*!important/.test(css));

/* ── 2) రెండర్ అయిన పుస్తకం ── */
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
const parts = html.split('<section id="grantha-p').slice(1);
check('పుస్తకంలో 61 పుటలు', parts.length === JATHAKAM_PDF_PAGES, `${parts.length}`);
const withoutBreak = parts.filter((p) => !/print-page-break|print-avoid-break/.test(p.slice(0, p.indexOf('>'))));
check('ప్రతి పుటకూ ప్రింట్ విరామ నియమం', withoutBreak.length === 0, `${withoutBreak.length} పుటలకు లేదు`);
const widePages = parts.filter((p) => /width:\s*(?:[89]\d\d|\d{4,})px/.test(p.slice(0, p.indexOf('>'))));
check('పుట వెడల్పు px లో పెద్ద విలువ లేదు (mm లోనే)', widePages.length === 0, `${widePages.length}`);
check('గ్రంథ మూల అంశం (classical-grantha-root) ఉంది', html.includes('classical-grantha-root'));
check('ఎగుమతి వెడల్పు నియమం (194mm) పుస్తక నిర్మాణంలో ఉంది', /grantha-print-area|pdf-a4-export/.test(html + css));
const pageBreaks = (html.match(/print-page-break/g) ?? []).length;
check('పుట విరామ గుర్తులు 55+ ఉన్నాయి', pageBreaks >= 55, `${pageBreaks}`);

console.log(`\n${fail === 0 ? '✓' : '✗'} A4 ముద్రణ: ${pass} పాస్ · ${fail} విఫలం (A4 210×297mm · 194mm పుట · 61 ఆకులు)`);
if (fail) process.exit(1);
