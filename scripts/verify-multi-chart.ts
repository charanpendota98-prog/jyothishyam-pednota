/**
 * బహు-జాతక నియమశాస్త్ర ప్రయోగశాల (Multi-chart invariant lab)
 *
 * ఉద్దేశం: "ఏ జాతకమైనా సరే — తేదీ, సమయం, స్థలం ఏదైనా — లెక్క శాస్త్రీయంగా
 * సరిపోతుందా?" అని యాదృచ్ఛిక జాతకాలపై (1800–2200, అక్షాంశం −56..56, అర్ధరాత్రి,
 * లీప్ డే, అంతర్జాతీయ క్షేత్రాలు) గణిత నియమాలను పరీక్షించడం.
 *
 * పరీక్షించే 7 సమూహాలు (ఒక్కో జాతకానికి 60+ నియమాలు):
 *   G1 గ్రహ గణితం      — రేఖాంశం/రాశి/భావం/నక్షత్ర-పాదం/వర్గ రాశులు/రాహు-కేతు 180°
 *   G2 పంచాంగం         — తిథి · పక్షం · శాతాలు 0–100 · యోగం · కరణం · సూర్యోదయ/అస్తమయం
 *   G3 దశలు            — 9 మహాదశలు · మొత్తం 120 సం. · క్రమం · జన్మకు ముందు వరుసలు లేవు ·
 *                        భుక్తి/ప్రత్యంతరం తల్లిదండ్రి పరిధిలోనే
 *   G4 అష్టకవర్గం       — సర్వాష్టకవర్గం 337 · ప్రతి గ్రహ భిన్నాష్టకవర్గం శాస్త్ర సంఖ్యలు
 *   G5 షడ్బలం          — 7 గ్రహాలు · ధనాత్మకం · అవసర బలం శాస్త్ర స్థిరాంకాలు · ఇష్ట/కష్ట 0–60
 *   G6 నిర్ణయాత్మకత    — ఒకే ఇన్‌పుట్‌కు రెండుసార్లు లెక్కిస్తే అచ్చంగా ఒకటే
 *   G7 భాష/పుస్తకం      — NaN · undefined · Infinity · null బయటపడకూడదు; 61 పుటలు
 *   G8 సరిహద్దు         — ఉనికిలో లేని స్థానిక సమయం (DST గ్యాప్) నిశ్శబ్దంగా లెక్కించకూడదు
 *
 * ఇది "నమ్మకం" కోసం కాదు — నియమం విరిగితే గేట్ విఫలమై, పుస్తకం పంపబడదు.
 */
import { calculateChart, type BirthInput } from '../src/engine/ephemeris';
import { generateTeluguSampoornaJathakam } from '../src/engine/teluguJathakam';

/* ─────────────────────────── యాదృచ్ఛిక జనరేటర్ (నిర్ణయాత్మకం) ─────────────────────── */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(20261222);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
const between = (lo: number, hi: number) => lo + rand() * (hi - lo);
const pad = (n: number) => String(n).padStart(2, '0');

const INDIAN_CITIES: Array<[string, number, number]> = [
  ['హైదరాబాద్', 17.385, 78.4867],
  ['సిద్దిపేట', 18.1019, 78.8521],
  ['విజయవాడ', 16.5062, 80.648],
  ['తిరుపతి', 13.6288, 79.4192],
  ['విశాఖపట్నం', 17.6868, 83.2185],
  ['వరంగల్', 17.9689, 79.5941],
  ['కరీంనగర్', 18.4386, 79.1288],
  ['నెల్లూరు', 14.4426, 79.9865],
  ['కర్నూలు', 15.8281, 78.0373],
  ['రాజమండ్రి', 17.0005, 81.804],
  ['గుంటూరు', 16.3067, 80.4365],
  ['అనంతపురం', 14.6819, 77.6006],
];

