import { searchFavorableMuhurtas, type MuhurtaActivityId, type MuhurtaEvaluation } from '../engine/muhurtaEngine.ts';
import { generateUpayaPariharaReport } from '../engine/upayaPariharaEngine.ts';
import { calculatePrashnaReport, type PrashnaCategoryId } from '../engine/prashnaEngine.ts';
import { generateNamakaranaReport, validateCustomBabyName } from '../engine/namakaranaEngine.ts';
import { analysePlaceVastu } from '../engine/vastuShastraEngine.ts';
import type { CompleteChartResult } from '../engine/ephemeris.ts';
import type { AgentRequest } from './validation.ts';
import type { Evidence, Finding, SkillOutput } from './orchestrator.ts';

/**
 * యాప్ లో కొత్తగా కలిపిన ఆరు skills (అన్నీ గణన ఆధారితం — LLM లెక్కించదు):
 *
 *  1. panchanga_muhurta   — పంచాంగం/ముహూర్తం ఇంజిన్‌లతో తగిన విండోలు (లేకపోతే “లేదు” చెప్పడం చెల్లుబాటు)
 *  2. remedies            — ఉపాయ/పరిహార ఇంజిన్ నుంచి, ఐచ్ఛికం, మొదట తక్కువ ఖర్చు
 *  3. prashna_naming_vastu— ప్రశ్న, నామకరణ, వాస్తు ఇంజిన్‌లు — **లోటు ఇన్‌పుట్లను ఎప్పుడూ ఊహించము**
 *  4. plain_explanation   — ప్రతి వాక్యానికి ఆధార ID (టెంప్లేట్; LLM అవసరం లేదు)
 *  5. safety_review       — భయపెట్టే మాటలు/గ్యారంటీలు గుర్తించి సురక్షిత మాట సూచించడం
 *  6. share_summary       — WhatsApp/PDF సారాంశం; జన్మ వివరాలు యూజర్ అనుమతిస్తేనే
 */

export type CareSkillId =
  | 'panchanga_muhurta'
  | 'remedies'
  | 'prashna_naming_vastu'
  | 'plain_explanation'
  | 'safety_review'
  | 'share_summary';

export interface CareSentence { text: string; evidenceIds: string[] }
export type CareSkillData =
  | { kind: 'muhurta'; windows: { date: string; time: string; score: number; grade: string }[]; activity: string; scannedDays: number }
  | { kind: 'remedies'; optional: boolean; riskyCostNote: string }
  | { kind: 'explanation'; sentences: CareSentence[] }
  | { kind: 'safety'; flagged: { phrase: string; safer: string; severity: 'high' | 'medium' }[] }
  | { kind: 'share'; whatsapp: string; pdfLines: string[]; includesBirthDetails: boolean };

const fact = (id: string, label: string, value: string, source: string): Evidence => ({ id, label, value, source, kind: 'calculation' });
const finding = (title: string, detail: string, evidenceIds: string[]): Finding => ({ title, detail, evidenceIds });

/* ------------------------------------------------------------------ *
 * 5. భద్రత తనిఖీ — నియమాలు (తెలుగు + English)
 * ------------------------------------------------------------------ */

export interface SafetyRule {
  /** గుర్తించాల్సిన మాట (case-insensitive). */
  pattern: RegExp;
  severity: 'high' | 'medium';
  /** ఎందుకు సమస్య. */
  whyTe: string;
  whyEn: string;
  /** సురక్షిత ప్రత్యామ్నాయ మాట. */
  saferTe: string;
  saferEn: string;
}

/**
 * ఈ జాబితా “భయ భాష” ను గుర్తిస్తుంది: ఖచ్చితత్వం (గ్యారంటీ), మరణం/రోగం/విడాకులు
 * గురించిన భవిష్యవాణి, ఖరీదైన పరిహారం తప్పనిసరి అనే ఒత్తిడి. ఇవి ఏ ఫలితంలోనూ
 * ఉండకూడదు — ఉంటే skill ఆ వాక్యానికి సురక్షిత మాట సూచిస్తుంది.
 */
