/**
 * granthaPageMap.ts — ముద్రణా గ్రంథ పుట చిట్టా (single source of truth)
 * ---------------------------------------------------------------------------
 * విషయ సూచిక (TOC), PDF బుక్‌మార్క్‌లు, పుట సంఖ్యలు — మూడూ ఇక్కడినుంచే వస్తాయి.
 * ఒక పుటను జోడించినా తీసినా ఈ శ్రేణిని మార్చితే సరిపోతుంది; పుట నంబర్లు,
 * TOC, బుక్‌మార్క్‌లు, `verify:jathaka` గేట్ — అన్నీ తమంతట తాము సరిపోతాయి.
 *
 * క్రమం: LifeSign `astro vision.pdf` విభాగ క్రమాన్ని అనుసరిస్తుంది
 * (ప్రవేశిక → పంచాంగం → జన్మ వివరాలు → ప్రాథమిక గణనలు → ఉపగ్రహాలు → జైమిని →
 *  షోడశవర్గ → అష్టకవర్గం → దశలు → విశ్లేషణ → యోగాలు → 12 భావాలు →
 *  భుక్తి ఫలాలు → దోషాలు → పరిహారాలు → గోచారం → శుభ కాలాలు → అష్టకవర్గ ఫలాలు).
 * మూలం: `granthaOrder.ts` (PAGE_KEY_ORDER) — రెండూ ఒకే క్రమంలో ఉండాలి.
 *
 * `num` = PDF లో పుట క్రమ సంఖ్య (1 ఆధారితం). `id` = HTML యాంకర్ (grantha-pN).
 * `titleEn` = PDF outline కోసం ASCII శీర్షిక (jsPDF బుక్‌మార్క్‌లు UTF-16
 * ఎన్‌కోడింగ్ చేయవు — తెలుగు అక్షరాలు పాడవుతాయి; అందుకే ఆంగ్లం).
 */

export interface GranthaPageMeta {
  /** PDF పుట క్రమ సంఖ్య — 1 ఆధారితం, ఖాళీ లేకుండా 1…N */
  num: number;
  /** HTML యాంకర్ id */
  id: string;
  /** విషయ సూచికలో తెలుగు శీర్షిక */
  titleTe: string;
  /** PDF బుక్‌మార్క్ శీర్షిక (ASCII మాత్రమే) */
  titleEn: string;
  /** గ్రంథ భాగం (అధ్యాయ సమూహం) */
  partTe: string;
  /** PDF బుక్‌మార్క్ భాగ-శీర్షిక (ASCII) */
  partEn: string;
}

