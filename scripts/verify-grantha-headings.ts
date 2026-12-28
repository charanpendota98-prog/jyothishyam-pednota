/**
 * verify-grantha-headings.ts — 46 పుటల శీర్షికల ఒప్పందం (heading contract)
 * --------------------------------------------------------------------------
 * "ఇచ్చిన PDF లాగానే శీర్షికలు వస్తాయా?" అనే ప్రశ్నకు ఆటోమేటిక్ సమాధానం:
 *   1. పుట సంఖ్యలు 1…46 ఖాళీ లేకుండా, id = grantha-pN తో సరిపోతున్నాయా
 *   2. శీర్షికలు 46, పునరావృతం లేకుండా, తెలుగు అక్షరాలతో
 *   3. PDF బుక్‌మార్క్ శీర్షికలు ASCII మాత్రమే (jsPDF తెలుగు బుక్‌మార్క్ చేయదు)
 *   4. భాగాలు (Parts) ఖాళీ కాకుండా, వరుసగా
 *   5. విషయ సూచిక GRANTHA_PAGES నుంచే తయారవుతోందా (రెండో జాబితా లేదు)
 *   6. ప్రతి పుటకు రెండు గ్రంథరూప శీర్షికలు: TOC లో titleTe + పుటలో PageHeaderStrip
 * ఏదైనా తప్పితే ఇది ఎర్రగా విఫలమవుతుంది → `npm run verify` ఆగిపోతుంది.
 */
import { readFileSync } from 'node:fs';
import { GRANTHA_PAGES, GRANTHA_PAGE_COUNT } from '../src/engine/granthaPageMap';
import { pageKeyOf, pageNumberOf } from '../src/engine/granthaOrder';
import { JATHAKAM_PDF_PAGES } from '../src/components/ClassicalJathakaPdfDocument';

let pass = 0;
const bad: string[] = [];
const check = (cond: boolean, msg: string, okMsg?: string) => {
  if (cond) { pass++; if (okMsg) console.log(`  ✓ ${okMsg}`); }
  else { bad.push(msg); console.log(`  ✗ ${msg}`); }
};

const TELUGU = /[\u0C00-\u0C7F]/;
const ASCII_ONLY = /^[\x20-\x7E]+$/;

console.log('1) పుట సంఖ్యలు & id');
// 46 = LifeSign తో సరిపోలిన మూల పుటలు; అది తగ్గకూడదు (పెరగవచ్చు — కొత్త విస్తరణ పుటలు)
check(GRANTHA_PAGE_COUNT >= 46, `పుటలు ${GRANTHA_PAGE_COUNT} (కనీసం 46 ఉండాలి)`);
check(JATHAKAM_PDF_PAGES === GRANTHA_PAGE_COUNT, 'JATHAKAM_PDF_PAGES మ్యాప్‌తో సరిపోలడం లేదు');
const numsOk = GRANTHA_PAGES.every((p, i) => p.num === i + 1);
check(numsOk, 'పుట సంఖ్యలు 1…46 వరుసగా లేవు');
const idsOk = GRANTHA_PAGES.every((p) => p.id === `grantha-p${p.num}`);
check(idsOk, 'id గ్రంథ-పుట సంఖ్యతో సరిపోలడం లేదు (id = grantha-pN ఉండాలి)');
check(JATHAKAM_PDF_PAGES === GRANTHA_PAGE_COUNT, `JATHAKAM_PDF_PAGES ${JATHAKAM_PDF_PAGES} ≠ ${GRANTHA_PAGE_COUNT}`);

console.log('2) శీర్షికలు (తెలుగు)');
const titles = GRANTHA_PAGES.map((p) => p.titleTe.trim());
check(new Set(titles).size === GRANTHA_PAGE_COUNT, `శీర్షికలు పునరావృతమయ్యాయి (${new Set(titles).size}/${GRANTHA_PAGE_COUNT} ప్రత్యేకం)`);
const nonTelugu = GRANTHA_PAGES.filter((p) => !TELUGU.test(p.titleTe));
check(nonTelugu.length === 0, `తెలుగు లేని శీర్షికలు: ${nonTelugu.map((p) => p.num).join(', ')}`);
const tooLong = GRANTHA_PAGES.filter((p) => p.titleTe.length > 120);
check(tooLong.length === 0, `చాలా పొడవైన శీర్షికలు (TOC లో తెగే అవకాశం): ${tooLong.map((p) => p.num).join(', ')}`);

console.log('3) PDF బుక్‌మార్క్ శీర్షికలు (ASCII)');
const nonAscii = GRANTHA_PAGES.filter((p) => !ASCII_ONLY.test(p.titleEn));
check(nonAscii.length === 0, `బుక్‌మార్క్‌లో తెలుగు/ప్రత్యేక అక్షరాలు: ${nonAscii.map((p) => p.num).join(', ')}`);
const enNums = GRANTHA_PAGES.filter((p) => !p.titleEn.startsWith(`${p.num}.`));
check(enNums.length === 0, `బుక్‌మార్క్ శీర్షికకు పుట సంఖ్య ఉపసర్గ లేదు: ${enNums.map((p) => p.num).join(', ')}`);

