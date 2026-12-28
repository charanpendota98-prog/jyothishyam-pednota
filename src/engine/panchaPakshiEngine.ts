/**
 * పంచపక్షి — జన్మ పక్షి (Bird) నిర్ణయం.
 *
 * ప్రమాణం (మూల పట్టిక):
 *   “పంచపక్షి శాస్త్రం” — శుక్లపక్షం: గద్ధ 1–5 (అశ్విని–మృగశిర) · గూబ 6–11 (ఆర్ద్ర–పూర్వాఫల్గుణి) ·
 *   కాకి 12–16 (ఉత్తరాఫల్గుణి–విశాఖ) · కోడి 17–21 (అనూరాధ–ఉత్తరాషాఢ) · నెమలి 22–27 (శ్రవణం–రేవతి).
 *   కృష్ణపక్షం: అదే క్రమం రేవతి నుంచి వెనక్కి లెక్కించాలి —
 *   గద్ధ 27→22 · గూబ 21→17 · కాకి 16→12 · కోడి 11→6 · నెమలి 5→1.
 *   (అనేక ప్రచురణలు ఇదే చెబుతాయి: clickastro · hindu-blog · findyourfate · “పంచపక్షి శాస్త్రం” గ్రంథం.)
 *
 * గమనిక (నిజాయితీ): కొన్ని ప్రాంతీయ పట్టికలు సరిహద్దు నక్షత్రాలను (ఉదా: 16/17, 21/22) కొద్దిగా
 * భిన్నంగా చెబుతాయి. మనం మూల గ్రంథ క్రమాన్ని (5·6·5·5·6) తీసుకున్నాం; పుటలో ఈ విషయం రాస్తాం.
 * యామ క్రియలు (తినడం/నడవడం/పరుగు/నిద్ర/మరణం) ఇందులో లేవు — అవి ప్రత్యేక పట్టికతో తర్వాత.
 */

export type PanchaPakshiId = 'vulture' | 'owl' | 'crow' | 'cock' | 'peacock';

export interface PanchaPakshiBird {
  id: PanchaPakshiId;
  nameTe: string;
  nameEn: string;
  tamilTe: string;
  elementTe: string;
  natureTe: string;
  /** శుక్లపక్షంలో ఈ పక్షికి కేటాయించిన నక్షత్ర సంఖ్యలు (1–27) */
  shuklaNakshatras: number[];
}

export const PANCHA_PAKSHI_BIRDS: PanchaPakshiBird[] = [
  {
    id: 'vulture',
    nameTe: 'గద్ధ (గ్రద్ద)',
    nameEn: 'Vulture',
    tamilTe: 'కళుగు (Kazhugu)',
    elementTe: 'పృథ్వి',
    natureTe: 'అధికారం, ఓర్పు, నెమ్మదిగా కానీ గట్టిగా నిలిచే స్వభావం',
    shuklaNakshatras: [1, 2, 3, 4, 5],
  },
  {
    id: 'owl',
    nameTe: 'గూబ',
    nameEn: 'Owl',
    tamilTe: 'ఆంధై (Aandhai)',
    elementTe: 'జలం',
    natureTe: 'గ్రహణ శక్తి, రాత్రి పనులు, ఇతరులు చూడని విషయాలను గుర్తించడం',
    shuklaNakshatras: [6, 7, 8, 9, 10, 11],
  },
  {
    id: 'crow',
    nameTe: 'కాకి',
    nameEn: 'Crow',
    tamilTe: 'కాకం (Kaakam)',
    elementTe: 'అగ్ని',
    natureTe: 'చురుకుదనం, సంభాషణ, త్వరగా మారి పని చేయగల శక్తి',
    shuklaNakshatras: [12, 13, 14, 15, 16],
  },
  {
    id: 'cock',
    nameTe: 'కోడి',
    nameEn: 'Cock',
    tamilTe: 'సేవల్ (Seval)',
    elementTe: 'వాయువు',
    natureTe: 'ధైర్యం, ఉదయకాల ప్రారంభాలు, స్పష్టమైన నిర్ణయాలు',
    shuklaNakshatras: [17, 18, 19, 20, 21],
  },
  {
    id: 'peacock',
    nameTe: 'నెమలి',
    nameEn: 'Peacock',
    tamilTe: 'మయిల్ (Mayil)',
    elementTe: 'ఆకాశం',
    natureTe: 'ప్రదర్శన, ఆకర్షణ, ఒప్పించే శక్తి, మంచి రూపం',
    shuklaNakshatras: [22, 23, 24, 25, 26, 27],
  },
];

export interface PanchaPakshiReport {
  pakshaTe: 'శుక్లపక్షం' | 'కృష్ణపక్షం';
  pakshaEn: 'Shukla' | 'Krishna';
  tithiNumber: number;
  nakshatraNumber: number;
  nakshatraNameTe: string;
  bird: PanchaPakshiBird;
  /** ఈ నక్షత్రం శుక్లపక్షంలో ఏ పక్షి అవుతుంది (పోలిక కోసం) */
  shuklaBirdTe: string;
  /** ఈ నక్షత్రం కృష్ణపక్షంలో ఏ పక్షి అవుతుంది */
  krishnaBirdTe: string;
  /** పుటలో చూపించే 5 పక్షుల నక్షత్ర శ్రేణి (శుక్లం + కృష్ణం) */
  table: Array<{ bird: PanchaPakshiBird; shuklaRangeTe: string; krishnaRangeTe: string }>;
  methodTe: string;
  cautionTe: string;
}

