/**
 * అనుకూల కాలాలు — Favourable periods for career, marriage, business and house building.
 *
 * ప్రతి నియమానికి సంప్రదాయ ఆధారం (classicalSources.ts):
 *
 * 1. **దశ-భుక్తి** — భావాధిపతి, భావంలో ఉన్న నైసర్గిక శుభుడు, ఆ భావంపై జన్మ
 *    గురు దృష్టి, నైసర్గిక కారకుడు — వీరి దశలు/భుక్తులు ఆ భావ విషయాలకు అనుకూలం
 *    (బృహత్ పరాశర హోరా — భావ విచారణ & దశా ఫలం). దశానాథుడు లేదా భుక్తినాథుడు
 *    కార్యసాధకుడైన భుక్తులు చూపుతాము. స్వభుక్తి (దశానాథుడే భుక్తినాథుడు) లఘు
 *    పారాశరి నియమం ప్రకారం విశేష ఫలకాలంగా లెక్కించము.
 * 2. **గురు గోచారం** — జన్మ చంద్ర రాశి నుంచి 2, 5, 7, 9, 11 స్థానాలు
 *    (ఫలదీపిక అ.26; బృహత్ సంహిత — గోచార అధ్యాయం). వక్రగతితో తిరిగి వచ్చే
 *    కాలాలు విడిగా వస్తాయి. దీర్ఘకాల పట్టిక కాబట్టి వేధ లెక్కించలేదు.
 * 3. **సంగమం** — అనుకూల భుక్తి, అనుకూల గురు గోచారం ఒకేసారి కలిసిన కాలం.
 *
 * భావాధిపత్యం, దృష్టి — రాశి-భావ (whole sign) పద్ధతిలో, జన్మ లగ్నం నుంచి.
 * ఇవి సాంప్రదాయ అనుకూల కాలాలు మాత్రమే; సంఘటన జరుగుతుందనే హామీ కాదు.
 */
import { grahaSiderealLongitude, type SiderealMode } from './astroCore.ts';
import type { CompleteChartResult } from './ephemeris.ts';
import { FAVOURABLE } from './gocharaVedhaEngine.ts';
import { naturalGrahaNature } from './grahaNature.ts';
import { PLANET_TE, SIGN_LORD, type PlanetId9 } from './lagnaFunctionalEngine.ts';

export type FavourablePurposeId = 'career' | 'marriage' | 'business' | 'property';
export type PeriodPhase = 'past' | 'current' | 'upcoming';
export type FavourableLang = 'te' | 'en';

export type SignificatorReason =
  | { kind: 'lord'; house: number }
  | { kind: 'occupant'; house: number }
  | { kind: 'aspect'; house: number }
  | { kind: 'karaka' };

export interface Significator {
  id: PlanetId9;
  reasons: SignificatorReason[];
}

export interface JupiterTouch {
  house: number;
  kind: 'occupies' | 'aspects';
}

export interface FavourableDashaRow {
  maha: PlanetId9;
  antar: PlanetId9;
  startDate: string;
  endDate: string;
  ageFrom: number;
  ageTo: number;
  mahaQualifies: boolean;
  antarQualifies: boolean;
  phase: PeriodPhase;
}

export interface JupiterWindow {
  startDate: string;
  endDate: string;
  ageFrom: number;
  ageTo: number;
  signIndex: number;
  houseFromMoon: number;
  touches: JupiterTouch[];
  phase: PeriodPhase;
}

export interface ConvergenceWindow extends FavourableDashaRow {
  signIndex: number;
  houseFromMoon: number;
  touches: JupiterTouch[];
}

export interface FavourablePurpose {
  id: FavourablePurposeId;
  titleTe: string;
  titleEn: string;
  houses: number[];
  ageFrom: number;
  ageTo: number;
  significators: Significator[];
  dashaRows: FavourableDashaRow[];
  jupiterWindows: JupiterWindow[];
  convergences: ConvergenceWindow[];
}

export interface FavourablePeriodsReport {
  asOfDate: string;
  lagnaSignIndex: number;
  moonSignIndex: number;
  purposes: FavourablePurpose[];
}

