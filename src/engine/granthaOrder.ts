/**
 * గ్రంథ పుటల క్రమం (canonical page order)
 * ---------------------------------------
 * LifeSign `astro vision.pdf` క్రమాన్ని అనుసరించి పుస్తక పుటలను అమర్చాం.
 * JSX లో ప్రతి పుటకు ఒక **స్థిర కీ** ఉంటుంది (పాత పుట సంఖ్య). ముద్రిత పుట సంఖ్య
 * ఈ క్రమం నుంచే వస్తుంది — కాబట్టి పుటలను కదిలించినా నంబర్లు తమంతట తాము సరిపోతాయి.
 *
 * ⚠️ ఇక్కడ క్రమం మార్చితే `GRANTHA_PAGES` (granthaPageMap.ts) కూడా అదే క్రమంలో
 * ఉండాలి — `npm run verify:book-parity` రెండింటిని పోలుస్తుంది.
 */

/** పుటల కీలు (పాత సంఖ్యలు) — ఇచ్చిన క్రమంలోనే పుస్తకంలో ముద్రితమవుతాయి. */
export const PAGE_KEY_ORDER: readonly number[] = [
  // ── ముఖచిత్రం (Cover) — శ్రీ గణేశ చిత్రం + గ్రంథ నామం + జాతక పరిచయం
  61,
  // ── 1. ప్రవేశిక · పంచాంగం · జన్మ వివరాలు (Introduction · Panchanga · First Page)
  1,
  // ── పఠన సహాయ పుటలు (మనవి)
  3, 37, 2, 35,
  // ── 2. ప్రాథమిక గణనలు (Basic Calculations)
  4, 42, 44,
  // ── 3. ఉపగ్రహాలు (Upagrahas)
  43,
  // ── 4. జైమిని పద్ధతి (Jaimini System)
  9,
  // ── 5. షోడశవర్గ (Shodasavarga)
  5, 38, 39, 40,
  // ── 6. అష్టకవర్గం (Ashtaka Varga)
  8, 45, 46,
  // ── 7. దశా కాలాలు (Dasa Periods)
  10,
  // ── 8. విశ్లేషణ (Analysis)
  6, 7, 41, 15, 16, 17, 18, 19, 11, 12, 26, 23,
  // ── 9. యోగాలు (Yogas)
  24,
  // ── 10. సాధారణ ఫలితాలు — 12 భావాలు (General Predictions)
  14, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 27, 31,
  // ── 11. దశా / భుక్తి ఫలితాలు (Dasa / Bhukti Predictions)
  13, 28, 29, 30,
  // ── 12. గ్రహ దోషాలు (Graha Dosha)
  20,
  // ── 13. పరిహారాలు (Remedies)
  21,
  // ── 14. గోచార ఫలం (Transit Forecast)
  34, 22,
  // ── 15. శుభ కాలాలు (Favourable Periods)
  32, 33,
  // ── 16. అష్టకవర్గ ఫలితాలు (AshtakaVarga Predictions)
  25,
  // ── 17. అనుబంధాలు (Appendices — మనవి)
  36, 59, 60,
];

/** పుట కీ → ముద్రిత పుట సంఖ్య (1…N). */
export function pageNumberOf(key: number): number {
  const i = PAGE_KEY_ORDER.indexOf(key);
  return i < 0 ? key : i + 1;
}

/** ముద్రిత పుట సంఖ్య → పుట కీ. */
export function pageKeyOf(num: number): number {
  return PAGE_KEY_ORDER[num - 1] ?? num;
}
