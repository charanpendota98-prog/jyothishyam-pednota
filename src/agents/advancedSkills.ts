import {
  birthInputToUTCDate, ZODIAC_SIGNS, type CompleteChartResult, type ShadbalaEntry,
} from '../engine/ephemeris.ts';
import {
  monthSampleDates, sampleBirthTimeSensitivity, transitSnapshot,
  type CalendarSnapshot, type SensitivitySample,
} from '../engine/consultationEvidence.ts';
import { TELUGU_PLANETS } from '../engine/teluguJathakam.ts';
import { TELUGU_RASIS } from '../engine/rasiNames.ts';
import type { AgentRequest } from './validation.ts';
import type { Evidence, Finding, SkillOutput } from './orchestrator.ts';

export type AdvancedSkillId = 'provenance' | 'strength' | 'ashtakavarga' | 'transits' | 'sensitivity';
export interface BinduColumn { signIndex: number; house: number; total: number; byPlanet: Record<string, number> }
export type AdvancedSkillData =
  | { kind: 'provenance'; birthUtcIso: string; referenceUtcIso: string; timezone: string | null; offsetHours: number; ayanamsa: string; houseSystem: string; calculationMethod: string; nodeConvention: string; lat: number; lng: number }
  | { kind: 'strength'; unit: 'virupa'; rows: ShadbalaEntry[] }
  | { kind: 'ashtakavarga'; columns: BinduColumn[]; total: number }
  | { kind: 'transits'; snapshot: CalendarSnapshot }
  | { kind: 'sensitivity'; samples: SensitivitySample[]; changed: boolean };

const CLASSICAL = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
const BAV_TOTALS: Record<string, number> = { Sun: 48, Moon: 49, Mars: 39, Mercury: 54, Jupiter: 56, Venus: 52, Saturn: 39 };
const fact = (id: string, label: string, value: string, source: string): Evidence => ({ id, label, value, source, kind: 'calculation' });
const finding = (title: string, detail: string, evidenceIds: string[]): Finding => ({ title, detail, evidenceIds });
const output = (summary: string, evidence: Evidence[], findings: Finding[], warnings: string[] = []): SkillOutput => ({ coverage: 'available', summary, evidence, findings, warnings });
const near = (a: number, b: number, tolerance: number) => Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= tolerance;

