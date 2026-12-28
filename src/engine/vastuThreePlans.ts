/**
 * vastuThreePlans.ts — ఒకే ప్లాట్‌కు **మూడు పూర్తి వాస్తు ప్రణాళికలు** (A · B · C).
 *
 * ప్రతి ప్రణాళికలో: పేరు · ముఖం (తూర్పు/ఉత్తర/పశ్చిమ) · యజమాని పేరు + గ్రామం ముద్రించే
 * శీర్షిక · ప్రవేశ ద్వారం · స్కోరు (ఎలా వచ్చిందో సహా) · గది–జోన్ అమరిక · బ్రహ్మస్థాన స్థితి ·
 * బలాలు · జాగ్రత్తలు · పరిహారాలు · ఎప్పుడు వర్తిస్తుంది · జాతక అనుసంధానం.
 *
 * కొత్త గణితం ఏమీ లేదు — ఇప్పటికే పరీక్షించబడిన `buildPlotPlan` ను మూడు ముఖాలకు నడిపి
 * పోలుస్తుంది. అందుకే సంఖ్యలు ఒకే మూలం నుంచి వస్తాయి. తెలుగు + ఆంగ్లం రెండూ ఇస్తుంది
 * (ఆంగ్ల మోడ్‌లో తెలుగు పాఠ్యం కనిపించకూడదు — `verify:design` నియమం).
 */
import { buildPlotPlan, type Dik8, type PlotPlan, type PlotPlanInput } from './vastuPlotPlannerEngine.ts';
import { toDisplayDate } from './dateFormat.ts';

export type ThreePlanKey = 'east' | 'north' | 'west';

export interface JathakaHint {
  /** ఉదా. “కన్య” — లగ్న రాశి */
  lagnaTe?: string;
  lagnaEn?: string;
  /** ఉదా. “వృషభ” — చంద్ర రాశి */
  moonSignTe?: string;
  moonSignEn?: string;
  /** 4వ భావాధిపతి (ఇల్లు/ఆస్తి) */
  fourthLordTe?: string;
  fourthLordEn?: string;
  fourthHouseNoteTe?: string;
  fourthHouseNoteEn?: string;
}

export interface ThreePlanOption {
  code: 'A' | 'B' | 'C';
  key: ThreePlanKey;
  nameTe: string;
  nameEn: string;
  facing: Dik8;
  facingLabelTe: string;
  facingLabelEn: string;
  bestForTe: string;
  bestForEn: string;
  titleBlockTe: string[];
  titleBlockEn: string[];
  /** శాస్త్ర స్కోరు (0–100): ఇంజిన్ స్కోరు + దిశ భారం + ద్వార స్థితి + బ్రహ్మస్థానం శిక్ష */
  score: number;
  baseScore: number;
  scoreBreakdownTe: string;
  scoreBreakdownEn: string;
  applicableWhenTe: string;
  applicableWhenEn: string;
  entranceTe: string;
  entranceEn: string;
  brahmasthan: { clear: boolean; textTe: string; textEn: string; remedyTe: string; remedyEn: string };
  rank: number;
  roomsCount: number;
  buaSqft: number;
  strengthsTe: string[];
  strengthsEn: string[];
  watchoutsTe: string[];
  watchoutsEn: string[];
  pariharaTe: string[];
  pariharaEn: string[];
  jathakaFitTe: string;
  jathakaFitEn: string;
  plan: PlotPlan;
}

export interface ThreePlansResult {
  plans: ThreePlanOption[];
  recommendedCode: 'A' | 'B' | 'C';
  recommendedReasonTe: string;
  recommendedReasonEn: string;
  compareTe: string[];
  compareEn: string[];
  notesTe: string[];
  notesEn: string[];
  generatedForTe: string;
  generatedForEn: string;
}

interface Spec {
  code: 'A' | 'B' | 'C';
  facing: Dik8;
  nameTe: string;
  nameEn: string;
  facingLabelTe: string;
  facingLabelEn: string;
  bestForTe: string;
  bestForEn: string;
}