export const GRANTHA_PAGES: readonly GranthaPageMeta[] = [
  {
    num: 1,
    id: 'grantha-p1',
    titleTe: 'ముఖచిత్రం — శ్రీ గణేశ స్తుతి · గ్రంథ నామం · జాతక పరిచయం',
    titleEn: '1. Cover - Ganesha Invocation, Book Title, Chart Identity',
    partTe: 'ముఖచిత్రం (Cover)',
    partEn: 'Cover',
  },
  {
    num: 2,
    id: 'grantha-p2',
    titleTe: 'ముఖపత్రం · స్వస్తిశ్రీ · పంచాంగం · D1 & D9 · గ్రహ స్ఫుటాలు',
    titleEn: '2. Mukhapatram - Swasti Sri, Panchanga, D1 & D9, Sphutas',
    partTe: '1 · ప్రవేశిక · పంచాంగం · జన్మ వివరాలు',
    partEn: '1 · Introduction, Panchanga, First Page',
  },
  {
    num: 3,
    id: 'grantha-p3',
    titleTe: 'ఒక్క చూపులో సమాధానాలు — 19 ప్రశ్నలకు ఈ జాతకం ఇచ్చే ఉత్తరం',
    titleEn: '3. Answers at a Glance - 19 life questions answered',
    partTe: 'పఠన సహాయాలు (మనవి)',
    partEn: 'Reading Aids',
  },
  {
    num: 4,
    id: 'grantha-p4',
    titleTe: 'ఒక్క చూపులో — మీ జాతకం 16 ముఖ్య అంకెలు',
    titleEn: '4. At a Glance - 16 Key Numbers of the Chart',
    partTe: 'పఠన సహాయాలు (మనవి)',
    partEn: 'Reading Aids',
  },
  {
    num: 5,
    id: 'grantha-p5',
    titleTe: 'విషయ సూచిక (Table of Contents)',
    titleEn: '5. Table of Contents',
    partTe: 'పఠన సహాయాలు (మనవి)',
    partEn: 'Reading Aids',
  },
  {
    num: 6,
    id: 'grantha-p6',
    titleTe: 'పఠన మార్గదర్శిని — మీ ప్రశ్నకు సమాధానం ఏ పుటలో',
    titleEn: '6. Reading Guide - Question to Page Index',
    partTe: 'పఠన సహాయాలు (మనవి)',
    partEn: 'Reading Aids',
  },
  {
    num: 7,
    id: 'grantha-p7',
    titleTe: 'శ్రీపతి భావ చలితం · రాశి కుండలి · 11 ఉపగ్రహాలు · పంచధా మైత్రి',
    titleEn: '7. Sripati Bhava Chalita, Rasi Kundali, 11 Upagrahas, Panchadha Maitri',
    partTe: '2 · ప్రాథమిక గణనలు',
    partEn: '2 · Basic Calculations',
  },
  {
    num: 8,
    id: 'grantha-p8',
    titleTe: 'సాయన (ఖగోళ) రేఖాంశాలు — నిరయన తులన · అయనాంశ',
    titleEn: '8. Sayana (Tropical) Longitudes vs Nirayana',
    partTe: '2 · ప్రాథమిక గణనలు',
    partEn: '2 · Basic Calculations',
  },
  {
    num: 9,
    id: 'grantha-p9',
    titleTe: 'మైత్రి త్రయం — స్థిర · తాత్కాలిక · పంచధా మైత్రి',
    titleEn: '9. Maitri Trio - Permanent, Temporal and Panchadha Friendship',
    partTe: '2 · ప్రాథమిక గణనలు',
    partEn: '2 · Basic Calculations',
  },
  {
    num: 10,
    id: 'grantha-p10',
    titleTe: 'ఉపగ్రహ గణాలు — ధూమాది · గుళికాది · రాశి చక్రం',
    titleEn: '10. Upagraha Groups - Dhumadi and Gulikadi',
    partTe: '3 · ఉపగ్రహాలు',
    partEn: '3 · Upagrahas',
  },
  {
    num: 11,
    id: 'grantha-p11',
    titleTe: 'జైమిని కారకులు · చరదశ · 22వ ద్రేక్కాణ · పాప సామ్యం · సాడే సాతి',
    titleEn: '11. Jaimini Karakas, Chara Dasha, 22nd Drekkana, Papa Samya, Sade Sati',
    partTe: '4 · జైమిని పద్ధతి',
    partEn: '4 · Jaimini System',
  },
  {
    num: 12,
    id: 'grantha-p12',
    titleTe: 'షడ్వర్గ కుండలులు (D2 · D3 · D4 · D7 · D10 · D12) · వైశేషికాంశ',
    titleEn: '12. Six Divisional Varga Kundalis (D2-D12), Vaiseshikamsa',
    partTe: '5 · షోడశవర్గ',
    partEn: '5 · Shodasavarga',
  },
  {
    num: 13,
    id: 'grantha-p13',
    titleTe: 'షోడశవర్గ చక్రాలు I — D16 · D20 · D24 · D27 · D30',
    titleEn: '13. Shodasavarga Charts I - D16, D20, D24, D27, D30',
    partTe: '5 · షోడశవర్గ',
    partEn: '5 · Shodasavarga',
  },
  {
    num: 14,
    id: 'grantha-p14',
    titleTe: 'షోడశవర్గ చక్రాలు II — D40 · D45 · D60 · వర్గ లగ్నాధిపతులు',
    titleEn: '14. Shodasavarga Charts II - D40, D45, D60 and Varga Lords',
    partTe: '5 · షోడశవర్గ',
    partEn: '5 · Shodasavarga',
  },
  {
    num: 15,
    id: 'grantha-p15',
    titleTe: 'షోడశవర్గ పట్టిక — 10 గ్రహాలు × 16 వర్గాలు (రాశి · గౌరవం · భావం)',
    titleEn: '15. Shodasavarga Table - 10 bodies x 16 vargas',
    partTe: '5 · షోడశవర్గ',
    partEn: '5 · Shodasavarga',
  },
  {
    num: 16,
    id: 'grantha-p16',
    titleTe: 'భిన్నాష్టకవర్గం 7×12 · శోధ్య పిండ · సుదర్శన చక్రం',
    titleEn: '16. Bhinnashtakavarga 7x12, Sodhya Pinda, Sudarshana Chakra',
    partTe: '6 · అష్టకవర్గం',
    partEn: '6 · Ashtaka Varga',
  },
  {
    num: 17,
    id: 'grantha-p17',
    titleTe: 'ప్రస్థార అష్టకవర్గ పట్టిక I — సూర్య · చంద్ర · కుజ · బుధ',
    titleEn: '17. Prasthara Ashtakavarga Table I - Sun, Moon, Mars, Mercury',
    partTe: '6 · అష్టకవర్గం',
    partEn: '6 · Ashtaka Varga',
  },
  {
    num: 18,
    id: 'grantha-p18',
    titleTe: 'ప్రస్థార అష్టకవర్గ పట్టిక II — గురు · శుక్ర · శని',
    titleEn: '18. Prasthara Ashtakavarga Table II - Jupiter, Venus, Saturn',
    partTe: '6 · అష్టకవర్గం',
    partEn: '6 · Ashtaka Varga',
  },
  {
    num: 19,
    id: 'grantha-p19',
    titleTe: '81 మహాదశా–భుక్తి మాతృక — ఖచ్చిత తేదీలతో',
    titleEn: '19. 81 Mahadasha-Bhukti Matrix with Exact Dates',
    partTe: '7 · దశా కాలాలు',
    partEn: '7 · Dasa Periods',
  },
  {
    num: 20,
    id: 'grantha-p20',
    titleTe: 'గ్రహ అవస్థలు — బాలాది · దీప్తాది · జాగ్రదాది · గ్రహ యుద్ధం · అస్తంగతం',
    titleEn: '20. Graha Avastha - Baladi, Deeptadi, Jagradadi, War, Combustion',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 21,
    id: 'grantha-p21',
    titleTe: 'షడ్బలం · ఇష్ట/కష్ట ఫలం · 12 భావ బలాలు',
    titleEn: '21. Shadbala, Ishta/Kashta Phala, Bhava Bala, Avasthas',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 22,
    id: 'grantha-p22',
    titleTe: 'దృక్ బలం — గ్రహ దృష్టి & భావ దృక్ బలం',
    titleEn: '22. Drikbala - Planetary and Bhava Aspect Strength',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 23,
    id: 'grantha-p23',
    titleTe: 'ద్వాదశ భావ సూక్ష్మ విచారం I — భావాలు 1–6 (ఆధారం · అధిపతి · నివాసులు · దృష్టి · బలం · కాలం)',
    titleEn: '23. Dwadasa Bhava Sookshma Vichara I - Houses 1-6',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 24,
    id: 'grantha-p24',
    titleTe: 'ద్వాదశ భావ సూక్ష్మ విచారం II — భావాలు 7–12 (ఆధారం · అధిపతి · నివాసులు · దృష్టి · బలం · కాలం)',
    titleEn: '24. Dwadasa Bhava Sookshma Vichara II - Houses 7-12',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 25,
    id: 'grantha-p25',
    titleTe: 'నవగ్రహ సూక్ష్మ విచారం I — సూర్యుడు · చంద్రుడు · కుజుడు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)',
    titleEn: '25. Navagraha Sookshma Vichara I - Sun, Moon, Mars',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 26,
    id: 'grantha-p26',
    titleTe: 'నవగ్రహ సూక్ష్మ విచారం II — బుధుడు · గురువు · శుక్రుడు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)',
    titleEn: '26. Navagraha Sookshma Vichara II - Mercury, Jupiter, Venus',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 27,
    id: 'grantha-p27',
    titleTe: 'నవగ్రహ సూక్ష్మ విచారం III — శని · రాహువు · కేతువు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)',
    titleEn: '27. Navagraha Sookshma Vichara III - Saturn, Rahu, Ketu',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 28,
    id: 'grantha-p28',
    titleTe: 'నవగ్రహ వ్యక్తిగత ఫలాలు — భాగం 1 (సూర్యుడు … గురువు)',
    titleEn: '28. Navagraha Individual Predictions, Part 1 (Sun to Jupiter)',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 29,
    id: 'grantha-p29',
    titleTe: 'నవగ్రహ ఫలాలు — భాగం 2 (శుక్రుడు … కేతువు) · వివాహ/వృత్తి నీలనా',
    titleEn: '29. Navagraha Predictions, Part 2 (Venus to Ketu), Marriage & Career',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 30,
    id: 'grantha-p30',
    titleTe: 'సూక్ష్మ నాడీ విచారం — కేపీ సబ్-లార్డ్ · పరివర్తన · బాధక-మారక',
    titleEn: '30. Sookshma Nadi - KP Sub-Lords, Parivartana, Badhaka-Maraka',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 31,
    id: 'grantha-p31',
    titleTe: 'సప్త-సంప్రదాయ సమన్వయం — 12 భావాలు × 7 పద్ధతులు',
    titleEn: '31. Sapta-Sampradaya Samanvaya (7 schools x 12 houses)',
    partTe: '8 · విశ్లేషణ',
    partEn: '8 · Analysis',
  },
  {
    num: 32,
    id: 'grantha-p32',
    titleTe: 'యోగ విచారం — ప్రతి యోగానికి ఆధారం · బలం · ఫలం',
    titleEn: '32. Yoga Vichara - Evidence, Strength and Fruit of Every Yoga',
    partTe: '9 · యోగాలు',
    partEn: '9 · Yogas',
  },
  {
    num: 33,
    id: 'grantha-p33',
    titleTe: 'ద్వాదశ భావ ఫలితాలు · సూత్ర ఆధారాలు',
    titleEn: '33. Dwadasa Bhava Phalitalu, Twelve Grantha Citations',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 34,
    id: 'grantha-p34',
    titleTe: 'ద్వాదశ భావ విస్తరం — 1. తను / లగ్న భావం (దేహం · కీర్తి · వ్యక్తిత్వం · ఆరోగ్యం)',
    titleEn: '34. Bhava Expansion 1 - Self and Lagna',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 35,
    id: 'grantha-p35',
    titleTe: 'ద్వాదశ భావ విస్తరం — 2. ధన / కుటుంబ భావం (ధనం · వాక్కు · కుటుంబం · ఆహారం)',
    titleEn: '35. Bhava Expansion 2 - Wealth and Family',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 36,
    id: 'grantha-p36',
    titleTe: 'ద్వాదశ భావ విస్తరం — 3. సహజ / పరాక్రమ భావం (సహోదరులు · ధైర్యం · ప్రయత్నం · యాత్ర)',
    titleEn: '36. Bhava Expansion 3 - Siblings and Valour',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 37,
    id: 'grantha-p37',
    titleTe: 'ద్వాదశ భావ విస్తరం — 4. సుఖ / మాతృ భావం (గృహం · భూమి · విద్య · తల్లి)',
    titleEn: '37. Bhava Expansion 4 - Home and Mother',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 38,
    id: 'grantha-p38',
    titleTe: 'ద్వాదశ భావ విస్తరం — 5. సుత / విద్యా భావం (సంతానం · బుద్ధి · పూర్వ పుణ్యం)',
    titleEn: '38. Bhava Expansion 5 - Children and Learning',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 39,
    id: 'grantha-p39',
    titleTe: 'ద్వాదశ భావ విస్తరం — 6. శత్రు / రోగ భావం (శత్రువులు · రోగం · రుణం · పోటీ)',
    titleEn: '39. Bhava Expansion 6 - Enemies and Disease',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 40,
    id: 'grantha-p40',
    titleTe: 'ద్వాదశ భావ విస్తరం — 7. కళత్ర / భాగ్య భావం (వివాహం · భాగస్వామి · వ్యాపారం)',
    titleEn: '40. Bhava Expansion 7 - Marriage and Fortune',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 41,
    id: 'grantha-p41',
    titleTe: 'ద్వాదశ భావ విస్తరం — 8. ఆయుర్ / మారక భావం (ఆయుష్షు · మారకం · గూఢ విద్య · మార్పులు)',
    titleEn: '41. Bhava Expansion 8 - Longevity and Transformation',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 42,
    id: 'grantha-p42',
    titleTe: 'ద్వాదశ భావ విస్తరం — 9. భాగ్య / ధర్మ భావం (భాగ్యం · గురువు · ధర్మం · దూర ప్రయాణం)',
    titleEn: '42. Bhava Expansion 9 - Luck and Dharma',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 43,
    id: 'grantha-p43',
    titleTe: 'ద్వాదశ భావ విస్తరం — 10. కర్మ / వృత్తి భావం (వృత్తి · కీర్తి · అధికారం · తండ్రి)',
    titleEn: '43. Bhava Expansion 10 - Career and Fame',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 44,
    id: 'grantha-p44',
    titleTe: 'ద్వాదశ భావ విస్తరం — 11. లాభ భావం (ఆదాయం · లాభం · స్నేహితులు · కోరికలు)',
    titleEn: '44. Bhava Expansion 11 - Income and Gains',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 45,
    id: 'grantha-p45',
    titleTe: 'ద్వాదశ భావ విస్తరం — 12. వ్యయ భావం (వ్యయం · మోక్షం · విదేశం · ఏకాంతం)',
    titleEn: '45. Bhava Expansion 12 - Expenses and Moksha',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 46,
    id: 'grantha-p46',
    titleTe: 'జీవిత విస్తర — ప్రతి జీవన రంగం లోతైన విచారం',
    titleEn: '46. Jeevita Vistara - Deep Reading of Every Life Domain',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 47,
    id: 'grantha-p47',
    titleTe: 'గ్రహ సహాయకులు — ఏ గ్రహం ఏ జీవన రంగానికి తోడ్పడుతుంది',
    titleEn: '47. Graha Sahayaka - Which Planet Supports Which Life Area',
    partTe: '10 · సాధారణ ఫలితాలు — 12 భావాలు',
    partEn: '10 · General Predictions',
  },
  {
    num: 48,
    id: 'grantha-p48',
    titleTe: 'జననం–100 సం. జీవన యుగాలు · 9 మహాదశా ఫలాలు',
    titleEn: '48. Birth-to-100 Life Epochs, Nine Mahadasha Phalas',
    partTe: '11 · దశా / భుక్తి ఫలితాలు',
    partEn: '11 · Dasa / Bhukti Predictions',
  },
  {
    num: 49,
    id: 'grantha-p49',
    titleTe: 'వింశోత్తరి భుక్తి ఫలాలు I (1–3 మహాదశలు · 27 భుక్తులు)',
    titleEn: '49. Vimsottari Bhukti Phala I (MD 1-3, 27 bhuktis)',
    partTe: '11 · దశా / భుక్తి ఫలితాలు',
    partEn: '11 · Dasa / Bhukti Predictions',
  },
  {
    num: 50,
    id: 'grantha-p50',
    titleTe: 'వింశోత్తరి భుక్తి ఫలాలు II (4–6 మహాదశలు · 27 భుక్తులు)',
    titleEn: '50. Vimsottari Bhukti Phala II (MD 4-6, 27 bhuktis)',
    partTe: '11 · దశా / భుక్తి ఫలితాలు',
    partEn: '11 · Dasa / Bhukti Predictions',
  },
  {
    num: 51,
    id: 'grantha-p51',
    titleTe: 'వింశోత్తరి భుక్తి ఫలాలు III (7–9 మహాదశలు · 27 భుక్తులు)',
    titleEn: '51. Vimsottari Bhukti Phala III (MD 7-9, 27 bhuktis)',
    partTe: '11 · దశా / భుక్తి ఫలితాలు',
    partEn: '11 · Dasa / Bhukti Predictions',
  },
  {
    num: 52,
    id: 'grantha-p52',
    titleTe: 'దోష సూక్ష్మ పరిశీలన — ఏర్పడ్డాయా · భంగం ఉందా · ప్రభావం · పరిహారం · కాలం',
    titleEn: '52. Dosha Sookshma Pariseelana - Evidence, Cancellation, Remedy',
    partTe: '12 · గ్రహ దోషాలు',
    partEn: '12 · Graha Dosha',
  },
  {
    num: 53,
    id: 'grantha-p53',
    titleTe: 'ఆరు జీవన స్తంభాలు · దోష పరీక్ష · నవగ్రహ పరిహారాలు · కొలోఫోన్',
    titleEn: '53. Six Life Pillars, Dosha Pariksha, Nine Remedies, Colophon',
    partTe: '13 · పరిహారాలు',
    partEn: '13 · Remedies',
  },
  {
    num: 54,
    id: 'grantha-p54',
    titleTe: 'గోచార ఫలం — నడుస్తున్న గ్రహ సంచారం · సాడే సాతి · వేధ',
    titleEn: '54. Gochara Phala - Current Transits, Sade Sati, Vedha',
    partTe: '14 · గోచార ఫలం',
    partEn: '14 · Transit Forecast',
  },
  {
    num: 55,
    id: 'grantha-p55',
    titleTe: 'తాజిక వర్షఫలం · 12 నెలల ఫల పంచాంగం',
    titleEn: '55. Tajika Varshaphala, Twelve-Month Forecast Calendar',
    partTe: '14 · గోచార ఫలం',
    partEn: '14 · Transit Forecast',
  },
  {
    num: 56,
    id: 'grantha-p56',
    titleTe: 'దశా × గోచార సమన్వయం — రాబోయే 12 నెలలు · ప్రత్యంతర దశలు',
    titleEn: '56. Dasha x Gochara Samanvaya - Next 12 months, Pratyantar dashas',
    partTe: '15 · శుభ కాలాలు',
    partEn: '15 · Favourable Periods',
  },
  {
    num: 57,
    id: 'grantha-p57',
    titleTe: 'శుభ ముహూర్తాలు & శుభ దిక్కులు — ఈ జాతకుడికి కచ్చితమైన తేదీలు',
    titleEn: '57. Auspicious Muhurtas and Favorable Directions (dated)',
    partTe: '15 · శుభ కాలాలు',
    partEn: '15 · Favourable Periods',
  },
  {
    num: 58,
    id: 'grantha-p58',
    titleTe: 'అష్టకవర్గ భావ ఫలాలు & అవకహడా చక్రం',
    titleEn: '58. Ashtakavarga Bhava Phala & Avakahada Chakra',
    partTe: '16 · అష్టకవర్గ ఫలితాలు',
    partEn: '16 · AshtakaVarga Predictions',
  },
  {
    num: 59,
    id: 'grantha-p59',
    titleTe: 'గణన పద్ధతి — ప్రతి అంకె ఎలా లెక్కించబడింది',
    titleEn: '59. Method Appendix - How Each Number Is Computed',
    partTe: '17 · అనుబంధాలు (మనవి)',
    partEn: '17 · Appendices',
  },
  {
    num: 60,
    id: 'grantha-p60',
    titleTe: 'పండితుడి వ్యాఖ్యలు · సిఫారసులు · తదుపరి చర్యలు (గ్రంథకర్త స్వహస్త లేఖ)',
    titleEn: '60. Pandit Remarks - Handwritten-style Notes Page',
    partTe: '17 · అనుబంధాలు (మనవి)',
    partEn: '17 · Appendices',
  },
  {
    num: 61,
    id: 'grantha-p61',
    titleTe: 'పంచపక్షి — జన్మ పక్షి నిర్ణయం (నక్షత్రం · పక్షం · ఐదు పక్షుల పట్టిక)',
    titleEn: '61. Pancha Pakshi - Birth Bird Determination',
    partTe: '17 · అనుబంధాలు (మనవి)',
    partEn: '17 · Appendices',
  },
];

/** పుస్తకంలో మొత్తం పుటలు (క్రమం మార్చినా ఇది తనంతట తాను సరిపోతుంది). */
export const GRANTHA_PAGE_COUNT = GRANTHA_PAGES.length;

/** పుట సంఖ్య → HTML యాంకర్ id */
export const granthaAnchor = (num: number) => `grantha-p${num}`;

/** పుట id → పుట సంఖ్య (తెలియని id కి 0) */
export const pageNumOf = (id: string) =>
  GRANTHA_PAGES.find((p) => p.id === id)?.num ?? 0;

/** విషయ సూచిక కోసం భాగాల వారీగా గ్రూపింగ్ */
export const granthaPartsTe = (): { partTe: string; pages: GranthaPageMeta[] }[] => {
  const out: { partTe: string; pages: GranthaPageMeta[] }[] = [];
  for (const p of GRANTHA_PAGES) {
    if (p.titleTe.includes('విషయ సూచిక')) continue; // సూచికను తనలో తాను చూపము
    const last = out[out.length - 1];
    if (last && last.partTe === p.partTe) last.pages.push(p);
    else out.push({ partTe: p.partTe, pages: [p] });
  }
  return out;
};
