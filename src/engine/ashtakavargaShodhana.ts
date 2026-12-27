/**
 * ashtakavargaShodhana.ts — అష్టకవర్గ శోధన (త్రికోణ · ఏకాదిపత్య) & శోధ్య పిండం
 * -----------------------------------------------------------------------------
 * మూలం: బృహత్ పరాశర హోరా శాస్త్రం (BPHS) అధ్యాయాలు 67–69 —
 *   • త్రికోణ శోధన (Ch. 67)
 *   • ఏకాదిపత్య శోధన (Ch. 68)
 *   • శోధ్య పిండ సాధన (Ch. 69)
 *
 * ఈ ఫైలు **స్వచ్ఛమైన (pure) ఫంక్షన్లు** మాత్రమే. ఇక్కడ ఏ "ఊహాజనిత" సర్దుబాటు ఉండదు:
 * లెక్క 0 వస్తే 0 అనే చూపిస్తుంది; మునుపు ఉన్న `Math.max(1, …)` వంటి కల్పిత విలువలు తీసేశాం.
 *
 * ── త్రికోణ శోధన నియమం ──────────────────────────────────────────────────────
 * ఒకే త్రికోణంలోని మూడు రాశులను తీసుకో:
 *   1. వాటిలో ఏదైనా సున్నా అయితే — ఆ త్రికోణానికి శోధనం చేయదు.
 *   2. మూడూ సమానమైతే — మూడూ సున్నా అవుతాయి.
 *   3. లేకపోతే — మూడింటిలో చిన్న విలువను మూడింటి నుంచీ తీసేయాలి.
 *   (ఉదా: 5, 3, 6 → 2, 0, 3)
 *
 * ── ఏకాదిపత్య శోధన నియమం ───────────────────────────────────────────────────
 * సూర్యుడు, చంద్రుడు తప్ప మిగిలిన గ్రహాలకు రెండేసి రాశులు; ఆ జతలపై (త్రికోణ శోధన తర్వాత):
 *   A. శోధనం ఉండదు — (a) రెండు రాశులూ గ్రహాలు కలిగి ఉంటే, (b) ఏదైనా ఒక రాశిలో అంకె సున్నా అయితే.
 *   B. ఒకటి ఆక్రమితం (గ్రహం ఉంది), మరొకటి ఖాళీ:
 *        (a) ఆక్రమిత అంకె > ఖాళీ అంకె → ఖాళీది 0
 *        (b) ఆక్రమిత అంకె < ఖాళీ అంకె → ఖాళీది = ఆక్రమిత అంకె
 *        (c) రెండూ సమానం → ఖాళీది 0
 *      (ఆక్రమిత రాశి అంకె ఎప్పుడూ తగ్గదు.)
 *   C. రెండూ ఖాళీ:
 *        (a) సమానం → రెండూ 0
 *        (b) అసమానం → పెద్దది చిన్నదానికి సమానం అవుతుంది.
 *
 * ── పిండ సాధన ───────────────────────────────────────────────────────────────
 *   రాశి పిండం  = Σ (శోధిత బిందువు × రాశి గుణకారం)
 *   గ్రహ పిండం  = Σ (గ్రహం ఉన్న రాశి శోధిత బిందువు × ఆ గ్రహ గుణకారం)
 *   శోధ్య పిండం = రాశి పిండం + గ్రహ పిండం
 */

/** రాశి గుణకారాలు (BPHS 69) — మేషం నుంచి మీనం వరకు */
export const RASI_GUNAKARA: readonly number[] = [7, 10, 8, 4, 10, 5, 7, 8, 9, 5, 11, 12];

/** గ్రహ గుణకారాలు (BPHS 69) */
export const GRAHA_GUNAKARA: Readonly<Record<string, number>> = {
  sun: 5,
  moon: 5,
  mars: 8,
  mercury: 5,
  jupiter: 10,
  venus: 7,
  saturn: 5,
};

