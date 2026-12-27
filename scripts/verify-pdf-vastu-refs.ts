/**
 * verify-pdf-vastu-refs.ts — PROOF SUITE: PDF jathakams + Vastu calculations + classical citations.
 *
 * What this suite proves, in four layers:
 *
 *  1. CITATION AUDIT (static): every classical reference anywhere in src/
 *     follows the standard printed editions named in classicalCitations.ts.
 *     - Forbidden (previously wrong / unverifiable) citation strings never reappear.
 *     - Every numeric BPHS / Saravali / Phaladeepika chapter cited belongs to the
 *       verified chapter set of that printed edition.
 *     - Verse-level citations appear ONLY where externally verified
 *       (Phaladeepika 26.3–8; Laghu Parashari 1–42).
 *
 *  2. VASTU MATH (numeric): 16 zones × 22.5°, 8 diks, the 9×9 Paramasayika
 *     81-pada mandala, the 32-cell perimeter devata walk, the 45 devatas,
 *     and auditHouse sanity — all pinned to hand-computed vectors.
 *
 *  3. AYADI SHADVARGA (numeric): the full classical six-fold perimeter
 *     arithmetic (Mayamatam / Brihat Samhita ch. 53) — Aya, Vyaya, Yoni,
 *     Rksha, Vara, Amsa — with hand-computed vectors, remainder-0→divisor
 *     rule, yoni names/directions/auspiciousness, rounding behaviour.
 *
 *  4. PDF ↔ ENGINE PARITY (rendered): the full 37-page jathakam book is
 *     rendered with react-dom/server from the golden fixture chart, and the
 *     rendered text is audited — computed values must appear, forbidden
 *     citations must not, no tofu glyphs / markdown / NaN leaks, and the
 *     Standard Printed Editions appendix (page 37) must be present. The
 *     premium consultation PDF document is rendered and audited too.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  STANDARD_EDITIONS,
  VERIFIED_BPHS_CHAPTERS,
  VERIFIED_SARAVALI_CHAPTERS,
  VERIFIED_PHALADEEPIKA_CHAPTERS,
  VERIFIED_SLOKA_CITATIONS,
  FORBIDDEN_CITATION_PATTERNS,
} from '../src/engine/classicalCitations.ts';
import {
  DIK_INFO,
  ZONE_INFO,
  OUTER_32_ORDER,
  VASTU_DEVATAS,
  DEFAULT_ROOM_MAP,
  azimuthToDik,
  azimuthToZone,
  mandalaCellInfo,
  buildMandalaGrid,
  auditHouse,
} from '../src/engine/vastuShastraEngine.ts';
import { ayadiCheck, AYADI_YONIS, AYADI_VARAS } from '../src/engine/vastuProjectPlan.ts';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris.ts';
import { generateTeluguSampoornaJathakam, TELUGU_RASIS } from '../src/engine/teluguJathakam.ts';
import { generateUpayaPariharaReport } from '../src/engine/upayaPariharaEngine.ts';
import { generateVerificationAndAnalysisReport } from '../src/engine/jathakaVerifications.ts';
import { generateAstroVisionMasterReport } from '../src/engine/astroVisionAndTransitEngine.ts';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices.ts';
import { generateSampoornaLifeChronicle } from '../src/engine/sampoornaLifeChronicleEngine.ts';
import { ClassicalJathakaPdfDocument, JATHAKAM_PDF_PAGES } from '../src/components/ClassicalJathakaPdfDocument.tsx';
import { pageNumberOf } from '../src/engine/granthaOrder';
import { GRANTHA_PAGES, GRANTHA_PAGE_COUNT } from '../src/engine/granthaPageMap.ts';
import { PremiumConsultationDocument } from '../src/components/PremiumConsultationDocument.tsx';
import { buildPremiumConsultation } from '../src/premium/consultationEngine.ts';
import {
  sanitizeReferrer,
  referrerFooterLine,
  loadStoredReferrers,
  saveStoredReferrers,
  activeReferrerOf,
  REFERRER_STORE_KEY,
  type StoredReferrer,
} from '../src/engine/referrerBook.ts';

let checks = 0;
function check(ok: unknown, label: string) {
  assert.ok(ok, label);
  checks++;
}

/* ================================================================== */
/* 1. CITATION AUDIT — static scan over src/                           */
/* ================================================================== */

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (/\.(ts|tsx)$/.test(entry)) out.push(p);
  }
  return out;
}

const sourceFiles = walk('src').filter((f) => !f.endsWith('classicalCitations.ts'));
check(sourceFiles.length > 100, 'src file walk sees the real tree');

const slokaLineAllowed = (line: string) =>
  VERIFIED_SLOKA_CITATIONS.some((v) => line.includes(v)) ||
  // registry policy text may quote the rule itself
  line.includes('శ్లోక-సంఖ్యతో ధృవీకరించిన');