interface PurposeSpec {
  id: FavourablePurposeId;
  titleTe: string;
  titleEn: string;
  houses: number[];
  karakas: PlanetId9[];
  ages: (gender: 'male' | 'female' | undefined) => [number, number];
}

const PURPOSES: PurposeSpec[] = [
  {
    id: 'career', titleTe: 'వృత్తి / ఉద్యోగం', titleEn: 'Career',
    houses: [10, 1], karakas: [], ages: () => [15, 80],
  },
  {
    id: 'marriage', titleTe: 'వివాహం', titleEn: 'Marriage',
    houses: [7], karakas: ['Venus'],
    // చట్టబద్ధ కనీస వయస్సు: స్త్రీ 18, పురుషుడు 21 (లింగం తెలియకపోతే 21).
    ages: (gender) => [gender === 'female' ? 18 : 21, 50],
  },
  {
    id: 'business', titleTe: 'వ్యాపారం', titleEn: 'Business',
    houses: [7, 10, 11], karakas: ['Mercury'], ages: () => [18, 80],
  },
  {
    id: 'property', titleTe: 'గృహ నిర్మాణం / ఆస్తి', titleEn: 'House building & property',
    houses: [4], karakas: ['Mars'], ages: () => [21, 80],
  },
];

const KARAKA_TEXT: Record<FavourablePurposeId, Record<FavourableLang, string>> = {
  career: { te: 'వృత్తి కారకుడు', en: 'natural significator of career' },
  marriage: { te: 'కళత్ర కారకుడు', en: 'natural significator of marriage' },
  business: { te: 'వాణిజ్య కారకుడు', en: 'natural significator of trade' },
  property: { te: 'భూ కారకుడు', en: 'natural significator of land' },
};

const BENEFIC_CANDIDATES: PlanetId9[] = ['Jupiter', 'Venus', 'Mercury', 'Moon'];
/** 30 రోజుల కంటే చిన్న సంగమం చూపము. */
export const MIN_CONVERGENCE_DAYS = 30;

const signOfLon = (lon: number) => Math.floor((((lon % 360) + 360) % 360) / 30) % 12;
const houseFrom = (baseSign: number, sign: number) => ((sign - baseSign + 12) % 12) + 1;
/** గురు పూర్ణ దృష్టి — తానున్న రాశి నుంచి 5, 7, 9. */
const jupiterAspects = (from: number, to: number) => [5, 7, 9].includes(houseFrom(from, to));

function addYears(date: string, years: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y + years, m - 1, d)).toISOString().slice(0, 10);
}

function ageOn(birth: string, date: string): number {
  const [by, bm, bd] = birth.split('-').map(Number);
  const [y, m, d] = date.split('-').map(Number);
  return y - by - (m < bm || (m === bm && d < bd) ? 1 : 0);
}

const daysBetween = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

function phaseOf(start: string, end: string, asOf: string): PeriodPhase {
  if (asOf >= end) return 'past';
  return asOf >= start ? 'current' : 'upcoming';
}

export interface SignSegment {
  startJd: number;
  endJd: number;
  signIndex: number;
}

/**
 * గురువు రాశి సంచార ఖండాలు [fromJd, toJd]. సరిహద్దుకు దూరంగా ఉన్నప్పుడు
 * పెద్ద అడుగులు: గురువు గరిష్ఠ దిన గతి ≈ 0.243°, 0.25° తో భాగించిన అడుగు
 * ఎప్పుడూ సరిహద్దును దాటలేదు — దగ్గరలో ఒక్కో రోజు చూసి ద్విభాజనం.
 */