/** త్రికోణ సమూహాలు — అగ్ని · భూమి · వాయువు · జలం */
export const TRIKONA_GROUPS: readonly (readonly [number, number, number])[] = [
  [0, 4, 8], // మేషం · సింహం · ధనుస్సు
  [1, 5, 9], // వృషభం · కన్య · మకరం
  [2, 6, 10], // మిథునం · తుల · కుంభం
  [3, 7, 11], // కర్కాటకం · వృశ్చికం · మీనం
];

/** ఏకాదిపత్య జతలు — ఒకే గ్రహానికి రెండు రాశులు */
export const DUAL_LORD_PAIRS: readonly {
  a: number;
  b: number;
  lordEn: string;
  lordTe: string;
  pairTe: string;
}[] = [
  { a: 0, b: 7, lordEn: 'mars', lordTe: 'కుజుడు', pairTe: 'మేషం–వృశ్చికం' },
  { a: 1, b: 6, lordEn: 'venus', lordTe: 'శుక్రుడు', pairTe: 'వృషభం–తుల' },
  { a: 2, b: 5, lordEn: 'mercury', lordTe: 'బుధుడు', pairTe: 'మిథునం–కన్య' },
  { a: 8, b: 11, lordEn: 'jupiter', lordTe: 'గురువు', pairTe: 'ధనుస్సు–మీనం' },
  { a: 9, b: 10, lordEn: 'saturn', lordTe: 'శని', pairTe: 'మకరం–కుంభం' },
];

/**
 * త్రికోణ శోధన — 12 రాశుల బిందు శ్రేణిని తీసుకుని శోధిత శ్రేణిని ఇస్తుంది.
 * (ఇన్‌పుట్ మార్చబడదు.)
 */
export function trikonaShodhana(bav: readonly number[]): number[] {
  const out = [...bav];
  for (const [i1, i2, i3] of TRIKONA_GROUPS) {
    const v1 = out[i1];
    const v2 = out[i2];
    const v3 = out[i3];
    // నియమం 1: ఏదైనా సున్నా అయితే శోధనం లేదు
    if (v1 === 0 || v2 === 0 || v3 === 0) continue;
    // నియమం 2: మూడూ సమానం → మూడూ సున్నా
    if (v1 === v2 && v2 === v3) {
      out[i1] = 0;
      out[i2] = 0;
      out[i3] = 0;
      continue;
    }
    // నియమం 3: చిన్నదాన్ని మూడింటి నుంచీ తీసేయి
    const min = Math.min(v1, v2, v3);
    out[i1] = v1 - min;
    out[i2] = v2 - min;
    out[i3] = v3 - min;
  }
  return out;
}

/** ఒక జతపై ఏకాదిపత్య శోధన ఫలితం — పరీక్షల కోసం విడిగా బయటికి ఇచ్చాం */
export function ekadhipatyaPair(
  a: number,
  b: number,
  occA: boolean,
  occB: boolean,
): { a: number; b: number; applied: boolean; ruleTe: string } {
  // నియమం A(b): ఏదైనా సున్నా అయితే శోధనం లేదు
  if (a === 0 || b === 0) return { a, b, applied: false, ruleTe: 'A(b) సున్నా — శోధనం లేదు' };
  // నియమం A(a): రెండూ ఆక్రమితం
  if (occA && occB) return { a, b, applied: false, ruleTe: 'A(a) రెండూ ఆక్రమితం — శోధనం లేదు' };
  // నియమం C: రెండూ ఖాళీ
  if (!occA && !occB) {
    if (a === b) return { a: 0, b: 0, applied: true, ruleTe: 'C(a) రెండూ ఖాళీ · సమానం → రెండూ 0' };
    const min = Math.min(a, b);
    return { a: min, b: min, applied: true, ruleTe: 'C(b) రెండూ ఖాళీ · పెద్దది చిన్నదానికి' };
  }
  // నియమం B: ఒకటి ఆక్రమితం, మరొకటి ఖాళీ
  const occupiedValue = occA ? a : b;
  const emptyValue = occA ? b : a;
  let newEmpty: number;
  let ruleTe: string;
  if (occupiedValue > emptyValue) {
    newEmpty = 0;
    ruleTe = 'B(a) ఆక్రమితం పెద్దది → ఖాళీది 0';
  } else if (occupiedValue < emptyValue) {
    newEmpty = occupiedValue;
    ruleTe = 'B(b) ఖాళీది పెద్దది → ఆక్రమితానికి సమానం';
  } else {
    newEmpty = 0;
    ruleTe = 'B(c) సమానం → ఖాళీది 0';
  }
  return occA
    ? { a: occupiedValue, b: newEmpty, applied: true, ruleTe }
    : { a: newEmpty, b: occupiedValue, applied: true, ruleTe };
}

