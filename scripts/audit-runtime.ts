/**
 * audit-runtime.ts — నిజంగా నడుస్తున్న సర్వర్‌ను కొట్టి చూసే లోతైన పరీక్ష (mistake hunt).
 *
 *   npx tsx scripts/audit-runtime.ts
 *
 * ఇతర గేట్లు “కోడ్ సరిగ్గా ఉందా” చూస్తాయి; ఇది **నిజమైన HTTP అభ్యర్థనలు** పంపి:
 *   • ఏ ఇన్‌పుట్‌కూ 500 (సర్వర్ క్రాష్) రాకూడదు
 *   • సమాధానాల్లో NaN / undefined / null / Infinity / Invalid Date ఉండకూడదు
 *   • తప్పు ఇన్‌పుట్‌కు తెలుగులో స్పష్టమైన 400 సందేశం
 *   • DST గ్యాప్ / లీప్ డే / ధ్రువ ప్రాంతం / పొడవైన పేరు — అన్నీ మృదువుగా నిర్వహించాలి
 *   • లీపు సంవత్సరం క్యాలెండర్ (Feb 2028 = 29 రోజులు), తప్పు నెల → 400
 *   • ముఖ్య పేజీలు (/, /health, /robots.txt, /sitemap.xml) సరిగ్గా సేవ చేయాలి
 */
process.env.NODE_ENV = 'production';
process.env.HOST = '127.0.0.1';
process.env.PORT = '0';
process.env.JYOTHISHYA_DATA_DIR = `${process.env.TMPDIR ?? '/tmp'}/jy-audit-data-${Date.now()}`;

import type { AddressInfo } from 'node:net';
import { describeChartErrorTe } from '../src/engine/chartErrorTe.ts';

let pass = 0;
let fail = 0;
const check = (label: string, value: boolean, detail?: string) => {
  if (value) {
    pass += 1;
    return;
  }
  fail += 1;
  console.log(`  ✗ ${label}${detail ? `: ${detail}` : ''}`);
};

const BAD_TOKENS = ['NaN', 'undefined', 'Infinity', 'Invalid Date', '[object Object]'];
const findBadTokens = (text: string): string[] => BAD_TOKENS.filter((t) => text.includes(t));

// నిజమైన సర్వర్‌ను ప్రారంభిస్తాము (static/SPA మార్గాలు అక్కడే జోడవబడతాయి).
const { startServer } = await import('../server.ts');
const server = await startServer();
if (!server.listening) await new Promise<void>((resolve) => server.once('listening', () => resolve()));
const port = (server.address() as AddressInfo).port;
const base = `http://127.0.0.1:${port}`;

const VALID_CHART = {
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

const postJson = async (path: string, body: unknown) => {
  const res = await fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, text };
};
const getText = async (path: string) => {
  const res = await fetch(`${base}${path}`);
  return { status: res.status, text: await res.text() };
};

/* ── 1) ముఖ్య పేజీలు ─────────────────────────────────────────────── */
for (const [label, path, expected] of [
  ['ముఖపుట /', '/', 200],
  ['/health', '/health', 200],
  ['/robots.txt', '/robots.txt', 200],
  // APP_URL సెట్ చేయని లోకల్ లాంచ్‌లో sitemap ఉద్దేశపూర్వకంగా 404 (canonical చిరునామా లేదు).
  ['/sitemap.xml (APP_URL లేకుండా)', '/sitemap.xml', 404],
] as const) {
  const { status } = await getText(path);
  check(`${label} → ${expected}`, status === expected, `వచ్చింది ${status}`);
}

/* ── 2) సరైన జాతకం ───────────────────────────────────────────────── */
{
  const { status, text } = await postJson('/api/chart/calculate', { input: VALID_CHART });
  check('చరణ్ జాతకం గణన → 200', status === 200, `వచ్చింది ${status}`);
  const bad = findBadTokens(text);
  check('గణన సమాధానంలో NaN/undefined లేదు', bad.length === 0, bad.join(', '));
  check('గణనలో లగ్నం (ascendant) ఉంది', /"ascendant"\s*:/.test(text), text.slice(0, 120));
}

/* ── 3) కఠినమైన ఇన్‌పుట్‌లు — 400/స్పష్టమైన సందేశం, 500 కాదు ─────────── */
const hardCases: Array<[string, unknown, number | 'either']> = [
  ['తప్పు తేదీ (31 ఫిబ్రవరి)', { ...VALID_CHART, date: '1998-02-31' }, 400],
  ['తప్పు సమయం (25:00)', { ...VALID_CHART, time: '25:00:00' }, 400],
  ['అక్షాంశం 91°', { ...VALID_CHART, lat: 91 }, 400],
  ['రేఖాంశం 200°', { ...VALID_CHART, lng: 200 }, 400],
  ['పేరు ఖాళీ (అనుమతి లేదా తిరస్కారం — క్రాష్ కాకూడదు)', { ...VALID_CHART, name: '' }, 'either'],
  ['తేదీ లేదు', { ...VALID_CHART, date: undefined }, 400],
  ['DST గ్యాప్ సమయం (అమెరికా 2021-03-14 02:30)', {
    ...VALID_CHART,
    date: '2021-03-14',
    time: '02:30:00',
    timezone: 'America/New_York',
    tzOffsetHours: -5,
    city: 'New York',
    lat: 40.7128,
    lng: -74.006,
  }, 'either'],
];

