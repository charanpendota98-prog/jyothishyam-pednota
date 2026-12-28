import { advancedSkillImplementations, type AdvancedSkillData } from './advancedSkills.ts';
import {
  calculateChart, calculateSynastryComparison, calculateVimshottariDasha,
  ZODIAC_SIGNS, type CompleteChartResult,
} from '../engine/ephemeris.ts';
import { auditJathakaQuality, checkChartIntegrity } from '../engine/jathakaQuality.ts';
import { retrieveAgentSources } from './sourceRetrieval.ts';
import { AGENT_CATALOG, SKILLS, WORKFLOWS, type SkillId } from './catalog.ts';
import { executeSkills, type ExecutableSkill, type SkillStep } from './runtime.ts';
import { careSkillImplementations, type CareSkillData } from './careSkills.ts';
import { parseAgentRequest, type AgentRequest } from './validation.ts';

export interface Evidence {
  id: string;
  label: string;
  value: string;
  source: string;
  kind: 'calculation' | 'corpus';
}
export interface Finding { title: string; detail: string; evidenceIds: string[] }
export interface ReviewCheck { name: string; ok: boolean }
export interface SkillOutput {
  coverage: 'available' | 'not_applicable' | 'unavailable';
  summary: string;
  findings: Finding[];
  evidence: Evidence[];
  warnings: string[];
  checks?: ReviewCheck[];
  data?: AdvancedSkillData | CareSkillData;
}
export interface AgentRun {
  version: string;
  mode: string;
  workflow: AgentRequest['workflow'];
  status: 'completed' | 'partial' | 'failed';
  generatedAt: string;
  durationMs: number;
  coverage: { available: number; unavailable: number; notApplicable: number };
  context: { name: string; partnerName?: string; asOf: string; tradition: string; lang: string; topic: string; utcIso?: string; ayanamsa: string; houseSystem: string; resolvedOffsetHours?: number; timezone?: string; calculationMethod: string; nodeConvention: string };
  steps: SkillStep<SkillOutput>[];
  summary: Finding[];
  warnings: string[];
  checks: ReviewCheck[];
}
interface Context { request: AgentRequest; chart?: CompleteChartResult; signal?: AbortSignal }
const out = (summary: string, findings: Finding[] = [], evidence: Evidence[] = [], warnings: string[] = []): SkillOutput => ({ summary, findings, evidence, warnings, coverage: 'available' });
const outputOf = (steps: ReadonlyMap<string, SkillStep>, id: string) => steps.get(id)?.output as SkillOutput | undefined;
const fact = (id: string, label: string, value: string, source: string): Evidence => ({ id, label, value, source, kind: 'calculation' });
const finding = (title: string, detail: string, evidenceIds: string[]): Finding => ({ title, detail, evidenceIds });

