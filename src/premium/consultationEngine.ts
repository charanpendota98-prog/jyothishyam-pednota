import { TELUGU_PLANETS } from '../engine/teluguJathakam.ts';
import {
  birthInputToUTCDate, calculateChart, calculateVimshottariDasha,
  type BirthInput, type CompleteChartResult,
} from '../engine/ephemeris.ts';
import { checkChartIntegrity, type QualityCheck } from '../engine/jathakaQuality.ts';
import { GOCHARA_FAVOURABLE_HOUSES, GOCHARA_VEDHA_HOUSES } from '../engine/gocharaVedhaEngine.ts';
import { parseAgentRequest, AgentValidationError } from '../agents/validation.ts';
import type { LocalizedText } from '../agents/catalog.ts';

export const PREMIUM_VERSION = '1.0.0';
export const CONSULTATION_DOMAINS = [
  { id: 'career', name: { en: 'Career & vocation', te: 'వృత్తి & ఉద్యోగం' }, houses: [6, 9, 10, 11], primary: 10, karaka: 'Saturn', varga: 'D10', field: 'd10Sign' },
  { id: 'relationship', name: { en: 'Relationships & partnership', te: 'సంబంధాలు & భాగస్వామ్యం' }, houses: [2, 5, 7, 11], primary: 7, karaka: 'Venus', varga: 'D9', field: 'd9Sign' },
  { id: 'learning', name: { en: 'Learning & development', te: 'విద్య & నైపుణ్యాలు' }, houses: [4, 5, 9], primary: 5, karaka: 'Mercury', varga: 'D24', field: 'd24Sign' },
  { id: 'home', name: { en: 'Home & assets', te: 'గృహం & ఆస్తి' }, houses: [2, 4, 11], primary: 4, karaka: 'Mars', varga: 'D4', field: 'd4Sign' },
] as const;
export type DomainId = typeof CONSULTATION_DOMAINS[number]['id'];
export type IndicatorTone = 'supportive' | 'mixed' | 'caution' | 'neutral';
export interface ConsultationEvidence { id: string; label: LocalizedText; detail: LocalizedText; tone: IndicatorTone; source: string }
export interface DomainBrief {
  id: DomainId; name: LocalizedText; houses: number[]; lord: string; karaka: string;
  varga: string; vargaSign: number; natalHouse: number; dignity: string; strengthRatio: number | null;
  timingLinked: boolean | null; transitVerdict: 'good' | 'blocked' | 'bad';
  balance: IndicatorTone; summary: LocalizedText; evidenceIds: string[];
}
export interface PeriodChain { maha: string; antar: string | null; pratyantar: string | null; antarStart: string | null; antarEnd: string | null }
export interface TransitObservation {
  id: string; signIndex: number; siderealLon: number; houseFromMoon: number;
  verdict: 'good' | 'blocked' | 'bad'; vedhaHouse: number | null; blockedBy: string[];
}
export interface CalendarSnapshot {
  sampleISO: string; intervalStart: string; intervalEndExclusive: string;
  chain: PeriodChain | null; good: number; blocked: number; caution: number;
  transits: TransitObservation[]; sadeSatiPhase: 1 | 2 | 3 | null; ashtamaShani: boolean;
}
export interface SensitivitySample {
  deltaMinutes: number; utcIso: string; localDate: string; localTime: string; offsetHours: number;
  lagna: number; d9Lagna: number; d10Lagna: number; moonNakshatra: string; moonPada: number;
  changed: string[];
}
export interface PremiumConsultation {
  version: string; generatedAt: string; asOf: string; referenceUtcIso: string; lang: 'te' | 'en';
  status: 'ready' | 'limited'; chart: CompleteChartResult; chain: PeriodChain | null;
  domains: DomainBrief[]; evidence: ConsultationEvidence[]; timeline: CalendarSnapshot[];
  sensitivity: SensitivitySample[]; sensitivityChanged: boolean; checks: QualityCheck[];
  warnings: LocalizedText[];
}
const L = (en: string, te: string): LocalizedText => ({ en, te });
const NINE = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
const favorableDignities = new Set(['Exalted', 'Moolatrikona', 'Own Sign', 'Friendly']);
const cautionDignities = new Set(['Enemy', 'Debilitated']);
const mod = (n: number, size: number) => ((n % size) + size) % size;
const planetTe = (id: string | null) => id ? TELUGU_PLANETS[id]?.nameTe ?? id : '—';
const dignityTe = (value: string) => ({ Exalted: 'ఉచ్చ', Moolatrikona: 'మూలత్రికోణ', 'Own Sign': 'స్వరాశి', Friendly: 'మిత్ర', Neutral: 'సమ', Enemy: 'శత్రు', Debilitated: 'నీచ' })[value] ?? value;
const verdictTe = { good: 'అనుకూల స్థానం', blocked: 'వేధతో అడ్డుపడింది', bad: 'జాగ్రత్త స్థానం' };