/** 1–27 నక్షత్రాల పేర్లు (తెలుగు) — ఇండెక్స్ 0 = అశ్విని */
const NAKSHATRA_NAMES_TE = [
  'అశ్విని', 'భరణి', 'కృత్తిక', 'రోహిణి', 'మృగశిర', 'ఆర్ద్ర', 'పునర్వసు', 'పుష్యమి', 'ఆశ్లేష',
  'మఘ', 'పూర్వాఫల్గుణి', 'ఉత్తరాఫల్గుణి', 'హస్త', 'చిత్త', 'స్వాతి', 'విశాఖ', 'అనూరాధ', 'జ్యేష్ఠ',
  'మూల', 'పూర్వాషాఢ', 'ఉత్తరాషాఢ', 'శ్రవణం', 'ధనిష్ఠ', 'శతభిష', 'పూర్వాభాద్ర', 'ఉత్తరాభాద్ర', 'రేవతి',
];

/** శుక్లపక్షంలో నక్షత్ర సంఖ్య → పక్షి */
const birdForShukla = (nak: number): PanchaPakshiId => {
  const found = PANCHA_PAKSHI_BIRDS.find((b) => b.shuklaNakshatras.includes(nak));
  return found?.id ?? 'vulture';
};

/** కృష్ణపక్షంలో: అదే క్రమం రేవతి నుంచి వెనక్కి — 28 − నక్షత్ర సంఖ్య తో శుక్ల స్థానానికి మారుస్తాం. */
const birdForKrishna = (nak: number): PanchaPakshiId => birdForShukla(28 - nak);

const birdById = (id: PanchaPakshiId) => PANCHA_PAKSHI_BIRDS.find((b) => b.id === id)!;

const rangeText = (nums: number[]) =>
  nums.length === 0
    ? '—'
    : `${NAKSHATRA_NAMES_TE[nums[0] - 1]} – ${NAKSHATRA_NAMES_TE[nums[nums.length - 1] - 1]}`;

/**
 * జాతక చక్రం నుంచి జన్మ పక్షి.
 * పక్షం = సూర్య-చంద్ర దూరం (0–180 = శుక్లం, 180–360 = కృష్ణం).
 */
export function computePanchaPakshi(chart: any): PanchaPakshiReport {
  const planets: any[] = chart?.planets ?? [];
  const moon = planets.find((p) => String(p.id).toLowerCase() === 'moon');
  const sun = planets.find((p) => String(p.id).toLowerCase() === 'sun');
  const moonLon = Number(moon?.siderealLon ?? 0);
  const sunLon = Number(sun?.siderealLon ?? 0);
  const elongation = ((moonLon - sunLon) % 360 + 360) % 360;
  const isShukla = elongation < 180;

  const nakshatraNumber = Math.min(27, Math.max(1, Math.floor(moonLon / (360 / 27)) + 1));
  const tithiNumber = Math.floor(elongation / 12) + 1;

  const shuklaId = birdForShukla(nakshatraNumber);
  const krishnaId = birdForKrishna(nakshatraNumber);
  const bird = birdById(isShukla ? shuklaId : krishnaId);

  const table = PANCHA_PAKSHI_BIRDS.map((b) => {
    const krishnaNums = PANCHA_PAKSHI_BIRDS.flatMap((x) =>
      x.shuklaNakshatras.map((n) => ({ n, id: birdForKrishna(n) }))
    )
      .filter((x) => x.id === b.id)
      .map((x) => x.n)
      .sort((a, b2) => a - b2);
    return {
      bird: b,
      shuklaRangeTe: rangeText(b.shuklaNakshatras),
      krishnaRangeTe: rangeText(krishnaNums),
    };
  });

  return {
    pakshaTe: isShukla ? 'శుక్లపక్షం' : 'కృష్ణపక్షం',
    pakshaEn: isShukla ? 'Shukla' : 'Krishna',
    tithiNumber,
    nakshatraNumber,
    nakshatraNameTe: NAKSHATRA_NAMES_TE[nakshatraNumber - 1],
    bird,
    shuklaBirdTe: birdById(shuklaId).nameTe,
    krishnaBirdTe: birdById(krishnaId).nameTe,
    table,
    methodTe:
      'జన్మ పక్షి = జన్మ నక్షత్రం + జన్మ పక్షం. శుక్లపక్షంలో పట్టిక ప్రకారం నేరుగా; కృష్ణపక్షంలో అదే క్రమాన్ని రేవతి నుంచి వెనక్కి లెక్కిస్తారు (పంచపక్షి శాస్త్రం).',
    cautionTe:
      'కొన్ని ప్రాంతీయ పంచాంగాలు సరిహద్దు నక్షత్రాలను (16/17, 21/22) కొద్దిగా భిన్నంగా కేటాయిస్తాయి. కుటుంబ పంచాంగంలో ఇదివరకే పక్షి నిర్ణయమై ఉంటే దాన్నే కొనసాగించడం ఆచారం.',
  };
}
