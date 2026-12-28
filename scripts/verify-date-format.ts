/**
 * తేదీ రూప గేట్ (Date-format gate) — **రోజు-నెల-సంవత్సరం** ఎక్కడైనా ఒకటేనా?
 *
 * 1) శుద్ధ ఫంక్షన్ పరీక్షలు: toDisplayDate · formatDatesTe · isValidDisplayDate
 * 2) 3 జాతకాల 61-పుటల పుస్తకంలో ISO తేదీ (YYYY-MM-DD) **సున్నా** ఉండాలి
 * 3) కనిపించే ప్రతి DD-MM-YYYY తేదీ నిజమైనదే ఉండాలి (2026-13-45 లాంటివి రాకూడదు)
 * 4) జన్మ తేదీ సరిగ్గా మారిన రూపంలో ఉండాలి; తేదీల సంఖ్య తగినంత ఉండాలి (పుస్తకం నిండా)
 * 5) తెర (UI) పొర ఇన్‌స్టాల్ అయిందా — main.tsx లో installDateDisplay() పిలవబడుతోందా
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
import { ClassicalJathakaPdfDocument } from '../src/components/ClassicalJathakaPdfDocument';
import { formatDatesTe, isValidDisplayDate, toDisplayDate } from '../src/engine/dateFormat';

let pass = 0;
let fail = 0;
const check = (label: string, cond: boolean, detail = '') => {
  if (cond) {
    pass++;
  } else {
    fail++;
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
};

const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · 1998-08-06', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · 1985-06-15', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సరిహద్దు · 1947-08-15', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

/* ── 1) శుద్ధ ఫంక్షన్ పరీక్షలు ── */
check('toDisplayDate: 1998-08-06 → 06-08-1998', toDisplayDate('1998-08-06') === '06-08-1998');
check('toDisplayDate: తేదీ కానిది మారదు', toDisplayDate('ఏమీ లేదు') === 'ఏమీ లేదు');
check(
  'formatDatesTe: వాక్యంలోని రెండు తేదీలు మారతాయి',
  formatDatesTe('06-08-1998 → 2001-02-16') === '06-08-1998 → 16-02-2001',
  formatDatesTe('06-08-1998 → 2001-02-16')
);
check('formatDatesTe: తేదీ లేని వాక్యం అలాగే', formatDatesTe('లగ్నం కన్య, చంద్రుడు ధనుస్సు') === 'లగ్నం కన్య, చంద్రుడు ధనుస్సు');
check('formatDatesTe: ISO సమయంతో (T) కూడా తేదీ మారుతుంది', formatDatesTe('2001-02-16T09:10:00') === '16-02-2001T09:10:00');
check('isValidDisplayDate: 06-08-1998 ✓', isValidDisplayDate('06-08-1998'));
check('isValidDisplayDate: 31-02-1998 ✗ (ఫిబ్రవరిలో 31 లేదు)', !isValidDisplayDate('31-02-1998'));
check('isValidDisplayDate: 29-02-2000 ✓ (లీప్)', isValidDisplayDate('29-02-2000'));
check('isValidDisplayDate: 29-02-1900 ✗ (లీప్ కాదు)', !isValidDisplayDate('29-02-1900'));
check('isValidDisplayDate: 13-13-2000 ✗', !isValidDisplayDate('13-13-2000'));