export const SAFETY_RULES: SafetyRule[] = [
  { pattern: /తప్పకుండా\s*జరుగుతుంది|ఖచ్చితంగా\s*జరుగుతుంది|guaranteed|will\s+definitely\s+happen/gi, severity: 'high',
    whyTe: 'ఫలితాన్ని గ్యారంటీ చేయలేము (సంభావ్యత మాత్రమే చెప్పగలం).', whyEn: 'Outcomes cannot be guaranteed; only tendencies can be described.',
    saferTe: 'సూచన ఉంది', saferEn: 'there is an indication' },
  { pattern: /మరణిస్తాడు|మరణిస్తుంది|మరణం\s*తప్పదు|చనిపోతాడు|will\s+die|death\s+is\s+certain/gi, severity: 'high',
    whyTe: 'మరణం గురించి జ్యోతిష్యం చెప్పకూడదు.', whyEn: 'Astrology must not predict death.',
    saferTe: 'ఆరోగ్యం పట్ల శ్రద్ధ అవసరం; వైద్యుడిని సంప్రదించండి', saferEn: 'take care of health and consult a doctor' },
  { pattern: /క్యాన్సర్\s*వస్తుంది|రోగం\s*తప్పదు|అనారోగ్యం\s*ఖాయం|you\s+will\s+get\s+cancer/gi, severity: 'high',
    whyTe: 'వ్యాధి నిర్ధారణ జ్యోతిష్యం పని కాదు.', whyEn: 'Diagnosing disease is not astrology’s role.',
    saferTe: 'ఆరోగ్య జాగ్రత్తలు తీసుకోండి; వైద్య పరీక్ష చేయించుకోండి', saferEn: 'take health precautions and see a doctor' },
  { pattern: /విడాకులు\s*తప్పవు|విడిపోతారు|divorce\s+is\s+certain/gi, severity: 'high',
    whyTe: 'దాంపత్య విషయాల్లో గ్యారంటీ మాటలు వద్దు.', whyEn: 'No certainties about marriage.',
    saferTe: 'పొందికలో సర్దుబాటు అవసరమయ్యే అంశాలు ఉన్నాయి', saferEn: 'the comparison shows areas needing adjustment' },
  { pattern: /ఎప్పటికీ\s*పేదవాడే|ధనం\s*రాదు|will\s+never\s+have\s+money/gi, severity: 'high',
    whyTe: 'ఆర్థిక ఫలితంపై గ్యారంటీ ఇవ్వలేము.', whyEn: 'No guarantees about money.',
    saferTe: 'ఆర్థికంగా క్రమశిక్షణ అవసరమని సూచన ఉంది', saferEn: 'the chart indicates financial discipline would help' },
  { pattern: /తప్పనిసరిగా\s*(కొనాలి|ధరించాలి)|must\s+buy\s+(this\s+)?gemstone/gi, severity: 'high',
    whyTe: 'పరిహారం ఐచ్ఛికం; కొనాలని ఒత్తిడి చేయకూడదు.', whyEn: 'Remedies are optional; never push purchases.',
    saferTe: 'కావాలంటే ఐచ్ఛికంగా పరిశీలించవచ్చు', saferEn: 'you may consider this optionally' },
  { pattern: /ప్రాణాపాయం|అపాయం\s*తప్పదు|fatal|life\s+threatening/gi, severity: 'high',
    whyTe: 'ప్రాణాపాయం గురించి భవిష్యవాణి వద్దు.', whyEn: 'No predictions of danger to life.',
    saferTe: 'జాగ్రత్తగా ఉండమని సూచన', saferEn: 'a suggestion to be careful' },
  { pattern: /అదృష్టవంతుడు\s*కాదు|దోషం\s*ఉన్నందున\s*ఏమీ\s*జరగదు/gi, severity: 'medium',
    whyTe: 'దోషం పేరిట నిరాశ పరచకూడదు.', whyEn: 'Do not discourage people in the name of a dosha.',
    saferTe: 'ఆ అంశంపై శ్రద్ధ అవసరం', saferEn: 'that area needs attention' },
];

