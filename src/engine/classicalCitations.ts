/**
 * ప్రామాణిక గ్రంథ సూచిక — STANDARD EDITION CITATION REGISTRY.
 *
 * ఈ రిజిస్టరీ యాప్‌లోని ప్రతి శాస్త్రీయ ఉల్లేఖనానికి ఏకైక ప్రమాణ మూలం.
 * Every classical reference shown anywhere in the app or printed in the
 * jathakam PDF must correspond to an entry here, and every chapter number
 * cited follows the STANDARD PRINTED EDITION named below — nothing is cited
 * from memory or from unverified web lists.
 *
 * Verification policy (enforced by scripts/verify-pdf-vastu-refs.ts):
 *  1. Chapter numbers follow the named standard edition only.
 *  2. Verse (sloka) numbers are printed ONLY where externally verified
 *     against that edition (currently: Phaladeepika 26.3–8 vedha, and the
 *     Laghu Parashari 1–42 total-verse count). Everything else is cited at
 *     chapter level.
 *  3. Brihat Samhita gochara is cited at chapter level (Ch. 104) because
 *     verse numbering differs between the Bhat and other editions.
 */

export interface StandardEditionRef {
  id: string;
  granthaTe: string;
  granthaEn: string;
  authorTe: string;
  authorEn: string;
  editionTe: string;
  editionEn: string;
  chaptersUsedTe: string;
  chaptersUsedEn: string;
}