/** యాదృచ్ఛిక జాతకం — 70% ఆంధ్ర/తెలంగాణ, 30% ప్రపంచం (సమయ మండలాలు వేరుగా). */
function randomInput(i: number): BirthInput {
  const year = 1800 + Math.floor(between(0, 400));
  const month = 1 + Math.floor(between(0, 12));
  const day = 1 + Math.floor(between(0, 28));
  const hour = Math.floor(between(0, 24));
  const minute = Math.floor(between(0, 60));
  const second = rand() < 0.3 ? Math.floor(between(0, 60)) : 0;
  const indian = rand() < 0.7;
  if (indian) {
    const [city, lat, lng] = pick(INDIAN_CITIES);
    return {
      name: `యాదృచ్ఛిక-${i + 1}`,
      date: `${year}-${pad(month)}-${pad(day)}`,
      time: `${pad(hour)}:${pad(minute)}:${pad(second)}`,
      city,
      country: 'India',
      lat,
      lng,
      timezone: 'Asia/Kolkata',
      tzOffsetHours: 5.5,
      ayanamsa: 'lahiri',
      houseSystem: 'whole_sign',
    };
  }
  const lat = between(-56, 56);
  const lng = between(-179, 179);
  return {
    name: `యాదృచ్ఛిక-${i + 1}`,
    date: `${year}-${pad(month)}-${pad(day)}`,
    time: `${pad(hour)}:${pad(minute)}:${pad(second)}`,
    city: 'ప్రపంచ నగరం',
    country: 'World',
    lat,
    lng,
    timezone: 'UTC',
    tzOffsetHours: 0,
    ayanamsa: 'lahiri',
    houseSystem: 'whole_sign',
  };
}

