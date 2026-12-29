/**
 * పండితుడి బ్రాండింగ్ గేట్ (Pandit branding gate)
 *
 * లక్ష్యం: పండితుడి **ఫోటో · పేరు · హోదా · ఊరు · ఫోన్** —
 *   • మొదటి పుటలో పెద్ద పరిచయం (ఫోటో + కథ + సంప్రదింపు వివరాలు)
 *   • **ప్రతి పుట అడుగునా ఒకే లైను** ముద్ర (ఫోటో + పేరు + వివరాలు + ఫోన్)
 *   • పండితుడి వ్యాఖ్యల పుటలో సంతకం/ముద్ర బ్లాక్
 *   • పండితుడు లేకపోతే యాప్ లైను (ఖాళీ పుట కాదు), ఎక్కడా "undefined" లేదు
 *
 * పొడవైన పేరు/ఊరు ఇచ్చినా 61 పుటల లేఅవుట్ చెడకూడదు.
 */
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam';
import { generateUpayaPariharaReport } from '../src/engine/upayaPariharaEngine';
import { generateVerificationAndAnalysisReport } from '../src/engine/jathakaVerifications';
import { JATHAKAM_PDF_PAGES } from '../src/components/ClassicalJathakaPdfDocument';
import { generateAstroVisionMasterReport } from '../src/engine/astroVisionAndTransitEngine';
import { generateSiddhantaAdvancedAppendices } from '../src/engine/siddhantaAdvancedAppendices';
import { generateSampoornaLifeChronicle } from '../src/engine/sampoornaLifeChronicleEngine';
import { ClassicalJathakaPdfDocument } from '../src/components/ClassicalJathakaPdfDocument';
import { sanitizeReferrer, REFERRER_LIMITS, referrerFooterLine } from '../src/engine/referrerBook';

let pass = 0;
let fail = 0;
const check = (label: string, cond: boolean, detail = '') => {
  if (cond) pass++;
  else {
    fail++;
    console.log(`  ✗ ${label}${detail ? ` — ${detail}` : ''}`);
  }
};

const INPUT: BirthInput = {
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
};

// 1×1 పారదర్శక PNG — ఫోటో ప్లేస్‌హోల్డర్ (నిజమైన ఫోటో అవసరం లేదు)
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const chart: any = calculateChart(INPUT);
const jathakam = generateTeluguSampoornaJathakam(chart);
const verificationReport = generateVerificationAndAnalysisReport(chart);
const astroVisionReport = generateAstroVisionMasterReport(chart);
const advancedAppendices = generateSiddhantaAdvancedAppendices(chart);
const lifeChronicle = generateSampoornaLifeChronicle(chart, jathakam, verificationReport, astroVisionReport, advancedAppendices);

const render = (referrer: any) =>
  renderToStaticMarkup(
    React.createElement(ClassicalJathakaPdfDocument, {
      chart,
      jathakam,
      verificationReport,
      astroVisionReport,
      advancedAppendices,
      upayaReport: generateUpayaPariharaReport(chart),
      lifeChronicle,
      referrer,
    } as any)
  );

const sectionsOf = (html: string) => {
  const parts = html.split('<section id="grantha-p');
  return parts.slice(1).map((part) => ({ id: part.slice(0, part.indexOf('"')), body: part }));
};
const visible = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ');

/* ── 1) పూర్తి బ్రాండ్‌తో ── */
const FULL = sanitizeReferrer({
  name: 'శ్రీ వేంకటరమణ శాస్త్రి',
  phone: '+91 98765 43210',
  titleTe: 'జ్యోతిష పండితులు',
  placeTe: 'కామారెడ్డి, తెలంగాణ',
  storyTe: 'మూడు తరాలుగా జ్యోతిష, వాస్తు సేవ చేస్తున్నాం. ఈ గ్రంథాన్ని మీ కుటుంబానికి అందిస్తున్నాం.',
  photoDataUrl: PHOTO,
})!;
const withBrand = render(FULL);
const pages = sectionsOf(withBrand);