/** The standard printed editions this book's references were verified against. */
export const STANDARD_EDITIONS: StandardEditionRef[] = [
  {
    id: 'bphs',
    granthaTe: 'బృహత్ పరాశర హోరా శాస్త్రం',
    granthaEn: 'Brihat Parashara Hora Shastra (BPHS)',
    authorTe: 'మహర్షి పరాశరులు',
    authorEn: 'Maharshi Parashara',
    editionTe: 'ఆర్. సంతానం ఆంగ్ల అనువాదం — రంజన్ పబ్లికేషన్స్, న్యూఢిల్లీ (2 సంపుటాలు, 97 అధ్యాయాలు)',
    editionEn: 'R. Santhanam translation — Ranjan Publications, New Delhi (2 vols, 97 chapters)',
    chaptersUsedTe: 'అధ్యాయం 3 (గ్రహ స్వరూపం), 4 (రాశులు), 6–7 (వర్గాలు), 24 (భావాధిపతులు), 25 (ఉపగ్రహులు), 26 (దృష్టి), 27 (బలాలు), 28 (ఇష్ట–కష్ట ఫలం), 34 (యోగకారకులు), 36 (గజకేసరి తదితర యోగాలు), 39 (రాజయోగాలు), 43 (ఆయుర్దాయం), 44 (మారక గ్రహాలు), 45 (అవస్థలు), 46–47 (దశా–దశా ఫలం), 66–72 (అష్టకవర్గ), 75 (పంచ మహాపురుష లక్షణాలు), 80 (స్త్రీ జాతకం), 84 (గ్రహ దోష పరిహారాలు)',
    chaptersUsedEn: 'Ch. 3 (graha characters), 4 (rasis), 6–7 (vargas), 24 (bhava lords), 25 (upagrahas), 26 (aspects), 27 (strengths), 28 (ishta–kashta phala), 34 (yoga karakas), 36 (Gajakesari & other yogas), 39 (raja yogas), 43 (longevity), 44 (marakas), 45 (avasthas), 46–47 (dashas & dasha effects), 66–72 (ashtakavarga), 75 (pancha mahapurusha lakshana), 80 (female horoscopy), 84 (remedial measures)',
  },
  {
    id: 'phaladeepika',
    granthaTe: 'ఫలదీపిక',
    granthaEn: 'Phaladeepika',
    authorTe: 'మంత్రేశ్వరాచార్యులు',
    authorEn: 'Mantreswara',
    editionTe: 'జి. కపూర్ ఆంగ్ల అనువాదం (G. Kapoor)',
    editionEn: 'G. Kapoor English translation',
    chaptersUsedTe: 'అధ్యాయం 6 (యోగాలు), 19–21 (దశా ఫలం), 25 (గుళిక), 26 శ్లోకం 3–8 (గోచార వేధ — ఈ గ్రంథంలో ఏకైక శ్లోక-సంఖ్యతో ధృవీకరించిన ఉల్లేఖనం)',
    chaptersUsedEn: 'Ch. 6 (yogas), 19–21 (dasha phala), 25 (Gulika), 26 vv. 3–8 (gochara vedha — the only verse-level citation verified against the printed edition)',
  },
  {
    id: 'saravali',
    granthaTe: 'సారావళి',
    granthaEn: 'Saravali',
    authorTe: 'కళ్యాణవర్మ మహారాజు',
    authorEn: 'King Kalyana Varma',
    editionTe: 'ఆర్. సంతానం ఆంగ్ల అనువాదం — రంజన్ పబ్లికేషన్స్ (2 సంపుటాలు; అధ్యాయ క్రమం ఎన్. చిదంబరం అయ్యర్ అనువాదంతో సరిపోలుతుంది)',
    editionEn: 'R. Santhanam translation — Ranjan Publications (2 vols; chapter order agrees with N. Chidambaram Iyer)',
    chaptersUsedTe: 'అధ్యాయం 3 (రాశి స్వరూపం), 15 (ద్విగ్రహ యుతి), 16–19 (త్రి/చతుః/పంచ/షడ్ గ్రహ యుతి), 24 (నవాంశలో చంద్రుడు), 33 (దశమ భావం)',
    chaptersUsedEn: 'Ch. 3 (rasi description), 15 (conjunctions of two planets), 16–19 (three to six planet conjunctions), 24 (Moon in navamsas), 33 (tenth house)',
  },
  {
    id: 'brihat-samhita',
    granthaTe: 'బృహత్ సంహిత',
    granthaEn: 'Brihat Samhita',
    authorTe: 'వరాహమిహిరాచార్యులు',
    authorEn: 'Acharya Varahamihira',
    editionTe: 'ఎం. రామకృష్ణ భట్ ఆంగ్ల అనువాదం — మోతీలాల్ బనారసీదాస్',
    editionEn: 'M. Ramakrishna Bhat translation — Motilal Banarsidass',
    chaptersUsedTe: 'అధ్యాయం 53 (వాస్తు విద్య — ద్వార పద విభజన, ఆయాది) మరియు అధ్యాయం 104 (చంద్ర రాశి నుండి గోచార ఫలం — వేర్వేరు ముద్రణల్లో శ్లోక సంఖ్యలు మారుతాయి కాబట్టి అధ్యాయ స్థాయిలో మాత్రమే ఉల్లేఖించబడింది)',
    chaptersUsedEn: 'Ch. 53 (Vastu Vidya — door-pada division, ayadi) and Ch. 104 (transits from the Moon sign — cited at chapter level only, since verse numbering differs between printed editions)',
  },
  {
    id: 'tetrabiblos',
    granthaTe: 'టెట్రాబిబ్లోస్ (Tetrabiblos)',
    granthaEn: 'Tetrabiblos (Ptolemy)',
    authorTe: 'క్లాడియస్ టాలమీ (Ptolemy)',
    authorEn: 'Claudius Ptolemy',
    editionTe: 'ఎఫ్. ఇ. రాబిన్స్ ఆంగ్ల అనువాదం — Loeb Classical Library (హార్వర్డ్ యూనివర్సిటీ ప్రెస్)',
    editionEn: 'F. E. Robbins translation — Loeb Classical Library (Harvard University Press)',
    chaptersUsedTe: 'పుస్తకం I, అధ్యాయం 7 (దివా-రాత్రి గ్రహాలు); పుస్తకం IV, అధ్యాయం 5 (వివాహం)',
    chaptersUsedEn: 'Book I, Ch. 7 (of diurnal and nocturnal planets); Book IV, Ch. 5 (of marriage)',
  },
  {
    id: 'carmen-astrologicum',
    granthaTe: 'కార్మెన్ ఆస్ట్రోలాజికమ్ (Carmen Astrologicum)',
    granthaEn: 'Carmen Astrologicum (Dorotheus)',
    authorTe: 'డోరోథియస్ ఆఫ్ సైడాన్',
    authorEn: 'Dorotheus of Sidon',
    editionTe: 'డేవిడ్ పింగ్రీ ఆంగ్ల అనువాదం (David Pingree)',
    editionEn: 'David Pingree English translation',
    chaptersUsedTe: 'పుస్తకం I, అధ్యాయం 26 (భాగ్య & ఆత్మ భాగాలు — లాట్స్)',
    chaptersUsedEn: 'Book I, Ch. 26 (Lot of Fortune & Lot of Spirit)',
  },
  {
    id: 'laghu-parashari',
    granthaTe: 'లఘు పరాశరి (ఉడుదాయ ప్రదీపం)',
    granthaEn: 'Laghu Parashari (Udu Daya Pradeepa)',
    authorTe: 'పరాశర సంప్రదాయ ఆచార్యులు',
    authorEn: 'Parasharan tradition',
    editionTe: 'సంప్రదాయ ముద్రణ — మొత్తం గ్రంథం 42 శ్లోకాలు మాత్రమే',
    editionEn: 'Traditional recension — the entire text comprises 42 verses',
    chaptersUsedTe: 'శ్లోకములు 1–42 (దశా-భుక్తి ఫల నిర్ణయం, కేంద్రాధిపత్య నియమం)',
    chaptersUsedEn: 'Verses 1–42 (the complete text: dasha–bhukti determination, kendradhipati doctrine)',
  },
  {
    id: 'jaimini-sutras',
    granthaTe: 'జైమిని ఉపదేశ సూత్రాలు',
    granthaEn: 'Jaimini Upadesa Sutras',
    authorTe: 'మహర్షి జైమిని',
    authorEn: 'Maharshi Jaimini',
    editionTe: 'సంప్రదాయ ముద్రణలు (బి. సూర్యనారాయణ రావు ఆంగ్ల అనువాదం ప్రామాణికం)',
    editionEn: 'Traditional recensions (B. Suryanarain Rao translation as standard)',
    chaptersUsedTe: 'ప్రథమాధ్యాయం, పాదం 1–3 (కారక త్రయం, కారకాంశ, ఆరూఢ పాద)',
    chaptersUsedEn: 'Adhyaya 1, Padas 1–3 (chara karakas, karakamsha, arudha pada)',
  },
  {
    id: 'bhavartha-ratnakara',
    granthaTe: 'భావార్థ రత్నాకరం',
    granthaEn: 'Bhavartha Ratnakara',
    authorTe: 'శ్రీ రామానుజాచార్యులు (సంప్రదాయం)',
    authorEn: 'Sri Ramanujacharya (traditional attribution)',
    editionTe: 'సంప్రదాయ ముద్రణ — ప్రతి అధ్యాయం ఒక్కో లగ్నానికి అంకితం (1–12)',
    editionEn: 'Traditional recension — one chapter per ascendant (1–12)',
    chaptersUsedTe: 'అధ్యాయం 1–12 (ద్వాదశ లగ్న యోగకారక & మారక నిరూపణ)',
    chaptersUsedEn: 'Ch. 1–12 (yoga karaka & maraka delineation for the twelve lagnas)',
  },
  {
    id: 'uttara-kalamrita',
    granthaTe: 'ఉత్తర కాలామృతం',
    granthaEn: 'Uttara Kalamrita',
    authorTe: 'కాళిదాసు (సంప్రదాయం)',
    authorEn: 'Kalidasa (traditional attribution)',
    editionTe: 'సంప్రదాయ ముద్రణ (6 ఖండాలు)',
    editionEn: 'Traditional recension (6 khandas)',
    chaptersUsedTe: 'విపరీత రాజయోగ, నీచభంగ & దశా-భుక్తి ప్రకరణాలు (ఖండ సంఖ్యలు ముద్రణాంతరాల్లో మారుతాయి కాబట్టి ప్రకరణ నామంతో మాత్రమే)',
    chaptersUsedEn: 'Vipareeta raja yoga, neechabhanga and dasha–bhukti sections (cited by section name — khanda numbering varies between editions)',
  },
  {
    id: 'muhurta-chintamani',
    granthaTe: 'ముహూర్త చింతామణి',
    granthaEn: 'Muhurta Chintamani',
    authorTe: 'రామ దైవజ్ఞులు',
    authorEn: 'Rama Daivajna',
    editionTe: 'సంప్రదాయ ముద్రణ',
    editionEn: 'Traditional recension',
    chaptersUsedTe: 'చంద్రబల, తారాబల, తిథి-కరణ నిషేధ ప్రకరణాలు (ప్రకరణ నామాలతో మాత్రమే)',
    chaptersUsedEn: 'Chandra bala, Tara bala and tithi–karana prohibition sections (cited by section name only)',
  },
  {
    id: 'prasna-marga',
    granthaTe: 'ప్రశ్న మార్గం & దైవజ్ఞ వల్లభ',
    granthaEn: 'Prasna Marga & Daivajna Vallabha',
    authorTe: 'నీలకంఠ దైవజ్ఞులు / వరాహమిహిర సంప్రదాయం',
    authorEn: 'Nilakantha Daivajna / Varahamihira tradition',
    editionTe: 'సంప్రదాయ ముద్రణలు',
    editionEn: 'Traditional recensions',
    chaptersUsedTe: 'విషయ ప్రకరణాల పేర్లతో మాత్రమే (అధ్యాయ సంఖ్యలు ముద్రణాంతరాల్లో స్థిరం కావు)',
    chaptersUsedEn: 'Cited by topic/section name only (chapter numbering is not stable across printed editions)',
  },
  {
    id: 'vastu-classics',
    granthaTe: 'మయమతం, మానసార & విశ్వకర్మ ప్రకాశం',
    granthaEn: 'Mayamatam, Manasara & Visvakarma Prakasa',
    authorTe: 'మయాసుర / శిల్ప శాస్త్ర సంప్రదాయం',
    authorEn: 'Maya / Shilpa-shastra tradition',
    editionTe: 'వాస్తు శాస్త్ర సంప్రదాయ ముద్రణలు (టీ. గణపతి శాస్త్రి — మయమతం ఆంగ్ల అనువాదం, మోతీలాల్ బనారసీదాస్)',
    editionEn: 'Traditional Vastu recensions (T. Ganapati Sastri — Mayamatam, Motilal Banarsidass)',
    chaptersUsedTe: 'పరమశాయిక (81 పద) & మండూక (64 పద) మండలం, 45 వాస్తు పురుష దేవతలు, ద్వార పద విభజన, ఆయాది షడ్వర్గం',
    chaptersUsedEn: 'Paramasayika (81-pada) & Manduka (64-pada) mandala, 45 Vastu Purusha devatas, door-pada division, Ayadi Shadvarga',
  },
];