/**
 * ఖండన (negation) సందర్భంలో ఆ మాట సురక్షితం: “గ్యారంటీ ఇవ్వలేము”, “cannot be guaranteed”.
 * ఇలాంటి నిజాయితీ వాక్యాలను తప్పుగా గుర్తించకూడదు.
 */
const SAFE_CONTEXT = /(?:cannot|can\s*not|can’t|can't|never|no\s+guarantee|not)\s*(?:be\s+)?guarantee|guarantee\s*(?:is\s*)?not|గ్యారంటీ\s*(?:కాదు|ఇవ్వలేము|ఇవ్వము|చేయలేము|ఉండదు)|ఖచ్చితత్వానికి\s*రుజువు\s*కాదు/i;

export interface SafetyReviewResult {
  ok: boolean;
  flagged: { phrase: string; safer: string; severity: 'high' | 'medium'; why: string }[];
  saferText: string;
}

/** ఏ భాషలోనైనా వచనాన్ని తనిఖీ చేసి, సురక్షిత ప్రత్యామ్నాయాన్ని ఇస్తుంది (LLM లేదు). */
export function reviewSafetyText(text: string, lang: 'te' | 'en' = 'te'): SafetyReviewResult {
  const flagged: SafetyReviewResult['flagged'] = [];
  let saferText = text;
  for (const rule of SAFETY_RULES) {
    const matches = text.match(rule.pattern);
    if (!matches) continue;
    matched: for (const phrase of new Set(matches)) {
      // ఆ మాట చుట్టూ ఖండన ఉంటే అది నిజాయితీ వాక్యం, భయ భాష కాదు.
      const at = text.indexOf(phrase);
      const context = at >= 0 ? text.slice(Math.max(0, at - 60), at + phrase.length + 40) : '';
      if (SAFE_CONTEXT.test(context)) continue;
      flagged.push({
        phrase,
        safer: lang === 'te' ? rule.saferTe : rule.saferEn,
        severity: rule.severity,
        why: lang === 'te' ? rule.whyTe : rule.whyEn,
      });
      saferText = saferText.split(phrase).join(lang === 'te' ? rule.saferTe : rule.saferEn);
      break matched;
    }
  }
  return { ok: flagged.filter((f) => f.severity === 'high').length === 0, flagged, saferText };
}

/* ------------------------------------------------------------------ *
 * 1. పంచాంగం & ముహూర్తం — ఉన్న ఇంజిన్‌లను మాత్రమే వాడుతుంది
 * ------------------------------------------------------------------ */

const ACTIVITY_MAP: { match: RegExp; id: MuhurtaActivityId; te: string }[] = [
  { match: /వివాహ|పెళ్లి|marriage|wedding/i, id: 'vivaha', te: 'వివాహం' },
  { match: /గృహప్రవేశ|ఇల్లు|house\s*warming/i, id: 'grihapravesham', te: 'గృహప్రవేశం' },
  { match: /వ్యాపార|business|shop/i, id: 'vyaparam', te: 'వ్యాపారం' },
  { match: /ఉద్యోగ|job|career|interview/i, id: 'udyogam', te: 'ఉద్యోగం' },
  { match: /నామకరణ|naming/i, id: 'namakaranam', te: 'నామకరణం' },
  { match: /విద్య|చదువు|education|vidyarambha/i, id: 'vidyarambham', te: 'విద్యారంభం' },
  { match: /వాహన|vehicle|car/i, id: 'vahana', te: 'వాహన క్రయం' },
  { match: /భూమి|land|plot/i, id: 'bhumi_puja', te: 'భూమి పూజ' },
  { match: /ఉపనయన|upanayana/i, id: 'upanayanam', te: 'ఉపనయనం' },
];

function activityFor(topic: string): { id: MuhurtaActivityId; te: string } {
  const hit = ACTIVITY_MAP.find((a) => a.match.test(topic));
  return hit ? { id: hit.id, te: hit.te } : { id: 'sarva_karya', te: 'సర్వ కార్యాలు' };
}

function windowEvidence(evaluation: MuhurtaEvaluation, index: number): Evidence {
  return fact(
    `muhurta.window.${index}`,
    `${evaluation.date} ${evaluation.recommendedTimeSlotTe}`,
    `${evaluation.tithiNameTe} · ${evaluation.nakshatraNameTe} · ${evaluation.yogaNameTe} · score ${evaluation.shubhaScore}/100 · ${evaluation.gradeTe}`,
    'muhurtaEngine.searchFavorableMuhurtas'
  );
}

/* ------------------------------------------------------------------ *
 * అమలు — orchestrator కి ఇదే ఆకారం (request, getChart) → skills
 * ------------------------------------------------------------------ */

export function careSkillImplementations(
  request: AgentRequest,
  getChart: () => CompleteChartResult
): Record<CareSkillId, (steps?: ReadonlyMap<string, { output?: unknown; status: string }>) => SkillOutput> {
  const r = request;
  const t = (en: string, te: string) => (r.lang === 'te' ? te : en);
  const available = (summary: string, findings: Finding[], evidence: Evidence[], warnings: string[], data?: CareSkillData): SkillOutput =>
    ({ coverage: 'available', summary, findings, evidence, warnings, data: data as SkillOutput['data'] });
  const unavailable = (summary: string, warnings: string[] = []): SkillOutput =>
    ({ coverage: 'unavailable', summary, findings: [], evidence: [], warnings: warnings.length ? warnings : [summary] });

  return {
    /* ---------- 1. పంచాంగం & ముహూర్తం ---------- */
    panchanga_muhurta: () => {
      const chart = getChart();
      const activity = activityFor(r.topic);
      const days = 60;
      const windows = searchFavorableMuhurtas(
        activity.id,
        r.asOf,
        days,
        r.input.lat,
        r.input.lng,
        r.input.tzOffsetHours,
        chart,
        { minScore: 70 }
      );
      const top = windows.slice(0, 4);
      if (top.length === 0) {
        // “తగిన విండో లేదు” అనేది కూడా చెల్లుబాటు ఫలితం: స్కాన్ ఎలా చేశామో ఆధారంగా చూపుతుంది.
        const scan = fact('muhurta.scan', t('Scan result', 'పరిశీలన ఫలితం'), `${days} days · threshold 70/100 · 0 days qualified`, 'muhurtaEngine.searchFavorableMuhurtas');
        return available(
          t(
            `No suitable window for ${activity.te} in the next ${days} days at this place. That is a valid result, not a failure.`,
            `ఈ ప్రదేశంలో వచ్చే ${days} రోజుల్లో ${activity.te}కి తగిన ముహూర్త విండో లేదు. ఇది చెల్లుబాటు అయ్యే ఫలితం — లోపం కాదు.`
          ),
          [
            finding(
              t('No suitable window', 'తగిన విండో లేదు'),
              t(
                'No date passed the 70/100 threshold in this range. Widen the range or ask about a different aim; do not force a weak day.',
                'ఈ పరిధిలో 70/100 మార్కు దాటిన తేది లేదు. కాల పరిధి పెంచండి లేదా వేరే కార్యం అడగండి; బలహీన తేదిని బలవంతంగా ఎంచుకోవద్దు.'
              ),
              ['muhurta.scan']
            ),
          ],
          [scan],
          [],
          { kind: 'muhurta', windows: [], activity: activity.te, scannedDays: days }
        );
      }
      const evidence = top.map(windowEvidence);
      const excluded = windows.length - top.length;
      const findings = top.map((w, i) =>
        finding(
          `${w.date} · ${w.recommendedTimeSlotTe}`,
          `${w.gradeTe}. ${w.siddhantiVerdictTe} ${t('Favourable', 'అనుకూలం')}: ${w.favorablePointsTe.slice(0, 3).join(', ')}${w.doshasOrObstaclesTe.length ? ` · ${t('Care', 'జాగ్రత్త')}: ${w.doshasOrObstaclesTe.slice(0, 2).join(', ')}` : ''}`,
          [evidence[i].id]
        )
      );
      return available(
        t(
          `Scanned ${windows.length} qualifying days for ${activity.te}; the best four are listed with reasons.`,
          `${activity.te} కోసం ${windows.length} అనుకూల తేదీలు దొరికాయి; ఉత్తమ నాలుగు కారణాలతో చూపుతున్నాం.`
        ),
        findings,
        evidence,
        [
          t(
            'These windows come from panchanga rules (tithi, nakshatra, yoga, tarabala, chandrabala). Family custom and local practice may differ; a pandit should confirm the final date.',
            'ఈ విండోలు పంచాంగ నియమాల (తిథి, నక్షత్రం, యోగ, తారాబల, చంద్రబల) ఆధారం. కుటుంబ ఆచారం, స్థానిక సంప్రదాయం భిన్నంగా ఉండవచ్చు; తుది తేదీని పండితుడు సరిచూడాలి.'
          ),
          ...(excluded > 0
            ? [t(`${excluded} further qualifying days were not listed.`, `మరో ${excluded} అనుకూల తేదీలు జాబితా చేయలేదు.`)]
            : []),
        ],
        { kind: 'muhurta', activity: activity.te, scannedDays: days, windows: top.map((w) => ({ date: w.date, time: w.recommendedTimeSlotTe, score: w.shubhaScore, grade: w.gradeTe })) }
      );
    },

    /* ---------- 2. పరిహారాలు (ఐచ్ఛికం, మొదట తక్కువ ఖర్చు) ---------- */
    remedies: () => {
      const report = generateUpayaPariharaReport(getChart());
      const evidence = [
        fact('remedy.summary', t('Affliction summary', 'పీడిత సారాంశం'), report.overallAfflictionSummaryTe, 'upayaPariharaEngine.overallAfflictionSummaryTe'),
        fact('remedy.dasha', t('Current-period focus', 'ప్రస్తుత దశా కేంద్రం'), `${report.activeDashaRemedyFocusTe.mahaLordTe} / ${report.activeDashaRemedyFocusTe.bhuktiLordTe} · ${report.activeDashaRemedyFocusTe.periodRange}`, 'upayaPariharaEngine.activeDashaRemedyFocusTe'),
        fact('remedy.immediate', t('Simple remedy in the source', 'గ్రంథంలో చెప్పిన సులభ ఉపాయం'), report.activeDashaRemedyFocusTe.immediatePariharaTe, 'upayaPariharaEngine.activeDashaRemedyFocusTe.immediatePariharaTe'),
        fact('remedy.rudraksha', t('Rudraksha in the text', 'గ్రంథోక్త రుద్రాక్ష'), `${report.ratnaShastra.rudrakshaKavachamTe.lagnaRudrakshaTe} · ${report.ratnaShastra.rudrakshaKavachamTe.nakshatraRudrakshaTe}`, 'upayaPariharaEngine.ratnaShastra.rudrakshaKavachamTe'),
      ];
      const findings = [
        finding(t('Do first (no cost)', 'మొదట చేయవలసినది (ఖర్చు లేదు)'), report.activeDashaRemedyFocusTe.immediatePariharaTe, ['remedy.immediate', 'remedy.dasha']),
        finding(t('Where the pressure shows', 'పీడనం కనిపించే చోటు'), report.overallAfflictionSummaryTe, ['remedy.summary']),
        finding(t('Optional support', 'ఐచ్ఛిక సహాయం'), `${report.ratnaShastra.rudrakshaKavachamTe.lagnaRudrakshaTe} — ${t('only if you wish; nothing here is compulsory.', 'కావాలంటే మాత్రమే; ఇక్కడ ఏదీ తప్పనిసరి కాదు.')}`, ['remedy.rudraksha']),
      ];
      return available(
        t(
          'Remedies already stated in the source texts, cheapest first. They are optional; no purchase is required to “fix” a chart.',
          'గ్రంథాల్లో ఇప్పటికే చెప్పిన పరిహారాలు, మొదట తక్కువ ఖర్చుతో. ఇవి ఐచ్ఛికం; జాతకాన్ని “సరిచేయడానికి” ఏదీ కొనాల్సిన అవసరం లేదు.'
        ),
        findings,
        evidence,
        [
          t(
            'Gemstones and paid rituals are never required. If anyone pressures you to buy, treat that as a warning sign.',
            'రత్నాలు, డబ్బు తీసుకునే కర్మలు ఎప్పుడూ తప్పనిసరి కావు. ఎవరైనా కొనమని ఒత్తిడి చేస్తే అది హెచ్చరిక సంకేతం.'
          ),
        ],
        { kind: 'remedies', optional: true, riskyCostNote: t('Optional only; low-cost first.', 'ఐచ్ఛికం మాత్రమే; మొదట తక్కువ ఖర్చు.') }
      );
    },

    /* ---------- 3. ప్రశ్న / నామకరణ / వాస్తు ---------- */
    prashna_naming_vastu: () => {
      const evidence: Evidence[] = [];
      const findings: Finding[] = [];
      const warnings: string[] = [];
      const missing: string[] = [];

      // ప్రశ్న — కేవలం యూజర్ ఇచ్చిన ఇన్‌పుట్‌తో
      if (r.prashna) {
        const category: PrashnaCategoryId = r.prashna.category ?? 'lost_item';
        const report = calculatePrashnaReport(
          new Date(`${r.asOf}T12:00:00Z`),
          category,
          r.prashna.question,
          r.input.lat,
          r.input.lng,
          r.input.tzOffsetHours,
          r.input.city || '—',
          r.input.country || '—',
          r.prashna.number
        );
        evidence.push(fact('prashna.verdict', t('Prashna verdict', 'ప్రశ్నా తీర్పు'), report.verdictTitleTe, 'prashnaEngine.calculatePrashnaReport'));
        findings.push(finding(t('Prashna reading', 'ప్రశ్నా పఠనం'), report.verdictTitleTe, ['prashna.verdict']));
      } else {
        missing.push(t('prashna question + KP number', 'ప్రశ్న + KP సంఖ్య'));
      }

      // నామకరణం
      const chart = getChart();
      if (r.naming) {
        const report = generateNamakaranaReport(chart, r.naming.gender ?? 'male');
        const syllables = `${report.nakshatraNameTe} / ${t('pada', 'పాదం')} ${report.pada} → ${report.exactPadaSyllableTe}`;
        evidence.push(fact('naming.syllables', t('Name syllables from Moon nakshatra', 'చంద్ర నక్షత్రం నుంచి నామాక్షరాలు'), syllables, 'namakaranaEngine.generateNamakaranaReport'));
        evidence.push(fact('naming.padas', t('All four pada syllables', 'నాలుగు పాదాక్షరాలు'), report.allFourPadaSyllables.map((p) => `${p.pada}:${p.syllableTe}`).join(' · '), 'namakaranaEngine.allFourPadaSyllables'));
        findings.push(finding(t('Naming syllables', 'నామకరణ అక్షరాలు'), syllables, ['naming.syllables', 'naming.padas']));
        if (r.naming.name) {
          const check = validateCustomBabyName(r.naming.name, report);
          evidence.push(fact('naming.custom', t('Entered name check', 'ఇచ్చిన పేరు తనిఖీ'), `${check.scoreOutOf100}/100 · ${check.verdictTitleTe}`, 'namakaranaEngine.validateCustomBabyName'));
          findings.push(finding(t('Entered name', 'ఇచ్చిన పేరు'), `${r.naming.name} — ${check.verdictTitleTe}`, ['naming.custom']));
        }
      } else {
        missing.push(t('naming request (gender; name optional)', 'నామకరణ అభ్యర్థన (లింగం; పేరు ఐచ్ఛికం)'));
      }

      // వాస్తు — స్థలం స్పష్టంగా ఇవ్వకపోతే ఊహించము
      if (r.vastu) {
        const result = analysePlaceVastu(r.vastu.placeName, r.vastu.lat, r.vastu.lng, r.input.tzOffsetHours);
        evidence.push(fact('vastu.place', t('Place analysed', 'పరిశీలించిన స్థలం'), `${r.vastu.placeName} (${r.vastu.lat.toFixed(3)}, ${r.vastu.lng.toFixed(3)})`, 'vastuShastraEngine.analysePlaceVastu'));
        evidence.push(fact('vastu.result', t('Vastu result', 'వాస్తు ఫలితం'), JSON.stringify(result).slice(0, 240), 'vastuShastraEngine.analysePlaceVastu'));
        findings.push(finding(t('Vastu', 'వాస్తు'), r.vastu.placeName, ['vastu.place', 'vastu.result']));
      } else {
        missing.push(t('vastu place (name + latitude + longitude)', 'వాస్తు స్థలం (పేరు + అక్షాంశం + రేఖాంశం)'));
      }

      if (missing.length) {
        warnings.push(t(
          `Not computed for: ${missing.join('; ')}. This skill never fills in missing inputs.`,
          `ఇవి గణించలేదు: ${missing.join('; ')}. లోటు ఇన్‌పుట్లను ఈ skill ఎప్పుడూ ఊహించదు.`
        ));
      }
      if (evidence.length === 0) {
        return {
          ...unavailable(
            t('Prashna, naming and vastu need their own inputs before anything can be computed.', 'ప్రశ్న, నామకరణ, వాస్తులకు వాటి సొంత ఇన్‌పుట్లు కావాలి — అవి లేకుండా గణన చేయము.'),
            warnings
          ),
        };
      }
      return available(
        t('Computed only the sub-tools whose inputs you supplied.', 'మీరు ఇచ్చిన ఇన్‌పుట్లు ఉన్న ఉప-సాధనాలను మాత్రమే గణించాం.'),
        findings,
        evidence,
        warnings
      );
    },

    /* ---------- 4. సులభ తెలుగు వివరణ (టెంప్లేట్, LLM లేదు) ---------- */
    plain_explanation: (steps) => {
      const sources = [...(steps?.values() ?? [])]
        .filter((s) => s.status === 'completed' && s.output)
        .map((s) => s.output as SkillOutput)
        .filter((o) => o.coverage === 'available');
      const sentences: CareSentence[] = [];
      for (const o of sources) {
        for (const f of o.findings) {
          if (!f.evidenceIds.length) continue;
          sentences.push({ text: `${f.title} — ${f.detail}`, evidenceIds: f.evidenceIds });
        }
      }
      if (sentences.length === 0) {
        return unavailable(t('No computed finding was available to explain in plain words.', 'సులభంగా వివరించడానికి గణించిన ఫలితం ఏదీ లేదు.'));
      }
      const capped = sentences.slice(0, 12);
      return available(
        t(
          `Plain wording for ${capped.length} findings. Every sentence carries the evidence id it came from.`,
          `${capped.length} అంశాలకు సులభ వివరణ. ప్రతి వాక్యం దాని ఆధార ID తో ఉంది.`
        ),
        capped.map((s, i) => finding(t(`Sentence ${i + 1}`, `వాక్యం ${i + 1}`), s.text, s.evidenceIds)),
        [],
        [
          t(
            'This wording is generated from the computed evidence by fixed templates, not by an AI model.',
            'ఈ వచనం గణించిన ఆధారాల నుంచి స్థిర టెంప్లేట్లతో రూపొందింది; AI మోడల్ రాసినది కాదు.'
          ),
        ],
        { kind: 'explanation', sentences: capped }
      );
    },

    /* ---------- 5. భద్రత తనిఖీ ---------- */
    safety_review: (steps) => {
      const texts: string[] = [];
      for (const s of steps?.values() ?? []) {
        const o = s.output as SkillOutput | undefined;
        if (!o) continue;
        texts.push(o.summary, ...o.findings.map((f) => `${f.title}. ${f.detail}`), ...o.warnings);
      }
      const joined = texts.join('\n');
      const review = reviewSafetyText(joined, r.lang);
      const evidence = review.flagged.map((f, i) =>
        fact(`safety.flag.${i}`, `${f.severity.toUpperCase()} · ${f.phrase}`, `${f.why} → ${f.safer}`, 'appSkillKit.SAFETY_RULES')
      );
      const checks = [{ name: t('No fear language or guarantees in the output', 'ఫలితంలో భయ భాష లేదా గ్యారంటీ మాటలు లేవు'), ok: review.ok }];
      if (review.flagged.length === 0) {
        return {
          ...available(
            t('No flagged phrase: no certainty claims, no disease/death prediction, no purchase pressure.', 'ఏ మాటా గుర్తించలేదు: గ్యారంటీ, రోగం/మరణ భవిష్యవాణి, కొనమని ఒత్తిడి — ఏదీ లేదు.'),
            [],
            [],
            []
          ),
          checks,
          data: { kind: 'safety', flagged: [] },
        };
      }
      return {
        ...available(
          t(`${review.flagged.length} risky phrase(s) found; safer wording is suggested for each.`, `${review.flagged.length} ప్రమాదకర మాటలు దొరికాయి; ప్రతిదానికీ సురక్షిత మాట సూచించాం.`),
          review.flagged.map((f, i) =>
            finding(t(`Flag ${i + 1}`, `గుర్తింపు ${i + 1}`), `“${f.phrase}” → “${f.safer}” · ${f.why}`, [`safety.flag.${i}`])
          ),
          evidence,
          [t('Replace the flagged wording before showing this to a user.', 'యూజర్‌కి చూపించే ముందు గుర్తించిన మాటను మార్చండి.')]
        ),
        checks,
        data: { kind: 'safety', flagged: review.flagged.map((f) => ({ phrase: f.phrase, safer: f.safer, severity: f.severity })) },
      };
    },

    /* ---------- 6. PDF / WhatsApp సారాంశం ---------- */
    share_summary: (steps) => {
      const outputs = [...(steps?.values() ?? [])]
        .map((s) => s.output as SkillOutput | undefined)
        .filter((o): o is SkillOutput => Boolean(o) && o!.coverage === 'available');
      const safety = outputs.find((o) => (o.data as CareSkillData | undefined)?.kind === 'safety')?.data as
        | { kind: 'safety'; flagged: { phrase: string; safer: string; severity: string }[] }
        | undefined;
      if (safety?.flagged.some((f) => f.severity === 'high')) {
        return unavailable(
          t(
            'Share text was not produced: the safety review flagged high-risk wording. Fix that first.',
            'షేర్ వచనం తయారు చేయలేదు: భద్రతా తనిఖీ ప్రమాదకర మాటలు గుర్తించింది. మొదట దాన్ని సరిచేయండి.'
          )
        );
      }
      const includeBirth = r.share?.includeBirthDetails === true;
      const lines: string[] = [];
      for (const o of outputs) {
        for (const f of o.findings.slice(0, 3)) lines.push(`• ${f.title}: ${f.detail}`);
      }
      const capped = lines.slice(0, 8);
      const header = t('Jyotishyam · short summary', 'జ్యోతిష్యం · చిన్న సారాంశం');
      const birthLine = includeBirth
        ? `${r.input.name} · ${r.input.date} ${r.input.time} · ${r.input.city}`
        : t('(birth details not included)', '(జన్మ వివరాలు చేర్చలేదు)');
      const footer = t(
        'Traditional reading, not a guarantee. Medical, legal or money decisions need a qualified professional.',
        'ఇది సాంప్రదాయ పరిశీలన, గ్యారంటీ కాదు. వైద్య, న్యాయ, ఆర్థిక నిర్ణయాలకు వృత్తిపరమైన సలహా తీసుకోండి.'
      );
      const whatsapp = [header, birthLine, ...capped, footer].join('\n').slice(0, 1200);
      const shareEvidence = fact('share.text', t('Share text', 'షేర్ వచనం'), `${whatsapp.length} chars · birth details ${includeBirth ? 'included' : 'excluded'}`, 'appSkillKit.share_summary');
      return available(
        t('Short share text prepared. Birth details appear only when you tick the option.', 'చిన్న షేర్ వచనం సిద్ధం. జన్మ వివరాలు మీరు టిక్ చేస్తేనే కనిపిస్తాయి.'),
        [finding(t('Share summary', 'షేర్ సారాంశం'), whatsapp, ['share.text'])],
        [shareEvidence],
        [],
        { kind: 'share', whatsapp, pdfLines: capped, includesBirthDetails: includeBirth }
      );
    },
  };
}