for (const [label, payload, expected] of hardCases) {
  const { status, text } = await postJson('/api/chart/calculate', { input: payload });
  if (expected === 'either') {
    // DST గ్యాప్: 400 (వివరణతో) లేదా 200 (సర్దుబాటుతో) — రెండూ సరే, కానీ 500 కాదు.
    check(`${label} → 5xx కాదు`, status < 500, `వచ్చింది ${status}`);
  } else {
    check(`${label} → ${expected}`, status === expected, `వచ్చింది ${status}`);
  }
  check(`${label}: సమాధానంలో క్రాష్ టోకెన్లు లేవు`, findBadTokens(text).length === 0, findBadTokens(text).join(', '));
  if (status >= 400) {
    // వాడుకరికి కనిపించే మాట తెలుగులో ఉండాలి — ఇంజిన్ ఇంగ్లీషు సందేశాన్ని
    // describeChartErrorTe తెలుగులోకి మారుస్తుంది. అది పనిచేస్తోందా పరీక్ష.
    const apiMessage = (/\"error\"\s*:\s*\"([^\"]*)\"/.exec(text)?.[1] ?? '').replace(/\\"/g, '"');
    const te = describeChartErrorTe(apiMessage);
    check(`${label}: వాడుకరికి తెలుగు వివరణ`, /[\u0C00-\u0C7F]/.test(te), `“${apiMessage}” → “${te}”`);
  }
}

/* ── 4) పంచాంగం / క్యాలెండర్ ──────────────────────────────────────── */
{
  const okPanchanga = await getText('/api/panchanga?date=2028-02-29&lat=18.1019&lng=78.8521&timezone=Asia/Kolkata');
  check('పంచాంగం 2028-02-29 (లీప్ డే) → 200', okPanchanga.status === 200, `వచ్చింది ${okPanchanga.status}`);
  check('పంచాంగంలో NaN లేదు', findBadTokens(okPanchanga.text).length === 0, findBadTokens(okPanchanga.text).join(', '));

  const badPanchanga = await getText('/api/panchanga?date=2028-02-30&lat=18.1&lng=78.8&timezone=Asia/Kolkata');
  check('తప్పు తేదీ పంచాంగం → 400', badPanchanga.status === 400, `వచ్చింది ${badPanchanga.status}`);

  const feb = await getText('/api/calendar/month?year=2028&month=2');
  check('ఫిబ్రవరి 2028 క్యాలెండర్ → 200', feb.status === 200, `వచ్చింది ${feb.status}`);
  check('ఫిబ్రవరి 2028 = 29 రోజులు', /29/.test(feb.text), '29 కనిపించలేదు');
  const month13 = await getText('/api/calendar/month?year=2028&month=13');
  check('నెల 13 → 400', month13.status === 400, `వచ్చింది ${month13.status}`);
}

