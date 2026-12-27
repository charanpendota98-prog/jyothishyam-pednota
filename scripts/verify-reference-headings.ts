/**
 * రిఫరెన్స్ PDF శీర్షికల తనిఖీ — “ఇచ్చిన PDF లో ఉన్న ప్రతి శీర్షిక మన పుస్తకంలో ఉందా?”
 *
 * ఇది పుస్తకాన్ని నిజంగా రెండర్ చేసి (SSR), ప్రతి శీర్షికకు కేటాయించిన మాట వెతుకుతుంది.
 * ఒక్క మాట కనబడకపోయినా విఫలం — అంటే “శీర్షిక ఉంది అని మాట ఇచ్చి లేకపోవడం” జరగదు.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateChart } from '../src/engine/ephemeris';
import { GRANTHA_PAGES } from '../src/engine/granthaPageMap';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam';
import { generateUpayaPariharaReport } from '../src/engine/upayaPariharaEngine';
import { generateVerificationAndAnalysisReport } from '../src/engine/jathakaVerifications';
import { generateAstroVisionMasterReport } from '../src/engine/astroVisionAndTransitEngine';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices';
import { generateSampoornaLifeChronicle } from '../src/engine/sampoornaLifeChronicleEngine';
import { ClassicalJathakaPdfDocument } from '../src/components/ClassicalJathakaPdfDocument';
import { REFERENCE_NESTED, REFERENCE_TOP_LEVEL } from './reference-headings-data';
import {
  FORBIDDEN_SECTION_MARKERS_TE,
  FORBIDDEN_SOURCE_WORDS_TE,
} from '../src/engine/sourceDisclosure';

const chart = calculateChart({
  name: 'Charan',
  date: '1998-08-06',
  time: '09:10:00',
  city: 'సిద్దిపేట',
  country: 'India',
  lat: 18.1019,
  lng: 78.8521,
  timezone: 'Asia/Kolkata',
  tzOffsetHours: 5.5,
  ayanamsa: 'lahiri',
  houseSystem: 'whole_sign',
} as any);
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
  } as any)
);

/** జిరో-విడ్త్ అక్షరాలు (ZWNJ/ZWJ) తేడా వల్ల వెతుకుడు విఫలం కాకూడదు. */
const norm = (s: string) => s.normalize('NFC').replace(/[\u200B-\u200D\uFEFF]/g, '');
const bookText = norm(html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' '));

let pass = 0;
const fails: string[] = [];

const check = (cond: boolean, label: string, msg: string) => {
  if (cond) pass++;
  else {
    fails.push(msg);
    console.log(`  ✗ ${label}: ${msg}`);
  }
};

console.log('1) రిఫరెన్స్ top-level విభాగాలు (18)');
for (const row of REFERENCE_TOP_LEVEL) {
  check(
    !!row.marker && bookText.includes(norm(row.marker)),
    `top ${row.n} ${row.titleEn}`,
    `“${row.titleEn}” → మాట “${row.marker}” పుస్తకంలో లేదు`
  );
  if (row.page) check(GRANTHA_PAGES.some((p) => p.num === row.page!), `top ${row.n} పుట`, `పుట ${row.page} లేదు`);
}

console.log('2) రిఫరెన్స్ nested ఎంట్రీలు (112 — 100 టెక్స్ట్ పొరలో దొరికాయి)');
for (const row of REFERENCE_NESTED) {
  if (row.captured === false) continue;
  check(
    !!row.marker && bookText.includes(norm(row.marker)),
    `nested ${row.n} ${row.titleEn}`,
    `“${row.titleEn}” (${row.parent}) → మాట “${row.marker}” పుస్తకంలో లేదు`
  );
  if (row.page) check(GRANTHA_PAGES.some((p) => p.num === row.page!), `nested ${row.n} పుట`, `పుట ${row.page} లేదు`);
}

console.log('3) మూల గ్రంథాల జాబితా / పేర్లు పుస్తకంలో ముద్రించబడలేదు (గోప్యత)');
for (const marker of FORBIDDEN_SECTION_MARKERS_TE) {
  check(!bookText.includes(norm(marker)), `నిషేధిత విభాగం ${marker}`, `“${marker}” అనే మూల-గ్రంథ విభాగం పుస్తకంలో ఉంది — ఇది ముద్రించకూడదు`);
}
for (const word of FORBIDDEN_SOURCE_WORDS_TE) {
  check(!bookText.includes(norm(word)), `నిషేధిత గ్రంథం ${word}`, `మూల గ్రంథం పేరు “${word}” పుస్తకంలో ముద్రించబడింది — ముసుగు వేయాలి`);
}

const capturedNested = REFERENCE_NESTED.filter((r) => r.captured !== false);
const blockLevel = capturedNested.filter((r) => r.blockLevel).length;

console.log(
  `\nరిఫరెన్స్ శీర్షికలు: top-level ${REFERENCE_TOP_LEVEL.length} · nested ${REFERENCE_NESTED.length} ` +
    `(టెక్స్ట్ పొరలో ${capturedNested.length}, అందులో బ్లాక్-స్థాయి సరిపోలిక ${blockLevel})`
);
console.log(
  `${fails.length === 0 ? '✓' : '✗'} రిఫరెన్స్ శీర్షికల కవరేజీ: ${pass} పాస్ · ${fails.length} విఫలం`
);
if (fails.length) process.exit(1);