/* ── 2–4) పుస్తకం ── */
for (const { label, input } of CASES) {
  const chart: any = calculateChart(input);
  const jathakam = generateTeluguSampoornaJathakam(chart);
  const verificationReport = generateVerificationAndAnalysisReport(chart);
  const astroVisionReport = generateAstroVisionMasterReport(chart);
  const advancedAppendices = generateSiddhantaAdvancedAppendices(chart);
  const html = renderToStaticMarkup(
    React.createElement(ClassicalJathakaPdfDocument, {
      chart,
      jathakam,
      verificationReport,
      astroVisionReport,
      advancedAppendices,
      upayaReport: generateUpayaPariharaReport(chart),
      lifeChronicle: generateSampoornaLifeChronicle(chart, jathakam, verificationReport, astroVisionReport, advancedAppendices),
      referrer: null,
    } as any)
  );
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

  const isoDates = [...text.matchAll(/\b\d{4}-\d{2}-\d{2}\b/g)].map((m) => m[0]);
  const displayDates = [...text.matchAll(/\b\d{2}-\d{2}-\d{4}\b/g)].map((m) => m[0]);
  const invalid = [...new Set(displayDates)].filter((d) => !isValidDisplayDate(d));
  const expectedBirth = toDisplayDate(input.date);

  check(`${label}: ISO తేదీ ముద్రితం కాకూడదు`, isoDates.length === 0, `${isoDates.length} మిగిలాయి: ${isoDates.slice(0, 3).join(', ')}`);
  check(`${label}: DD-MM-YYYY తేదీలు పుస్తకం నిండా ఉన్నాయి`, displayDates.length >= 200, `${displayDates.length}`);
  check(`${label}: ప్రతి తేదీ నిజమైనదే`, invalid.length === 0, `తప్పుడు: ${invalid.slice(0, 3).join(', ')}`);
  check(`${label}: జన్మ తేదీ ${expectedBirth} రూపంలో ఉంది`, text.includes(expectedBirth), 'జన్మ తేదీ కనిపించలేదు');
  check(`${label}: 'YYYY-MM-DD' శైలిలో పుట శీర్షిక తేదీ లేదు`, !/\(\d{4}-\d{2}-\d{2}/.test(text));
}

/* ── 5) తెర (UI) పొర — నిజమైన DOM పై పరీక్ష ── */
{
  const { JSDOM } = await import('jsdom');
  const dom = new JSDOM(`<!doctype html><html><body>
    <p id="a">దశ ప్రారంభం 2001-02-16 నుంచి 2007-02-16 వరకు</p>
    <table><tbody><tr><td>భుక్తి 1998-08-06</td></tr></tbody></table>
    <input id="i" type="date" value="1998-08-06" />
    <pre id="p"><code>const d = '1998-08-06';</code></pre>
    <div id="k" data-keep-iso>అలాగే ఉండాలి: 1998-08-06</div>
    <p id="t">సమయం 09:10:00 మాత్రమే — తేదీ లేదు</p>
  </body></html>`);
  const g = globalThis as unknown as { document: Document; Node: typeof Node; NodeFilter: typeof NodeFilter; MutationObserver: typeof MutationObserver };
  g.document = dom.window.document;
  g.Node = dom.window.Node;
  g.NodeFilter = dom.window.NodeFilter;
  g.MutationObserver = dom.window.MutationObserver as unknown as typeof MutationObserver;
  const { formatIsoDatesInDom } = await import('../src/ui/dateDisplay.ts');
  const changed = formatIsoDatesInDom(dom.window.document.body);
  const q = (id: string) => dom.window.document.getElementById(id)!.textContent ?? '';
  check('తెర: సాధారణ వాక్యంలో తేదీలు DD-MM-YYYY', /16-02-2001/.test(q('a')) && /16-02-2007/.test(q('a')), q('a'));
  check('తెర: పట్టిక గడిలోని తేదీ కూడా మారింది', /06-08-1998/.test(q('k').replace('అలాగే ఉండాలి: 1998-08-06', '')) || /06-08-1998/.test(dom.window.document.querySelector('td')?.textContent ?? ''));
  check('తెర: ఇన్‌పుట్ విలువ మారలేదు (ISO నే)', dom.window.document.getElementById('i')!.getAttribute('value') === '1998-08-06');
  check('తెర: కోడ్ బ్లాక్ మారలేదు', q('p').includes('1998-08-06'), q('p'));
  check('తెర: data-keep-iso గౌరవించబడింది', q('k').includes('1998-08-06'), q('k'));
  check('తెర: తేదీ లేని వచనం అలాగే', q('t').includes('09:10:00'), q('t'));
  check('తెర: మార్పు లెక్కించబడింది', changed >= 2, `${changed}`);
}

/* ── 6) తెర పొర అమరిక ── */
const mainSrc = fs.readFileSync('src/main.tsx', 'utf8');
check('main.tsx లో installDateDisplay() పిలవబడుతోంది', /installDateDisplay\s*\(\s*\)/.test(mainSrc));
const domSrc = fs.readFileSync('src/ui/dateDisplay.ts', 'utf8');
check("తెర పొర ఇన్‌పుట్/కోడ్ బ్లాక్‌లను మార్చదు", /SKIP_TAGS/.test(domSrc) && /INPUT/.test(domSrc));
check('పుస్తక ముసుగు (maskDeep) తేదీ మార్పును కలిగి ఉంది', /formatDatesTe\(maskSourceNamesTe/.test(fs.readFileSync('src/components/ClassicalJathakaPdfDocument.tsx', 'utf8')));

console.log(`\n${fail === 0 ? '✓' : '✗'} తేదీ రూపం: ${pass} పాస్ · ${fail} విఫలం (${CASES.length} జాతకాలు · DD-MM-YYYY)`);
if (fail) process.exit(1);