/** Anniversaries of the requested UTC civil date; month-end days are clamped,
 * not allowed to roll into a different month. Each observation is one instant. */
export function monthSampleDates(asOf: string, count = 12): string[] {
  const [year, month, day] = asOf.split('-').map(Number);
  return Array.from({ length: count }, (_, i) => {
    const lastDay = new Date(Date.UTC(year, month + i, 0)).getUTCDate();
    return new Date(Date.UTC(year, month - 1 + i, Math.min(day, lastDay))).toISOString().slice(0, 10);
  });
}

/** Shift the actual UTC instant, then reconstruct civil time and its offset.
 * This preserves DST folds, skips impossible local times and crosses dates correctly. */
export function shiftBirthInstant(input: BirthInput, minutes: number): BirthInput {
  const shifted = new Date(birthInputToUTCDate(input).getTime() + minutes * 60_000);
  let date: string; let time: string; let offset: number;
  if (input.timezone) {
    const parts = new Intl.DateTimeFormat('en-CA', { timeZone: input.timezone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(shifted);
    const part = (key: string) => parts.find((p) => p.type === key)!.value;
    date = `${part('year')}-${part('month')}-${part('day')}`;
    time = `${part('hour')}:${part('minute')}:${part('second')}`;
    offset = (Date.parse(`${date}T${time}Z`) - shifted.getTime()) / 3_600_000;
  } else {
    offset = input.tzOffsetHours;
    const wall = new Date(shifted.getTime() + offset * 3_600_000).toISOString();
    date = wall.slice(0, 10); time = wall.slice(11, 19);
  }
  return { ...input, date, time, tzOffsetHours: offset };
}

function periodAt(c: CompleteChartResult, reference: Date): PeriodChain | null {
  if (reference.getTime() < Date.parse(c.utcIso)) return null;
  const periods = calculateVimshottariDasha(c.planets.find((p) => p.id === 'Moon')!.siderealLon, new Date(c.utcIso), reference, c.input.tzOffsetHours);
  const maha = periods.find((d) => d.isCurrent);
  if (!maha) return null;
  const antar = maha.antardashas.find((a) => a.isCurrent);
  const prat = antar?.pratyantardashas.find((p) => p.isCurrent);
  return { maha: maha.lord, antar: antar?.lord ?? null, pratyantar: prat?.lord ?? null, antarStart: antar?.startDate ?? null, antarEnd: antar?.endDate ?? null };
}

/** Reuse the classical house/vedha tables, but derive all positions from the
 * main chart engine so node convention, ayanamsa and parallax never diverge. */
export function transitSnapshot(natal: CompleteChartResult, date: string, intervalEndExclusive: string): CalendarSnapshot {
  const reference = new Date(`${date}T12:00:00Z`);
  const transit = calculateChart({ ...natal.input, date, time: '12:00:00', timezone: undefined, tzOffsetHours: 0 }, 'vedic', reference);
  const moonSign = natal.planets.find((p) => p.id === 'Moon')!.d1Sign;
  const positions = NINE.map((id) => {
    const p = transit.planets.find((p) => p.id === id)!;
    return { id, signIndex: p.d1Sign, siderealLon: p.siderealLon, houseFromMoon: mod(p.d1Sign - moonSign, 12) + 1 };
  });
  const transits: TransitObservation[] = positions.map((p) => {
    const good = GOCHARA_FAVOURABLE_HOUSES[p.id].includes(p.houseFromMoon);
    const vedha = good ? GOCHARA_VEDHA_HOUSES[p.id][p.houseFromMoon] ?? null : null;
    const exempt = p.id === 'Sun' ? ['Saturn'] : p.id === 'Saturn' ? ['Sun'] : p.id === 'Moon' ? ['Mercury'] : p.id === 'Mercury' ? ['Moon'] : [];
    const blockedBy = vedha === null ? [] : positions.filter((other) => other.id !== p.id && !exempt.includes(other.id) && other.houseFromMoon === vedha).map((other) => other.id);
    return { ...p, verdict: !good ? 'bad' : blockedBy.length ? 'blocked' : 'good', vedhaHouse: vedha, blockedBy };
  });
  const saturnHouse = transits.find((p) => p.id === 'Saturn')!.houseFromMoon;
  return {
    sampleISO: reference.toISOString(), intervalStart: date, intervalEndExclusive, chain: periodAt(natal, reference), transits,
    good: transits.filter((p) => p.verdict === 'good').length,
    blocked: transits.filter((p) => p.verdict === 'blocked').length,
    caution: transits.filter((p) => p.verdict === 'bad').length,
    sadeSatiPhase: saturnHouse === 12 ? 1 : saturnHouse === 1 ? 2 : saturnHouse === 2 ? 3 : null,
    ashtamaShani: saturnHouse === 8,
  };
}

export async function buildPremiumConsultation(raw: unknown, signal?: AbortSignal): Promise<PremiumConsultation> {
  // Reuse strict birth/date validation. Unrelated workflow/partner/topic fields cannot alter this plan.
  const body = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
  const r = parseAgentRequest({ input: body.input, asOf: body.asOf, tradition: body.tradition, lang: body.lang });
  if (r.tradition !== 'vedic') throw new AgentValidationError('Premium Consultation currently requires the Vedic tradition; no silent conversion was made.');
  signal?.throwIfAborted();
  for (const delta of [-5, 5]) {
    const shifted = shiftBirthInstant(r.input, delta);
    if (shifted.date < '1800-01-01' || shifted.date > '2200-12-31') {
      throw new AgentValidationError('The ±5-minute sensitivity window exceeds the supported 1800–2200 birth-date range.');
    }
  }
  const reference = new Date(`${r.asOf}T12:00:00Z`);
  const chart = calculateChart(r.input, 'vedic', reference);
  const checks = checkChartIntegrity(chart);
  if (checks.some((c) => !c.ok)) throw new Error('Chart integrity checks failed.');
  const chain = periodAt(chart, reference);
  const warnings: LocalizedText[] = [
    L('Traditional interpretation, not a scientifically established prediction. This consultation cannot replace medical, legal or financial advice.', 'ఇది సాంప్రదాయ పరిశీలన మాత్రమే; శాస్త్రీయంగా నిరూపిత భవిష్యవాణి కాదు. వైద్య, న్యాయ, ఆర్థిక సలహాలకు ప్రత్యామ్నాయం కాదు.'),
    L('The calendar contains monthly observations at 12:00 UTC, not continuous forecasts, ingress times or guaranteed event windows.', 'కాలరేఖలో ప్రతి నెల 12:00 UTC నాటి పరిశీలనలు మాత్రమే ఉన్నాయి. ఇవి నిరంతర ఫలితాలు, రాశి ప్రవేశ సమయాలు లేదా సంఘటనలకు హామీ ఇచ్చే కాలాలు కావు.'),
    L('Birth-time sensitivity uses five samples only. It is not birth-time rectification or proof that intermediate instants are unchanged.', 'జన్మసమయ పరిశీలన ఐదు నమూనాలకు మాత్రమే. ఇది జనన సమయ శుద్ధి కాదు; మధ్యలోని అన్ని క్షణాల్లో మార్పు లేదని నిర్ధారణ కాదు.'),
  ];
  if (!chain) warnings.push(L('The selected date is before birth or outside the finite dasha cycle. No active period was substituted.', 'ఎంచుకున్న తేదీ జననానికి ముందు లేదా గణించిన దశా చక్రం వెలుపల ఉంది. ప్రత్యామ్నాయ దశను ప్రస్తుత దశగా చూపలేదు.'));
  if (!chart.input.timezone) warnings.push(L('Birth UTC uses your recorded fixed offset. Historical timezone and DST rules were not inferred.', 'జన్మ UTC ఇచ్చిన స్థిర offset ఆధారంగా ఉంది. చారిత్రక timezone, DST నియమాలను ఊహించలేదు.'));
  const dates = monthSampleDates(r.asOf, 13);
  const timeline: CalendarSnapshot[] = [];
  for (let i = 0; i < 12; i++) {
    if (dates[i] > '2200-12-31') break;
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    signal?.throwIfAborted();
    timeline.push(transitSnapshot(chart, dates[i], dates[i + 1]));
  }
  if (timeline.length < 12) warnings.push(L('The calendar horizon was shortened at the supported year-2200 calculation boundary.', 'మద్దతు ఉన్న 2200 సంవత్సరం సరిహద్దు కారణంగా కాలరేఖ కుదించబడింది.'));
  const current = timeline[0];
  const evidence: ConsultationEvidence[] = [];
  const domains: DomainBrief[] = CONSULTATION_DOMAINS.map((domain) => {
    const house = chart.houses[domain.primary - 1];
    const lord = chart.planets.find((p) => p.id === house.lord)!;
    const strength = chart.shadbala.find((s) => s.planet === lord.id)?.ratio ?? null;
    const transit = current.transits.find((p) => p.id === domain.karaka)!;
    const lords = domain.houses.map((h) => chart.houses[h - 1].lord);
    const timingLinked = chain ? [chain.maha, chain.antar].some((id) => id !== null && lords.includes(id)) : null;
    const base = `premium.${domain.id}`;
    const dignityTone = favorableDignities.has(lord.dignity) ? 'supportive' : cautionDignities.has(lord.dignity) ? 'caution' : 'neutral';
    const items: ConsultationEvidence[] = [
      { id: `${base}.natal`, label: L('Primary house lord', 'ప్రధాన భావాధిపతి'), detail: L(`House ${domain.primary}: ${lord.id} in natal house ${lord.house}; ${lord.dignity}.`, `${domain.primary}వ భావాధిపతి ${planetTe(lord.id)}: జన్మ చక్రంలో ${lord.house}వ భావం; ${dignityTe(lord.dignity)}.`), tone: dignityTone, source: `chart.houses[${domain.primary - 1}]; chart.planets.${lord.id}` },
      { id: `${base}.strength`, label: L('Shadbala context', 'షడ్బల సందర్భం'), detail: L(strength === null ? 'Strength unavailable.' : `${lord.id}: ${strength.toFixed(3)}× traditional minimum. This is not a success probability.`, strength === null ? 'బలం అందుబాటులో లేదు.' : `${planetTe(lord.id)}: సాంప్రదాయ కనిష్ఠ బలంతో పోలిస్తే ${strength.toFixed(3)} రెట్లు. ఇది విజయావకాశ శాతం కాదు.`), tone: strength === null ? 'neutral' : strength >= 1 ? 'supportive' : 'caution', source: `chart.shadbala.${lord.id}` },
      { id: `${base}.timing`, label: L('Dasha connection', 'దశా సంబంధం'), detail: L(timingLinked === null ? 'No covered active period on this date.' : `${chain!.maha} / ${chain!.antar ?? '—'}: ${timingLinked ? 'a running lord also rules a listed domain house' : 'no direct lordship link to the listed domain houses'}. A link does not promise an event.`, timingLinked === null ? 'ఈ తేదీకి ప్రస్తుత దశ అందుబాటులో లేదు.' : `${planetTe(chain!.maha)} / ${planetTe(chain!.antar)}: ${timingLinked ? 'నడుస్తున్న అధిపతికి ఈ రంగంలోని భావాధిపత్య సంబంధం ఉంది' : 'పేర్కొన్న భావాలకు ప్రత్యక్ష అధిపత్య సంబంధం లేదు'}. సంబంధం సంఘటనకు హామీ కాదు.`), tone: timingLinked ? 'supportive' : 'neutral', source: 'calculateVimshottariDasha(reference); chart.houses' },
      { id: `${base}.transit`, label: L('Transit cross-check', 'గోచార పరిశీలన'), detail: L(`${domain.karaka}: house ${transit.houseFromMoon} from natal Moon; ${transit.verdict}${transit.blockedBy.length ? `; vedha by ${transit.blockedBy.join(', ')}` : ''}.`, `${planetTe(domain.karaka)}: జన్మ చంద్రుని నుంచి ${transit.houseFromMoon}వ స్థానం; ${verdictTe[transit.verdict]}${transit.blockedBy.length ? `; వేధ: ${transit.blockedBy.map(planetTe).join(', ')}` : ''}.`), tone: transit.verdict === 'good' ? 'supportive' : transit.verdict === 'blocked' ? 'mixed' : 'caution', source: 'transitSnapshot; GOCHARA_FAVOURABLE_HOUSES; GOCHARA_VEDHA_HOUSES' },
    ];
    evidence.push(...items);
    const positive = items.some((i) => i.tone === 'supportive');
    const concern = items.some((i) => i.tone === 'caution' || i.tone === 'mixed');
    const balance: IndicatorTone = positive && concern ? 'mixed' : concern ? 'caution' : positive ? 'supportive' : 'neutral';
    const summary = balance === 'mixed' ? L('Supportive and cautionary indicators coexist. Read the natal, period and transit evidence together.', 'అనుకూల, శ్రద్ధ అవసరమైన సూచనలు రెండూ ఉన్నాయి. జన్మ, దశ, గోచార ఆధారాలను కలిపి పరిశీలించండి.') : balance === 'supportive' ? L('The evaluated rules show supportive indicators. This does not establish that a particular outcome will occur.', 'పరిశీలించిన నియమాల్లో అనుకూల సూచనలు ఉన్నాయి. నిర్దిష్ట ఫలితం తప్పకుండా వస్తుందని అర్థం కాదు.') : L('The evaluated rules call for context and careful review rather than a categorical prediction.', 'నిర్దిష్ట భవిష్యవాణి కంటే సందర్భం, జాగ్రత్త పరిశీలన అవసరమని పరిశీలించిన నియమాలు సూచిస్తున్నాయి.');
    return { id: domain.id, name: domain.name, houses: [...domain.houses], lord: lord.id, karaka: domain.karaka, varga: domain.varga, vargaSign: lord[domain.field], natalHouse: lord.house, dignity: lord.dignity, strengthRatio: strength, timingLinked, transitVerdict: transit.verdict, balance, summary, evidenceIds: items.map((i) => i.id) };
  });
  const sensitivity: SensitivitySample[] = [];
  for (const deltaMinutes of [-5, -1, 0, 1, 5]) {
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    signal?.throwIfAborted();
    const adjusted = shiftBirthInstant(chart.input, deltaMinutes);
    const c = deltaMinutes === 0 ? chart : calculateChart(adjusted, 'vedic', reference);
    const m = c.planets.find((p) => p.id === 'Moon')!;
    const baseMoon = chart.planets.find((p) => p.id === 'Moon')!;
    const changed = [c.ascendant.signIndex !== chart.ascendant.signIndex ? 'D1 Lagna' : '', c.ascendant.d9Sign !== chart.ascendant.d9Sign ? 'D9 Lagna' : '', c.ascendant.d10Sign !== chart.ascendant.d10Sign ? 'D10 Lagna' : '', m.nakshatra !== baseMoon.nakshatra || m.pada !== baseMoon.pada ? 'Moon nakshatra/pada' : ''].filter(Boolean);
    sensitivity.push({ deltaMinutes, utcIso: c.utcIso, localDate: adjusted.date, localTime: adjusted.time, offsetHours: c.input.tzOffsetHours, lagna: c.ascendant.signIndex, d9Lagna: c.ascendant.d9Sign, d10Lagna: c.ascendant.d10Sign, moonNakshatra: m.nakshatra, moonPada: m.pada, changed });
  }
  const sensitivityChanged = sensitivity.some((s) => s.changed.length > 0);
  if (sensitivityChanged) warnings.push(L('At least one sampled birth-time shift changes a displayed chart factor. Treat time-sensitive interpretations with additional caution.', 'పరిశీలించిన జన్మసమయ మార్పుల్లో కనీసం ఒక చక్ర అంశం మారుతోంది. సమయానికి సున్నితమైన వ్యాఖ్యానాల్లో అదనపు జాగ్రత్త అవసరం.'));
  return { version: PREMIUM_VERSION, generatedAt: new Date().toISOString(), asOf: r.asOf, referenceUtcIso: reference.toISOString(), lang: r.lang, status: !chain || timeline.length < 12 ? 'limited' : 'ready', chart, chain, domains, evidence, timeline, sensitivity, sensitivityChanged, checks, warnings };
}
