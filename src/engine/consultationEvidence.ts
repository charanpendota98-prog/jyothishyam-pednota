import {
  birthInputToUTCDate, calculateChart, calculateVimshottariDasha,
  type BirthInput, type CompleteChartResult,
} from './ephemeris.ts';
import { GOCHARA_FAVOURABLE_HOUSES, GOCHARA_VEDHA_HOUSES } from './gocharaVedhaEngine.ts';

/** Shared deterministic primitives used by consultation and agent adapters. */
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
const NINE = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'] as const;
const mod = (n: number, size: number) => ((n % size) + size) % size;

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

export function periodAt(c: CompleteChartResult, reference: Date): PeriodChain | null {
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

/** Samples are not rectification or an exhaustive continuity proof. */
export async function sampleBirthTimeSensitivity(chart: CompleteChartResult, reference: Date, signal?: AbortSignal): Promise<SensitivitySample[]> {
  signal?.throwIfAborted();
  for (const delta of [-5, 5]) {
    const shifted = shiftBirthInstant(chart.input, delta);
    if (shifted.date < '1800-01-01' || shifted.date > '2200-12-31') {
      throw new RangeError('The ±5-minute sensitivity window exceeds the supported 1800–2200 birth-date range.');
    }
  }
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
  return sensitivity;
}
