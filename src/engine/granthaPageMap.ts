/**
 * granthaPageMap.ts — ముద్రణా గ్రంథ పుట చిట్టా (single source of truth)
 * ---------------------------------------------------------------------------
 * విషయ సూచిక (TOC), PDF బుక్‌మార్క్‌లు, పుట సంఖ్యలు — మూడూ ఇక్కడినుంచే వస్తాయి.
 * ఒక పుటను జోడించినా తీసినా ఈ శ్రేణిని మార్చితే సరిపోతుంది; పుట నంబర్లు,
 * TOC, బుక్‌మార్క్‌లు, `verify:jathaka` గేట్ — అన్నీ తమంతట తాము సరిపోతాయి.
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
    titleTe: 'ముఖపత్రం · స్వస్తిశ్రీ · పంచాంగం · D1 & D9 · గ్రహ స్ఫుటాలు',
    titleEn: '1. Mukhapatram - Swasti Sri, Panchanga, D1 & D9, Sphutas',
    partTe: 'ప్రథమ భాగం · మూల కుండలి',
    partEn: 'Part I · Foundation Chart',
  },
  {
    num: 2,
    id: 'grantha-p2',
    titleTe: 'విషయ సూచిక (Table of Contents)',
    titleEn: '2. Table of Contents',
    partTe: 'ప్రథమ భాగం · మూల కుండలి',
    partEn: 'Part I · Foundation Chart',
  },
  {
    num: 3,
    id: 'grantha-p3',
    titleTe: 'ఒక్క చూపులో సమాధానాలు — 19 ప్రశ్నలకు ఈ జాతకం ఇచ్చే ఉత్తరం',
    titleEn: '3. Answers at a Glance - 19 life questions answered',
    partTe: 'ప్రథమ భాగం · మూల కుండలి',
    partEn: 'Part I · Core Chart',
  },
  {
    num: 4,
    id: 'grantha-p4',
    titleTe: 'శ్రీపతి భావ చలితం · రాశి కుండలి · 11 ఉపగ్రహాలు · పంచధా మైత్రి',
    titleEn: '4. Sripati Bhava Chalita, Rasi Kundali, 11 Upagrahas, Panchadha Maitri',
    partTe: 'ప్రథమ భాగం · మూల కుండలి',
    partEn: 'Part I · Foundation Chart',
  },
  {
    num: 5,
    id: 'grantha-p5',
    titleTe: 'షడ్వర్గ కుండలులు (D2 · D3 · D4 · D7 · D10 · D12) · వైశేషికాంశ',
    titleEn: '5. Six Divisional Varga Kundalis (D2-D12), Vaiseshikamsa',
    partTe: 'ప్రథమ భాగం · మూల కుండలి',
    partEn: 'Part I · Foundation Chart',
  },
  {
    num: 6,
    id: 'grantha-p6',
    titleTe: 'గ్రహ అవస్థలు — బాలాది · దీప్తాది · జాగ్రదాది · గ్రహ యుద్ధం · అస్తంగతం',
    titleEn: '6. Graha Avastha - Baladi, Deeptadi, Jagradadi, War, Combustion',
    partTe: 'ద్వితీయ భాగం · బల విచారణ',
    partEn: 'Part II · Strength Analysis',
  },
  {
    num: 7,
    id: 'grantha-p7',
    titleTe: 'షడ్బలం · ఇష్ట/కష్ట ఫలం · 12 భావ బలాలు',
    titleEn: '7. Shadbala, Ishta/Kashta Phala, Bhava Bala, Avasthas',
    partTe: 'ద్వితీయ భాగం · బల విచారణ',
    partEn: 'Part II · Strength Analysis',
  },
  {
    num: 8,
    id: 'grantha-p8',
    titleTe: 'భిన్నాష్టకవర్గం 7×12 · శోధ్య పిండ · సుదర్శన చక్రం',
    titleEn: '8. Bhinnashtakavarga 7x12, Sodhya Pinda, Sudarshana Chakra',
    partTe: 'ద్వితీయ భాగం · బల విచారణ',
    partEn: 'Part II · Strength Analysis',
  },
  {
    num: 9,
    id: 'grantha-p9',
    titleTe: 'జైమిని కారకులు · చరదశ · 22వ ద్రేక్కాణ · పాప సామ్యం · సాడే సాతి',
    titleEn: '9. Jaimini Karakas, Chara Dasha, 22nd Drekkana, Papa Samya, Sade Sati',
    partTe: 'ద్వితీయ భాగం · బల విచారణ',
    partEn: 'Part II · Strength Analysis',
  },
  {
    num: 10,
    id: 'grantha-p10',
    titleTe: '81 మహాదశా–భుక్తి మాతృక — ఖచ్చిత తేదీలతో',
    titleEn: '10. 81 Mahadasha-Bhukti Matrix with Exact Dates',
    partTe: 'తృతీయ భాగం · కాల చక్రం',
    partEn: 'Part III · Time Wheel',
  },
  {
    num: 11,
    id: 'grantha-p11',
    titleTe: 'నవగ్రహ వ్యక్తిగత ఫలాలు — భాగం 1 (సూర్యుడు … గురువు)',
    titleEn: '11. Navagraha Individual Predictions, Part 1 (Sun to Jupiter)',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 12,
    id: 'grantha-p12',
    titleTe: 'నవగ్రహ ఫలాలు — భాగం 2 (శుక్రుడు … కేతువు) · వివాహ/వృత్తి నీలనా',
    titleEn: '12. Navagraha Predictions, Part 2 (Venus to Ketu), Marriage & Career',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 13,
    id: 'grantha-p13',
    titleTe: 'జననం–100 సం. జీవన యుగాలు · 9 మహాదశా ఫలాలు',
    titleEn: '13. Birth-to-100 Life Epochs, Nine Mahadasha Phalas',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 14,
    id: 'grantha-p14',
    titleTe: 'ద్వాదశ భావ ఫలితాలు · గ్రంథ ప్రమాణాలు',
    titleEn: '14. Dwadasa Bhava Phalitalu, Twelve Grantha Citations',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 15,
    id: 'grantha-p15',
    titleTe: 'ద్వాదశ భావ సూక్ష్మ విచారం I — భావాలు 1–6 (ఆధారం · అధిపతి · నివాసులు · దృష్టి · బలం · కాలం)',
    titleEn: '15. Dwadasa Bhava Sookshma Vichara I - Houses 1-6',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 16,
    id: 'grantha-p16',
    titleTe: 'ద్వాదశ భావ సూక్ష్మ విచారం II — భావాలు 7–12 (ఆధారం · అధిపతి · నివాసులు · దృష్టి · బలం · కాలం)',
    titleEn: '16. Dwadasa Bhava Sookshma Vichara II - Houses 7-12',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 17,
    id: 'grantha-p17',
    titleTe: 'నవగ్రహ సూక్ష్మ విచారం I — సూర్యుడు · చంద్రుడు · కుజుడు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)',
    titleEn: '17. Navagraha Sookshma Vichara I - Sun, Moon, Mars',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 18,
    id: 'grantha-p18',
    titleTe: 'నవగ్రహ సూక్ష్మ విచారం II — బుధుడు · గురువు · శుక్రుడు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)',
    titleEn: '18. Navagraha Sookshma Vichara II - Mercury, Jupiter, Venus',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 19,
    id: 'grantha-p19',
    titleTe: 'నవగ్రహ సూక్ష్మ విచారం III — శని · రాహువు · కేతువు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)',
    titleEn: '19. Navagraha Sookshma Vichara III - Saturn, Rahu, Ketu',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 20,
    id: 'grantha-p20',
    titleTe: 'దోష సూక్ష్మ పరిశీలన — ఏర్పడ్డాయా · భంగం ఉందా · ప్రభావం · పరిహారం · కాలం',
    titleEn: '20. Dosha Sookshma Pariseelana - Evidence, Cancellation, Remedy',
    partTe: 'చతుర్థ భాగం · ఫల వివరణ',
    partEn: 'Part IV · Phala Vivarana',
  },
  {
    num: 21,
    id: 'grantha-p21',
    titleTe: 'ఆరు జీవన స్తంభాలు · దోష పరీక్ష · నవగ్రహ పరిహారాలు · కొలోఫోన్',
    titleEn: '21. Six Life Pillars, Dosha Pariksha, Nine Remedies, Colophon',
    partTe: 'పంచమ భాగం · పరిహారం',
    partEn: 'Part V · Parihara & Varshaphala',
  },
  {
    num: 22,
    id: 'grantha-p22',
    titleTe: 'తాజిక వర్షఫలం · 12 నెలల ఫల పంచాంగం',
    titleEn: '22. Tajika Varshaphala, Twelve-Month Forecast Calendar',
    partTe: 'పంచమ భాగం · పరిహారం',
    partEn: 'Part V · Parihara & Varshaphala',
  },
  {
    num: 23,
    id: 'grantha-p23',
    titleTe: 'సప్త-సంప్రదాయ సమన్వయం — 12 భావాలు × 7 పద్ధతులు',
    titleEn: '23. Sapta-Sampradaya Samanvaya (7 schools x 12 houses)',
    partTe: 'షష్ఠ భాగం · పండిత విచారణ',
    partEn: 'Part VI · Pandita Vichara',
  },
  {
    num: 24,
    id: 'grantha-p24',
    titleTe: 'యోగ విచారం — ప్రతి యోగానికి ఆధారం · బలం · ఫలం',
    titleEn: '24. Yoga Vichara - Evidence, Strength and Fruit of Every Yoga',
    partTe: 'షష్ఠ భాగం · పండిత విచారణ',
    partEn: 'Part VI · Pandita Vichara',
  },
  {
    num: 25,
    id: 'grantha-p25',
    titleTe: 'అష్టకవర్గ భావ ఫలాలు & అవకహడా చక్రం',
    titleEn: '25. Ashtakavarga Bhava Phala & Avakahada Chakra',
    partTe: 'షష్ఠ భాగం · పండిత విచారణ',
    partEn: 'Part VI · Pandita Vichara',
  },
  {
    num: 26,
    id: 'grantha-p26',
    titleTe: 'సూక్ష్మ నాడీ విచారం — కేపీ సబ్-లార్డ్ · పరివర్తన · బాధక-మారక',
    titleEn: '26. Sookshma Nadi - KP Sub-Lords, Parivartana, Badhaka-Maraka',
    partTe: 'షష్ఠ భాగం · పండిత విచారణ',
    partEn: 'Part VI · Pandita Vichara',
  },
  {
    num: 27,
    id: 'grantha-p27',
    titleTe: 'జీవిత విస్తర — ప్రతి జీవన రంగం లోతైన విచారం',
    titleEn: '27. Jeevita Vistara - Deep Reading of Every Life Domain',
    partTe: 'షష్ఠ భాగం · పండిత విచారణ',
    partEn: 'Part VI · Pandita Vichara',
  },
  {
    num: 28,
    id: 'grantha-p28',
    titleTe: 'వింశోత్తరి భుక్తి ఫలాలు I (1–3 మహాదశలు · 27 భుక్తులు)',
    titleEn: '28. Vimsottari Bhukti Phala I (MD 1-3, 27 bhuktis)',
    partTe: 'సప్తమ భాగం · దశా ఫల విస్తరం',
    partEn: 'Part VII · Dasha Phala',
  },
  {
    num: 29,
    id: 'grantha-p29',
    titleTe: 'వింశోత్తరి భుక్తి ఫలాలు II (4–6 మహాదశలు · 27 భుక్తులు)',
    titleEn: '29. Vimsottari Bhukti Phala II (MD 4-6, 27 bhuktis)',
    partTe: 'సప్తమ భాగం · దశా ఫల విస్తరం',
    partEn: 'Part VII · Dasha Phala',
  },
  {
    num: 30,
    id: 'grantha-p30',
    titleTe: 'వింశోత్తరి భుక్తి ఫలాలు III (7–9 మహాదశలు · 27 భుక్తులు)',
    titleEn: '30. Vimsottari Bhukti Phala III (MD 7-9, 27 bhuktis)',
    partTe: 'సప్తమ భాగం · దశా ఫల విస్తరం',
    partEn: 'Part VII · Dasha Phala',
  },
  {
    num: 31,
    id: 'grantha-p31',
    titleTe: 'గ్రహ సహాయకులు — ఏ గ్రహం ఏ జీవన రంగానికి తోడ్పడుతుంది',
    titleEn: '31. Graha Sahayaka - Which Planet Supports Which Life Area',
    partTe: 'సప్తమ భాగం · దశా ఫల విస్తరం',
    partEn: 'Part VII · Dasha Phala',
  },
  {
    num: 32,
    id: 'grantha-p32',
    titleTe: 'దశా × గోచార సమన్వయం — రాబోయే 12 నెలలు · ప్రత్యంతర దశలు',
    titleEn: '32. Dasha x Gochara Samanvaya - Next 12 months, Pratyantar dashas',
    partTe: 'సప్తమ భాగం · దశా ఫల విస్తరం',
    partEn: 'Part VII · Dasha Phala',
  },
  {
    num: 33,
    id: 'grantha-p33',
    titleTe: 'శుభ ముహూర్తాలు & శుభ దిక్కులు — ఈ జాతకుడికి కచ్చితమైన తేదీలు',
    titleEn: '33. Auspicious Muhurtas and Favorable Directions (dated)',
    partTe: 'అష్టమ భాగం · శుభ కాలాలు',
    partEn: 'Part VIII · Muhurta',
  },
  {
    num: 34,
    id: 'grantha-p34',
    titleTe: 'గోచార ఫలం — నడుస్తున్న గ్రహ సంచారం · సాడే సాతి · వేధ',
    titleEn: '34. Gochara Phala - Current Transits, Sade Sati, Vedha',
    partTe: 'నవమ భాగం · గోచారం',
    partEn: 'Part IX · Gochara',
  },
  {
    num: 35,
    id: 'grantha-p35',
    titleTe: 'గ్రంథ మండలం — మూల ఆధార గ్రంథములు & సిద్ధాంత ప్రమాణం',
    titleEn: '35. Grantha Mandala - Source Texts & Doctrinal Standard',
    partTe: 'దశమ భాగం · మూల గ్రంథాలు',
    partEn: 'Part X · Sources',
  },
  {
    num: 36,
    id: 'grantha-p36',
    titleTe: 'గణన పద్ధతి — ప్రతి అంకె వెనుక సూత్రం & గ్రంథ ప్రమాణం',
    titleEn: '36. Method Appendix - Sutra and Source per Number',
    partTe: 'ఏకాదశ భాగం · గణన పద్ధతి',
    partEn: 'Part XI · Method',
  },
  {
    num: 37,
    id: 'grantha-p37',
    titleTe: 'ప్రామాణిక గ్రంథ సంస్కరణలు & ఉల్లేఖన విధానం (Standard Printed Editions)',
    titleEn: '37. Standard Printed Editions & Citation Policy',
    partTe: 'ద్వాదశ భాగం · ప్రామాణిక సంస్కరణలు',
    partEn: 'Part XII · Standard Editions',
  },
    {
    num: 38,
    id: 'grantha-p38',
    titleTe: 'షోడశవర్గ చక్రాలు I — D16 · D20 · D24 · D27 · D30',
    titleEn: '38. Shodasavarga Charts I - D16, D20, D24, D27, D30',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 39,
    id: 'grantha-p39',
    titleTe: 'షోడశవర్గ చక్రాలు II — D40 · D45 · D60 · వర్గ లగ్నాధిపతులు',
    titleEn: '39. Shodasavarga Charts II - D40, D45, D60 and Varga Lords',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 40,
    id: 'grantha-p40',
    titleTe: 'షోడశవర్గ పట్టిక — 10 గ్రహాలు × 16 వర్గాలు (రాశి · గౌరవం · భావం)',
    titleEn: '40. Shodasavarga Table - 10 bodies x 16 vargas',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 41,
    id: 'grantha-p41',
    titleTe: 'దృక్ బలం — గ్రహ దృష్టి & భావ దృక్ బలం',
    titleEn: '41. Drikbala - Planetary and Bhava Aspect Strength',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 42,
    id: 'grantha-p42',
    titleTe: 'సాయన (ఖగోళ) రేఖాంశాలు — నిరయన తులన · అయనాంశ',
    titleEn: '42. Sayana (Tropical) Longitudes vs Nirayana',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 43,
    id: 'grantha-p43',
    titleTe: 'ఉపగ్రహ గణాలు — ధూమాది · గుళికాది · రాశి చక్రం',
    titleEn: '43. Upagraha Groups - Dhumadi and Gulikadi',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 44,
    id: 'grantha-p44',
    titleTe: 'మైత్రి త్రయం — స్థిర · తాత్కాలిక · పంచధా మైత్రి',
    titleEn: '44. Maitri Trio - Permanent, Temporal and Panchadha Friendship',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 45,
    id: 'grantha-p45',
    titleTe: 'ప్రస్థార అష్టకవర్గ పట్టిక I — సూర్య · చంద్ర · కుజ · బుధ',
    titleEn: '45. Prasthara Ashtakavarga Table I - Sun, Moon, Mars, Mercury',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 46,
    id: 'grantha-p46',
    titleTe: 'ప్రస్థార అష్టకవర్గ పట్టిక II — గురు · శుక్ర · శని',
    titleEn: '46. Prasthara Ashtakavarga Table II - Jupiter, Venus, Saturn',
    partTe: 'అష్టమ భాగం · విస్తృత గణన పట్టికలు',
    partEn: 'Part VIII · Extended Calculation Tables',
  },
  {
    num: 47,
    id: 'grantha-p47',
    titleTe: 'ద్వాదశ భావ విస్తరం — 1. తను / లగ్న భావం (దేహం · కీర్తి · వ్యక్తిత్వం · ఆరోగ్యం)',
    titleEn: '47. Bhava Expansion 1 - Self and Lagna',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 48,
    id: 'grantha-p48',
    titleTe: 'ద్వాదశ భావ విస్తరం — 2. ధన / కుటుంబ భావం (ధనం · వాక్కు · కుటుంబం · ఆహారం)',
    titleEn: '48. Bhava Expansion 2 - Wealth and Family',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 49,
    id: 'grantha-p49',
    titleTe: 'ద్వాదశ భావ విస్తరం — 3. సహజ / పరాక్రమ భావం (సహోదరులు · ధైర్యం · ప్రయత్నం · యాత్ర)',
    titleEn: '49. Bhava Expansion 3 - Siblings and Valour',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 50,
    id: 'grantha-p50',
    titleTe: 'ద్వాదశ భావ విస్తరం — 4. సుఖ / మాతృ భావం (గృహం · భూమి · విద్య · తల్లి)',
    titleEn: '50. Bhava Expansion 4 - Home and Mother',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 51,
    id: 'grantha-p51',
    titleTe: 'ద్వాదశ భావ విస్తరం — 5. సుత / విద్యా భావం (సంతానం · బుద్ధి · పూర్వ పుణ్యం)',
    titleEn: '51. Bhava Expansion 5 - Children and Learning',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 52,
    id: 'grantha-p52',
    titleTe: 'ద్వాదశ భావ విస్తరం — 6. శత్రు / రోగ భావం (శత్రువులు · రోగం · రుణం · పోటీ)',
    titleEn: '52. Bhava Expansion 6 - Enemies and Disease',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 53,
    id: 'grantha-p53',
    titleTe: 'ద్వాదశ భావ విస్తరం — 7. కళత్ర / భాగ్య భావం (వివాహం · భాగస్వామి · వ్యాపారం)',
    titleEn: '53. Bhava Expansion 7 - Marriage and Fortune',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 54,
    id: 'grantha-p54',
    titleTe: 'ద్వాదశ భావ విస్తరం — 8. ఆయుర్ / మారక భావం (ఆయుష్షు · మారకం · గూఢ విద్య · మార్పులు)',
    titleEn: '54. Bhava Expansion 8 - Longevity and Transformation',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 55,
    id: 'grantha-p55',
    titleTe: 'ద్వాదశ భావ విస్తరం — 9. భాగ్య / ధర్మ భావం (భాగ్యం · గురువు · ధర్మం · దూర ప్రయాణం)',
    titleEn: '55. Bhava Expansion 9 - Luck and Dharma',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 56,
    id: 'grantha-p56',
    titleTe: 'ద్వాదశ భావ విస్తరం — 10. కర్మ / వృత్తి భావం (వృత్తి · కీర్తి · అధికారం · తండ్రి)',
    titleEn: '56. Bhava Expansion 10 - Career and Fame',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 57,
    id: 'grantha-p57',
    titleTe: 'ద్వాదశ భావ విస్తరం — 11. లాభ భావం (ఆదాయం · లాభం · స్నేహితులు · కోరికలు)',
    titleEn: '57. Bhava Expansion 11 - Income and Gains',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 58,
    id: 'grantha-p58',
    titleTe: 'ద్వాదశ భావ విస్తరం — 12. వ్యయ భావం (వ్యయం · మోక్షం · విదేశం · ఏకాంతం)',
    titleEn: '58. Bhava Expansion 12 - Expenses and Moksha',
    partTe: 'నవమ భాగం · ద్వాదశ భావ విస్తరం',
    partEn: 'Part IX · Twelve Bhava Expansion',
  },
  {
    num: 59,
    id: 'grantha-p59',
    titleTe: 'పండితుడి వ్యాఖ్యలు · సిఫారసులు · తదుపరి చర్యలు (గ్రంథకర్త స్వహస్త లేఖ)',
    titleEn: '59. Pandit Remarks - Handwritten-style Notes Page',
    partTe: 'దశమ భాగం · పండితుడి వ్యాఖ్యలు',
    partEn: 'Part X · Pandit Remarks',
  },
  {
    num: 60,
    id: 'grantha-p60',
    titleTe: 'పంచపక్షి — జన్మ పక్షి నిర్ణయం (నక్షత్రం · పక్షం · ఐదు పక్షుల పట్టిక)',
    titleEn: '60. Pancha Pakshi - Birth Bird Determination',
    partTe: 'ఏకాదశ భాగం · పంచపక్షి',
    partEn: 'Part XI · Pancha Pakshi',
  },
];

export const GRANTHA_PAGE_COUNT = GRANTHA_PAGES.length;

/** పుట సంఖ్య → అంకర్ */
export const granthaAnchor = (num: number) => `grantha-p${num}`;

/** పుట id → పుట సంఖ్య (తెలియని id కి 0) */
export const pageNumOf = (id: string) =>
  GRANTHA_PAGES.find((p) => p.id === id)?.num ?? 0;

/** విషయ సూచిక కోసం భాగాల వారీగా గ్రూపింగ్ */
export const granthaPartsTe = (): { partTe: string; pages: GranthaPageMeta[] }[] => {
  const out: { partTe: string; pages: GranthaPageMeta[] }[] = [];
  for (const p of GRANTHA_PAGES) {
    if (p.num === 2) continue; // సూచిక (పుట 2) ను తనలో తాను చూపము
    const last = out[out.length - 1];
    if (last && last.partTe === p.partTe) last.pages.push(p);
    else out.push({ partTe: p.partTe, pages: [p] });
  }
  return out;
};
