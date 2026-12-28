/**
 * రిఫరెన్స్ PDF ఒప్పందం తనిఖీ (docs/PDF-REFERENCE-MATCH-PLAN.md).
 * ఈ స్క్రిప్ట్ వేగంగా నడుస్తుంది (బ్రౌజర్ అవసరం లేదు) — CSS/TSX లో కొలతలు మారిపోతే వెంటనే చెబుతుంది.
 */
import { readFileSync } from 'node:fs';

const css = readFileSync('src/index.css', 'utf8');
const uiCss = readFileSync('src/components/ui/ui.css', 'utf8');
const exporter = readFileSync('src/utils/pdfBookExporter.ts', 'utf8');
const doc = readFileSync('src/components/ClassicalJathakaPdfDocument.tsx', 'utf8');

let pass = 0;
const failures: string[] = [];
const check = (ok: boolean, okMsg: string, failMsg: string) => {
  if (ok) { pass++; console.log(`  ✓ ${okMsg}`); } else { failures.push(failMsg); console.log(`  ✗ ${failMsg}`); }
};

// ── 1. ఎగుమతి CSS ఒకే బ్లాక్ (డూప్లికేట్ ఉండకూడదు) ───────────────────────
const a4Rules = css.match(/\.pdf-a4-export \.classical-grantha-page \{/g) ?? [];
check(
  a4Rules.length === 1,
  'ఎగుమతి CSS ఒకే బ్లాక్ (డూప్లికేట్ లేదు)',
  `ఎగుమతి CSS ${a4Rules.length} చోట్ల ఉంది — ఒకటే ఉండాలి (డూప్లికేట్ ఒకదాన్ని మింగుతుంది)`
);
check(
  !uiCss.includes('.pdf-a4-export .classical-grantha-page h1'),
  'ui.css లో పాత శీర్షిక సోపానం లేదు',
  'ui.css లో పాత h1/h2/h3 నియమాలు ఉన్నాయి — అవి index.css సోపానాన్ని మింగుతాయి'
);
check(
  !/pdf-fit-tightest\s*$/m.test(css),
  'తప్పు (జతకట్టిన) సెలెక్టర్ లేదు',
  'index.css లో జతకట్టిన సెలెక్టర్ ఉంది — బ్లాక్ ఎప్పటికీ మ్యాచ్ కాదు'
);

// ── 2. కొలతలు ────────────────────────────────────────────────────────────
const block = css.slice(css.indexOf('.pdf-a4-export .classical-grantha-page {'));
check(/padding:\s*10\.2mm\s+8\.2mm\s+5mm/.test(block), 'పైన 10.2mm · పక్కలు 8.2mm', 'పుట పాడింగ్ 10.2/8.2mm కాదు — శీర్షిక 19.6mm నుంచి మొదలవదు');
check(/font-size:\s*10pt/.test(block), 'శరీర పాఠ్యం 10pt', 'శరీర పాఠ్యం 10pt కాదు (రిఫరెన్స్: 4.68mm పంక్తి పిచ్)');
check(/line-height:\s*1\.33/.test(block), 'పంక్తి అంతరం 1.33', 'పంక్తి అంతరం 1.33 కాదు');
check(/\.pdf-a4-export \.classical-grantha-page h1 \{[^}]*font-size:\s*20pt/.test(css), 'పుస్తక శీర్షిక 20pt', 'కవర్ శీర్షిక 20pt కాదు (రిఫరెన్స్ పిచ్ 8.64mm)');
check(/\.pdf-a4-export \.classical-grantha-page table \{[^}]*font-size:\s*8\.2pt/.test(css), 'పట్టిక 8.2pt', 'పట్టిక అక్షరం 8.2pt కాదు');
check(/padding:\s*1\.3mm 1\.1mm/.test(css), 'పట్టిక కణం 1.3×1.1mm', 'పట్టిక కణ పాడింగ్ 1.3×1.1mm కాదు');
check(/\.grantha-toc-row \{[^}]*font-size:\s*10\.2pt/.test(css), 'విషయ సూచిక వరుస 10.2pt (పిచ్ 5.6mm)', 'విషయ సూచిక వరుస కొలత తప్పింది');

// ── 3. నిర్మాణం ──────────────────────────────────────────────────────────
check(exporter.includes("pageEl.style.width = '194mm'"), 'పుట వెడల్పు 194mm (స్క్రీన్ = ఎగుమతి)', 'ఎగుమతి పుట వెడల్పు 194mm కాదు');
check(exporter.includes('data-pdf-atomic'), 'బ్లాక్ మధ్యలో తెగకుండా విభజన', 'atomic విభజన లేదు — పట్టిక మధ్యలో తెగుతుంది');
check(exporter.includes('sheet '), 'అడుగు ఫలకంలో sheet k of m', 'అడుగు ఫలకంలో sheet సమాచారం లేదు');

// శీర్షిక: రిఫరెన్స్ లాగా రెండు వరుసలే (గ్రంథం పేరు — పుట విషయం, తర్వాత జాతకులు | పుట n / 46)
check(doc.includes('grantha-headline-min'), 'పుట పైన ఒకే చిన్న విషయ వాక్యం (రిఫరెన్స్ శైలి)', 'కనిష్ఠ శీర్షిక లేదు');
check(!doc.includes('grantha-runpart'), 'శీర్షికలో అదనపు “భాగం” పదం లేదు (రిఫరెన్స్ లాగా)', 'శీర్షికలో అదనపు భాగం పదం ఉంది — రిఫరెన్స్ లో లేదు');
check(/grantha-folio-min/.test(doc) && !/className="grantha-folio"/.test(doc), 'పుట సంఖ్య చిన్న బూడిద అక్షరాలు (పెట్టె ఫలకం లేదు)', 'పాత పెట్టె ఫలకం ఇంకా ఉంది');
check(doc.includes('grid-cols-1') || !/grantha-toc-list[^>]*grid-cols-2/.test(doc), 'విషయ సూచిక ఒకే నిలువు వరుస', 'విషయ సూచిక రెండు నిలువు వరుసలుగా ఉంది (రిఫరెన్స్: ఒకే వరుస)');

console.log(`\n${failures.length === 0 ? '✓' : '✗'} PDF రిఫరెన్స్ ఒప్పందం: ${pass} తనిఖీలు పాస్, ${failures.length} విఫలం`);
if (failures.length) {
  failures.forEach((f) => console.log(`   → ${f}`));
  process.exit(1);
}