function implementations(context: Context): Record<SkillId, ExecutableSkill<Context>['execute']> {
  const r = context.request;
  const t = (en: string, te: string) => r.lang === 'te' ? te : en;
  const chart = () => { if (!context.chart) throw new Error('Chart unavailable'); return context.chart; };
  const vedicOnly = () => ({ ...out(t('Not applicable in this tradition.', 'ఈ సంప్రదాయానికి వర్తించదు.'), [], [], [t('Vedic-only skill omitted for a tropical chart. Choose Vedic to use this skill.', 'ట్రాపికల్ చక్రంలో వైదిక skill అమలు చేయలేదు. వైదిక సంప్రదాయాన్ని ఎంచుకోండి.')]), coverage: 'not_applicable' as const });
  const care = careSkillImplementations(r, chart);
  return {
    ...advancedSkillImplementations(r, chart, context.signal),
    // App skills take the dependency snapshot instead of the chart context.
    panchanga_muhurta: (_c, steps) => care.panchanga_muhurta(steps),
    remedies: (_c, steps) => care.remedies(steps),
    prashna_naming_vastu: (_c, steps) => care.prashna_naming_vastu(steps),
    plain_explanation: (_c, steps) => care.plain_explanation(steps),
    safety_review: (_c, steps) => care.safety_review(steps),
    share_summary: (_c, steps) => care.share_summary(steps),
    chart: () => {
      const c = calculateChart(r.input, r.tradition, new Date(`${r.asOf}T12:00:00Z`));
      context.chart = c;
      const moon = c.planets.find((p) => p.id === 'Moon')!;
      const evidence = [
        fact('chart.utc', 'UTC', c.utcIso, 'ephemeris.birthInputToUTCDate'),
        fact('chart.ascendant', t('Ascendant', 'లగ్నం'), `${c.ascendant.signName} ${c.ascendant.formattedDMS}`, 'chart.ascendant'),
        fact('chart.moon', t('Moon', 'చంద్రుడు'), `${moon.signName} · ${moon.formattedDMS}`, 'chart.planets.Moon.activeLon'),
        fact('chart.moon.nakshatra', t('Moon nakshatra · sidereal', 'చంద్ర నక్షత్రం · నిరయన'), `${moon.nakshatra} / ${moon.pada}`, 'chart.planets.Moon.siderealLon'),
        ...c.planets.map((p) => fact(`chart.planet.${p.id}`, p.id, `${p.activeLon.toFixed(4)}° · H${p.house} · ${p.dignity}`, `chart.planets.${p.id}`)),
      ];
      return out(t('Birth chart calculated once and shared with dependent skills.', 'జన్మ కుండలి ఒకసారి గణించి మిగిలిన skills‌కు అందించబడింది.'), [finding(t('Chart foundation', 'జన్మ కుండలి'), `${c.ascendant.signName} · ${t('Moon', 'చంద్రుడు')}: ${moon.signName}`, ['chart.ascendant', 'chart.moon', 'chart.moon.nakshatra', 'chart.utc'])], evidence, [
        t('Coordinates retain the engine’s four-decimal-degree serialization; extra displayed digits do not imply extra accuracy. Recorded clock precision is not proof of birth-time accuracy.', 'స్ఫుటాలు ఇంజిన్ ఇచ్చే నాలుగు దశాంశ డిగ్రీలకే పరిమితం. అదనపు అంకెలు అధిక ఖచ్చితత్వం కావు; నమోదు చేసిన సమయ వివరాలు నిజమైన జనన సమయ ఖచ్చితత్వానికి రుజువు కాదు.'),
        ...(!c.input.timezone ? [t('Birth UTC uses the supplied fixed offset. Historical/DST timezone rules were not inferred; verify the recorded offset.', 'జన్మ UTC ఇచ్చిన స్థిర offset ఆధారంగా గణించబడింది. చారిత్రక/DST timezone నియమాలు ఊహించలేదు; నమోదైన offset సరిచూడండి.')] : []),
      ]);
    },
    houses: () => {
      const c = chart();
      const houses = r.workflow === 'career' ? [2, 6, 9, 10, 11] : r.workflow === 'relationship' ? [2, 5, 7, 11] : ['complete', 'strength'].includes(r.workflow) ? Array.from({ length: 12 }, (_, i) => i + 1) : [1, 4, 7, 9, 10];
      const evidence = houses.map((h) => {
        const house = c.houses[h - 1];
        const lord = c.planets.find((p) => p.id === house.lord);
        const bala = r.tradition === 'vedic' ? c.shadbala.find((b) => b.planet === house.lord) : undefined;
        return fact(`houses.${h}`, `${t('House', 'భావం')} ${h}`, `${house.signName} · ${house.lord}: H${lord?.house ?? '—'} · ${lord?.dignity ?? '—'}${bala ? ` · Shadbala ${bala.ratio.toFixed(2)}×` : ''}`, `chart.houses[${h - 1}]; chart.planets; chart.shadbala`);
      });
      return out(t('House-lord placements, not guaranteed life outcomes.', 'భావాధిపతి స్థానాలు మాత్రమే; జీవిత ఫలితాలకు హామీ కాదు.'), evidence.map((e) => finding(e.label, e.value, [e.id])), evidence,
        r.tradition !== 'vedic' ? [t('Shadbala is a traditional Vedic metric; do not interpret it as a validated tropical prediction.', 'షడ్బలం వైదిక ప్రమాణం; ట్రాపికల్ ఫలితాలకు ధృవీకరణ కాదు.')] : []);
    },
    dasha: () => {
      if (r.tradition !== 'vedic') return vedicOnly();
      const c = chart();
      // Use the engine's precise reference-time flags, never comparisons against date-only display boundaries.
      const reference = new Date(`${r.asOf}T12:00:00Z`);
      const beforeBirth = reference.getTime() < Date.parse(c.utcIso);
      const periods = calculateVimshottariDasha(c.planets.find((p) => p.id === 'Moon')!.siderealLon, new Date(c.utcIso), reference, c.input.tzOffsetHours);
      const maha = beforeBirth ? undefined : periods.find((d) => d.isCurrent);
      if (!maha) return { ...out(t('No period covers this date.', 'ఈ తేదీకి దశా పరిధి అందుబాటులో లేదు.'), [], [], [t('Analysis date is before birth or outside the engine’s finite dasha cycle. No first-period fallback was substituted.', 'విశ్లేషణ తేదీ జననానికి ముందు లేదా గణించిన దశా చక్రం వెలుపల ఉంది. మొదటి దశను ప్రత్యామ్నాయంగా చూపలేదు.')]), coverage: 'unavailable' };
      const antar = maha.antardashas.find((a) => a.isCurrent);
      const prat = antar?.pratyantardashas.find((p) => p.isCurrent);
      const evidence = [fact('dasha.reference', t('Analysis instant', 'విశ్లేషణ సమయం'), reference.toISOString(), 'request.asOf; UTC noon convention'),
        fact('dasha.maha', t('Mahadasha', 'మహాదశ'), `${maha.lord} · ${maha.startDate} → ${maha.endDate}`, 'calculateVimshottariDasha(referenceDateUTC)'),
        ...(antar ? [fact('dasha.antar', t('Antardasha', 'అంతర్దశ'), `${antar.lord} · ${antar.startDate} → ${antar.endDate}`, 'calculateVimshottariDasha.antardashas')] : []),
        ...(prat ? [fact('dasha.prat', t('Pratyantardasha', 'ప్రత్యంతర్దశ'), `${prat.lord} · ${prat.startDate} → ${prat.endDate}`, 'calculateVimshottariDasha.pratyantardashas')] : []),
      ];
      return out(t('Vimshottari uses a 365.25-day year and UTC noon on the selected date.', 'వింశోత్తరి గణనలో 365.25 రోజుల సంవత్సరం; ఎంచుకున్న తేదీ మధ్యాహ్నం 12 UTC ఉపయోగించబడింది.'), [finding(t('Selected-date periods', 'ఎంచుకున్న తేదీ దశలు'), `${maha.lord} / ${antar?.lord ?? '—'} / ${prat?.lord ?? '—'}`, evidence.map((e) => e.id))], evidence);
    },
    varga: () => {
      if (r.tradition !== 'vedic') return vedicOnly();
      const evidence = chart().planets.filter((p) => !['Uranus', 'Neptune', 'Pluto', 'Chiron'].includes(p.id)).map((p) => fact(`varga.${p.id}`, p.id, `D1 ${ZODIAC_SIGNS[p.d1Sign].name} · D9 ${ZODIAC_SIGNS[p.d9Sign].name} · D10 ${ZODIAC_SIGNS[p.d10Sign].name}${p.d1Sign === p.d9Sign ? ' · Vargottama' : ''}`, `chart.planets.${p.id}.{d1Sign,d9Sign,d10Sign}`));
      const same = chart().planets.filter((p) => evidence.some((e) => e.id === `varga.${p.id}`) && p.d1Sign === p.d9Sign);
      return out(t('Divisional placements are highly sensitive to birth time.', 'వర్గ స్థానాలు జనన సమయానికి సున్నితంగా మారుతాయి.'), [finding(t('D1 / D9 agreement', 'D1 / D9 సారూప్యత'), same.length ? same.map((p) => p.id).join(', ') : t('No Vargottama planet in the evaluated set.', 'పరిశీలించిన గ్రహాల్లో వర్గోత్తమ గ్రహం లేదు.'), evidence.map((e) => e.id))], evidence);
    },
    yoga: () => {
      if (r.tradition !== 'vedic') return vedicOnly();
      const yogas = chart().vedicYogas;
      const evidence = yogas.map((y, i) => fact(`yoga.${i}`, y.name, `${y.planets.join(', ')} · ${y.strength} · ${y.summary}`, `chart.vedicYogas[${i}]`));
      return out(t(`${yogas.length} engine-detected yoga conditions.`, `గణన ఇంజిన్ గుర్తించిన యోగాలు: ${yogas.length}.`), yogas.map((y, i) => finding(y.name, y.summary, [`yoga.${i}`])), evidence, [t('A detected traditional configuration is not a proven future event.', 'గుర్తించిన సాంప్రదాయ యోగం భవిష్యత్తు సంఘటనకు రుజువు కాదు.')]);
    },
    sources: () => {
      const candidates = retrieveAgentSources(r);
      const evidence: Evidence[] = candidates.map((p) => ({ id: `sources.${p.id}`, label: p.reference, value: p.translation, source: `classicalCorpus:${p.id}`, kind: 'corpus' }));
      return { ...out(t('Topic-ranked entries from the bundled corpus, not external research.', 'అంతర్గత గ్రంథ సూచికలో అంశం ఆధారంగా ఎంచుకున్న వివరణలు; బాహ్య పరిశోధన కాదు.'), candidates.map((p) => finding(p.source, p.reference, [`sources.${p.id}`])), evidence,
        [t('Corpus quotations and verse numbering are bundled editorial material, not independently verified editions or evidence that predictions are scientifically established.', 'గ్రంథ ఉల్లేఖనలు, శ్లోక సంఖ్యలు అంతర్గత సంపాదకీయ సమాచారం మాత్రమే; స్వతంత్ర మూల సంచికలతో ధృవీకరించలేదు. ఫలితాలకు శాస్త్రీయ రుజువు కాదు.'), ...(!evidence.length ? [t('No topic match in the selected tradition’s corpus.', 'ఎంచుకున్న సంప్రదాయ గ్రంథ సూచికలో అంశం దొరకలేదు.')] : [])]), coverage: evidence.length ? 'available' : 'unavailable' };
    },
    synastry: () => {
      if (!r.partner || r.tradition !== 'vedic') throw new Error('Explicit Vedic partner required');
      const settings = { ayanamsa: r.input.ayanamsa, houseSystem: r.input.houseSystem, calculationMethod: r.input.calculationMethod, nodeConvention: r.input.nodeConvention };
      const normalizedPartner = { ...r.partner, ...settings };
      const comparison = calculateSynastryComparison(r.input, normalizedPartner, r.tradition);
      const settingsChanged = Object.entries(settings).some(([key, value]) => r.partner![key as keyof typeof settings] !== value);
      const k = comparison.ashtaKoota;
      const evidence = [fact('synastry.score', t('Ashta Koota', 'అష్టకూట గుణాలు'), `${k.totalScored} / ${k.maxTotal}`, 'calculateSynastryComparison.ashtaKoota'),
        ...k.items.map((item, i) => fact(`synastry.koota.${i}`, item.koota, `${item.scoredPoints}/${item.maxPoints} · ${item.personAValue} / ${item.personBValue}`, `ashtaKoota.items[${i}]`))];
      evidence.push(fact('synastry.settings', t('Shared comparison settings', 'ఉమ్మడి పోలిక విధానం'), JSON.stringify(settings), 'request.input; applied to both charts'));
      const output = out(t('Traditional comparison of the two selected profiles.', 'ఎంచుకున్న రెండు జాతకాల సాంప్రదాయ పొందిక.'), [finding(`${r.input.name} × ${r.partner.name}`, `${k.totalScored} / 36`, evidence.map((e) => e.id))], evidence, [t('A matching score cannot determine consent, relationship safety, health or marriage success.', 'గుణాల స్కోరు సమ్మతి, బంధం భద్రత, ఆరోగ్యం లేదా వివాహ విజయాన్ని నిర్ణయించదు.'), ...(settingsChanged ? [t('Partner calculation settings were aligned to the primary profile for a like-for-like comparison; birth details and timezone were preserved.', 'సమాన పద్ధతిలో పోలిక కోసం భాగస్వామి గణన settings ప్రధాన జాతకంతో సమన్వయించబడ్డాయి; జన్మ వివరాలు, timezone మార్చలేదు.')] : [])]);
      output.checks = [{ name: t('Ashta Koota score reconciles with eight factors', 'అష్టకూట మొత్తం ఎనిమిది కూటాలతో సరిపోతోంది'), ok: k.items.length === 8 && k.items.every((item) => item.scoredPoints >= 0 && item.scoredPoints <= item.maxPoints) && k.items.reduce((n, item) => n + item.maxPoints, 0) === 36 && Math.abs(k.items.reduce((n, item) => n + item.scoredPoints, 0) - k.totalScored) < 1e-6 }];
      return output;
    },
    jathaka: () => {
      const c = chart();
      if (r.tradition !== 'vedic' || c.input.houseSystem !== 'whole_sign') return { ...out(t('Core prose audit is only supported for Vedic whole-sign reports.', 'మూల పాఠ్య తనిఖీ వైదిక whole-sign నివేదికలకు మాత్రమే అందుబాటులో ఉంది.'), [], [], [t('No prose audit was claimed for this tradition/house system.', 'ఈ సంప్రదాయం/భావ పద్ధతికి పాఠ్య తనిఖీ పూర్తయినట్లు చూపలేదు.')]), coverage: 'not_applicable' };
      const quality = auditJathakaQuality(c);
      const a = quality.textAudit!;
      const evidence = [fact('jathaka.claims', t('Recognized core-report placement claims', 'మూల నివేదికలో గుర్తించిన స్థాన వాక్యాలు'), `${a.checked} checked · ${a.failed} mismatches · ${a.skipped} ambiguous/skipped`, 'generateTeluguSampoornaJathakam → auditJathakaClaims')];
      const output = out(t('Audits recognized placement statements in the core report, not every prediction or appendix.', 'మూల నివేదికలో గుర్తించిన స్థాన వాక్యాల తనిఖీ మాత్రమే; అన్ని ఫలితాలు లేదా అనుబంధాలకు కాదు.'), [finding(t('Core report consistency', 'మూల జాతక నివేదిక సరిపోలిక'), evidence[0].value, ['jathaka.claims'])], evidence,
        [t('Unrecognized/ambiguous statements are not marked verified. Prediction claims and source editions are outside this audit.', 'గుర్తించని/అస్పష్టమైన వాక్యాలు ధృవీకరించినట్లు చూపలేదు. భవిష్యవాణులు, గ్రంథ మూల సంచికలు ఈ తనిఖీ పరిధిలో లేవు.')]);
      output.checks = [{ name: t('Recognized core-report placements agree with chart', 'గుర్తించిన మూల నివేదిక స్థాన వాక్యాలు చక్రంతో సరిపోతున్నాయి'), ok: a.checked > 0 && a.failed === 0 }];
      // Include bounded mismatch evidence, never silently suppress it.
      a.checks.filter((check) => !check.ok).slice(0, 12).forEach((check, i) => output.evidence.push(fact(`jathaka.mismatch.${i}`, check.path, `${check.claimTe} · expected: ${check.expectedTe} · actual: ${check.actualTe}`, 'auditJathakaClaims')));
      return output;
    },
    synthesis: (_c, steps) => {
      const findings = [...steps.values()].flatMap((s) => outputOf(steps, s.id)?.findings ?? []);
      const incomplete = [...steps.values()].filter((s) => s.status !== 'completed' || outputOf(steps, s.id)?.coverage !== 'available');
      return out(t('Evidence-only synthesis; no model-generated claims.', 'ఆధారాల సమన్వయం మాత్రమే; మోడల్ సృష్టించిన వాదనలు లేవు.'), findings, [], incomplete.map((s) => `${s.id}: ${outputOf(steps, s.id)?.coverage ?? s.status}`));
    },
    review: (_c, steps) => {
      const outputs = [...steps.values()].flatMap((s) => s.output ? [s.output as SkillOutput] : []);
      const evidence = outputs.flatMap((o) => o.evidence);
      const ids = new Set(evidence.map((e) => e.id));
      const c = context.chart;
      const checks: ReviewCheck[] = [
        { name: t('All evidence IDs are unique', 'ఆధార IDలు ప్రత్యేకంగా ఉన్నాయి'), ok: ids.size === evidence.length },
        { name: t('Every finding resolves to evidence', 'ప్రతి నిర్ధారణకు ఆధారం ఉంది'), ok: outputs.every((o) => o.findings.every((f) => f.evidenceIds.length > 0 && f.evidenceIds.every((id) => ids.has(id)))) },
        { name: t('All planned skills completed', 'ప్రణాళికలోని అన్ని skills పూర్తయ్యాయి'), ok: [...steps.values()].every((s) => s.status === 'completed') },
        { name: t('All requested skills supplied applicable data', 'అభ్యర్థించిన అన్ని skills‌కు వర్తించే సమాచారం అందుబాటులో ఉంది'), ok: [...steps.values()].every((s) => s.status === 'completed' && (s.output as SkillOutput | undefined)?.coverage === 'available') },
        ...(c ? checkChartIntegrity(c, r.tradition).map((check) => ({ name: r.lang === 'te' ? check.nameTe : check.name, ok: check.ok })) : [{ name: t('Chart available for audit', 'తనిఖీకి కుండలి అందుబాటులో ఉంది'), ok: false }]),
        ...outputs.flatMap((o) => o.checks ?? []),
      ];
      return { ...out(t('Integrity checks are not a certification of predictive accuracy.', 'సమగ్రత తనిఖీలు ఫలితాల ఖచ్చితత్వానికి ధృవీకరణ కాదు.')), checks };
    },
  };
}