export function jupiterSignSegments(fromJd: number, toJd: number, mode: SiderealMode): SignSegment[] {
  const lonAt = (jd: number) => grahaSiderealLongitude('Jupiter', jd, mode);
  const segments: SignSegment[] = [];
  let t = fromJd;
  let lon = lonAt(t);
  let sign = signOfLon(lon);
  let start = t;
  while (t < toJd) {
    const inSign = ((lon % 30) + 30) % 30;
    const step = Math.max(1, Math.floor(Math.min(inSign, 30 - inSign) / 0.25));
    const next = Math.min(toJd, t + step);
    const nextLon = lonAt(next);
    const nextSign = signOfLon(nextLon);
    if (nextSign !== sign) {
      let a = t;
      let b = next;
      for (let k = 0; k < 24; k++) {
        const m = (a + b) / 2;
        if (signOfLon(lonAt(m)) === sign) a = m;
        else b = m;
      }
      segments.push({ startJd: start, endJd: b, signIndex: sign });
      start = b;
      sign = nextSign;
    }
    t = next;
    lon = nextLon;
  }
  segments.push({ startJd: start, endJd: toJd, signIndex: sign });
  return segments;
}

function significatorsFor(
  spec: PurposeSpec,
  chart: CompleteChartResult,
  lagnaSign: number,
): Significator[] {
  const nature = naturalGrahaNature(chart);
  const signOf = (id: string) => {
    const p = chart.planets.find((x) => x.id === id);
    return p ? signOfLon(p.siderealLon) : -1;
  };
  const jupiterSign = signOf('Jupiter');
  const found = new Map<PlanetId9, SignificatorReason[]>();
  const add = (id: PlanetId9, reason: SignificatorReason) => {
    found.set(id, [...(found.get(id) ?? []), reason]);
  };
  for (const house of spec.houses) {
    const houseSign = (lagnaSign + house - 1) % 12;
    add(SIGN_LORD[houseSign], { kind: 'lord', house });
    for (const id of BENEFIC_CANDIDATES) {
      if (signOf(id) === houseSign && nature(id) === 'subha') add(id, { kind: 'occupant', house });
    }
    if (jupiterSign >= 0 && jupiterAspects(jupiterSign, houseSign)) {
      add('Jupiter', { kind: 'aspect', house });
    }
  }
  for (const id of spec.karakas) add(id, { kind: 'karaka' });
  return [...found.entries()].map(([id, reasons]) => ({ id, reasons }));
}

function touchesFor(houses: number[], lagnaSign: number, jupiterSign: number): JupiterTouch[] {
  const touches: JupiterTouch[] = [];
  for (const house of houses) {
    const houseSign = (lagnaSign + house - 1) % 12;
    if (houseSign === jupiterSign) touches.push({ house, kind: 'occupies' });
    else if (jupiterAspects(jupiterSign, houseSign)) touches.push({ house, kind: 'aspects' });
  }
  return touches;
}

/**
 * @param asOfDate గతం/ప్రస్తుతం/భవిష్యత్తు నిర్ణయించే తేదీ (YYYY-MM-DD).
 */