/**
 * ఏకాదిపత్య శోధన — అన్ని ఐదు జతలపై (సూర్య/చంద్రుల చక్రాలకూ వర్తిస్తుంది;
 * వాళ్లకు జతలు లేకపోవడం వల్ల ఆ చక్రాల్లో పై జతలే వర్తిస్తాయి — ఇది BPHS 68 పద్ధతి).
 */
export function ekadhipatyaShodhana(
  afterTrikona: readonly number[],
  occupied: readonly boolean[],
): { values: number[]; appliedPairs: { pairTe: string; ruleTe: string }[] } {
  const out = [...afterTrikona];
  const appliedPairs: { pairTe: string; ruleTe: string }[] = [];
  for (const pair of DUAL_LORD_PAIRS) {
    const res = ekadhipatyaPair(out[pair.a], out[pair.b], occupied[pair.a] === true, occupied[pair.b] === true);
    if (!res.applied) continue;
    if (res.a !== out[pair.a] || res.b !== out[pair.b]) {
      appliedPairs.push({ pairTe: pair.pairTe, ruleTe: res.ruleTe });
    }
    out[pair.a] = res.a;
    out[pair.b] = res.b;
  }
  return { values: out, appliedPairs };
}

export interface ShodhanaResult {
  afterTrikona: number[];
  afterEkadhipatya: number[];
  rasiPinda: number;
  grahaPinda: number;
  shodhyaPinda: number;
  appliedPairs: { pairTe: string; ruleTe: string }[];
}

/**
 * పూర్తి శోధన + పిండ సాధన.
 * @param bavBySign       12 రాశుల ముడి బిందువులు (ఒక గ్రహం యొక్క భిన్నాష్టకవర్గం)
 * @param occupiedBySign  ఆయా రాశుల్లో గ్రహం/లగ్నం ఉందా (ఏకాదిపత్యానికి)
 * @param planets         7 గ్రహాల స్థానాలు (`id` + `signIndex`) — గ్రహ పిండానికి
 */
export function computeShodhana(
  bavBySign: readonly number[],
  occupiedBySign: readonly boolean[],
  planets: readonly { id: string; signIndex: number }[],
): ShodhanaResult {
  const afterTrikona = trikonaShodhana(bavBySign);
  const { values: afterEkadhipatya, appliedPairs } = ekadhipatyaShodhana(afterTrikona, occupiedBySign);

  let rasiPinda = 0;
  for (let s = 0; s < 12; s++) rasiPinda += afterEkadhipatya[s] * RASI_GUNAKARA[s];

  let grahaPinda = 0;
  for (const p of planets) {
    const key = String(p.id).toLowerCase();
    const gunaka = GRAHA_GUNAKARA[key];
    if (gunaka === undefined) continue;
    const sign = p.signIndex;
    if (!Number.isInteger(sign) || sign < 0 || sign > 11) continue;
    grahaPinda += afterEkadhipatya[sign] * gunaka;
  }

  return {
    afterTrikona,
    afterEkadhipatya,
    rasiPinda,
    grahaPinda,
    shodhyaPinda: rasiPinda + grahaPinda,
    appliedPairs,
  };
}