console.log('4) భాగాలు (Parts)');
const parts = GRANTHA_PAGES.map((p) => p.partTe.trim());
check(parts.every((t) => t.length > 0 && TELUGU.test(t)), 'ఖాళీ భాగ శీర్షిక ఉంది');
const partRuns = parts.filter((t, i) => i === 0 || parts[i - 1] !== t).length;
check(partRuns === new Set(parts).size, `భాగాలు వరుసగా లేవు (${partRuns} మార్పులు, ${new Set(parts).size} ప్రత్యేక భాగాలు)`);

console.log('5) విషయ సూచిక ఒకే మూలం');
const doc = readFileSync('src/components/ClassicalJathakaPdfDocument.tsx', 'utf8');
check(/granthaPartsTe\(\)\.map\(|GRANTHA_PAGES\.map\(/.test(doc), 'విషయ సూచిక GRANTHA_PAGES నుంచి తయారవడం లేదు');
const hardcodedToc = /grantha-toc-row[^>]*>\s*<span[^>]*>\s*[ఀ-౿]/.test(doc);
check(!hardcodedToc, 'విషయ సూచికలో కఠినంగా రాసిన తెలుగు వరుస కనబడింది');

console.log('6) ప్రతి పుటకు సెక్షన్ + శీర్షిక పట్టీ');
// క్రమం `granthaOrder.ts` నుంచి వస్తుంది — సోర్స్ లో పుట సంఖ్యలు లిటరల్ కాదు:
//   id={`grantha-p${pageNumberOf(<కీ>)}`}  ·  pageNum={pageNumberOf(<కీ>)}
// లూప్‌లు ఉత్పత్తి చేసే పుటలు: ప్రస్థార (కీ 45, 46) + ద్వాదశ భావ విస్తరం (కీ 47…58)
const LOOP_KEYS = new Set<number>([45, 46, ...Array.from({ length: 12 }, (_, i) => 47 + i)]);
for (const p of GRANTHA_PAGES) {
  const key = pageKeyOf(p.num);
  const staticId = doc.split('grantha-p${pageNumberOf(' + key + ')}').length - 1;
  const inLoop = LOOP_KEYS.has(key);
  const dynamicId = /id=\{`grantha-p\$\{pageNum\}`\}/.test(doc) ? 1 : 0;
  check(staticId + (inLoop ? dynamicId : 0) >= 1,
    `పుట ${p.num} (కీ ${key}): id ${staticId} సార్లు (కనీసం ఒకసారి ఉండాలి)`);
  const stripOk = doc.includes('pageNum={pageNumberOf(' + key + ')}') || (inLoop && /<PageHeaderStrip\s+pageNum=\{pageNum\}/.test(doc));
  check(stripOk, `పుట ${p.num}: శీర్షిక పట్టీకి పుట సంఖ్య ఇవ్వబడలేదు`);
}
const stripCount = (doc.match(/<PageHeaderStrip/g) ?? []).length;
const loopStrip = (doc.match(/<PageHeaderStrip\s+pageNum=\{pageNum\}/g) ?? []).length;
const LOOP_PAGES = 14;
check(stripCount - loopStrip + LOOP_PAGES === GRANTHA_PAGE_COUNT,
  `శీర్షిక పట్టీలు ${stripCount} − లూప్ ${loopStrip} + లూప్ పుటలు ${LOOP_PAGES} ≠ పుటలు ${GRANTHA_PAGE_COUNT}`);
check(loopStrip === 2, `లూప్ శీర్షిక పట్టీలు ${loopStrip} (2 ఉండాలి — ప్రస్థార + ద్వాదశ భావ)`);

console.log('7) లోపలి శీర్షికల్లో తప్పు పుట సంఖ్యలు');
{
  const lines = doc.split('\n');
  let cur = 0;
  const stray: string[] = [];
  for (const line of lines) {
    const m = line.match(/grantha-p\$\{pageNumberOf\((\d+)\)\}/);
    if (m) cur = pageNumberOf(Number(m[1]));
    const m2 = line.match(/>\s*(\d{1,2})\.\s*[\u0C00-\u0C7F]/);
    if (m2 && cur > 0 && Number(m2[1]) !== cur) stray.push(`పుట ${cur} లో “${m2[1]}.” (పుట ${m2[1]} సంఖ్య)`);
  }
  check(stray.length === 0, `తప్పు పుట సంఖ్యతో లోపలి శీర్షిక: ${stray.join(' · ')}`);
}

console.log(`\n${bad.length === 0 ? '✓' : '✗'} శీర్షికల ఒప్పందం: ${pass} పాస్ · ${bad.length} విఫలం`);
if (bad.length) { console.log('\nవిఫలాలు:'); bad.forEach((b) => console.log(` • ${b}`)); process.exit(1); }