export async function runAgentWorkflow(raw: unknown, signal?: AbortSignal): Promise<AgentRun> {
  const start = performance.now();
  const request = parseAgentRequest(raw);
  const context: Context = { request, signal };
  const selected = WORKFLOWS.find((w) => w.id === request.workflow)!;
  const ids: SkillId[] = ['chart', ...selected.skills, 'synthesis', 'review'];
  const handlers = implementations(context);
  const inPlan = new Set(ids);
  // Depends-on-everything skills are resolved per workflow: the catalog cannot
  // express “all siblings” without creating a cycle with synthesis.
  const dependencyOverride: Partial<Record<SkillId, SkillId[]>> = {
    synthesis: ['chart', ...selected.skills],
    review: ids.filter((s) => s !== 'review'),
    plain_explanation: ['chart', ...selected.skills.filter((s) => !['plain_explanation', 'safety_review', 'share_summary'].includes(s))],
    safety_review: ['chart', ...selected.skills.filter((s) => !['safety_review', 'share_summary'].includes(s))],
    share_summary: ['chart', ...selected.skills.filter((s) => s !== 'share_summary')],
  };
  const acceptsPartial = new Set<SkillId>(['synthesis', 'review', 'safety_review', 'share_summary']);
  const plan: ExecutableSkill<Context>[] = ids.map((id) => {
    const meta = SKILLS.find((s) => s.id === id)!;
    const dependencies = dependencyOverride[id] ?? meta.dependencies;
    return {
      id, agent: meta.agent,
      dependencies: [...new Set(dependencies)].filter((d) => d !== id && inPlan.has(d)),
      acceptsPartial: acceptsPartial.has(id),
      execute: (c, steps) => handlers[id](c, steps),
    };
  });
  const steps = await executeSkills(plan, context, signal) as SkillStep<SkillOutput>[];
  const checks = steps.find((s) => s.id === 'review')?.output?.checks ?? [];
  const warnings = [...new Set(steps.flatMap((s) => s.output?.warnings ?? []))];
  warnings.unshift(request.lang === 'te' ? 'జ్యోతిష్యం సాంప్రదాయ పరిశీలన మాత్రమే. వైద్య, న్యాయ, ఆర్థిక నిర్ణయాలకు వృత్తిపరమైన సలహా తీసుకోండి.' : 'Astrology is a traditional interpretive practice. Use qualified advice for medical, legal or financial decisions.');
  return {
    version: AGENT_CATALOG.version, mode: AGENT_CATALOG.mode, workflow: request.workflow,
    status: steps[0].status !== 'completed' ? 'failed' : steps.some((s) => s.status !== 'completed') || !checks.length || checks.some((c) => !c.ok) ? 'partial' : 'completed',
    generatedAt: new Date().toISOString(), durationMs: Math.round(performance.now() - start),
    coverage: { available: steps.filter((s) => s.output?.coverage === 'available').length, unavailable: steps.filter((s) => s.output?.coverage === 'unavailable').length, notApplicable: steps.filter((s) => s.output?.coverage === 'not_applicable').length },
    context: { name: request.input.name, partnerName: request.partner?.name, asOf: request.asOf, tradition: request.tradition, lang: request.lang, topic: request.topic, utcIso: context.chart?.utcIso, ayanamsa: request.input.ayanamsa, houseSystem: request.input.houseSystem, resolvedOffsetHours: context.chart?.input.tzOffsetHours, timezone: context.chart?.input.timezone, calculationMethod: request.input.calculationMethod!, nodeConvention: request.input.nodeConvention! },
    steps, summary: steps.find((s) => s.id === 'synthesis')?.output?.findings ?? [], warnings, checks,
  };
}