check(`పండితుడు: ${JATHAKAM_PDF_PAGES} పుటలు`, pages.length === JATHAKAM_PDF_PAGES, `${pages.length}`);
check('పండితుడు: ప్రతి పుటకూ బ్రాండ్ ముద్ర', pages.every((p) => p.body.includes('data-referrer-footer="1"')), `${pages.filter((p) => !p.body.includes('data-referrer-footer="1"')).length} పుటలు లేవు`);
check('పండితుడు: ప్రతి పుటలో పేరు', pages.every((p) => p.body.includes(FULL.name)));
check('పండితుడు: ప్రతి పుటలో ఫోన్', pages.every((p) => p.body.includes(FULL.phone)));
check('పండితుడు: ప్రతి పుటలో ఫోటో', pages.every((p) => /data-referrer-footer="1"[\s\S]{0,400}?<img[^>]+src="data:image\/png/.test(p.body)));
check('పండితుడు: ముద్ర ఒకే లైను (లోపల <br>/div లేదు)', pages.every((p) => {
  const m = p.body.match(/data-referrer-footer="1"[\s\S]*?<\/div>/);
  return !!m && !/<br\s*\/?>/.test(m[0]);
}));
check('పండితుడు: ముద్రలో హోదా · ఫోన్ (referrerFooterLine)', pages.every((p) => visible(p.body).includes(referrerFooterLine(FULL).slice(0, 30))));
check('పండితుడు: మొదటి పుటలో పరిచయ బ్లాక్', withBrand.includes('data-referrer-intro="1"'));
check('పండితుడు: పరిచయంలో పెద్ద ఫోటో', /data-referrer-intro="1"[\s\S]{0,600}?<img[^>]+src="data:image\/png/.test(withBrand));
check('పండితుడు: పరిచయంలో పేరు + హోదా', withBrand.includes(FULL.name) && withBrand.includes('జ్యోతిష పండితులు'));
check('పండితుడు: పరిచయంలో కథ', withBrand.includes('మూడు తరాలుగా'));
check('పండితుడు: పరిచయంలో సంప్రదింపు ఫోన్ లేబుల్', withBrand.includes('సంప్రదింపు ఫోన్'));
check('పండితుడు: వ్యాఖ్యల పుటలో సంతకం/ముద్ర బ్లాక్', /data-pandit-signature="1"[\s\S]{0,800}?సంతకం/.test(withBrand));
check('పండితుడు: సంతకం బ్లాక్‌లో తేదీ లైను', /సంతకం[\s\S]{0,200}?తేదీ: _+/.test(withBrand));
check('పండితుడు: ఎక్కడా undefined/NaN లేదు', !/undefined|NaN/.test(visible(withBrand)));

/* ── 2) పొడవైన పేరు/ఊరు — లేఅవుట్ చెడకూడదు ── */
const LONG = sanitizeReferrer({
  name: 'శ్రీ వేంకట రమణ గురువు సోమయాజుల సుబ్రహ్మణ్య శాస్త్రి గారు',
  phone: '+91 98765 43210',
  titleTe: 'ప్రధాన జ్యోతిష్యాచార్యులు · వాస్తు · ముహూర్త',
  placeTe: 'కామారెడ్డి జిల్లా, తెలంగాణ రాష్ట్రం',
  photoDataUrl: PHOTO,
})!;
const longBrand = render(LONG);
check('పొడవైన పేరు: పేరు 60 అక్షరాలకు కత్తిరించబడింది', (LONG.name ?? '').length <= REFERRER_LIMITS.name, `${LONG.name.length}`);
check(`పొడవైన పేరు: ${JATHAKAM_PDF_PAGES} పుటలే`, sectionsOf(longBrand).length === JATHAKAM_PDF_PAGES, `${sectionsOf(longBrand).length}`);
check('పొడవైన పేరు: ప్రతి పుటలో ముద్ర ఉంది', sectionsOf(longBrand).every((p) => p.body.includes('data-referrer-footer="1"')));
check('పొడవైన పేరు: ముద్ర ఒకే లైను', sectionsOf(longBrand).every((p) => !/data-referrer-footer="1"[\s\S]{0,600}?<br\s*\/?>/.test(p.body)));

/* ── 3) పండితుడు లేకపోతే ── */
const noBrand = render(null);
const noPages = sectionsOf(noBrand);
check(`పండితుడు లేడు: ${JATHAKAM_PDF_PAGES} పుటలు`, noPages.length === JATHAKAM_PDF_PAGES, `${noPages.length}`);
check('పండితుడు లేడు: ప్రతి పుటకూ యాప్ లైను', noPages.every((p) => p.body.includes('data-app-footer="1"')), `${noPages.filter((p) => !p.body.includes('data-app-footer="1"')).length} లేవు`);
check('పండితుడు లేడు: పండితుడి ముద్ర వద్దు', !noBrand.includes('data-referrer-footer="1"'));
check('పండితుడు లేడు: పరిచయ బ్లాక్ వద్దు', !noBrand.includes('data-referrer-intro="1"'));
check('పండితుడు లేడు: "undefined" లేదు', !/undefined|NaN/.test(visible(noBrand)));
check('పండితుడు లేడు: సంతకం బ్లాక్‌లో ఖాళీ గీతలు', /data-pandit-signature="1"[\s\S]{0,600}?ఫోన్: _+/.test(noBrand));

/* ── 4) శుద్ధీకరణ నియమాలు ── */
check('sanitize: పేరు లేకపోతే null', sanitizeReferrer({ name: '   ', phone: '+91 98765 43210' }) === null);
check('sanitize: ఫోన్ తక్కువ అంకెలు ఉంటే null', sanitizeReferrer({ name: 'పండితుడు', phone: '123' }) === null);
check('sanitize: ఫోటో data-URL కానిది తీసేయబడుతుంది', sanitizeReferrer({ name: 'పండితుడు', phone: '9876543210', photoDataUrl: 'http://evil.example/x.png' })?.photoDataUrl === undefined);
check('sanitize: పొడవైన కథ కత్తిరించబడుతుంది', (sanitizeReferrer({ name: 'పండితుడు', phone: '9876543210', storyTe: 'అ'.repeat(5000) })?.storyTe ?? '').length <= REFERRER_LIMITS.storyTe);

console.log(`\n${fail === 0 ? '✓' : '✗'} పండితుడి బ్రాండింగ్: ${pass} పాస్ · ${fail} విఫలం (${JATHAKAM_PDF_PAGES} పుటలు · ప్రతి పుట అడుగున ఒకే లైను)`);
if (fail) process.exit(1);
