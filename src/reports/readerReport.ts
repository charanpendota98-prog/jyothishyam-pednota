import { calculateChart, type CompleteChartResult } from '../engine/ephemeris.ts';
import { generateTeluguSampoornaJathakam, type AppLanguage } from '../engine/teluguJathakam.ts';
import { checkChartIntegrity } from '../engine/jathakaQuality.ts';
import { computeFavourablePeriods, type FavourablePeriodsReport } from '../engine/favourablePeriodsEngine.ts';
import { parseAgentRequest, AgentValidationError } from '../agents/validation.ts';
import { planetName, signName } from '../premium/presentation.ts';

export const READER_CHAPTERS = [
  { id: 'birth', te: 'జన్మ వివరాలు', en: 'Birth details' },
  { id: 'charts', te: 'చక్రాలు & గ్రహాలు', en: 'Charts & planets' },
  { id: 'houses', te: 'మీ జాతక పరిశీలన', en: 'Your house reading' },
  { id: 'strength', te: 'గ్రహ బలాలు', en: 'Planetary strengths' },
  { id: 'patterns', te: 'యోగాలు & ప్రత్యేక అంశాలు', en: 'Yogas & special factors' },
  { id: 'periods', te: 'దశలు & అంతర్దశలు', en: 'Periods & subperiods' },
  { id: 'favourable', te: 'అనుకూల కాలాలు', en: 'Supportive periods' },
  { id: 'guidance', te: 'గమనించాల్సిన విషయాలు', en: 'Reading notes' },
] as const;
const HOUSE_TOPICS = [
  ['వ్యక్తిత్వం & స్వీయ దృక్కోణం', 'Identity & self-expression', 'వ్యక్తిత్వం, స్వీయ దృక్కోణం, సాధారణ జీవనశైలి', 'identity, self-expression and everyday approach', 'మీ నిర్ణయాలు, అలవాట్లను అనుభవంతో పరిశీలించండి; ఆరోగ్య నిర్ధారణకు జాతకం ఆధారం కాదు.', 'Review your choices and habits through lived experience; a chart is not a medical diagnosis.'],
  ['కుటుంబం & పొదుపు', 'Family & savings', 'కుటుంబ సంభాషణ, మాటతీరు, పొదుపు', 'family communication, speech and savings', 'కుటుంబంతో స్పష్టంగా మాట్లాడటం, ఆదాయానికి తగిన బడ్జెట్ ఉపయోగకరం.', 'Clear family communication and a budget matched to income are useful practical steps.'],
  ['ప్రయత్నం & నైపుణ్యాలు', 'Initiative & skills', 'స్వయంకృషి, సంభాషణ, తోబుట్టువుల సంబంధాలు', 'initiative, communication and sibling relationships', 'కొత్త నైపుణ్యాన్ని సాధనతో పెంచుకోండి; గ్రహ స్థానం ప్రయత్నానికి ప్రత్యామ్నాయం కాదు.', 'Develop skills through practice; a planetary placement cannot replace effort.'],
  ['విద్య & గృహ జీవితం', 'Education & home', 'ప్రాథమిక విద్య, నివాసం, గృహ సౌఖ్యం', 'foundational education, residence and home life', 'విద్య, ఆస్తి నిర్ణయాల్లో అర్హతలు, అవసరాలు, పత్రాలను పరిశీలించండి.', 'Assess qualifications, needs and documents when making education or property decisions.'],
  ['అభ్యాసం & సృజనాత్మకత', 'Learning & creativity', 'అభ్యాసం, సృజనాత్మకత, పిల్లలతో అనుబంధం', 'learning, creativity and relationships with children', 'క్రమమైన అభ్యాసానికి ప్రాధాన్యం ఇవ్వండి; సంతానం లేదా పెట్టుబడి ఫలితాలను ఈ భావం నిర్ధారించదు.', 'Prioritize consistent learning; this house cannot establish fertility or investment outcomes.'],
  ['పని అలవాట్లు & బాధ్యతలు', 'Work habits & responsibilities', 'దైనందిన పని, సేవ, అప్పులు, పోటీ', 'daily work, service, debt and competition', 'పని క్రమశిక్షణ, అప్పుల ప్రణాళిక ఉపయోగకరం; చికిత్సకు వైద్యుడిని సంప్రదించండి.', 'Work routines and debt planning can help; consult a clinician for medical care.'],
  ['వివాహం & భాగస్వామ్యం', 'Marriage & partnership', 'భాగస్వామ్యాలు, పరస్పర సంభాషణ, ఒప్పందాలు', 'partnerships, mutual communication and agreements', 'సమ్మతి, గౌరవం, పరస్పర అవగాహన ముఖ్యం. ఒక జాతకం వివాహ విజయాన్ని లేదా తేదీని నిర్ధారించదు.', 'Consent, respect and communication matter. One chart cannot determine marriage success or a wedding date.'],
  ['మార్పులు & ఉమ్మడి వనరులు', 'Change & shared resources', 'జీవిత మార్పులు, ఉమ్మడి వనరులు, గోప్యత', 'life changes, shared resources and privacy', 'ఉమ్మడి ఆర్థిక విషయాల్లో స్పష్టత పాటించండి. ఇక్కడ ఆయుష్షు లేదా ప్రమాద తేదీలను అంచనా వేయడం లేదు.', 'Keep shared financial arrangements clear. This reading does not estimate lifespan or accident dates.'],
  ['ఉన్నత విద్య & విలువలు', 'Higher learning & values', 'ఉన్నత విద్య, గురువులు, ప్రయాణం, వ్యక్తిగత విలువలు', 'higher learning, mentors, travel and personal values', 'ఆసక్తులు, అర్హతలు, నమ్మదగిన మార్గదర్శకత్వంతో అవకాశాలను పరిశీలించండి.', 'Explore opportunities using your interests, qualifications and reliable guidance.'],
  ['వృత్తి & సామాజిక పాత్ర', 'Career & public role', 'వృత్తి, బాధ్యత, సామాజిక పాత్ర', 'career, responsibility and public role', 'నైపుణ్యాలు, అనుభవం, అవకాశాలకు ప్రాధాన్యం ఇవ్వండి; ఈ స్థానం ఉద్యోగ హామీ కాదు.', 'Prioritize skills, experience and real opportunities; this placement is not an employment guarantee.'],
  ['లక్ష్యాలు & పరిచయ వలయం', 'Goals & networks', 'లక్ష్యాలు, స్నేహితులు, పరిచయ వలయం, ఆదాయ మార్గాలు', 'goals, friends, networks and income channels', 'సాధ్యమైన లక్ష్యాలు పెట్టుకొని పరిచయాలను బాధ్యతగా పెంచుకోండి; లాభం ఖాయం కాదు.', 'Set achievable goals and build networks responsibly; gains are not guaranteed.'],
  ['వ్యయం & విశ్రాంతి', 'Spending & rest', 'వ్యయం, విశ్రాంతి, ఏకాంతం, దూర ప్రదేశాలు', 'spending, rest, solitude and distant places', 'వ్యయాన్ని నమోదు చేయడం, విశ్రాంతికి సమయం కేటాయించడం ఉపయోగకరం; విదేశీ ప్రయాణానికి ఇది హామీ కాదు.', 'Track spending and make time for rest; this is not a guarantee of foreign travel.'],
] as const;
export interface ReaderHouse { number: number; title: string; facts: string; reading: string; practical: string; lord: string; lordHouse: number; occupants: string[] }
export interface ReaderReport {
  version: '1.0.0'; lang: AppLanguage; asOf: string; referenceUtcIso: string;
  chart: CompleteChartResult; core: ReturnType<typeof generateTeluguSampoornaJathakam>;
  houses: ReaderHouse[]; running: { maha: string; antar: string | null; prat: string | null } | null;
  favourable: FavourablePeriodsReport;
  notes: string[];
}