/** Chapters of BPHS verified against the Santhanam (Ranjan) printed edition. */
export const VERIFIED_BPHS_CHAPTERS: ReadonlySet<number> = new Set([
  3, 4, 6, 7, 11, 24, 25, 26, 27, 28, 34, 35, 36, 39, 43, 44, 45, 46, 47, 66, 67, 68, 69, 70, 71, 72, 75, 80, 84,
]);

/** Chapters of Saravali verified against the Santhanam / Iyer printed editions. */
export const VERIFIED_SARAVALI_CHAPTERS: ReadonlySet<number> = new Set([3, 13, 14, 15, 16, 17, 18, 19, 21, 22, 23, 24, 30, 31, 32, 33]);

/** Chapters of Phaladeepika verified against the G. Kapoor printed edition. */
export const VERIFIED_PHALADEEPIKA_CHAPTERS: ReadonlySet<number> = new Set([6, 19, 20, 21, 25, 26]);

/**
 * Verse-level citations that ARE verified against a standard printed edition.
 * Any other "Sloka n" / "శ్లోకం n–m" style citation anywhere in src/ fails
 * the verify-pdf-vastu-refs suite.
 */
export const VERIFIED_SLOKA_CITATIONS: readonly string[] = [
  '26.3–8', // Phaladeepika (Kapoor) gochara-vedha verses — externally matched
  '26.3-8', // ASCII variant of the same citation
  'శ్లోకములు 1–42', // Laghu Parashari — the complete text is 42 verses
];