export function computeFavourablePeriods(
  chart: CompleteChartResult,
  asOfDate: string = new Date().toISOString().slice(0, 10),
): FavourablePeriodsReport {
  const birth = chart.input.date;
  const tz = chart.input.tzOffsetHours;
  const lagnaSign = signOfLon(chart.ascendant.siderealLon);
  const moon = chart.planets.find((p) => p.id === 'Moon')!;
  const moonSign = signOfLon(moon.siderealLon);
  const ranges = PURPOSES.map((spec) => {
    const [from, to] = spec.ages(chart.input.gender);
    return { spec, ageFrom: from, ageTo: to, from: addYears(birth, from), to: addYears(birth, to) };
  });

  const jdOfDate = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000 + 2440587.5 - tz / 24;
  const dateOfJd = (jd: number) =>
    new Date((jd - 2440587.5) * 86_400_000 + tz * 3_600_000).toISOString().slice(0, 10);

  const earliest = ranges.reduce((a, r) => (r.from < a ? r.from : a), ranges[0].from);
  const latest = ranges.reduce((a, r) => (r.to > a ? r.to : a), ranges[0].to);
  // 400 రోజుల అంచు — పరిధి అంచున మొదలైన/ముగిసే సంచారాల నిజమైన తేదీలు రావాలి.
  const goodTransits = jupiterSignSegments(jdOfDate(earliest) - 400, jdOfDate(latest) + 400, chart.input.ayanamsa)
    .filter((seg) => FAVOURABLE.Jupiter.includes(houseFrom(moonSign, seg.signIndex)))
    .map((seg) => ({
      startDate: dateOfJd(seg.startJd),
      endDate: dateOfJd(seg.endJd),
      signIndex: seg.signIndex,
      houseFromMoon: houseFrom(moonSign, seg.signIndex),
    }));

  const purposes: FavourablePurpose[] = ranges.map(({ spec, ageFrom, ageTo, from, to }) => {
    const significators = significatorsFor(spec, chart, lagnaSign);
    const qualifies = new Set<string>(significators.map((s) => s.id));
    const inRange = (start: string, end: string) => end > from && start < to;

    const dashaRows: FavourableDashaRow[] = [];
    for (const maha of chart.dashas) {
      for (const antar of maha.antardashas) {
        if (antar.endDate <= birth || antar.lord === maha.lord) continue;
        const startDate = antar.startDate < birth ? birth : antar.startDate;
        if (!inRange(startDate, antar.endDate)) continue;
        const mahaQualifies = qualifies.has(maha.lord);
        const antarQualifies = qualifies.has(antar.lord);
        if (!mahaQualifies && !antarQualifies) continue;
        dashaRows.push({
          maha: maha.lord as PlanetId9,
          antar: antar.lord as PlanetId9,
          startDate,
          endDate: antar.endDate,
          ageFrom: ageOn(birth, startDate),
          ageTo: ageOn(birth, antar.endDate),
          mahaQualifies,
          antarQualifies,
          phase: phaseOf(startDate, antar.endDate, asOfDate),
        });
      }
    }

    const jupiterWindows: JupiterWindow[] = goodTransits
      .filter((w) => inRange(w.startDate, w.endDate))
      .map((w) => ({
        ...w,
        ageFrom: ageOn(birth, w.startDate),
        ageTo: ageOn(birth, w.endDate),
        touches: touchesFor(spec.houses, lagnaSign, w.signIndex),
        phase: phaseOf(w.startDate, w.endDate, asOfDate),
      }));

    const convergences: ConvergenceWindow[] = [];
    for (const row of dashaRows) {
      for (const w of jupiterWindows) {
        const startDate = [row.startDate, w.startDate, from].sort().at(-1)!;
        const endDate = [row.endDate, w.endDate, to].sort()[0];
        if (endDate <= startDate || daysBetween(startDate, endDate) < MIN_CONVERGENCE_DAYS) continue;
        convergences.push({
          ...row,
          startDate,
          endDate,
          ageFrom: ageOn(birth, startDate),
          ageTo: ageOn(birth, endDate),
          phase: phaseOf(startDate, endDate, asOfDate),
          signIndex: w.signIndex,
          houseFromMoon: w.houseFromMoon,
          touches: w.touches,
        });
      }
    }
    convergences.sort((a, b) => a.startDate.localeCompare(b.startDate));

    return {
      id: spec.id,
      titleTe: spec.titleTe,
      titleEn: spec.titleEn,
      houses: spec.houses,
      ageFrom,
      ageTo,
      significators,
      dashaRows,
      jupiterWindows,
      convergences,
    };
  });

  return { asOfDate, lagnaSignIndex: lagnaSign, moonSignIndex: moonSign, purposes };
}

/* ------------------------------------------------------------------ *
 *  వచనం — పుస్తకం, ముద్రణ, రీడర్ అన్నీ ఒకే పదాలు వాడాలి
 * ------------------------------------------------------------------ */

export const favourablePlanetName = (id: PlanetId9, lang: FavourableLang) =>
  lang === 'te' ? PLANET_TE[id] : id;