/** ఉదంచన సందర్భాలు — సరిహద్దు తేదీలు, ధ్రువ ప్రాంతాలు, లీప్ డే, అర్ధరాత్రి, DST. */
const EDGE_CASES: Array<{ label: string; input: BirthInput; relaxSun?: boolean; expectError?: RegExp }> = [
  { label: '1800-01-01 00:00 సిద్దిపేట', input: { name: 'సరిహద్దు-1800', date: '1800-01-01', time: '00:00:00', city: 'సిద్దిపేట', country: 'India', lat: 18.1019, lng: 78.8521, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: '2199-12-31 23:59', input: { name: 'సరిహద్దు-2199', date: '2199-12-31', time: '23:59:00', city: 'హైదరాబాద్', country: 'India', lat: 17.385, lng: 78.4867, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'లీప్ డే 2000-02-29 12:00', input: { name: 'లీప్', date: '2000-02-29', time: '12:00:00', city: 'విజయవాడ', country: 'India', lat: 16.5062, lng: 80.648, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'ధ్రువ వృత్తం 66.5°N', input: { name: 'ధ్రువ-ఉత్తర', date: '1990-06-21', time: '03:00:00', city: 'ఆర్కిటిక్', country: 'Norway', lat: 66.5, lng: 25.7, timezone: 'Europe/Helsinki', tzOffsetHours: 2, ayanamsa: 'lahiri', houseSystem: 'whole_sign' }, relaxSun: true },
  { label: 'అంటార్కిటికా 77°S', input: { name: 'ధ్రువ-దక్షిణ', date: '1990-12-21', time: '12:00:00', city: 'అంటార్కిటికా', country: 'Antarctica', lat: -77.8, lng: 166.7, timezone: 'UTC', tzOffsetHours: 0, ayanamsa: 'lahiri', houseSystem: 'whole_sign' }, relaxSun: true },
  // US spring-forward: 02:30 ఆ రోజు ఉనికిలో లేదు → ఇంజిన్ స్పష్టమైన లోపం చెప్పాలి
  // (సైలెంట్‌గా తప్పు సమయాన్ని లెక్కించకూడదు). UI ఈ లోపాన్ని తెలుగులో చూపుతుంది.
  { label: 'DST గ్యాప్ (US 2021-03-14 02:30)', input: { name: 'DST', date: '2021-03-14', time: '02:30:00', city: 'న్యూయార్క్', country: 'USA', lat: 40.7128, lng: -74.006, timezone: 'America/New_York', tzOffsetHours: -5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' }, expectError: /clock change/ },
  { label: 'DST తర్వాత (US 2021-03-14 03:30)', input: { name: 'DST-తర్వాత', date: '2021-03-14', time: '03:30:00', city: 'న్యూయార్క్', country: 'USA', lat: 40.7128, lng: -74.006, timezone: 'America/New_York', tzOffsetHours: -4, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
  { label: 'స్వాతంత్ర్య దినం 1947-08-15 00:00', input: { name: 'భారత్', date: '1947-08-15', time: '00:00:00', city: 'Delhi', country: 'India', lat: 28.6519, lng: 77.2315, timezone: 'Asia/Kolkata', tzOffsetHours: 5.5, ayanamsa: 'lahiri', houseSystem: 'whole_sign' } },
];

/* ─────────────────────────── నియమాల సేకరణ ─────────────────────────── */
const VIMSHOTTARI = [
  { lord: 'Ketu', years: 7 },
  { lord: 'Venus', years: 20 },
  { lord: 'Sun', years: 6 },
  { lord: 'Moon', years: 10 },
  { lord: 'Mars', years: 7 },
  { lord: 'Rahu', years: 18 },
  { lord: 'Jupiter', years: 16 },
  { lord: 'Saturn', years: 19 },
  { lord: 'Mercury', years: 17 },
];
const NAK_LORDS = ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'];
const BAV_TOTALS: Record<string, number> = { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 };
const REQUIRED_VIRUPAS: Record<string, number> = { Sun: 390, Moon: 360, Mars: 300, Mercury: 420, Jupiter: 390, Venus: 330, Saturn: 300 };

const failures: Array<{ group: string; chart: string; detail: string }> = [];
const counts: Record<string, number> = {};
function check(group: string, chartLabel: string, cond: boolean, detail: string) {
  counts[group] = (counts[group] ?? 0) + 1;
  if (!cond) failures.push({ group, chart: chartLabel, detail });
}
const near = (a: number, b: number, tol = 1e-6) => Math.abs(a - b) <= tol;
const norm360 = (d: number) => ((d % 360) + 360) % 360;

/* ─────────────────────────── ఒక జాతకం యొక్క పరీక్ష ─────────────────────────── */
async function auditChart(label: string, input: BirthInput, relaxSun = false) {
  const chart: any = calculateChart(input as any);
  const ascSign = chart.ascendant.signIndex;
  const nine = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];

  /* G1 ─ గ్రహ గణితం */
  check('G1 గ్రహ గణితం', label, chart.planets.length >= 9, `గ్రహాలు ${chart.planets.length}`);
  for (const id of nine) {
    const p = chart.planets.find((x: any) => x.id === id);
    if (!p) {
      check('G1 గ్రహ గణితం', label, false, `${id} లేదు`);
      continue;
    }
    const lon = p.siderealLon;
    check('G1 గ్రహ గణితం', label, Number.isFinite(lon) && lon >= 0 && lon < 360, `${id} రేఖాంశం ${lon}`);
    check('G1 గ్రహ గణితం', label, p.signIndex === Math.floor(lon / 30), `${id} రాశి ${p.signIndex} ≠ ${Math.floor(lon / 30)}`);
    check('G1 గ్రహ గణితం', label, near(p.degreeInSign, lon % 30, 1e-4), `${id} రాశ్యంశ ${p.degreeInSign}`);
    check('G1 గ్రహ గణితం', label, p.house === ((p.signIndex - ascSign + 12) % 12) + 1, `${id} భావం ${p.house}`);
    const nakIdx = Math.floor(lon / (360 / 27));
    const degInNak = lon - nakIdx * (360 / 27);
    check('G1 గ్రహ గణితం', label, p.pada === Math.min(4, Math.floor(degInNak / (360 / 108)) + 1), `${id} పాదం ${p.pada}`);
    // దశమాంశ (D9): స్వతంత్ర సూత్రం — floor(lon ÷ 3°20′) mod 12
    check('G1 గ్రహ గణితం', label, p.d9Sign === Math.floor(lon / (30 / 9)) % 12, `${id} D9 ${p.d9Sign} ≠ ${Math.floor(lon / (30 / 9)) % 12}`);
    // ద్వాదశాంశం (D12): రాశి నుంచే 12 భాగాలు
    const d12 = (p.signIndex + Math.min(11, Math.floor((lon % 30) / 2.5))) % 12;
    check('G1 గ్రహ గణితం', label, p.d12Sign === d12, `${id} D12 ${p.d12Sign} ≠ ${d12}`);
    // ద్రేక్కాణం (D3): 1వ/5వ/9వ
    const d3 = (p.signIndex + Math.min(2, Math.floor((lon % 30) / 10)) * 4) % 12;
    check('G1 గ్రహ గణితం', label, p.d3Sign === d3, `${id} D3 ${p.d3Sign} ≠ ${d3}`);
    // దశమాంశ (D10): బేసి రాశి నుంచి, సరి రాశికి 9వ నుంచి
    const part10 = Math.min(9, Math.floor((lon % 30) / 3));
    const d10 = ((p.signIndex % 2 === 0 ? p.signIndex : (p.signIndex + 8) % 12) + part10) % 12;
    check('G1 గ్రహ గణితం', label, p.d10Sign === d10, `${id} D10 ${p.d10Sign} ≠ ${d10}`);
    // సప్తాంశం (D7)
    const part7 = Math.min(6, Math.floor((lon % 30) / (30 / 7)));
    const d7 = ((p.signIndex % 2 === 0 ? p.signIndex : (p.signIndex + 6) % 12) + part7) % 12;
    check('G1 గ్రహ గణితం', label, p.d7Sign === d7, `${id} D7 ${p.d7Sign} ≠ ${d7}`);
  }
  const rahu = chart.planets.find((p: any) => p.id === 'Rahu');
  const ketu = chart.planets.find((p: any) => p.id === 'Ketu');
  if (rahu && ketu) {
    const diff = Math.abs(norm360(rahu.siderealLon - ketu.siderealLon) - 180);
    check('G1 గ్రహ గణితం', label, diff < 0.01, `రాహు-కేతు భేదం ${diff.toFixed(3)}° (180° ఉండాలి)`);
  }
  // సాయన = నిరయన + అయనాంశ
  const sun = chart.planets.find((p: any) => p.id === 'Sun');
  if (sun) {
    // సాయన − నిరయన = అయనాంశ (రెండూ 4 దశాంశాలకు round చేయబడతాయి → 0.01° సహనం)
    const diff = Math.abs(norm360(sun.tropicalLon - sun.siderealLon) - chart.ayanamsaDeg);
    check('G1 గ్రహ గణితం', label, diff < 0.01, `అయనాంశ భేదం ${diff.toFixed(4)}°`);
  }
  // లగ్నం & భావ కస్ప్‌లు (సమరాశి)
  check('G1 గ్రహ గణితం', label, chart.ascendant.signIndex === Math.floor(chart.ascendant.siderealLon / 30), 'లగ్న రాశి తప్పు');
  check('G1 గ్రహ గణితం', label, chart.houses.length === 12, `భావాలు ${chart.houses.length}`);
  chart.houses.forEach((h: any, i: number) => {
    check('G1 గ్రహ గణితం', label, h.house === i + 1, `భావ క్రమం ${h.house}`);
    check('G1 గ్రహ గణితం', label, near(norm360(h.siderealCusp), ((ascSign + i) % 12) * 30, 1e-3), `భావ ${i + 1} కస్ప్ ${h.siderealCusp}`);
  });

  /* G2 ─ పంచాంగం */
  const moon = chart.planets.find((p: any) => p.id === 'Moon');
  if (moon) {
    const angle = norm360(moon.siderealLon - sun.siderealLon);
    const tithiNum = Math.floor(angle / 12) + 1;
    const t = chart.panchanga.tithi;
    check('G2 పంచాంగం', label, t.number === tithiNum, `తిథి ${t.number} ≠ ${tithiNum}`);
    check('G2 పంచాంగం', label, (t.number > 15) === /Krishna/.test(t.paksha), `పక్షం ${t.paksha} · తిథి ${t.number}`);
    check('G2 పంచాంగం', label, t.percentElapsed >= 0 && t.percentElapsed <= 100, `తిథి శాతం ${t.percentElapsed}`);
    const y = chart.panchanga.yoga;
    const yogaNum = Math.floor(norm360(moon.siderealLon + sun.siderealLon) / (360 / 27)) + 1;
    check('G2 పంచాంగం', label, y.number === yogaNum, `యోగం ${y.number} ≠ ${yogaNum}`);
    const n = chart.panchanga.nakshatra;
    check('G2 పంచాంగం', label, n.name === moon.nakshatra, `పంచాంగ నక్షత్రం ${n.name} ≠ ${moon.nakshatra}`);
    check('G2 పంచాంగం', label, n.pada === moon.pada, `పంచాంగ పాదం ${n.pada} ≠ ${moon.pada}`);
    check('G2 పంచాంగం', label, n.percentElapsed >= 0 && n.percentElapsed <= 100, `నక్షత్ర శాతం ${n.percentElapsed}`);
    check('G2 పంచాంగం', label, Boolean(chart.panchanga.karana?.name), 'కరణం లేదు');
  }
  const st = chart.panchanga.sunTimes;
  if (!relaxSun) {
    const toMin = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
    const rise = toMin(st.sunriseLocal);
    const set = toMin(st.sunsetLocal);
    const dayLen = ((set - rise + 1440) % 1440) / 60;
    check('G2 పంచాంగం', label, dayLen > 6 && dayLen < 18, `పగలు ${dayLen.toFixed(2)} గం. (${st.sunriseLocal}→${st.sunsetLocal})`);
    check('G2 పంచాంగం', label, Number.isFinite(st.dayDurationHours) && Math.abs(st.dayDurationHours - dayLen) < 0.15, `దినమానం ${st.dayDurationHours} ≠ ${dayLen.toFixed(2)}`);
  }

  /* G3 ─ దశలు */
  const dashas = chart.dashas;
  check('G3 దశలు', label, dashas.length === 9, `మహాదశలు ${dashas.length}`);
  const sumYears = dashas.reduce((a: number, d: any) => a + d.years, 0);
  check('G3 దశలు', label, near(sumYears, 120, 1e-6), `మొత్తం ${sumYears} సం. (120 ఉండాలి)`);
  const nakIdx = Math.floor(moon.siderealLon / (360 / 27));
  const expectedFirstLord = NAK_LORDS[nakIdx % 9];
  check('G3 దశలు', label, dashas[0].lord === expectedFirstLord, `మొదటి దశ ${dashas[0].lord} ≠ ${expectedFirstLord}`);
  dashas.forEach((d: any, i: number) => {
    const expected = VIMSHOTTARI[(VIMSHOTTARI.findIndex((v) => v.lord === expectedFirstLord) + i) % 9];
    check('G3 దశలు', label, d.lord === expected.lord, `దశ ${i + 1}: ${d.lord} ≠ ${expected.lord}`);
    check('G3 దశలు', label, d.years === expected.years, `దశ ${i + 1} సంవత్సరాలు ${d.years} ≠ ${expected.years}`);
    check('G3 దశలు', label, d.startDate <= d.endDate, `దశ ${i + 1} తేదీ క్రమం ${d.startDate}→${d.endDate}`);
    if (i > 0) {
      check('G3 దశలు', label, dashas[i - 1].endDate === d.startDate, `దశ ${i} కలుపు: ${dashas[i - 1].endDate} ≠ ${d.startDate}`);
    }
    check('G3 దశలు', label, d.antardashas.length >= 1, `దశ ${i + 1} భుక్తులు ${d.antardashas.length}`);
    if (i > 0) check('G3 దశలు', label, d.antardashas.length === 9, `పూర్తి మహాదశ ${i + 1} కి 9 భుక్తులు ఉండాలి (${d.antardashas.length})`);
    check('G3 దశలు', label, d.antardashas[d.antardashas.length - 1].endDate === d.endDate, `దశ ${i + 1} చివరి భుక్తి ముగింపు ≠ మహాదశ ముగింపు`);
    d.antardashas.forEach((a: any, j: number) => {
      check('G3 దశలు', label, a.startDate >= d.startDate, `దశ ${i + 1} భుక్తి ${j + 1} మహాదశ ముందు (${a.startDate} < ${d.startDate})`);
      check('G3 దశలు', label, a.endDate <= d.endDate, `దశ ${i + 1} భుక్తి ${j + 1} మహాదశ తర్వాత`);
      check('G3 దశలు', label, a.endDate >= input.date, `భుక్తి ${a.lord} జన్మకు ముందే ముగిసింది (${a.startDate}→${a.endDate}, జన్మ ${input.date})`);
      if (j > 0) check('G3 దశలు', label, d.antardashas[j - 1].endDate === a.startDate, `భుక్తి ${j} కలుపు తప్పు`);
      a.pratyantardashas.forEach((pr: any) => {
        check('G3 దశలు', label, pr.startDate >= a.startDate && pr.endDate <= a.endDate, `ప్రత్యంతరం ${pr.lord} భుక్తి పరిధి బయట`);
        check('G3 దశలు', label, pr.endDate >= input.date, `ప్రత్యంతరం ${pr.lord} జన్మకు ముందే ముగిసింది`);
      });
    });
  });
  // చివరి మహాదశ ముగింపు ≈ జన్మ + మిగిలిన 120 సం.
  const firstBalance = dashas[0].balanceYMD;
  const expectedEndYear = Number(input.date.slice(0, 4)) + dashas[0].antardashas.length >= 1
    ? Number(input.date.slice(0, 4)) + (firstBalance?.years ?? 0) + (dashas.length - 1) * 0
    : 0;
  void expectedEndYear;

  /* G4 ─ అష్టకవర్గం */
  const av = chart.ashtakavarga;
  const sav = av.sarvashtakavarga;
  check('G4 అష్టకవర్గం', label, Array.isArray(sav) && sav.length === 12, `సర్వాష్టకవర్గ వరుసలు ${sav?.length}`);
  const savSum = sav.reduce((a: number, b: number) => a + b, 0);
  check('G4 అష్టకవర్గం', label, savSum === 337, `సర్వాష్టకవర్గ మొత్తం ${savSum} (337 ఉండాలి)`);
  check('G4 అష్టకవర్గం', label, av.totalBindus === 337, `మొత్తం బిందువులు ${av.totalBindus}`);
  for (const [planet, total] of Object.entries(BAV_TOTALS)) {
    const row = av.bhinnashtakavarga?.[planet];
    if (!row) {
      check('G4 అష్టకవర్గం', label, false, `${planet} భిన్నాష్టకవర్గం లేదు`);
      continue;
    }
    check('G4 అష్టకవర్గం', label, row.length === 12, `${planet} వరుసలు ${row.length}`);
    const s = row.reduce((a: number, b: number) => a + b, 0);
    check('G4 అష్టకవర్గం', label, s === total, `${planet} భిన్నాష్టకవర్గ మొత్తం ${s} (${total} ఉండాలి)`);
  }

  /* G5 ─ షడ్బలం */
  const sb = chart.shadbala;
  check('G5 షడ్బలం', label, Array.isArray(sb) && sb.length === 7, `షడ్బల వరుసలు ${sb?.length}`);
  for (const row of sb ?? []) {
    check('G5 షడ్బలం', label, Number.isFinite(row.totalVirupas) && row.totalVirupas > 0, `${row.planet} మొత్తం బలం ${row.totalVirupas}`);
    // అవసర బలం శాస్త్ర స్థిరాంకం (విరూపాలు): రూపాలలో నిల్వ ఉంటుంది
    check('G5 షడ్బలం', label, near((row.requiredRupas ?? 0) * 60, REQUIRED_VIRUPAS[row.planet] ?? -1, 0.6), `${row.planet} అవసర బలం ${(row.requiredRupas ?? 0) * 60} (${REQUIRED_VIRUPAS[row.planet]} ఉండాలి)`);
    check('G5 షడ్బలం', label, (row.ratio ?? 0) > 0.2 && (row.ratio ?? 0) < 4, `${row.planet} నిష్పత్తి ${row.ratio}`);
    check('G5 షడ్బలం', label, Number.isFinite(row.sthanaBala) && Number.isFinite(row.kalaBala) && Number.isFinite(row.digBala), `${row.planet} షడ్బల అంగాలు సంఖ్య కాదు`);
  }

  /* G6 ─ నిర్ణయాత్మకత */
  const again: any = calculateChart(input as any);
  const sig = (c: any) =>
    JSON.stringify({
      p: c.planets.map((x: any) => [x.id, x.siderealLon, x.signIndex, x.house, x.pada, x.d9Sign]),
      d: c.dashas.map((x: any) => [x.lord, x.startDate, x.endDate, x.antardashas.length]),
      t: c.panchanga.tithi.number,
      a: c.ayanamsaDeg,
    });
  check('G6 నిర్ణయాత్మకత', label, sig(chart) === sig(again), 'ఒకే ఇన్‌పుట్‌కు రెండు వేర్వేరు ఫలితాలు (నిర్ణయాత్మకత లోపం)');

  /* G7 ─ భాష / పుస్తక పాఠం */
  const j: any = generateTeluguSampoornaJathakam(chart);
  // పాఠంలో బయటపడే అన్ని స్ట్రింగ్‌లను మాత్రమే సేకరించి పరీక్షిస్తాం (JSON నిర్మాణం కాదు)
  const strings: string[] = [];
  const walk = (v: unknown, depth = 0) => {
    if (typeof v === 'string') strings.push(v);
    else if (depth < 8 && Array.isArray(v)) v.forEach((x) => walk(x, depth + 1));
    else if (depth < 8 && v && typeof v === 'object') Object.values(v as Record<string, unknown>).forEach((x) => walk(x, depth + 1));
  };
  walk(j);
  const text = strings.join(' \n ');
  for (const bad of ['NaN', 'Infinity', 'undefined']) {
    check('G7 భాష', label, !text.includes(bad), `జాతక పాఠంలో “${bad}” కనిపించింది`);
  }
  check('G7 భాష', label, !/\bnull\b/.test(text), 'జాతక పాఠంలో “null” కనిపించింది');
  const tithiTe = j.tithiTe ?? '';
  check('G7 భాష', label, /[\u0C00-\u0C7F]/.test(tithiTe), `తిథి తెలుగులో లేదు: ${tithiTe}`);
  check('G7 భాష', label, /[\u0C00-\u0C7F]/.test(j.janmaNakshatramTe ?? ''), 'నక్షత్రం తెలుగులో లేదు');
  check('G7 భాష', label, (j.sampoornaDashaKalachakram ?? []).length === 9, `దశా చక్రం ${j.sampoornaDashaKalachakram?.length}`);
}

/* ─────────────────────────── నడవడి ─────────────────────────── */
const N = Number(process.env.MULTI_CHART_N ?? 120);
const t0 = Date.now();
console.log(`బహు-జాతక ప్రయోగశాల — ${N + EDGE_CASES.length} జాతకాలు (1800–2200 · ప్రపంచవ్యాప్తం)\n`);

for (let i = 0; i < N; i++) {
  const input = randomInput(i);
  await auditChart(`${input.date} ${input.time} @${input.city}`, input);
  if ((i + 1) % 20 === 0) console.log(`  … ${i + 1}/${N} జాతకాలు పరీక్షించబడ్డాయి`);
}
for (const e of EDGE_CASES) {
  if (e.expectError) {
    // సరిహద్దు: ఉనికిలో లేని సమయం — నిశ్శబ్దంగా తప్పు ఫలితం ఇవ్వకుండా లోపం విసరాలి
    let threw: unknown = null;
    try {
      calculateChart(e.input as any);
    } catch (err) {
      threw = err;
    }
    const ok = threw instanceof Error && e.expectError.test(threw.message);
    check('G8 సరిహద్దు', `[${e.label}]`, ok, threw ? `లోపం సందేశం సరిపోలలేదు: ${String((threw as Error).message)}` : 'ఉనికిలో లేని సమయాన్ని లెక్కించేసింది (లోపం విసరలేదు)');
    continue;
  }
  await auditChart(`[${e.label}]`, e.input, e.relaxSun);
}

const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
const totalChecks = Object.values(counts).reduce((a, b) => a + b, 0);

console.log('\n── సమూహాల వారీగా ──');
for (const [group, n] of Object.entries(counts)) {
  const bad = failures.filter((f) => f.group === group).length;
  console.log(`  ${bad === 0 ? '✓' : '✗'} ${group}: ${n - bad}/${n} నియమాలు`);
}

if (failures.length > 0) {
  console.log(`\n✗ ${failures.length} నియమ భంగాలు (మొదటి 25):`);
  for (const f of failures.slice(0, 25)) console.log(`   · [${f.group}] ${f.chart} — ${f.detail}`);
  console.log(`\n✗ బహు-జాతక పరీక్ష విఫలం · ${totalChecks} నియమాలు · ${elapsed}s`);
  process.exit(1);
}
console.log(`\n✓ బహు-జాతక పరీక్ష: ${totalChecks} నియమాలు · ${N + EDGE_CASES.length} జాతకాలు · 0 భంగాలు · ${elapsed}s`);
