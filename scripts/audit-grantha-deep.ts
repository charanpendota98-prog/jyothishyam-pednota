/**
 * గ్రంథ లోతైన నాణ్యత ఆడిట్ — పాఠ్యం నిజంగా జాతకానికి సంబంధించినదా, లోపాలు ఉన్నాయా?
 * 3 వేర్వేరు జాతకాల పుస్తకాన్ని రెండర్ చేసి, గణాంకాలు + నిజమైన లోపాలను చూపుతుంది.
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

const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · సిద్దిపేట', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · విజయవాడ', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'దిల్లీ · 1947', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

const render = (input: BirthInput) => {
  const chart = calculateChart(input);
  const jathakam = generateTeluguSampoornaJathakam(chart);
  const verificationReport = generateVerificationAndAnalysisReport(chart);
  const astroVisionReport = generateAstroVisionMasterReport(chart);
  const advancedAppendices = generateSiddhantaAdvancedAppendices(chart);
  const lifeChronicle = generateSampoornaLifeChronicle(chart, jathakam, verificationReport, astroVisionReport, advancedAppendices);
  return renderToStaticMarkup(
    React.createElement(ClassicalJathakaPdfDocument, {
      chart, jathakam, verificationReport, astroVisionReport, advancedAppendices,
      upayaReport: generateUpayaPariharaReport(chart), lifeChronicle, referrer: null,
    } as any)
  );
};

const visible = (html: string) =>
  html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&ldquo;|&rdquo;/g, '"').replace(/\s+/g, ' ').trim();

const sentences = (text: string) =>
  text.split(/(?<=[.!?।])\s+/).map((s) => s.trim()).filter((s) => s.length > 25);

const books = CASES.map(({ label, input }) => ({ label, html: render(input) }));
const texts = books.map((b) => visible(b.html));
const sents = texts.map((t) => new Set(sentences(t)));

console.log('\n=== 1. పరిమాణం ===');
books.forEach((b, i) => {
  const pages = (b.html.match(/class="[^"]*classical-grantha-page/g) ?? []).length;
  console.log(`  ${CASES[i].label.padEnd(18)} పుటలు ${pages} · అక్షరాలు ${(texts[i].match(/[\u0C00-\u0C7F]/g) ?? []).length} · వాక్యాలు ${sents[i].size}`);
});

console.log('\n=== 2. బాయిలర్‌ప్లేట్ (రెండు జాతకాల్లో అక్షరాలా అదే వాక్యాలు) ===');
const shared01 = [...sents[0]].filter((s) => sents[1].has(s));
const pct = (100 * shared01.length) / Math.max(1, sents[0].size);
console.log(`  చరణ్ vs సీత: ${shared01.length} / ${sents[0].size} వాక్యాలు సమానం → ${pct.toFixed(1)}% boilerplate`);
const pctEx = (100 * [...sents[0]].filter((s) => sents[2].has(s)).length) / Math.max(1, sents[0].size);
console.log(`  చరణ్ vs దిల్లీ: ${pctEx.toFixed(1)}% boilerplate`);

console.log('\n=== 2b. పుటల వారీగా boilerplate (3 జాతకాల్లో అక్షరాలా అదే వాక్యాలు) ===');
const pageText = (html: string) => {
  const out = new Map<number, string>();
  for (const c of html.split(/(?=id="grantha-p\d+")/)) {
    const m = c.match(/^id="grantha-p(\d+)"/);
    if (m) out.set(Number(m[1]), visible(c));
  }
  return out;
};
const pages3 = books.map((b) => pageText(b.html));
const titleOf = (n: number) => (GRANTHA_PAGES.find((p) => p.num === n)?.titleTe ?? '').slice(0, 52);
const rows: Array<{ n: number; pct: number; n_shared: number; total: number; title: string }> = [];
for (const [n, txt] of pages3[0]) {
  const ss = sentences(txt);
  if (ss.length < 5) continue;
  const shared = ss.filter((x) => pages3[1].get(n)?.includes(x.slice(0, 60)) && pages3[2].get(n)?.includes(x.slice(0, 60))).length;
  rows.push({ n, pct: (100 * shared) / ss.length, n_shared: shared, total: ss.length, title: titleOf(n) });
}
rows.sort((a, b) => b.pct - a.pct);
for (const r of rows.slice(0, 14)) console.log(`  పుట ${String(r.n).padStart(2)} ${r.pct.toFixed(0).padStart(3)}% (${r.n_shared}/${r.total}) — ${r.title}`);

console.log('\n=== 3. ముద్రణ లోపాలు (placeholder / ఖాళీ) ===');
const defects: string[] = [];
const patterns: Array<[RegExp, string]> = [
  [/undefined/, 'undefined పదం'],
  [/\bNaN\b/, 'NaN'],
  [/\[object Object\]/, '[object Object]'],
  [/—\s*—/, 'ఖాళీ విలువ (— —)'],
  [/:\s*(?=[,.;]|\s)/, 'కోలన్ తర్వాత విలువ లేదు'],
  [/లభించలేదు/g, '“లభించలేదు” అని అసంపూర్ణత'],
  [/సంవత్సరాల (క్రితం|తర్వాత) — ?న?/, 'తేదీ లేని కాలం'],
];
for (let i = 0; i < texts.length; i++) {
  for (const [re, name] of patterns) {
    const m = texts[i].match(re);
    if (m) defects.push(`${CASES[i].label}: ${name} (${m.length} సార్లు) — “${texts[i].slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + 60)}”`);
  }
}
console.log(defects.length ? defects.map((d) => '  ✗ ' + d).join('\n') : '  ✓ ఏ లోపమూ లేదు');

console.log('\n=== 4. సంఖ్యా పరిధులు ===');
const nums = (t: string, re: RegExp) => [...t.matchAll(re)].map((m) => Number(m[1]));
const rupas = nums(texts[0], /([0-9]+\.[0-9]+)\s*రూపాలు/g);
const badRupa = rupas.filter((v) => v < 0 || v > 25);
const shatka = nums(texts[0], /(\d{1,3}(?:\.\d+)?)\s*శతాంశ/g);
const badShatka = shatka.filter((v) => v < 0 || v > 100);
const years = nums(texts[0], /(\d{4})[-–](\d{2})?/g);
console.log(`  రూపాలు: ${rupas.length} విలువలు, పరిధి ${Math.min(...rupas).toFixed(2)}–${Math.max(...rupas).toFixed(2)} → ${badRupa.length ? '✗ ' + badRupa.slice(0, 5) : '✓'}`);
console.log(`  శతాంశాలు: ${shatka.length} విలువలు → ${badShatka.length ? '✗ ' + badShatka.slice(0, 5) : '✓'}`);

console.log('\n=== 5. కవరేజ్ (జాతకానికి సంబంధించిన అంశాలు అన్నీ వచ్చాయా) ===');
const t0 = texts[0];
const checks: Array<[string, boolean]> = [
  ['12 భావాలు (1–12)', ['ప్రథమ', 'ద్వితీయ', 'తృతీయ', 'చతుర్థ', 'పంచమ', 'షష్ఠ', 'సప్తమ', 'అష్టమ', 'నవమ', 'దశమ', 'ఏకాదశ', 'ద్వాదశ'].every((w) => t0.includes(w))],
  ['9 గ్రహాలు', ['సూర్యుడు', 'చంద్రుడు', 'కుజుడు', 'బుధుడు', 'గురుడు', 'శుక్రుడు', 'శని', 'రాహువు', 'కేతువు'].every((w) => t0.includes(w))],
  ['27 నక్షత్రాలు (జన్మ నక్షత్రం + పంచపక్షి)', t0.includes('పంచపక్షి')],
  ['దశా క్రమం 9 మహాదశలు', (t0.match(/మహాదశ/g) ?? []).length >= 9],
  ['ప్రతి భావానికి ఫలితం', (t0.match(/భావ ఫలితం|భావం:/g) ?? []).length >= 10],
];
checks.forEach(([n, okv]) => console.log(`  ${okv ? '✓' : '✗'} ${n}`));