/* ── 5) గోచారం / సినాస్ట్రీ / ప్రొఫైల్‌లు ──────────────────────────── */
{
  const gochara = await postJson('/api/gochara', { input: VALID_CHART });
  check('గోచారం → 200', gochara.status === 200, `వచ్చింది ${gochara.status}`);
  check('గోచారంలో NaN లేదు', findBadTokens(gochara.text).length === 0, findBadTokens(gochara.text).join(', '));

  const synastry = await postJson('/api/chart/synastry', { inputA: VALID_CHART, inputB: { ...VALID_CHART, name: 'Sita', date: '1990-03-15', time: '22:40:00' } });
  check('సినాస్ట్రీ → 200', synastry.status === 200, `వచ్చింది ${synastry.status}`);
  check('సినాస్ట్రీలో NaN లేదు', findBadTokens(synastry.text).length === 0, findBadTokens(synastry.text).join(', '));

  const profileWrite = await fetch(`${base}/api/profiles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-profile-session': 'audit-session-1' },
    body: JSON.stringify({ ...VALID_CHART, name: 'Audit' }),
  });
  check('ప్రొఫైల్ నిల్వ → 2xx', profileWrite.status < 300, `వచ్చింది ${profileWrite.status}`);

  const profileRead = await fetch(`${base}/api/profiles`, { headers: { 'x-profile-session': 'audit-session-1' } });
  const readText = await profileRead.text();
  check('ప్రొఫైల్ చదవడం → 200', profileRead.status === 200, `వచ్చింది ${profileRead.status}`);
  check('ప్రొఫైల్ సమాధానంలో NaN లేదు', findBadTokens(readText).length === 0, findBadTokens(readText).join(', '));
}

/* ── 6) భద్రత: నిర్దిష్ట మార్గాలు ──────────────────────────────────── */
{
  const traversal = await getText('/api/../server.ts');
  check('దారి దోపిడీ (path traversal) ఆగింది', traversal.status >= 400 || !traversal.text.includes('JYOTHISHYA'), `వచ్చింది ${traversal.status}`);

  const longName = await postJson('/api/chart/calculate', { input: { ...VALID_CHART, name: 'అ'.repeat(5000) } });
  check('5,000 అక్షరాల పేరు → 5xx కాదు', longName.status < 500, `వచ్చింది ${longName.status}`);

  const wrongType = await postJson('/api/chart/calculate', { input: { ...VALID_CHART, lat: 'పద్దెనిమిది' } });
  check('అక్షాంశం అక్షరాల్లో → 400', wrongType.status === 400, `వచ్చింది ${wrongType.status}`);
}

/* ── 7) పుస్తక ముద్రణ — అసాధారణ జాతకాలకూ 61 పుటలు, శుభ్రమైన పాఠ్యం ───────── */
{
  const React = (await import('react')).default;
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { calculateChart } = await import('../src/engine/ephemeris.ts');
  const { generateTeluguSampoornaJathakam } = await import('../src/engine/teluguJathakam.ts');
  const { generateUpayaPariharaReport } = await import('../src/engine/upayaPariharaEngine.ts');
  const { generateVerificationAndAnalysisReport } = await import('../src/engine/jathakaVerifications.ts');
  const { generateAstroVisionMasterReport } = await import('../src/engine/astroVisionAndTransitEngine.ts');
  const { generateSiddhantaAdvancedAppendices } = await import('../src/engine/siddhantaAdvancedAppendices.ts');
  const { generateSampoornaLifeChronicle } = await import('../src/engine/sampoornaLifeChronicleEngine.ts');
  const { ClassicalJathakaPdfDocument, JATHAKAM_PDF_PAGES } = await import('../src/components/ClassicalJathakaPdfDocument.tsx');

  const unusual: Array<[string, typeof VALID_CHART]> = [
    ['దక్షిణ గోళం · సిడ్నీ', { ...VALID_CHART, name: 'Sydney', date: '1975-11-02', time: '23:55:00', city: 'Sydney', country: 'Australia', lat: -33.8688, lng: 151.2093, timezone: 'Australia/Sydney', tzOffsetHours: 11 }],
    ['ధ్రువ ప్రాంతం · ట్రోమ్‌సో 69.6°N', { ...VALID_CHART, name: 'Tromso', date: '1960-06-21', time: '12:00:00', city: 'Tromsø', country: 'Norway', lat: 69.6492, lng: 18.9553, timezone: 'Europe/Oslo', tzOffsetHours: 1 }],
    ['పాత శతాబ్దం · 1902', { ...VALID_CHART, name: 'Old', date: '1902-01-09', time: '05:05:00', city: 'Madras', country: 'India', lat: 13.0827, lng: 80.2707, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5 }],
  ];

  for (const [label, input] of unusual) {
    try {
      const chart = calculateChart(input as never);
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
        })
      );
      const sections = (html.match(/<section id="grantha-p/g) ?? []).length;
      check(`${label}: ${JATHAKAM_PDF_PAGES} పుటలు`, sections === JATHAKAM_PDF_PAGES, `${sections} పుటలు`);
      const bad = findBadTokens(html);
      check(`${label}: NaN/undefined/Invalid Date లేదు`, bad.length === 0, bad.join(', '));
    } catch (err) {
      check(`${label}: పుస్తకం రెండర్ అయింది`, false, String((err as Error)?.message).slice(0, 120));
    }
  }
}

/* ── 8) సోర్స్ శుభ్రత — మిగిలిపోయిన గుర్తులు ──────────────────────── */
{
  const { readdirSync, readFileSync, statSync } = await import('node:fs');
  const path = await import('node:path');
  const walk = (dir: string): string[] =>
    readdirSync(dir).flatMap((name) => {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) return walk(full);
      return /\.(ts|tsx)$/.test(name) ? [full] : [];
    });
  const sources = walk('src');
  const leftovers: string[] = [];
  for (const file of sources) {
    const lines = readFileSync(file, 'utf8').split('\n');
    lines.forEach((line, i) => {
      if (/\b(TODO|FIXME|XXX|HACK)\b/.test(line) || /@ts-ignore|@ts-nocheck|debugger;/.test(line)) {
        leftovers.push(`${file}:${i + 1}`);
      }
    });
  }
  check('సోర్స్‌లో TODO/FIXME/@ts-ignore/debugger లేవు', leftovers.length === 0, leftovers.slice(0, 4).join(' · '));
}

/* ── 9) ఫలితం ────────────────────────────────────────────────────── */
server.close();
console.log(`\n${fail === 0 ? '✓' : '✗'} రన్‌టైమ్ ఆడిట్: ${pass} పాస్ · ${fail} విఫలం (నిజమైన HTTP · ${hardCases.length + 8} పరిస్థితులు)`);
if (fail > 0) process.exit(1);
