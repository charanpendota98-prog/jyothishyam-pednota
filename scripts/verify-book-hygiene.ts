/**
 * పుస్తక పరిశుభ్రత గేట్ (Book hygiene gate)
 *
 * పుస్తకాన్ని 4 జాతకాలకు నిజంగా రెండర్ చేసి, పాఠకుడికి "తప్పు"గా కనిపించే
 * ఉపరితల లోపాలను వెతుకుతుంది:
 *   1. భావ సంఖ్య 1..12 బయటకు పోవడం
 *   2. 1800–2200 బయటి తేదీలు
 *   3. పునరావృత తెలుగు పదాలు ("మరియు మరియు")
 *   4. తెలుగు వాక్య మధ్యలో అనుమతించని ఆంగ్ల పదాలు — తిథి/వారం/నక్షత్రం/యోగం/
 *      కరణం/గ్రహం/రాశి పేర్లు తెలుగులోనే ఉండాలి (జాతకుడి పేరు, ఊరు తప్ప)
 *   5. శాతాలు >100% ఉంటే అది "అవసర బలం" నిష్పత్తి అని స్పష్టంగా ఉండాలి
 *   6. 120 సంవత్సరాల కంటే ఎక్కువ వయస్సులు
 *
 * ఉద్దేశం: ఈ గేట్ విఫలమైతే పుస్తకం పంపకూడదు.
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

const CASES: Array<{ label: string; input: BirthInput }> = [
  { label: 'చరణ్ · సిద్దిపేట 1998-08-06 09:10', input: { name: 'Charan', date: '1998-08-06', time: '09:10:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సీత · విజయవాడ 1985-06-15 04:25', input: { name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'దిల్లీ · 1947-08-15 00:00', input: { name: 'Delhi', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'సాయి · చెన్నై 2007-01-01 18:45', input: { name: 'Sai', date: '2007-01-01', time: '18:45:00', city: 'చెన్నై', country: 'India', lat: 13.0827, lng: 80.2707, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

const visibleText = (html: string) =>
  html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ');

let failures = 0;
let totalChecks = 0;

for (const { label, input } of CASES) {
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
    } as any),
  );
  const text = visibleText(html);
  const issues: string[] = [];
  totalChecks += 6;

  // 1) భావ సంఖ్యలు 1..12
  for (const m of text.matchAll(/(\d{1,3})\s*వ\s*భావ/g)) {
    const n = Number(m[1]);
    if (n < 1 || n > 12) issues.push(`భావ సంఖ్య ${m[0]}`);
  }

  // 2) తేదీలు 1800..2200
  for (const m of text.matchAll(/(\d{4})-(\d{2})-(\d{2})/g)) {
    const y = Number(m[1]);
    if (y < 1800 || y > 2200) issues.push(`తేదీ ${m[0]}`);
  }

  // 3) పునరావృత పదాలు
  for (const m of text.matchAll(/\b([\u0C00-\u0C7F]{2,})\s+\1\b/g)) issues.push(`పునరావృతి “${m[1]} ${m[1]}”`);

  // 4) అనుమతించని ఆంగ్ల పదాలు
  const allowedLatin = new Set(
    [input.name, input.city, input.country, 'N', 'E', 'JD']
      .flatMap((v) => String(v ?? '').split(/[^A-Za-z]+/))
      .filter((w) => w.length >= 2),
  );
  for (const m of text.matchAll(/[\u0C00-\u0C7F]+\s+([A-Za-z]{3,})\s+[\u0C00-\u0C7F]+/g)) {
    const word = m[1];
    if (!allowedLatin.has(word)) issues.push(`ఆంగ్ల పదం “${word}” తెలుగు మధ్యలో`);
  }

  // 5) >100% శాతాలు — "అవసర బలం" నిష్పత్తి అని స్పష్టం చేయబడి ఉండాలి
  //    (షడ్బల నిష్పత్తి శాతం 100 దాటడం సహజం; కానీ వివరణ లేకుండా చూపకూడదు)
  const hasRatioNote = text.includes('అవసర బలానికి') || text.includes('అవసర బలాన్ని');
  for (const m of text.matchAll(/(\d{2,3})\s*%/g)) {
    if (Number(m[1]) <= 100) continue;
    const before = text.slice(Math.max(0, (m.index ?? 0) - 60), m.index ?? 0);
    if (!/అవసర|నిష్పత్తి/.test(before) && !hasRatioNote) issues.push(`వివరణ లేని శాతం ${m[0]}`);
  }

  // 6) వయస్సులు <=120
  for (const m of text.matchAll(/(\d{1,3})\s*సం\.ల వయస్సు/g)) {
    if (Number(m[1]) > 120) issues.push(`వయస్సు ${m[0]}`);
  }

  if (issues.length > 0) {
    failures++;
    console.log(`✗ ${label} — ${issues.length} అనుమానాలు`);
    for (const i of [...new Set(issues)].slice(0, 8)) console.log(`   - ${i}`);
  } else {
    console.log(`✓ ${label} — పరిశుభ్రం`);
  }
}

console.log(`\nబుక్ హైజీన్: ${CASES.length - failures}/${CASES.length} జాతకాలు పరిశుభ్రం · ${totalChecks} తనిఖీలు`);
if (failures > 0) {
  console.error(`విఫలం: ${failures} జాతకాల్లో ఉపరితల లోపాలు ఉన్నాయి.`);
  process.exit(1);
}