export function reasonText(reason: SignificatorReason, purpose: FavourablePurposeId, lang: FavourableLang): string {
  if (reason.kind === 'karaka') return KARAKA_TEXT[purpose][lang];
  const h = reason.house;
  if (reason.kind === 'lord') {
    if (h === 1) return lang === 'te' ? 'లగ్నాధిపతి' : 'lagna lord';
    return lang === 'te' ? `${h}వ భావాధిపతి` : `lord of house ${h}`;
  }
  if (reason.kind === 'occupant') {
    return lang === 'te' ? `${h}వ భావంలో శుభుడు` : `benefic in house ${h}`;
  }
  return lang === 'te' ? `${h}వ భావంపై దృష్టి` : `aspects house ${h}`;
}

export function significatorText(s: Significator, purpose: FavourablePurposeId, lang: FavourableLang): string {
  return `${favourablePlanetName(s.id, lang)} (${s.reasons.map((r) => reasonText(r, purpose, lang)).join(', ')})`;
}

/** ఏ నాథుడు కార్యసాధకుడు — అంచనా స్కోరు కాదు, వాస్తవ వివరణ మాత్రమే. */
export function qualifierText(row: Pick<FavourableDashaRow, 'mahaQualifies' | 'antarQualifies'>, lang: FavourableLang): string {
  if (row.mahaQualifies && row.antarQualifies) return lang === 'te' ? 'దశ + భుక్తి' : 'Dasha + bhukti';
  if (row.antarQualifies) return lang === 'te' ? 'భుక్తి' : 'Bhukti';
  return lang === 'te' ? 'దశ' : 'Dasha';
}

export function touchText(touches: JupiterTouch[], lang: FavourableLang): string {
  if (!touches.length) return '—';
  return touches
    .map((t) =>
      t.kind === 'occupies'
        ? lang === 'te' ? `${t.house}వ భావంలో` : `in house ${t.house}`
        : lang === 'te' ? `${t.house}వ పై దృష్టి` : `aspects ${t.house}`,
    )
    .join(', ');
}

export function displayDate(date: string): string {
  const [y, m, d] = date.split('-');
  return `${d}-${m}-${y}`;
}

export const FAVOURABLE_RULE_NOTES: Record<FavourableLang, string[]> = {
  te: [
    'దశ-భుక్తి: భావాధిపతి, భావంలో నైసర్గిక శుభుడు, జన్మ గురు దృష్టి, లేదా కారకుడు దశానాథుడు/భుక్తినాథుడు అయిన భుక్తులు (బృహత్ పరాశర హోరా). స్వభుక్తి లఘు పారాశరి నియమం ప్రకారం తీసివేశాము.',
    'గురు గోచారం: జన్మ చంద్ర రాశి నుంచి 2, 5, 7, 9, 11 స్థానాలు (ఫలదీపిక అ.26). వక్రగతి పునఃప్రవేశాలు విడిగా; వేధ ఈ దీర్ఘకాల పట్టికలో లెక్కించలేదు.',
    'సంగమం: పై రెండూ కలిసే కాలం (కనీసం 30 రోజులు). భావాధిపత్యం, దృష్టి జన్మ లగ్నం నుంచి రాశి-భావ పద్ధతిలో.',
    'ఇవి సాంప్రదాయ అనుకూల కాలాలు మాత్రమే — ఉద్యోగం, వివాహం, లాభం లేదా గృహం తప్పక కలుగుతాయనే హామీ కాదు. జన్మ సమయం మారితే లగ్నం, భావాలు మారవచ్చు.',
  ],
  en: [
    'Dasha-bhukti: subperiods whose Mahadasha or Antardasha lord rules the house, is a natural benefic in it, is natal Jupiter aspecting it, or is its natural significator (Brihat Parashara Hora). A lord’s own subperiod is excluded (Laghu Parashari).',
    'Jupiter transit: houses 2, 5, 7, 9 and 11 from the natal Moon sign (Phaladeepika ch. 26). Retrograde re-entries are listed separately; vedha is not applied to these long-range tables.',
    'Convergence: both of the above together for at least 30 days. Lordship and aspects are counted by whole sign from the Lagna.',
    'These are traditionally supportive periods, not a promise of a job, marriage, profit or house. A different birth time can change the Lagna and houses.',
  ],
};