const SPEC: Record<ThreePlanKey, Spec> = {
  east: {
    code: 'A',
    facing: 'E',
    nameTe: 'సూర్య ముఖ ప్రణాళిక',
    nameEn: 'Surya (east-facing) plan',
    facingLabelTe: 'తూర్పు / ఈశాన్య ముఖం',
    facingLabelEn: 'East / north-east facing',
    bestForTe: 'ఉదయపు సూర్య కాంతి కావాల్సిన ఇళ్లు · ఆరోగ్యం, విద్యకు ప్రాధాన్యం',
    bestForEn: 'Homes that want morning sun · priority on health and education',
  },
  north: {
    code: 'B',
    facing: 'N',
    nameTe: 'కుబేర ముఖ ప్రణాళిక',
    nameEn: 'Kubera (north-facing) plan',
    facingLabelTe: 'ఉత్తర ముఖం',
    facingLabelEn: 'North facing',
    bestForTe: 'ఆర్థిక వృద్ధి, ఉద్యోగం/వ్యాపారం ప్రధానమైన కుటుంబాలు',
    bestForEn: 'Households where wealth, career or business is the priority',
  },
  west: {
    code: 'C',
    facing: 'W',
    nameTe: 'వరుణ ముఖ ప్రణాళిక',
    nameEn: 'Varuna (west-facing) plan',
    facingLabelTe: 'పశ్చిమ ముఖం',
    facingLabelEn: 'West facing',
    bestForTe: 'రోడ్డు పశ్చిమం వైపే ఉన్న ప్లాట్లు — పరిహారాలతో సర్దుబాటు',
    bestForEn: 'Plots whose road is on the west — workable with remedies',
  },
};

const FIT_TE = { best: 'ఉత్తమం', ok: 'సరిపోతుంది', bad: 'పరిహారం కావాలి' } as const;
const FIT_EN = { best: 'best', ok: 'acceptable', bad: 'needs a remedy' } as const;

/** శాస్త్ర దిశా భారం — ఈశాన్యం/తూర్పు/ఉత్తరం శ్రేష్ఠం, పశ్చిమం పరిహారంతో, దక్షిణం/నైరుతి దోషం. */
const DIK_WEIGHT: Record<Dik8, number> = { NE: 3, E: 3, N: 2, NW: 0, W: -2, SE: -3, S: -4, SW: -8 };

const take = (items: string[], limit: number) => items.filter(Boolean).slice(0, limit);