/** A single reader-facing projection. Never combines contradictory engine narratives,
 * rewrites calculation settings, promises events, or marks unparsed prose verified. */
export function buildReaderReport(raw: unknown): ReaderReport {
  const r = parseAgentRequest(raw);
  if (r.tradition !== 'vedic') throw new AgentValidationError(r.lang === 'te' ? 'పూర్తి తెలుగు జాతకం వైదిక పద్ధతికి అందుబాటులో ఉంది. జన్మ వివరాల్లో వైదిక పద్ధతిని ఎంచుకోండి; మీ settings మార్చలేదు.' : 'This horoscope reading requires Vedic mode. Choose it in birth details; your settings were not changed.');
  const reference = new Date(`${r.asOf}T12:00:00Z`);
  const chart = calculateChart(r.input, r.tradition, reference);
  if (checkChartIntegrity(chart).some((c) => !c.ok)) throw new Error(r.lang === 'te' ? 'గణన తనిఖీలో తేడా కనిపించింది. వివరాలు సరిచూసి మళ్లీ ప్రయత్నించండి; ఈ ఫలితాన్ని ఎగుమతి చేయలేదు.' : 'A calculation check failed. Review the birth details; this result cannot be exported.');
  const core = generateTeluguSampoornaJathakam(chart);
  const t = (en: string, te: string) => r.lang === 'te' ? te : en;
  const houses = chart.houses.map((house) => {
    const lord = chart.planets.find((p) => p.id === house.lord)!;
    const occupants = chart.planets.filter((p) => ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'].includes(p.id) && p.house === house.house).map((p) => p.id);
    const topic = HOUSE_TOPICS[house.house - 1]; const linked = HOUSE_TOPICS[lord.house - 1];
    return {
      number: house.house, title: t(topic[1], topic[0]), lord: lord.id, lordHouse: lord.house, occupants,
      facts: t(`${signName(house.signIndex, r.lang)}; lord ${planetName(lord.id, r.lang)} in house ${lord.house}. ${occupants.length ? `Occupants: ${occupants.map((id) => planetName(id, r.lang)).join(', ')}.` : 'No classical graha occupies this house.'}`, `${signName(house.signIndex, r.lang)}; అధిపతి ${planetName(lord.id, r.lang)} ${lord.house}వ భావంలో ఉన్నారు. ${occupants.length ? `ఈ భావంలోని గ్రహాలు: ${occupants.map((id) => planetName(id, r.lang)).join(', ')}.` : 'ఈ భావంలో నవగ్రహాల్లో ఏ గ్రహమూ లేదు.'}`),
      reading: t(`Traditionally this house concerns ${topic[3]}. Its lord's placement in house ${lord.house} links the reading with ${linked[3]}. This is a contextual association, not a promised outcome.`, `సాంప్రదాయంగా ఈ భావంలో ${topic[2]} అంశాలను పరిశీలిస్తారు. అధిపతి ${lord.house}వ భావంలో ఉండటం వల్ల ${linked[2]} అంశాలతో కలిపి చదువుతారు. ఇది సందర్భ సంబంధం మాత్రమే; నిర్దిష్ట ఫలితానికి హామీ కాదు.`),
      practical: t(topic[5], topic[4]),
    };
  });
  const maha = reference.getTime() < Date.parse(chart.utcIso) ? undefined : chart.dashas.find((d) => d.isCurrent);
  const antar = maha?.antardashas.find((d) => d.isCurrent);
  const prat = antar?.pratyantardashas.find((d) => d.isCurrent);
  const running = maha ? { maha: maha.lord, antar: antar?.lord ?? null, prat: prat?.lord ?? null } : null;
  const notes = [
    t('This is a traditional reading, not a guaranteed prediction. Use professional advice for medical, legal or financial decisions.', 'ఇది సాంప్రదాయ జాతక పఠనం మాత్రమే; ఫలితాలకు హామీ కాదు. వైద్య, న్యాయ, ఆర్థిక నిర్ణయాలకు నిపుణుల సలహా తీసుకోండి.'),
    t('Birth time affects Lagna and divisional charts. Recorded seconds do not establish birth-time accuracy.', 'జన్మసమయం మారితే లగ్నం, వర్గ చక్రాలు మారవచ్చు. సెకన్లు నమోదు చేశారనే కారణంతో జన్మసమయం ఖచ్చితమని చెప్పలేం.'),
    t('An empty house does not mean an absent life outcome. Strength ratios are traditional measures, not chances of success.', 'భావంలో గ్రహాలు లేకపోవడం ఆ జీవిత అంశం లేదని అర్థం కాదు. బల నిష్పత్తులు సాంప్రదాయ ప్రమాణాలు మాత్రమే; విజయావకాశ శాతాలు కావు.'),
    t('Dasha tables cover the engine’s finite cycle. Displayed boundary dates use the birth offset; active periods use the exact analysis instant. A displayed date alone is not an exact event time.', 'దశల పట్టిక గణించిన పరిమిత చక్రానికే. చూపిన సరిహద్దు తేదీలు జన్మ offset ప్రకారం; నడుస్తున్న దశ ఖచ్చిత విశ్లేషణ క్షణం ప్రకారం. తేదీ ఒక్కటే ఖచ్చిత సంఘటన సమయం కాదు.'),
    ...(!running ? [t('No active dasha covers this analysis instant: it is before birth or outside the calculated cycle. No first-period fallback was substituted.', 'ఈ విశ్లేషణ క్షణం జననానికి ముందు లేదా గణించిన దశా చక్రం వెలుపల ఉంది. ప్రస్తుత దశకు బదులు మొదటి దశను చూపలేదు.')] : []),
    ...(!chart.input.timezone ? [t('The recorded fixed UTC offset was used; historical timezone/DST rules were not inferred.', 'నమోదైన స్థిర UTC offset వాడాం; చారిత్రక timezone/DST నియమాలను ఊహించలేదు.')] : []),
    ...(chart.input.houseSystem !== 'whole_sign' ? [t('The selected house system is retained. Sign-chart boxes and computed houses can differ in this system.', 'ఎంచుకున్న భావ పద్ధతినే ఉంచాం. ఈ పద్ధతిలో రాశి చక్రపు గడులు, గణించిన భావ స్థానాలు వేరుగా ఉండవచ్చు.')] : []),
  ];
  const favourable = computeFavourablePeriods(chart, r.asOf);
  return { version: '1.0.0', lang: r.lang, asOf: r.asOf, referenceUtcIso: reference.toISOString(), chart, core, houses, running, favourable, notes };
}
export const readerGroups = <T,>(items: readonly T[], size: number): T[][] => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));
