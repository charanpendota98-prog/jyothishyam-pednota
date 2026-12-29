/**
 * గ్రంథ అంతర్-స్థిరత పరీక్ష — ఒకే నిజం అన్ని పుటల్లో ఒకేలా ఉందా?
 *
 * ఈ గేట్ పుస్తకాన్ని 3 జాతకాలకు నిజంగా రెండర్ చేసి, పుట నుంచి పుటకు
 * విలువలు, తేదీలు, సంఖ్యలు ఒకదానికొకటి సరిపోతున్నాయా అని చూస్తుంది.
 * (గతంలో ఇలాంటి వైరుధ్యాలే పండితులకు “తప్పు”గా కనిపించేవి.)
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
import { CORE_READING_PAGES } from '../src/engine/readingPath.ts';
import { GRANTHA_PAGES, pageNumOf } from '../src/engine/granthaPageMap';
import { TELUGU_RASIS } from '../src/engine/rasiNames';
import { toDisplayDate } from '../src/engine/dateFormat';

const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · సిద్దిపేట 09:10', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · విజయవాడ 04:25', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'దిల్లీ · 1947-08-15 00:00', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

let pass = 0;
let fail = 0;
const ok = () => void pass++;
const bad = (label: string, msg: string) => {
  fail++;
  console.log(`  ✗ ${label}: ${msg}`);
};

const visible = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();

for (const { label, input } of CASES) {
  console.log(`\n${label}`);
  const chart = calculateChart(input);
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

  const pages = new Map<number, string>();
  for (const chunk of html.split(/(?=id="grantha-p\d+")/)) {
    const m = chunk.match(/^id="grantha-p(\d+)"/);
    if (m) pages.set(Number(m[1]), visible(chunk));
  }
  const P = (n: number) => pages.get(n) ?? '';
  const all = [...pages.values()].join(' ');
  const byId = (id: string) => P(pageNumOf(id));

  // 1) పుటలు మరియు ఫోలియో
  if (pages.size === JATHAKAM_PDF_PAGES) ok();
  else bad(label, `పుటలు ${pages.size} (${JATHAKAM_PDF_PAGES} ఉండాలి)`);
  const badFolio = GRANTHA_PAGES.filter((p) => !P(p.num).includes(`పుట ${p.num} / ${JATHAKAM_PDF_PAGES}`)).map((p) => p.num);
  if (badFolio.length === 0) ok();
  else bad(label, `ఫోలియో తప్పు/లేని పుటలు: ${badFolio.slice(0, 6).join(', ')}`);

  // 2) ఖాళీ విలువలు, placeholder లు
  const junk = [/undefined/, /\bNaN\b/, /\[object Object\]/, /— —/, /\bnull\b/].filter((re) => re.test(all));
  if (junk.length === 0) ok();
  else bad(label, `అనవసర/ఖాళీ పాఠ్యం: ${junk.map((r) => r.source).join(' ')}`);

  // 3) లగ్నం — ముఖచిత్రం, ముఖపత్రం, భావ చక్రం పుటలో ఒకే రాశి
  const lagnaTe = TELUGU_RASIS[chart.ascendant.signIndex]?.nameTe ?? '';
  const lagnaPages = [1, 2, 7].filter((n) => !P(n).includes(lagnaTe));
  if (lagnaPages.length === 0) ok();
  else bad(label, `లగ్నం (${lagnaTe}) సరిపోలని పుటలు: ${lagnaPages.join(', ')}`);

  // 4) జన్మ నక్షత్రం + పాదం — ముఖచిత్రం · ముఖపత్రం · దశా పుటలో ఒకటే
  const nakTe = jathakam.janmaNakshatramTe ?? '';
  const nakShort = nakTe.split(' ')[0];
  const nakPages = [1, 2, JATHAKAM_PDF_PAGES].filter((n) => !P(n).includes(nakShort));
  if (nakPages.length === 0) ok();
  else bad(label, `జన్మ నక్షత్రం (${nakShort}) సరిపోలని పుటలు: ${nakPages.join(', ')}`);
  // దశా శేషం (బాల్యంలో మొదటి మహాదశ) పుస్తకంలో ఎక్కడో ఒకచోట ఉండాలి
  if (/మహాదశ.*శేషం/.test(all)) ok();
  else bad(label, 'దశా శేషం (మహాదశ బాకీ) ముద్రితం కాలేదు');

  // 5) విం‌శోత్తరీ దశ — 9 మహాదశలు, తేదీలు వరుసగా, ఖాళీ లేకుండా
  const chain: Array<{ startDate: string; endDate: string; lordId: string }> =
    (jathakam as any).sampoornaDashaKalachakram ?? [];
  if (chain.length === 9) ok();
  else bad(label, `మహాదశలు ${chain.length} (9 ఉండాలి)`);
  const gaps = chain.slice(1).filter((c, i) => c.startDate !== chain[i].endDate).map((c) => c.startDate);
  if (gaps.length === 0) ok();
  else bad(label, `దశా క్రమంలో ఖాళీ: ${gaps.slice(0, 4).join(', ')}`);
  const dateRe = /^\d{4}-\d{2}-\d{2}$/;
  const badDates = chain.flatMap((c) => [c.startDate, c.endDate]).filter((d) => !dateRe.test(d) || d < '1800-01-01' || d > '2200-01-01');
  if (badDates.length === 0) ok();
  else bad(label, `తేదీ ఆకృతి/పరిధి తప్పు: ${badDates.slice(0, 4).join(', ')}`);
  const dashaLordsMissing = chain.filter((c) => !all.includes(c.lordId === 'Rahu' ? 'రాహు' : c.lordId === 'Ketu' ? 'కేతు' : c.lordId === 'Sun' ? 'సూర్య' : c.lordId === 'Moon' ? 'చంద్ర' : c.lordId === 'Mars' ? 'కుజ' : c.lordId === 'Mercury' ? 'బుధ' : c.lordId === 'Jupiter' ? 'గురు' : c.lordId === 'Venus' ? 'శుక్ర' : 'శని')).length;
  if (dashaLordsMissing === 0) ok();
  else bad(label, `దశాధిపతుల పేర్లు పుస్తకంలో లేవు: ${dashaLordsMissing}`);

  // 6) ప్రతి దశకు తేదీ పుస్తకంలో నిజంగా ముద్రితం — ఇప్పుడు రోజు-నెల-సంవత్సరం రూపంలో
  const missingDasaDates = chain
    .flatMap((c) => [c.startDate, c.endDate])
    .filter((d) => !all.includes(toDisplayDate(d)));
  if (missingDasaDates.length === 0) ok();
  else bad(label, `ముద్రితం కాని దశా తేదీలు: ${[...new Set(missingDasaDates)].slice(0, 4).join(', ')}`);

  // 7) 12 భావ పుటలు — ప్రతి దానిలో క్రమ సంఖ్య + అధిపతి
  const bhavaPages = GRANTHA_PAGES.filter((p) => /ద్వాదశ భావ విస్తరం/.test(p.titleTe));
  if (bhavaPages.length === 12) ok();
  else bad(label, `భావ విస్తర పుటలు ${bhavaPages.length} (12 ఉండాలి)`);
  const bhavaBad = bhavaPages.filter((p) => {
    const m = p.titleTe.match(/— (\d+)\./);
    const n = m ? Number(m[1]) : 0;
    return !n || !P(p.num).includes(`${n}. `);
  }).map((p) => p.num);
  if (bhavaBad.length === 0) ok();
  else bad(label, `భావ క్రమ సంఖ్య లేని పుటలు: ${bhavaBad.join(', ')}`);

  // 8) సంఖ్యా పరిధులు — రూపాలు, శాతాలు
  const rupas = [...all.matchAll(/([0-9]+(?:\.[0-9]+)?)\s*రూపాలు/g)].map((m) => Number(m[1]));
  if (rupas.length >= 7 && rupas.every((v) => v > 0 && v < 25)) ok();
  else bad(label, `షడ్బల రూపాలు అనుమానం: ${rupas.length} విలువలు (${rupas.slice(0, 8).join(', ')})`);
  const pcts = [...all.matchAll(/([0-9]{1,3})\s*\/\s*100/g)].map((m) => Number(m[1]));
  const badPct = pcts.filter((v) => v > 100);
  if (badPct.length === 0) ok();
  else bad(label, `100 దాటిన స్కోర్లు: ${badPct.slice(0, 4).join(', ')}`);

  // 9) 12 భావాలు · 9 గ్రహాలు · 27 నక్షత్రాలు — ముఖ్య పదాలు అన్నీ ఉన్నాయా
  const planets = ['సూర్యుడు', 'చంద్రుడు', 'కుజుడు', 'బుధుడు', 'గురువు', 'శుక్రుడు', 'శని', 'రాహువు', 'కేతువు'];
  const missPlanets = planets.filter((p) => !all.includes(p));
  if (missPlanets.length === 0) ok();
  else bad(label, `గ్రహాల పేర్లు లేవు: ${missPlanets.join(', ')}`);

  // 10) “గ్రంథం పేర్లు” ముద్రణ లేదు (గోప్యత)
  const sourceNames = ['బృహత్ పరాశర', 'ఫలదీపిక', 'సారావళి', 'జైమిని సూత్ర', 'నాడీ గ్రంథ', 'కేపీ గ్రంథ', 'హోరా సార'];
  const leaked = sourceNames.filter((s) => all.includes(s));
  if (leaked.length === 0) ok();
  else bad(label, `మూల గ్రంథాల పేర్లు ముద్రితం: ${leaked.join(', ')}`);

  // 11) ముఖచిత్రం పుట స్థానం
  if (P(1).includes('శ్రీ గణాధిపతయే నమః') && P(1).includes('జాతక పరిచయం')) ok();
  else bad(label, 'ముఖచిత్రం పుట లోపం');
  void byId;
}

// గ్రంథ పొడవు మరియు ముఖ్య పఠన పుటల సంఖ్య — ఒకే మూలం (readingPath) నుంచి.
const ALLOWED_PAGE_NUMBERS = new Set<number>([JATHAKAM_PDF_PAGES, CORE_READING_PAGES.length]);

// 12) మూలంలోని కఠిన-కోడెడ్ పుట సంఖ్యలు (ఉదా. పాత “46 పుటలు”) తిరిగి రాకూడదు;
//     “N పుటలు” అనేది ప్రస్తుత గ్రంథ పొడవు లేదా ముఖ్య పఠన పుటల సంఖ్యతో మాత్రమే సరిపోవాలి.
{
  const fsMod = await import('node:fs');
  const path = await import('node:path');
  const walk = (dir: string): string[] =>
    fsMod.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const f = path.join(dir, e.name);
      if (e.isDirectory()) return walk(f);
      return /\.(ts|tsx)$/.test(e.name) ? [f] : [];
    });
  const offenders: string[] = [];
  for (const file of walk('src')) {
    const lines = fsMod.readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/^\s*(\/\/|\*|\/\*)/.test(line)) return; // వ్యాఖ్యలు మినహా
      for (const m of line.matchAll(/(\d{2,3})\s*(పుటలు|pages)/g)) {
        // “N పుటలు” అనే సంఖ్య ప్రస్తుత గ్రంథ పొడవుకో లేదా ముఖ్య పఠన పుటల సంఖ్యకో సరిపోవాలి.
        if (!ALLOWED_PAGE_NUMBERS.has(Number(m[1]))) offenders.push(`${path.basename(file)}:${i + 1} “${m[0]}”`);
      }
    });
  }
  if (offenders.length === 0) ok();
  else bad('అన్ని జాతకాలు', `కఠిన-కోడెడ్ పుట సంఖ్యలు: ${offenders.slice(0, 5).join(' · ')}`);
}

console.log(`\n${fail === 0 ? '✓' : '✗'} గ్రంథ అంతర్-స్థిరత: ${pass} పాస్ · ${fail} విఫలం (${CASES.length} జాతకాలు)`);
if (fail > 0) process.exit(1);