/** Adapters only: shared engines calculate positions; no LLM, hidden scores or event promises. */
export function advancedSkillImplementations(request: AgentRequest, getChart: () => CompleteChartResult, signal?: AbortSignal): Record<AdvancedSkillId, () => SkillOutput | Promise<SkillOutput>> {
  const r = request;
  const t = (en: string, te: string) => r.lang === 'te' ? te : en;
  const planet = (id: string) => r.lang === 'te' ? TELUGU_PLANETS[id]?.nameTe ?? id : id;
  const sign = (index: number) => r.lang === 'te' ? TELUGU_RASIS[index].nameTe : ZODIAC_SIGNS[index].name;
  const reference = new Date(`${r.asOf}T12:00:00Z`);
  const unavailable = (summary: string, coverage: 'not_applicable' | 'unavailable' = 'not_applicable'): SkillOutput => ({ ...output(summary, [], [], [summary]), coverage });
  const vedicOnly = () => unavailable(t('This skill requires a Vedic sidereal chart; no convention was silently changed.', 'ఈ skillకు వైదిక నిరయన చక్రం అవసరం; గణన పద్ధతిని నిశ్శబ్దంగా మార్చలేదు.'));
  return {
    provenance: () => {
      const c = getChart();
      const data: AdvancedSkillData = { kind: 'provenance', birthUtcIso: c.utcIso, referenceUtcIso: reference.toISOString(), timezone: c.input.timezone ?? null, offsetHours: c.input.tzOffsetHours, ayanamsa: c.input.ayanamsa, houseSystem: c.input.houseSystem, calculationMethod: c.calculationMethod, nodeConvention: c.nodeSphuta.convention, lat: c.input.lat, lng: c.input.lng };
      const evidence = [
        fact('provenance.birth', t('Resolved birth instant', 'నిర్ధారిత జన్మ సమయం'), c.utcIso, 'chart.utcIso; birthInputToUTCDate'),
        fact('provenance.zone', t('Timezone / resolved UTC offset', 'Timezone / నిర్ధారిత UTC offset'), `${data.timezone ?? t('Fixed offset only', 'స్థిర offset మాత్రమే')} / ${data.offsetHours >= 0 ? '+' : ''}${data.offsetHours}`, 'chart.input.{timezone,tzOffsetHours}'),
        fact('provenance.conventions', t('Recorded calculation conventions', 'నమోదైన గణన పద్ధతులు'), `${r.tradition} / ${data.ayanamsa} / ${data.houseSystem} / ${data.calculationMethod} / ${data.nodeConvention}`, 'chart.{input,calculationMethod,nodeSphuta}'),
        fact('provenance.observer', t('Observer latitude / longitude', 'పరిశీలన అక్షాంశం / రేఖాంశం'), `${data.lat.toFixed(4)} / ${data.lng.toFixed(4)}`, 'chart.input.{lat,lng}; natal observer also used for topocentric transits'),
        fact('provenance.reference', t('Analysis instant', 'విశ్లేషణ సమయం'), data.referenceUtcIso, 'request.asOf; UTC noon convention'),
      ];
      return { ...output(t('A reproducible calculation passport, not independent source certification.', 'గణన పద్ధతిని తిరిగి పరిశీలించగల పత్రం మాత్రమే; స్వతంత్ర మూల ధృవీకరణ కాదు.'), evidence, evidence.map((e) => finding(e.label, e.value, [e.id])), [t('IANA timezone results depend on the runtime timezone database. A fixed offset alone cannot infer historical DST.', 'IANA timezone ఫలితాలు runtime timezone databaseపై ఆధారపడతాయి. స్థిర offsetతో చారిత్రక DSTను ఊహించలేము.')]), data,
        checks: [
          { name: t('Passport UTC round-trips through the recorded civil input', 'గణన పత్రం UTC నమోదైన స్థానిక వివరాలతో సరిపోతోంది'), ok: birthInputToUTCDate(c.input).toISOString() === c.utcIso },
          { name: t('Passport analysis instant matches the chart reference', 'గణన పత్రం విశ్లేషణ సమయం చక్రంతో సరిపోతోంది'), ok: c.referenceUtcIso === reference.toISOString() },
          { name: t('Requested node and calculation settings were preserved', 'అభ్యర్థించిన node, గణన పద్ధతులు మార్చలేదు'), ok: c.calculationMethod === r.input.calculationMethod && c.nodeSphuta.convention === r.input.nodeConvention && c.input.ayanamsa === r.input.ayanamsa && c.input.houseSystem === r.input.houseSystem },
        ] };
    },
    strength: () => {
      if (r.tradition !== 'vedic') return vedicOnly();
      const rows = getChart().shadbala;
      const evidence = rows.map((row) => fact(`strength.${row.planet}`, planet(row.planet), `${t('Sthana / Dig / Kala / Cheshta / Naisargika / Drik', 'స్థాన / దిగ్ / కాల / చేష్టా / నైసర్గిక / దృక్')}: ${[row.sthanaBala, row.digBala, row.kalaBala, row.cheshtaBala, row.naisargikaBala, row.drikBala].map((v) => v.toFixed(2)).join(' / ')} ${t('virupas', 'విరూపాలు')} · ${row.totalRupas.toFixed(2)} / ${row.requiredRupas.toFixed(2)} ${t('rupas', 'రూపాలు')} · ${row.ratio.toFixed(3)}×`, `chart.shadbala.${row.planet}`));
      return { ...output(t('Seven classical grahas; six strengths remain separate, including signed Drik Bala.', 'సప్తగ్రహాల ఆరు బల భాగాలను విడిగా, దృగ్బల చిహ్నంతో చూపాం.'), evidence, evidence.map((e) => finding(e.label, e.value, [e.id])), [t('Traditional minimum ratios are not success probabilities or health assessments. Negative Drik Bala is retained, not clamped away.', 'సాంప్రదాయ కనిష్ఠ నిష్పత్తులు విజయావకాశ శాతాలు లేదా ఆరోగ్య అంచనాలు కావు. ఋణ దృగ్బలాన్ని తొలగించలేదు.')]), data: { kind: 'strength', unit: 'virupa', rows: rows.map((row) => ({ ...row })) },
        checks: [
          { name: t('Exactly seven unique classical strength rows', 'సప్తగ్రహాలకు ఏడు ప్రత్యేక బల వరుసలు'), ok: rows.length === 7 && new Set(rows.map((row) => row.planet)).size === 7 && CLASSICAL.every((id) => rows.some((row) => row.planet === id)) },
          { name: t('Six rounded components reconcile with total virupas', 'ఆరు గుండ్రం చేసిన భాగాల మొత్తం విరూపాలతో సరిపోతోంది'), ok: rows.every((row) => near(row.sthanaBala + row.digBala + row.kalaBala + row.cheshtaBala + row.naisargikaBala + row.drikBala, row.totalVirupas, 0.04)) },
          { name: t('Strength units and traditional minimum ratios reconcile', 'బల ప్రమాణాలు, సాంప్రదాయ కనిష్ఠ నిష్పత్తులు సరిపోతున్నాయి'), ok: rows.every((row) => row.requiredRupas > 0 && near(row.totalVirupas / 60, row.totalRupas, 0.006) && near(row.totalRupas / row.requiredRupas, row.ratio, 0.006)) },
        ] };
    },
    ashtakavarga: () => {
      if (r.tradition !== 'vedic') return vedicOnly();
      const c = getChart(); const grid = c.ashtakavarga;
      const columns: BinduColumn[] = grid.sarvashtakavarga.map((total, signIndex) => ({ signIndex, house: (signIndex - c.ascendant.signIndex + 12) % 12 + 1, total, byPlanet: Object.fromEntries(CLASSICAL.map((id) => [id, grid.bhinnashtakavarga[id]?.[signIndex]])) }));
      const evidence = columns.map((column) => fact(`ashtakavarga.sign.${column.signIndex}`, `${sign(column.signIndex)} · H${column.house}`, `${t('SAV', 'సర్వాష్టకవర్గం')}: ${column.total} · ${CLASSICAL.map((id) => `${planet(id)} ${column.byPlanet[id]}`).join(' / ')}`, `chart.ashtakavarga; signIndex=${column.signIndex}`));
      evidence.push(fact('ashtakavarga.total', t('Total SAV bindus', 'మొత్తం SAV బిందువులు'), `${grid.totalBindus}`, 'chart.ashtakavarga.totalBindus'));
      return { ...output(t('Raw BAV/SAV bindus, without invented life-success thresholds.', 'ఊహాజనిత విజయ పరిమితులు లేకుండా అసలు BAV/SAV బిందువులు.'), evidence, evidence.map((e) => finding(e.label, e.value, [e.id])), [t('H labels here are whole-sign offsets from Lagna, not unequal-house cusp assignments. Bindu counts are not financial return forecasts.', 'ఇక్కడ H సంఖ్యలు లగ్నం నుంచి whole-sign భావాలు మాత్రమే; అసమాన భావ cusp స్థానాలు కావు. బిందువులు ఆర్థిక లాభాల భవిష్యవాణి కావు.')]), data: { kind: 'ashtakavarga', columns, total: grid.totalBindus },
        checks: [
          { name: t('Seven BAV row totals match the classical table totals', 'ఏడు BAV వరుసల మొత్తాలు సాంప్రదాయ పట్టిక మొత్తాలతో సరిపోతున్నాయి'), ok: Object.keys(grid.bhinnashtakavarga).length === 7 && CLASSICAL.every((id) => { const row = grid.bhinnashtakavarga[id]; return row?.length === 12 && row.every((v) => Number.isInteger(v) && v >= 0 && v <= 8) && row.reduce((n, v) => n + v, 0) === BAV_TOTALS[id]; }) },
          { name: t('All twelve SAV columns equal their seven BAV contributions', '12 SAV నిలువు మొత్తాలు ఏడు BAV భాగాలతో సరిపోతున్నాయి'), ok: columns.length === 12 && columns.every((column) => column.total === CLASSICAL.reduce((n, id) => n + column.byPlanet[id], 0)) },
          { name: t('SAV sum and recorded total both equal 337', 'SAV మొత్తం, నమోదైన మొత్తం రెండూ 337'), ok: grid.totalBindus === 337 && columns.reduce((n, column) => n + column.total, 0) === 337 },
        ] };
    },
    transits: async () => {
      if (r.tradition !== 'vedic') return vedicOnly();
      const c = getChart();
      if (reference.getTime() < Date.parse(c.utcIso)) return unavailable(t('The analysis instant is before birth; natal-relative transit interpretation was not produced.', 'విశ్లేషణ సమయం జన్మానికి ముందు ఉంది; జన్మ చక్రంతో గోచార వ్యాఖ్యానం చేయలేదు.'), 'unavailable');
      await new Promise<void>((resolve) => setTimeout(resolve, 0)); signal?.throwIfAborted();
      const snapshot = transitSnapshot(c, r.asOf, monthSampleDates(r.asOf, 2)[1]);
      const evidence = [fact('transits.reference', t('Single observation instant', 'ఒక పరిశీలన సమయం'), snapshot.sampleISO, 'request.asOf; UTC noon'), ...snapshot.transits.map((p) => fact(`transits.${p.id}`, planet(p.id), `${sign(p.signIndex)} · ${p.siderealLon.toFixed(4)}° · H${p.houseFromMoon} ${t('from natal Moon', 'జన్మ చంద్రుని నుంచి')} · ${p.verdict === 'good' ? t('supportive house', 'అనుకూల స్థానం') : p.verdict === 'blocked' ? t('vedha-blocked', 'వేధతో అడ్డుపడింది') : t('cautionary house', 'జాగ్రత్త స్థానం')}${p.vedhaHouse !== null ? ` · ${t('vedha house', 'వేధ స్థానం')} ${p.vedhaHouse}` : ''}${p.blockedBy.length ? ` · ${t('blockers', 'వేధ గ్రహాలు')}: ${p.blockedBy.map(planet).join(', ')}` : ''}`, `consultationEvidence.transitSnapshot.${p.id}; same natal calculation conventions`))];
      return { ...output(t('Nine Moon-relative transit observations with explicit blockers, not continuous event windows.', 'వేధ గ్రహాలతో జన్మ చంద్రుని నుంచి తొమ్మిది గోచార పరిశీలనలు; నిరంతర సంఘటన కాలాలు కావు.'), evidence, evidence.map((e) => finding(e.label, e.value, [e.id])), [t('Uses the natal observer location, including for topocentric parallax. Relocation is not inferred. Sun/Saturn and Moon/Mercury exemptions apply. A favourable transit does not promise an event.', 'Topocentric గణనకూ జన్మ ప్రదేశమే వాడబడింది; ప్రస్తుత నివాసాన్ని ఊహించలేదు. సూర్య–శని, చంద్ర–బుధ మినహాయింపులు వర్తిస్తాయి. అనుకూల గోచారం సంఘటనకు హామీ కాదు.')]), data: { kind: 'transits', snapshot },
        checks: [
          { name: t('Nine unique transit observations and reconciled counts', 'తొమ్మిది ప్రత్యేక గోచార పరిశీలనలు, సరిపోయే మొత్తాలు'), ok: snapshot.transits.length === 9 && new Set(snapshot.transits.map((p) => p.id)).size === 9 && snapshot.good + snapshot.blocked + snapshot.caution === 9 },
          { name: t('All displayed blockers occupy the stated vedha house', 'అన్ని వేధ గ్రహాలు పేర్కొన్న వేధ స్థానంలో ఉన్నాయి'), ok: snapshot.transits.every((p) => (p.verdict === 'blocked') === (p.blockedBy.length > 0) && p.blockedBy.every((id) => id !== p.id && snapshot.transits.some((other) => other.id === id && other.houseFromMoon === p.vedhaHouse))) },
        ] };
    },
    sensitivity: async () => {
      if (r.tradition !== 'vedic') return vedicOnly();
      const c = getChart(); let samples: SensitivitySample[];
      try { samples = await sampleBirthTimeSensitivity(c, reference, signal); }
      catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return unavailable(t('The ±5-minute civil birth-date window exceeds 1800–2200. No out-of-range sensitivity results were calculated.', '±5 నిమిషాల స్థానిక జన్మ తేదీ పరిధి 1800–2200ను మించుతోంది. పరిధి వెలుపల సున్నితత్వ ఫలితాలను గణించలేదు.'), 'unavailable');
      }
      const evidence = samples.map((s) => fact(`sensitivity.${s.deltaMinutes}`, `${s.deltaMinutes > 0 ? '+' : ''}${s.deltaMinutes} min`, `${s.localDate} ${s.localTime} / UTC${s.offsetHours >= 0 ? '+' : ''}${s.offsetHours} · D1 ${sign(s.lagna)} / D9 ${sign(s.d9Lagna)} / D10 ${sign(s.d10Lagna)} · ${s.moonNakshatra}/${s.moonPada} · ${s.changed.join(', ') || t('no displayed changes', 'చూపిన అంశాల్లో మార్పులు లేవు')}`, `consultationEvidence.sampleBirthTimeSensitivity; UTC=${s.utcIso}`));
      const changed = samples.some((s) => s.changed.length > 0);
      return { ...output(changed ? t('At least one sampled time shift changes a displayed factor.', 'కనీసం ఒక సమయ నమూనాలో చూపిన అంశం మారుతోంది.') : t('The displayed factors agree across five sampled instants only.', 'ఐదు నమూనా క్షణాల్లో మాత్రమే చూపిన అంశాలు సరిపోతున్నాయి.'), evidence, evidence.map((e) => finding(e.label, e.value, [e.id])), [t('Not birth-time rectification. Unchanged samples do not prove that intermediate instants are unchanged or that the recorded time is correct.', 'ఇది జన్మసమయ శుద్ధి కాదు. నమూనాలు మారకపోవడం మధ్య క్షణాల్లో మార్పులేదని లేదా నమోదైన సమయం సరైందని రుజువు కాదు.')]), data: { kind: 'sensitivity', samples, changed },
        checks: [
          { name: t('Five sensitivity samples preserve exact UTC-minute shifts', 'ఐదు సమయ నమూనాలు ఖచ్చితమైన UTC నిమిషాల మార్పును కాపాడుతున్నాయి'), ok: samples.length === 5 && samples.every((s, i) => s.deltaMinutes === [-5, -1, 0, 1, 5][i] && Date.parse(s.utcIso) - Date.parse(c.utcIso) === s.deltaMinutes * 60_000) },
          { name: t('Zero-shift sample has no factor differences', 'సమయం మార్చని నమూనాలో అంశాల తేడాలు లేవు'), ok: samples.find((s) => s.deltaMinutes === 0)?.changed.length === 0 },
        ] };
    },
  };
}