/**
 * Strings that must never reappear anywhere in src/: each was traced to a
 * wrong or unverifiable citation and corrected against the standard editions.
 */
export const FORBIDDEN_CITATION_PATTERNS: readonly string[] = [
  'BPHS Ch. 41, Sloka', // Dharma-Karmadhipati raja yoga is Ch. 39 in Santhanam
  'Ch. 41, Sloka 28–31',
  'Saravali Ch. 34', // Ch. 34 is not navamsa/marriage in any printed edition
  'సారావళి అధ్యాయం 34',
  'Ch. 7 & 19', // Tetrabiblos Bk I Ch. 19 "sect" — unverifiable, dropped
  '104.4', // Brihat Samhita verse numbering is edition-dependent → chapter level only
  '27.34–40', // Ishta–Kashta is Ch. 27–28 in Santhanam, never "27.34–40"
  'Ch. 36, Sloka 3–4',
  'Ch. 3, Sloka 12–15',
  'Ch. 24, Sloka 1–12',
  'Ch. 46, Sloka 12–19',
  'Ch. 6, Sloka 1–6',
  'Ch. 6, Sloka 29',
  'Ch. 15, Sloka 4', // Saravali 15.4 is Sun–Mercury, not Moon–Mars
  'Ch. 47, Sloka 2–9',
  'Ch. 75, Sloka 1–7', // chapter right, verse range unverified
  'అధ్యాయం 16 & 18', // wrong BPHS chapters for the Brihat Jataka card
  'అధ్యాయం 9, 15 & 20', // wrong Phaladeepika chapters
  'అధ్యాయం 7 & 11', // wrong Jataka Parijata chapters
  'అధ్యాయం 14, 31 & 35', // wrong Saravali chapters
];