/** మూడు ముఖాలకూ ఒకే ప్లాట్ — మూడు పూర్తి ప్రణాళికలు (తెలుగు + ఆంగ్లం). */
export function buildVastuThreePlans(base: PlotPlanInput, hint: JathakaHint = {}): ThreePlansResult {
  const order: ThreePlanKey[] = ['east', 'north', 'west'];

  const built = order.map<ThreePlanOption>((key) => {
    const spec = SPEC[key];
    const plan = buildPlotPlan({ ...base, facing: spec.facing });

    // ── స్కోరు: ఇంజిన్ + దిశ + ద్వారం + బ్రహ్మస్థానం ─────────────────
    const b = plan.building;
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    const centreRooms = plan.rooms.filter((r) => cx >= r.x && cx <= r.x + r.w && cy >= r.y && cy <= r.y + r.h);
    const clear = centreRooms.length === 0;
    const brahmasthanPenalty = clear ? 0 : -6;
    const fitWeight = plan.entrance.fit === 'best' ? 0 : plan.entrance.fit === 'ok' ? -3 : -10;
    const dik = DIK_WEIGHT[spec.facing];
    const baseScore = plan.score;
    const score = Math.max(0, Math.min(100, baseScore + dik + fitWeight + brahmasthanPenalty));

    const brahmasthan = {
      clear,
      textTe: clear
        ? 'బ్రహ్మస్థానం (భవన కేంద్రం) ఖాళీగా ఉంది — శాస్త్ర నియమం పాళించబడింది.'
        : `బ్రహ్మస్థానం దోషం: భవన కేంద్రంలో “${centreRooms.map((r) => r.labelTe).join(', ')}” ఉంది — శాస్త్ర నియమానికి విరుద్ధం.`,
      textEn: clear
        ? 'Brahmasthan (the building centre) is kept open — the shastra rule holds.'
        : `Brahmasthan defect: ${centreRooms.map((r) => r.labelEn).join(', ')} occupies the building centre — against the shastra rule.`,
      remedyTe: clear
        ? 'మధ్య భాగం ఎప్పుడూ తెరిచి ఉంచండి; భారీ స్తంభం/నీటి ట్యాంక్ పెట్టకండి.'
        : 'పరిహారం: ఆ గదిని 0.7 మీ. ఎత్తు వరకు మాత్రమే కట్టి పైన తెరిచి ఉంచండి, లేదా గదిని పక్కకు జరపండి; మధ్యలో బరువు పెట్టకండి.',
      remedyEn: clear
        ? 'Keep the centre open; never place a heavy column or water tank there.'
        : 'Remedy: build that room only up to 0.7 m height and keep it open above, or shift the room aside; never load the centre.',
    };

    const okChecksTe = plan.checks.filter((c) => c.ok).map((c) => c.labelTe);
    const okChecksEn = plan.checks.filter((c) => c.ok).map((c) => c.labelEn);
    const warnTe = plan.checks.filter((c) => !c.ok).map((c) => `${c.labelTe} — ${c.detailTe}`);
    const warnEn = plan.checks.filter((c) => !c.ok).map((c) => `${c.labelEn} — ${c.detailEn}`);

    const dateTe = toDisplayDate(new Date().toISOString().slice(0, 10));
    const ownerTe = plan.client.nameTe || '—';
    const ownerEn = plan.client.nameEn || '—';
    const villageTe = plan.client.villageTe || '—';
    const villageEn = plan.client.villageEn || '—';

    const fitTe = FIT_TE[plan.entrance.fit];
    const fitEn = FIT_EN[plan.entrance.fit];

    const jathakaPartsTe: string[] = [];
    const jathakaPartsEn: string[] = [];
    if (hint.lagnaTe) jathakaPartsTe.push(`మీ లగ్నం ${hint.lagnaTe}`);
    if (hint.lagnaEn) jathakaPartsEn.push(`your lagna ${hint.lagnaEn}`);
    if (hint.moonSignTe) jathakaPartsTe.push(`చంద్ర రాశి ${hint.moonSignTe}`);
    if (hint.moonSignEn) jathakaPartsEn.push(`moon sign ${hint.moonSignEn}`);
    jathakaPartsTe.push(`ప్రవేశ ద్వారం శాస్త్ర దృష్ట్యా ${fitTe}`);
    jathakaPartsEn.push(`entrance is ${fitEn} by the shastra rule`);
    if (hint.fourthLordTe) jathakaPartsTe.push(`ఇల్లు/ఆస్తి 4వ భావాధిపతి ${hint.fourthLordTe}`);
    if (hint.fourthLordEn) jathakaPartsEn.push(`4th lord (home/property) ${hint.fourthLordEn}`);
    if (hint.fourthHouseNoteTe) jathakaPartsTe.push(hint.fourthHouseNoteTe);
    if (hint.fourthHouseNoteEn) jathakaPartsEn.push(hint.fourthHouseNoteEn);

    return {
      code: spec.code,
      key,
      nameTe: spec.nameTe,
      nameEn: spec.nameEn,
      facing: spec.facing,
      facingLabelTe: spec.facingLabelTe,
      facingLabelEn: spec.facingLabelEn,
      bestForTe: spec.bestForTe,
      bestForEn: spec.bestForEn,
      titleBlockTe: [
        `యజమాని: ${ownerTe}`,
        `గ్రామం/ప్రాంతం: ${villageTe}`,
        `ప్లాట్: ${plan.plot.widthFt}′ × ${plan.plot.depthFt}′ = ${Math.round(plan.plot.areaSqft)} చ.అ. (${plan.plot.areaGunta.toFixed(2)} గుంట)`,
        `ముఖం: ${spec.facingLabelTe} · రోడ్డు ${plan.plot.roadWidthFt}′`,
        `మొత్తం నిర్మాణం (BUA): ${Math.round(plan.capacity.totalBuaSqft)} చ.అ. · ${plan.capacity.floors} అంతస్తులు`,
        `ప్లాన్ తేదీ: ${dateTe}`,
      ],
      titleBlockEn: [
        `Owner: ${ownerEn}`,
        `Village / area: ${villageEn}`,
        `Plot: ${plan.plot.widthFt}′ × ${plan.plot.depthFt}′ = ${Math.round(plan.plot.areaSqft)} sq.ft (${plan.plot.areaGunta.toFixed(2)} gunta)`,
        `Facing: ${spec.facingLabelEn} · road ${plan.plot.roadWidthFt}′`,
        `Total built area (BUA): ${Math.round(plan.capacity.totalBuaSqft)} sq.ft · ${plan.capacity.floors} floor(s)`,
        `Plan date: ${dateTe}`,
      ],
      score,
      baseScore,
      scoreBreakdownTe: `ఇంజిన్ స్కోరు ${baseScore} · ప్రవేశ దిశ ${spec.facingLabelTe} ${dik >= 0 ? '+' : ''}${dik} · ద్వార స్థితి “${plan.entrance.fit}” ${fitWeight >= 0 ? '+' : ''}${fitWeight} · బ్రహ్మస్థానం ${brahmasthanPenalty} = ${score}/100`,
      scoreBreakdownEn: `engine ${baseScore} · entrance direction ${dik >= 0 ? '+' : ''}${dik} · door fit "${plan.entrance.fit}" ${fitWeight >= 0 ? '+' : ''}${fitWeight} · brahmasthan ${brahmasthanPenalty} = ${score}/100`,
      applicableWhenTe: `రోడ్డు ${spec.facingLabelTe} వైపు ఉన్న ప్లాట్‌కు — ప్రవేశ ద్వారం ${plan.entrance.labelTe} (${plan.entrance.zone} జోన్).`,
      applicableWhenEn: `For a plot whose road is on the ${spec.facingLabelEn.toLowerCase()} — entrance ${plan.entrance.labelEn} (${plan.entrance.zone} zone).`,
      entranceTe: `ప్రవేశం: ${plan.entrance.labelTe} · జోన్ ${plan.entrance.zone} · స్థితి ${fitTe} — ${plan.entrance.noteTe}`,
      entranceEn: `Entrance: ${plan.entrance.labelEn} · zone ${plan.entrance.zone} · ${fitEn} — ${plan.entrance.noteEn}`,
      brahmasthan,
      rank: 0,
      roomsCount: plan.rooms.length,
      buaSqft: Math.round(plan.capacity.totalBuaSqft),
      strengthsTe: take([...(clear ? [brahmasthan.textTe] : []), ...okChecksTe], 6),
      strengthsEn: take([...(clear ? [brahmasthan.textEn] : []), ...okChecksEn], 6),
      watchoutsTe: take([...(clear ? [] : [brahmasthan.textTe]), ...warnTe], 5),
      watchoutsEn: take([...(clear ? [] : [brahmasthan.textEn]), ...warnEn], 5),
      pariharaTe: take([brahmasthan.remedyTe, ...plan.warningsTe], 4),
      pariharaEn: take([brahmasthan.remedyEn, ...plan.warningsEn], 4),
      jathakaFitTe: `${jathakaPartsTe.join(' · ')}.`,
      jathakaFitEn: jathakaPartsEn.length ? `${jathakaPartsEn.join(' · ')}.` : '',
      plan,
    };
  });

  // ర్యాంకులు — అధిక స్కోరు మొదట (సమాన స్కోరుకు A → B → C).
  const ranked = [...built].sort((a, b) => b.score - a.score || a.code.localeCompare(b.code));
  ranked.forEach((option, index) => {
    option.rank = index + 1;
  });
  const recommended = ranked[0];

  const compareTe = built.map(
    (o) => `${o.code} · ${o.nameTe} (${o.facingLabelTe}) · స్కోరు ${o.score}/100 · ${o.roomsCount} గదులు · BUA ${o.buaSqft} చ.అ. · ${o.plan.rules.labelTe}`
  );
  const compareEn = built.map(
    (o) => `${o.code} · ${o.nameEn} (${o.facingLabelEn}) · score ${o.score}/100 · ${o.roomsCount} rooms · BUA ${o.buaSqft} sq.ft`
  );

  return {
    plans: built,
    recommendedCode: recommended.code,
    recommendedReasonTe: `అత్యధిక శాస్త్ర స్కోరు ${recommended.score}/100 — ${recommended.nameTe} (${recommended.facingLabelTe}). కారణాలు: ${take(recommended.strengthsTe, 3).join(' · ') || '—'}`,
    recommendedReasonEn: `Highest shastra score ${recommended.score}/100 — ${recommended.nameEn}. Reasons: ${take(recommended.strengthsEn, 3).join(' · ') || '—'}`,
    compareTe,
    compareEn,
    notesTe: [
      'ఒకే ప్లాట్‌కు ఒకేసారి మూడు ముఖాలు సాధ్యం కావు — రోడ్డు ఏ వైపు ఉందో చూసి ఆ ప్రణాళికను ఎంచుకోండి; మిగిలినవి పోలిక కోసం.',
      'బ్రహ్మస్థానం (మధ్య భాగం) స్థితి ప్రతి ప్రణాళికలో విడిగా చెప్పబడింది — దోషం ఉంటే పరిహారం తప్పనిసరి.',
      'వంటగది ఆగ్నేయం, యజమాని గది నైరుతి — మూడు ప్రణాళికల్లోనూ కట్టుబడి ఉంచాము.',
      'నిర్మాణానికి ముందు నిజ ఉత్తరం (compass) మరియు స్థానిక సర్వేయర్ ధృవీకరణ తప్పనిసరి.',
    ],
    notesEn: [
      'A single plot cannot have all three facings at once — pick the plan matching the road side; the others are for comparison.',
      'The brahmasthan (centre) status is stated per plan; if it is a defect, the remedy is mandatory.',
      'Kitchen in the south-east and the master bedroom in the south-west are enforced in all three plans.',
      'True north (compass) and a local surveyor must verify the plot before construction.',
    ],
    generatedForTe: base.clientName ? `${base.clientName}${base.village ? ` — ${base.village}` : ''}` : 'పేరు ఇవ్వలేదు',
    generatedForEn: base.clientName ? `${base.clientName}${base.village ? ` — ${base.village}` : ''}` : 'owner not provided',
  };
}