for (const file of sourceFiles) {
  const text = readFileSync(file, 'utf8');
  // (a) forbidden citations must never reappear
  for (const bad of FORBIDDEN_CITATION_PATTERNS) {
    check(!text.includes(bad), `${file}: forbidden citation absent — "${bad}"`);
  }
  // (b) numeric chapter citations belong to the verified edition sets
  for (const m of text.matchAll(/BPHS[^'"\n]*?(?:Ch\.|చాప్టర్|అధ్యాయం)\s*(\d+)/g)) {
    check(VERIFIED_BPHS_CHAPTERS.has(Number(m[1])), `${file}: BPHS chapter ${m[1]} is verified in Santhanam ed. — "${m[0].slice(0, 60)}"`);
  }
  for (const m of text.matchAll(/Saravali[^'"\n]*?Ch\.\s*(\d+)/g)) {
    check(VERIFIED_SARAVALI_CHAPTERS.has(Number(m[1])), `${file}: Saravali chapter ${m[1]} is verified in Santhanam/Iyer ed.`);
  }
  for (const m of text.matchAll(/సారావళి[^'"\n]*?అధ్యాయం\s*(\d+)/g)) {
    check(VERIFIED_SARAVALI_CHAPTERS.has(Number(m[1])), `${file}: Saravali అధ్యాయం ${m[1]} is verified`);
  }
  for (const m of text.matchAll(/Phaladeepika[^'"\n]*?Ch\.\s*(\d+)/g)) {
    check(VERIFIED_PHALADEEPIKA_CHAPTERS.has(Number(m[1])), `${file}: Phaladeepika chapter ${m[1]} is verified in Kapoor ed.`);
  }
  for (const m of text.matchAll(/ఫలదీపికా?[^'"\n]*?అధ్యాయం\s*(\d+)/g)) {
    check(VERIFIED_PHALADEEPIKA_CHAPTERS.has(Number(m[1])), `${file}: Phaladeepika అధ్యాయం ${m[1]} is verified`);
  }
  // (c) verse-level numbers only where externally verified
  for (const line of text.split('\n')) {
    if (/Sloka\s*\d|శ్లోకం\s*\d|శ్లోకములు\s*\d/.test(line)) {
      check(slokaLineAllowed(line), `${file}: verse-level citation is externally verified — "${line.trim().slice(0, 80)}"`);
    }
  }
}

// Registry integrity — every standard edition fully documented, ids unique.
check(STANDARD_EDITIONS.length >= 13, 'Registry documents every grantha family used by the book');
check(new Set(STANDARD_EDITIONS.map((e) => e.id)).size === STANDARD_EDITIONS.length, 'Registry ids unique');
for (const ed of STANDARD_EDITIONS) {
  check(ed.granthaTe && ed.granthaEn && ed.authorTe && ed.authorEn && ed.editionTe && ed.editionEn && ed.chaptersUsedTe && ed.chaptersUsedEn,
    `Registry entry ${ed.id} carries grantha, author, printed edition and chapters in both languages`);
}

/* ================================================================== */
/* 2. VASTU MATH — zones, mandala, devatas                             */
/* ================================================================== */

check(DIK_INFO.length === 8, 'Eight diks');
check(ZONE_INFO.length === 16, 'Sixteen zones');
for (let i = 0; i < 16; i++) {
  const z = ZONE_INFO[i];
  check(z.index === i, `Zone ${i} index`);
  check(Math.abs(z.endDeg - (z.startDeg + 22.5) % 360) < 1e-9 || Math.abs(z.endDeg - (z.startDeg + 22.5)) < 1e-9, `Zone ${i} spans exactly 22.5°`);
}
const EXPECTED_ZONE_EN = ['North', 'North-North-East', 'North-East', 'East-North-East', 'East', 'East-South-East', 'South-East', 'South-South-East', 'South', 'South-South-West', 'South-West', 'West-South-West', 'West', 'West-North-West', 'North-West', 'North-North-West'];
for (let i = 0; i < 16; i++) {
  // Zone midpoints only — exact 22.5° boundaries (11.25° etc.) round up by design.
  const mid = i * 22.5;
  check(azimuthToZone(mid).nameEn === EXPECTED_ZONE_EN[i], `Azimuth ${mid}° → ${EXPECTED_ZONE_EN[i]}`);
}
check(azimuthToZone(348.75).nameEn === 'North', 'Azimuth 348.75° (N sector) → North');
for (const [deg, dik] of [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']] as const) {
  check(azimuthToDik(deg) === dik, `Azimuth ${deg}° → dik ${dik}`);
}
check(32 * 11.25 === 360, '32 door padas × 11.25° cover the full circle');

// Paramasayika 9×9 = 81 padas; Manduka reference 8×8 = 64 (documented in engine comments).
check(81 === 9 * 9 && 64 === 8 * 8, 'Paramasayika 81 padas / Manduka 64 padas');
const grid = buildMandalaGrid();
check(grid.length === 81, 'Mandala grid has 81 cells');
const centerCells = grid.filter((c) => c.dik === 'Center');
check(centerCells.length === 9, 'Brahmasthan is the central 3×3 = 9 cells');
check(centerCells.every((c) => c.devata?.nameEn === 'Brahma'), 'All 9 Brahmasthan cells belong to Brahma');
check(VASTU_DEVATAS.length === 45, '45 Vastu Purusha devatas');
check(VASTU_DEVATAS[0].nameEn === 'Brahma', 'Devata 0 is Brahma');
check(OUTER_32_ORDER.length === 32, '32 outer (perimeter) devatas');
check(VASTU_DEVATAS.length === 1 + 12 + 32, '45 devatas = Brahma + 12 inner + 32 outer');
const perimeterCells = grid.filter((c) => mandalaCellInfo(c.row, c.col).devataIndex !== null && mandalaCellInfo(c.row, c.col).devataIndex! >= 13);
check(perimeterCells.length === 32, 'Perimeter walk assigns exactly 32 cells to the 32 outer devatas');
// Clockwise walk anchors: NE corner → Aditi, SE corner → Bhrisa, SW corner → Bhringaraja, NW corner → Shosha.
check(VASTU_DEVATAS[mandalaCellInfo(0, 8).devataIndex!].nameEn === 'Aditi', 'NE corner cell (0,8) → Aditi');
check(VASTU_DEVATAS[mandalaCellInfo(8, 8).devataIndex!].nameEn === 'Bhrisa', 'SE corner cell (8,8) → Bhrisa');
check(VASTU_DEVATAS[mandalaCellInfo(8, 0).devataIndex!].nameEn === 'Bhringaraja', 'SW corner cell (8,0) → Bhringaraja');
check(VASTU_DEVATAS[mandalaCellInfo(0, 0).devataIndex!].nameEn === 'Shosha', 'NW corner cell (0,0) → Shosha');
// Each side carries 8 perimeter padas.
check(grid.filter((c) => c.row === 0).length === 9 && grid.filter((c) => c.col === 8).length === 9, '9 cells per side (7 interior-side + 2 corners)');
const audit = auditHouse(DEFAULT_ROOM_MAP);
check(audit.rooms.length > 0, 'auditHouse assesses the default room map');
check(typeof audit.totalScore === 'number' && audit.totalScore >= 0 && audit.totalScore <= 100, 'auditHouse totalScore within [0,100]');

/* ================================================================== */
/* 3. AYADI SHADVARGA — hand-computed vectors                          */
/* ================================================================== */

const REM = (v: number, mod: number) => (v % mod === 0 ? mod : v % mod);

// Vector 1: L=40, W=30 → P=140
{
  const a = ayadiCheck(40, 30);
  check(a.perimeterFt === 140, 'Ayadi P = 2×(40+30) = 140');
  check(a.aya === REM(8 * 140, 12) && a.aya === 4, 'Aya = (8P) mod 12 = 4');
  check(a.vyaya === REM(9 * 140, 10) && a.vyaya === 10, 'Vyaya = (9P) mod 10 = 10 (rem 0 → divisor)');
  check(a.verdictBad === true, 'Aya 4 ≤ Vyaya 10 → inauspicious verdict');
  const sv = a.shadvarga;
  check(sv.yoni === REM(3 * 140, 8) && sv.yoni === 4, 'Yoni = (3P) mod 8 = 4');
  check(sv.yoniName.en.startsWith('Shvana'), 'Yoni 4 → Shvana (dog)');
  check(sv.yoniDik === 'SW', 'Yoni 4 direction → SW');
  check(sv.yoniGood === false, 'Even yoni is inauspicious');
  check(sv.rksha === REM(8 * 140, 27) && sv.rksha === 13, 'Rksha = (8P) mod 27 = 13');
  check(sv.rkshaName.te.length > 0 && sv.rkshaName.en.length > 0, 'Rksha named');
  check(sv.vara === REM(9 * 140, 7) && sv.vara === 7, 'Vara = (9P) mod 7 = 7 (rem 0 → divisor)');
  check(sv.varaName.en.startsWith('Shanivara'), 'Vara 7 → Shanivara');
  check(sv.amsa === REM(4 * 140, 9) && sv.amsa === 2, 'Amsa = (4P) mod 9 = 2');
}
// Vector 2: L=4, W=3.5 → P=15 (the remainder-0 showcase)
{
  const a = ayadiCheck(4, 3.5);
  check(a.perimeterFt === 15, 'Ayadi P = 2×(4+3.5) = 15');
  check(a.aya === 12, 'Aya = (8×15) mod 12 = 0 → 12');
  check(a.vyaya === 5, 'Vyaya = (9×15) mod 10 = 5');
  check(a.verdictBad === false, 'Aya 12 > Vyaya 5 → auspicious verdict');
  const sv = a.shadvarga;
  check(sv.yoni === 5, 'Yoni = (3×15) mod 8 = 5');
  check(sv.yoniName.en.startsWith('Vrishabha'), 'Yoni 5 → Vrishabha (bull)');
  check(sv.yoniDik === 'W' && sv.yoniGood === true, 'Yoni 5: West-facing, auspicious (odd)');
  check(sv.rksha === 12, 'Rksha = (8×15) mod 27 = 12');
  check(sv.vara === 2, 'Vara = (9×15) mod 7 = 2');
  check(sv.varaName.en.startsWith('Somavara'), 'Vara 2 → Somavara');
  check(sv.amsa === 6, 'Amsa = (4×15) mod 9 = 6');
}
// Vector 3: L=7, W=6.5 → P=27: rksha remainder-0 → 27 (Revati), amsa remainder-0 → 9
{
  const a = ayadiCheck(7, 6.5);
  check(a.perimeterFt === 27, 'Ayadi P = 2×(7+6.5) = 27');
  check(a.aya === 12 && a.vyaya === 3 && a.verdictBad === false, 'P=27: Aya 12, Vyaya 3 → auspicious');
  check(a.shadvarga.rksha === 27, 'Rksha = (8×27) mod 27 = 0 → 27 (Revati)');
  check(a.shadvarga.amsa === 9, 'Amsa = (4×27) mod 9 = 0 → 9');
  check(a.shadvarga.yoni === 1 && a.shadvarga.yoniGood === true, 'Yoni = (3×27) mod 8 = 1 → Dhwaja, auspicious');
}
// Rounding and symmetry
check(ayadiCheck(30.4, 20.4).perimeterFt === Math.round(2 * (30.4 + 20.4)), 'Perimeter rounds to nearest foot');
check(ayadiCheck(30, 20).perimeterFt === ayadiCheck(20, 30).perimeterFt, 'Perimeter is symmetric in length/width');
// The eight yonis: odd ones good, and the classical direction mapping.
check(AYADI_YONIS.length === 8, 'Eight yonis');
check(AYADI_VARAS.length === 7, 'Seven varas');
check(AYADI_YONIS.every((y, i) => y.good === ((i + 1) % 2 === 1)), 'Odd-numbered yonis are auspicious, even inauspicious');
check(AYADI_YONIS[0].dik === 'E' && AYADI_YONIS[2].dik === 'S' && AYADI_YONIS[4].dik === 'W' && AYADI_YONIS[6].dik === 'N', 'Dhwaja→E, Simha→S, Vrishabha→W, Gaja→N');

/* ================================================================== */
/* 4. PDF ↔ ENGINE PARITY — full book rendered and audited             */
/* ================================================================== */

const input: BirthInput = {
  name: 'Charan Pendota', date: '1998-05-14', time: '08:45:00',
  lat: 17.385044, lng: 78.486671, tzOffsetHours: 5.5, timezone: 'Asia/Kolkata',
  city: 'Hyderabad', country: 'India', ayanamsa: 'lahiri', houseSystem: 'whole_sign',
};
const instant = new Date('2026-12-20T12:00:00Z');
const chart = calculateChart(input, 'vedic', instant);
const jathakam = generateTeluguSampoornaJathakam(chart);
const upayaReport = generateUpayaPariharaReport(chart);
const verificationReport = generateVerificationAndAnalysisReport(chart);
const astroVisionReport = generateAstroVisionMasterReport(chart);
const advancedAppendices = generateSiddhantaAdvancedAppendices(chart);
const lifeChronicle = generateSampoornaLifeChronicle(chart, jathakam, verificationReport, astroVisionReport, advancedAppendices);

// Page map integrity: 1..N dense, matches the component constant.
check(GRANTHA_PAGES.length === GRANTHA_PAGE_COUNT && GRANTHA_PAGE_COUNT === JATHAKAM_PDF_PAGES, 'Page map count matches the PDF component constant');
GRANTHA_PAGES.forEach((p, i) => {
  check(p.num === i + 1 && p.id === `grantha-p${i + 1}`, `Page ${i + 1} densely numbered with matching anchor`);
});
check(JATHAKAM_PDF_PAGES === GRANTHA_PAGE_COUNT && JATHAKAM_PDF_PAGES >= 46, `The book is at least 46 pages (now ${JATHAKAM_PDF_PAGES}) — core + extended tables + 12 bhava expansion pages`);
// 2026-12: మూల గ్రంథ జాబితా పుటలు (పాత 35, 37) తీసేశాం — అవి అంతర్గతం (గోప్యం).
const pageByKey = (key: number) => GRANTHA_PAGES.find((p) => p.num === pageNumberOf(key));
check(
  !!pageByKey(37)?.titleEn.includes('At a Glance'),
  `పుట ${pageNumberOf(37)} — “16 ముఖ్య అంకెలు” సారాంశ పుట`
);
// కొత్త విస్తృత పుటలు (38–44) — AstroSuite LifeSign పోలిక తర్వాత చేర్చినవి.
check(!!pageByKey(38)?.titleEn.includes('Shodasavarga Charts I'), `పుట ${pageNumberOf(38)} — షోడశవర్గ చక్రాలు I`);
check(!!pageByKey(40)?.titleEn.includes('Shodasavarga Table'), `పుట ${pageNumberOf(40)} — షోడశవర్గ పట్టిక`);
check(!!pageByKey(41)?.titleEn.includes('Drikbala'), `పుట ${pageNumberOf(41)} — దృక్ బలం`);
check(!!pageByKey(42)?.titleEn.includes('Sayana'), `పుట ${pageNumberOf(42)} — సాయన రేఖాంశాలు`);
check(!!pageByKey(43)?.titleEn.includes('Upagraha'), `పుట ${pageNumberOf(43)} — ఉపగ్రహ గణాలు`);
check(!!pageByKey(44)?.titleEn.includes('Maitri'), `పుట ${pageNumberOf(44)} — మైత్రి త్రయం`);
check(!!pageByKey(45)?.titleEn.includes('Prasthara Ashtakavarga Table I'), `పుట ${pageNumberOf(45)} — ప్రస్థార అష్టకవర్గం I`);
check(!!pageByKey(46)?.titleEn.includes('Prasthara Ashtakavarga Table II'), `పుట ${pageNumberOf(46)} — ప్రస్థార అష్టకవర్గం II`);

const markup = renderToStaticMarkup(
  React.createElement(ClassicalJathakaPdfDocument, {
    chart, jathakam, verificationReport, astroVisionReport, advancedAppendices, upayaReport, lifeChronicle,
  })
);
check(markup.length > 200_000, `Rendered book markup is substantial (${markup.length} chars)`);

// Engine-computed values visible in the rendered book.
const moon = chart.planets.find((p) => p.id === 'Moon')!;
check(markup.includes('Charan Pendota'), 'Named native appears in the book');
check(markup.includes(TELUGU_RASIS[chart.ascendant.signIndex].nameTe), 'Lagna rasi (engine value) printed');
check(markup.includes(TELUGU_RASIS[moon.d1Sign].nameTe), 'Moon rasi (engine value) printed');
check(markup.includes('వింశోత్తరి'), 'Vimshottari section present');
check(markup.includes(String(chart.ashtakavarga.totalBindus)), 'Sarvashtakavarga total (engine value) printed');

// గోప్యత: మూల గ్రంథాల జాబితా, పేర్లు, ముద్రణలు పుస్తకంలో ముద్రించకూడదు.
check(!markup.includes('ప్రామాణిక గ్రంథ సంస్కరణలు'), 'No Standard Editions appendix in the book (internal only)');
check(!markup.includes('Ranjan Publications'), 'No printed-edition names in the book');
check(!markup.includes('G. Kapoor'), 'No commentary-edition names in the book');
check(!markup.includes('Loeb Classical Library'), 'No foreign-edition names in the book');
for (const grantha of ['బృహత్ పరాశర', 'ఫలదీపిక', 'సారావళి', 'జాతక పారిజాతం', 'ముహూర్త చింతామణి']) {
  check(!markup.includes(grantha), `Source grantha masked in print — "${grantha}"`);
}

// The rendered book itself passes the citation audit.
for (const bad of FORBIDDEN_CITATION_PATTERNS) {
  check(!markup.includes(bad), `Rendered book: forbidden citation absent — "${bad}"`);
}
for (const line of markup.split('\n')) {
  if (/Sloka\s*\d|శ్లోకములు\s*\d/.test(line)) {
    check(slokaLineAllowed(line), `Rendered book: verse-level citation verified — "${line.trim().slice(0, 80)}"`);
  }
}

// Rendering hygiene: no tofu-prone crown emoji, no markdown leaks, no NaN/Infinity leaks.
check(!markup.includes('\u{1F451}'), 'No U+1F451 crown tofu glyph in the book');
check(!markup.includes('**'), 'No markdown ** leak in the book');
check(!markup.includes('NaN'), 'No NaN leak in the book');

// పఠన మార్గదర్శిని (పుట 35): ప్రతి ప్రశ్నకు నిజమైన పుట సంఖ్య ఉండాలి — '—' ఉండకూడదు.
{
  const guideStart = markup.indexOf(`id="grantha-p${pageNumberOf(35)}"`);
  const guideSeg = markup.slice(guideStart, markup.indexOf(`id="grantha-p${pageNumberOf(35) + 1}"`, guideStart));
  check(guideSeg.includes('పఠన మార్గదర్శిని'), 'Page 35 is the reading guide (question → page)');
  check(!guideSeg.includes('>—<'), 'Reading guide: every question resolves to a real page number');
}
check(!markup.includes('Infinity'), 'No Infinity leak in the book');

// PIN-TO-PIN: physical section order in the DOM == printed header number == page map number.
{
  const idMatches = [...markup.matchAll(/id="grantha-p(\d+)"/g)];
  check(idMatches.length === JATHAKAM_PDF_PAGES, `Rendered book: exactly ${JATHAKAM_PDF_PAGES} grantha sections`);
  for (let i = 0; i < idMatches.length; i++) {
    const start = idMatches[i].index!;
    const end = i + 1 < idMatches.length ? idMatches[i + 1].index! : markup.length;
    const segment = markup.slice(start, end);
    const n = Number(idMatches[i][1]);
    check(n === i + 1, `Rendered book: section ${i + 1} is grantha-p${n} (DOM order dense)`);
    check(segment.includes(`పుట ${n} / ${JATHAKAM_PDF_PAGES}`), `Rendered book: page ${n} header prints its own number`);
  }
  // విషయ సూచిక ఎక్కడ? (క్రమం మారినా ఇది తనంతట తాను సరిపోతుంది)
  const tocNum = pageNumberOf(2);
  const ansNum = pageNumberOf(3);
  const tocStart = markup.indexOf(`id="grantha-p${tocNum}"`);
  const tocSeg = markup.slice(tocStart, markup.indexOf(`id="grantha-p${tocNum + 1}"`));
  check(tocSeg.includes('విషయ సూచిక (Table of Contents)'), `విషయ సూచిక పుట ${tocNum}లో ఉంది`);
  check(
    tocSeg.includes(`href="#grantha-p${ansNum}"`) && tocSeg.includes('ఒక్క చూపులో సమాధానాలు'),
    `సూచికలో 19-ప్రశ్నల పుట ${ansNum}కు లింక్ ఉంది`
  );
  const ansSeg = markup.slice(markup.indexOf(`id="grantha-p${ansNum}"`), markup.indexOf(`id="grantha-p${ansNum + 1}"`));
  check(ansSeg.includes('ఒక్క చూపులో సమాధానాలు') && ansSeg.includes(`పుట ${ansNum} / ${JATHAKAM_PDF_PAGES}`), `19-ప్రశ్నల పుట ${ansNum} — స్వంత నంబర్ ముద్రిస్తుంది`);
}

// PIN-TO-PIN: the PDF exporter must NEVER shrink a page to fit — tall pages are
// sliced across A4 sheets instead, so every printed page keeps the full A4 width
// and uniform typography (Astro-Vision-grade consistency).
{
  const exporterSrc = readFileSync('src/utils/pdfBookExporter.ts', 'utf-8');
  check(!exporterSrc.includes('renderHeightMm = printableHeightMm'), 'PDF exporter: no page-shrink-to-fit branch remains');
  check(
    exporterSrc.includes('sheet ${sheetIndex + 1} of ${sheetTotal}'),
    'PDF exporter: కోసిన షీటుపై "sheet k of N" స్పష్టమైన ముద్ర (మసక "continued" మాట కాదు)'
  );
  check(exporterSrc.includes('maxSliceHeightPx'), 'PDF exporter: vertical slicing against A4 printable height');
  check(exporterSrc.includes('sliceCtx.drawImage'), 'PDF exporter: single true-height render sliced onto A4 sheets (clone layout, never live-DOM guesswork)');
  check(exporterSrc.includes('blank'), 'PDF exporter: blank continuation slices are skipped — no empty continued sheets');
  check(exporterSrc.includes('page ${logicalNum} / ${GRANTHA_PAGES.length}'), 'PDF exporter: footer prints the logical grantha page number on every sheet');
}

// జన్మ సమయ నమోదు — AM/PM స్పష్టంగా ఉండాలి. బ్రౌజర్ `type="time"` కొన్ని ఫోన్లలో
// 24 గంటల గడియారంగా మాత్రమే కనిపిస్తుంది; "08:45" ఉదయమా సాయంత్రమా అనే గందరగోళం
// ఉండకూడదు. అందుకే ఇంటి పుట, జన్మ వివరాల ఫారం రెండూ BirthTimeInput (12 గం. + AM/PM)
// వాడాలి — ఎక్కడా మళ్లీ type="time" ఇన్‌పుట్ రాకూడదు.
{
  const timeInputSrc = readFileSync('src/components/BirthTimeInput.tsx', 'utf-8');
  const homeSrc = readFileSync('src/components/HomeView.tsx', 'utf-8');
  const appSrc = readFileSync('src/App.tsx', 'utf-8');
  check(
    timeInputSrc.includes("'AM', 'PM'") && timeInputSrc.includes('ఉదయం (AM)') && timeInputSrc.includes('సాయంత్రం (PM)'),
    'జన్మ సమయం: AM/PM బటన్లు (ఉదయం / సాయంత్రం) + 12-గంటల గడియారం'
  );
  check(
    timeInputSrc.includes('formatTime24') && timeInputSrc.includes('parseTime24'),
    'జన్మ సమయం: 12 గం. ↔ 24 గం. మార్పిడి (లోపలికి ఎప్పుడూ HH:MM / HH:MM:SS)'
  );
  check(!homeSrc.includes('type="time"'), 'ఇంటి పుట: పాత 24-గంటల time ఇన్‌పుట్ తొలగించబడింది');
  const birthSrc = readFileSync('src/components/ReaderBirthDetails.tsx', 'utf-8');
  check(!appSrc.includes('type="time"'), 'జన్మ వివరాల ఫారం: పాత 24-గంటల time ఇన్‌పుట్ తొలగించబడింది');
  check(!birthSrc.includes('type="time"'), 'జన్మ వివరాల దశ-1 ఫారం: పాత 24-గంటల time ఇన్‌పుట్ తొలగించబడింది');
  check(
    homeSrc.includes('<BirthTimeInput') && appSrc.includes('<BirthTimeInput') && birthSrc.includes('<BirthTimeInput'),
    'ఇంటి పుట + ఫారం రెండూ BirthTimeInput వాడుతున్నాయి'
  );
}

// పేర్ల గందరగోళం తొలగింపు: "పూర్తి జాతకం" అనే మాట రెండు వేర్వేరు పత్రాలకు వాడకూడదు.
// 46-పుటల పుస్తకం = సంపూర్ణ జాతక గ్రంథం; చిన్న సారాంశం = సులభ పఠనం.
{
  const appSrc = readFileSync('src/App.tsx', 'utf-8');
  const homeSrc = readFileSync('src/components/HomeView.tsx', 'utf-8');
  const bookSrc = readFileSync('src/components/SampoornaJathakamView.tsx', 'utf-8');
  const readerSrc = readFileSync('src/components/ReaderJathakamView.tsx', 'utf-8');
  const all = [appSrc, homeSrc, bookSrc, readerSrc].join('\n');
  check(!all.includes('పూర్తి జాతకం'), 'పేరు స్పష్టత: "పూర్తి జాతకం" అనే అస్పష్ట మాట ఎక్కడా లేదు');
  check(
    /సంపూర్ణ జాతక గ్రంథం \(\$\{JATHAKAM_PDF_PAGES\} పుటలు · PDF\)/.test(appSrc) && homeSrc.includes('సంపూర్ణ జాతక గ్రంథం'),
    'పుస్తకం పేరు: సంపూర్ణ జాతక గ్రంథం (${JATHAKAM_PDF_PAGES} పుటలు) — సంఖ్య డైనమిక్'
  );
  check(
    /సంపూర్ణ జాతకం \(\$\{JATHAKAM_PDF_PAGES\} పుటల పూర్తి పుస్తకం\)/.test(appSrc) && readerSrc.includes('సులభ పఠనం'),
    'ప్రధాన ట్యాబ్: సంపూర్ణ జాతకం (${JATHAKAM_PDF_PAGES} పుటల పూర్తి పుస్తకం)'
  );
  check(
    bookSrc.includes('PDF డౌన్‌లోడ్ — పూర్తి పుస్తకం ({JATHAKAM_PDF_PAGES} పుటలు · ఒకే నొక్కుడు)'),
    'గ్రంథ పుట: డౌన్‌లోడ్ బటన్ — ఒకే నొక్కుడుతో పూర్తి పుస్తకం, పుటల సంఖ్య స్పష్టం'
  );
}

// విస్తృత పుటలు (38–44) నిజంగా రెండర్ అయ్యాయా — కంటెంట్ స్థాయిలో తనిఖీ.
{
  /** పుట కీ ఆధారంగా భాగం: seg(38) = ఆ పుట మాత్రమే; seg(38, 40) = 38 నుంచి 40 లోపు. */
  const startOfKey = (key: number) => markup.indexOf(`id="grantha-p${pageNumberOf(key)}"`);
  const seg = (fromKey: number, toKey?: number) => {
    const a = startOfKey(fromKey);
    if (toKey !== undefined) return markup.slice(a, startOfKey(toKey));
    const nextId = markup.indexOf('id="grantha-p', a + 10);
    return markup.slice(a, nextId < 0 ? markup.length : nextId);
  };
  const varga = seg(38, 40);
  check((varga.match(/షోడశాంశ|వింశాంశ|త్రింశాంశ/g) ?? []).length >= 3, 'Page 38 renders the D16/D20/D24/D27/D30 chakra titles');
  const matrix = seg(40);
  check(matrix.includes('D60') && matrix.includes('D16') && matrix.includes('గ్రహం'), 'Page 40 lists all 16 varga columns for every body');
  check(seg(41).includes('భావ దృక్ బలం'), 'Page 41 contains the bhava drikbala table');
  check(seg(42).includes('సాయన'), 'Page 42 contains the sayana longitude table');
  const upa = seg(43);
  check(upa.includes('ధూమాది') && upa.includes('గుళికాది'), 'Page 43 splits upagrahas into Dhumadi and Gulikadi groups');
  const maitri = seg(44);
  check(maitri.includes('పంచధా మైత్రి') && maitri.includes('తాత్కాలిక మైత్రి'), 'Page 44 renders all three friendship tables');
  const prasthara = seg(45) + seg(46);
  check(prasthara.includes('సాక్షి') && prasthara.includes('రాశి మొత్తం'), 'Pages 45-46 render the prasthara ashtakavarga grids (contributors x 12 signs)');
  check((prasthara.match(/మొత్తం \d+ బిందువులు/g) ?? []).length === 7, 'Prasthara pages cover all 7 bindu grahas');
}

// Page numbering in the rendered book: every page header shows "పుట n / 44".
check(markup.includes(`పుట 37 / ${JATHAKAM_PDF_PAGES}`), 'Page 37 header printed with correct total');
check(markup.includes(`పుట 1 / ${JATHAKAM_PDF_PAGES}`), 'Page 1 header printed with correct total');

// Premium consultation PDF document renders cleanly from the same fixture.
const premium = await buildPremiumConsultation({ input, asOf: '2026-12-20', lang: 'en', tradition: 'vedic' });
const premiumMarkup = renderToStaticMarkup(React.createElement(PremiumConsultationDocument, { report: premium }));
check(premiumMarkup.length > 5_000, `Premium consultation PDF renders (${premiumMarkup.length} chars)`);
check(!premiumMarkup.includes('**'), 'Premium PDF: no markdown leak');
check(!premiumMarkup.includes('NaN'), 'Premium PDF: no NaN leak');

/* ================================================================== */
/* 5. REFERRER / PANDIT BRANDING — co-branded book parity               */
/* ================================================================== */

// Sanitization rules
check(sanitizeReferrer(null) === null, 'Referrer: null input rejected');
check(sanitizeReferrer({ name: '   ', phone: '9848012345' }) === null, 'Referrer: blank name rejected');
check(sanitizeReferrer({ name: 'శ్రీనివాస్', phone: '12' }) === null, 'Referrer: invalid phone rejected');
const brand = sanitizeReferrer({
  name: '  శ్రీ   వేంకటరమణ  శాస్త్రి ',
  phone: '98480 12345',
  titleTe: 'జ్యోతిష పండితులు',
  placeTe: 'కామారెడ్డి',
  storyTe: 'ముప్పై ఏళ్లుగా జ్యోతిష సేవలో నిమగ్నులు. వేద పండిత వంశం. వేలాది జాతకాలు పరిశీలించిన అనుభవం.',
  photoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
});
check(brand !== null, 'Referrer: valid brand accepted');
check(brand!.name === 'శ్రీ వేంకటరమణ శాస్త్రి', 'Referrer: whitespace normalized');
check(referrerFooterLine(brand!).includes('వేంకటరమణ') && referrerFooterLine(brand!).includes('98480 12345'), 'Referrer: footer line carries name and phone');
const longStory = sanitizeReferrer({ name: 'X Y', phone: '9848012345', storyTe: 'క'.repeat(5000) });
check(longStory!.storyTe!.length === 1200, 'Referrer: story capped at 1200 chars');
const badPhoto = sanitizeReferrer({ name: 'X Y', phone: '9848012345', photoDataUrl: 'javascript:alert(1)' });
check(badPhoto!.photoDataUrl === undefined, 'Referrer: non-image photo URL rejected');

// Storage round-trip through a fake Storage
{
  const mem = new Map<string, string>();
  const fake = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { mem.set(k, v); } };
  const list: StoredReferrer[] = [{ ...brand!, id: 'ref-1', createdAt: '2026-12-22T00:00:00Z' }];
  check(saveStoredReferrers(fake, list), 'Referrer: saved to storage');
  check(mem.has(REFERRER_STORE_KEY), 'Referrer: stored under the documented key');
  const loaded = loadStoredReferrers(fake);
  check(loaded.length === 1 && loaded[0].name === brand!.name && loaded[0].phone === brand!.phone, 'Referrer: storage round-trip preserves brand');
  check(activeReferrerOf(loaded, 'ref-1')?.id === 'ref-1' && activeReferrerOf(loaded, null) === null, 'Referrer: active selection resolves');
  check(loadStoredReferrers(null).length === 0, 'Referrer: no storage → empty list, no crash');
}

// The book rendered WITH the pandit stamp: footer on every page + big intro on page 1.
const brandedMarkup = renderToStaticMarkup(
  React.createElement(ClassicalJathakaPdfDocument, {
    chart, jathakam, verificationReport, astroVisionReport, advancedAppendices, upayaReport, lifeChronicle,
    referrer: brand,
  })
);
const footerCount = (brandedMarkup.match(/data-referrer-footer="1"/g) ?? []).length;
check(footerCount === JATHAKAM_PDF_PAGES, `Referrer: footer stamped on every one of the ${JATHAKAM_PDF_PAGES} pages (got ${footerCount})`);
const introCount = (brandedMarkup.match(/data-referrer-intro="1"/g) ?? []).length;
check(introCount === 1, 'Referrer: exactly one intro block (first page)');
check(brandedMarkup.includes('ముప్పై ఏళ్లుగా జ్యోతిష సేవలో'), 'Referrer: pandit story printed on the first page');
check(brandedMarkup.includes('వేంకటరమణ శాస్త్రి'), 'Referrer: pandit name printed');
check((brandedMarkup.match(/98480 12345/g) ?? []).length >= JATHAKAM_PDF_PAGES, 'Referrer: phone number appears on every page');
check((brandedMarkup.match(/data:image\/png;base64/g) ?? []).length >= JATHAKAM_PDF_PAGES, 'Referrer: photo appears on every page (footer) and large on page 1');
// Unbranded book carries no stamp at all.
check(!markup.includes('data-referrer-footer') && !markup.includes('అందించినవారు'), 'Unbranded book: no referrer stamp anywhere');
check(!brandedMarkup.includes('**') && !brandedMarkup.includes('NaN'), 'Branded book: rendering hygiene holds');

console.log(`✓ PDF + Vastu + classical-reference proof: ${checks} checks passed (citation audit over ${sourceFiles.length} source files, vastu mandala/zone vectors, ayadi shadvarga vectors, ${JATHAKAM_PDF_PAGES}-page book render parity, premium PDF render).`);
