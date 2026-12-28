/**
 * verify-pdf-quality.ts — ముద్రిత PDF **నిజంగా పుస్తక నాణ్యత**గా ఉందా?
 *
 *   npx tsx scripts/verify-pdf-quality.ts
 *
 * ఎందుకు: 24 డిసెంబర్ PDF లో తెలుగు అక్షరాలన్నీ ఖాళీ చతురస్రాలు (▯▯▯)గా వచ్చాయి;
 * 200 DPI JPEG వల్ల అంచులు మసకగా (జిరాక్స్ లాగా) కనిపించాయి. ఇక అలాంటి ఫైల్
 * బయటికి పోకూడదు — ఈ గేట్ ఆ నియమాలను కోడ్‌లో లాక్ చేస్తుంది.
 */
import { readFileSync } from 'node:fs';

let pass = 0;
const fails: string[] = [];
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const src = readFileSync('src/utils/pdfBookExporter.ts', 'utf8');
const view = readFileSync('src/components/SampoornaJathakamView.tsx', 'utf8');
const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };

/* ── 1. రిజల్యూషన్ ─────────────────────────────────────────────── */
const scale = Number(/export const PRINT_RENDER_SCALE = ([\d.]+)/.exec(src)?.[1] ?? 0);
const widthPx = Number(/const PAGE_RENDER_WIDTH_PX = (\d+)/.exec(src)?.[1] ?? 0);
const printableMm = Number(/const A4_PRINTABLE_WIDTH_MM = (\d+)/.exec(src)?.[1] ?? 0);
const dpi = widthPx && printableMm ? Math.round((widthPx * scale) / (printableMm / 25.4)) : 0;

check('ముద్రణ స్కేల్ నిర్వచించబడింది', scale > 0, String(scale));
check('A4 ముద్రణ వెడల్పు 198mm', printableMm === 198, String(printableMm));
check('ముద్రణ రిజల్యూషన్ ≥ 295 DPI', dpi >= 295, `${dpi} DPI`);
check('ముద్రణ రిజల్యూషన్ ≤ 320 DPI (అనవసర భారం కాదు)', dpi <= 320, `${dpi} DPI`);
check('ప్రివ్యూ స్కేల్ ముద్రణ కంటే చిన్నది', /export const SCREEN_RENDER_SCALE = ([\d.]+)/.test(src) && Number(/export const SCREEN_RENDER_SCALE = ([\d.]+)/.exec(src)?.[1]) < scale);

/* ── 2. నష్టరహిత నమూనా (PNG) ───────────────────────────────────── */
check('imageFormat ఎంపిక ఉంది', /imageFormat\?:\s*'PNG'\s*\|\s*'JPEG'/.test(src));
check('డిఫాల్ట్ PNG (నష్టరహితం)', /options\?\.imageFormat \?\? 'PNG'/.test(src));
check('PNG రూపం వాడబడుతోంది', /toDataURL\('image\/png'\)/.test(src));
check('addImage స్థిర JPEG కాదు — ఎంపిక ప్రకారం', /pdf\.addImage\(dataUrl, imageFormat,/.test(src));
check('ముఖ్య చిత్రంలో హార్డ్‌కోడెడ్ JPEG లేదు', !/pdf\.addImage\(dataUrl, 'JPEG'/.test(src));
const jpegDefault = Number(/options\?\.jpegQuality \?\? ([\d.]+)/.exec(src)?.[1] ?? 0);
check('JPEG నాణ్యత ≥ 0.95 (వాడితే)', jpegDefault >= 0.95, String(jpegDefault));

/* ── 3. తెలుగు గ్లిఫ్ హామీ (tofu నివారణ) ───────────────────────── */
check('ensureTeluguGlyphs ఉంది', /export async function ensureTeluguGlyphs/.test(src));
check('fonts.check వాడుతోంది', /document\.fonts\.check\(/.test(src));
check('క్యాన్వాస్ కొలత తనిఖీ ఉంది', /measureText\(sample\)\.width/.test(src));
check('గ్లిఫ్ లేకపోతే లోపం విసురుతుంది (మౌనంగా కాదు)', /గ్లిఫ్|అక్షరాలు గీయడం సాధ్యం కాలేదు/.test(src) && /throw new Error\(/.test(src));
check('ఎగుమతికి ముందే గ్లిఫ్ తనిఖీ పిలవబడుతోంది', /await preloadGranthaPdfFonts\(\);\s*\n[^\n]*\n\s*await ensureTeluguGlyphs\(\);/.test(src));
check('ఫాంట్ ముందే లోడ్ అవుతోంది', /document\.fonts\.load\(/.test(src));
check('ఫాంట్లు సిద్ధమయ్యే వరకు వేచి ఉంటుంది', /await document\.fonts\.ready/.test(src));
check('బొమ్మలు ముందే డీకోడ్ అవుతున్నాయి', /preloadImages\(containerEl\)/.test(src));

/* ── 4. షీట్ విభజన ▪ పుట శీర్షికలు ────────────────────────────── */
const fitRatio = Number(/export const SINGLE_SHEET_FIT_RATIO = ([\d.]+)/.exec(src)?.[1] ?? 0);
check('ఒక పుట ఒకA4 కి కుదరడం ప్రయత్నిస్తుంది (≤1.35)', fitRatio > 1 && fitRatio <= 1.35, String(fitRatio));
/* రిఫరెన్స్ (AstroSuite LifeSign 118 పుటలు) శైలి — చట్రం/అలంకారం లేదు, చిన్న బూడిద ఫుటర్ */
check(
  'పుటకు చట్రం గీయబడదు (రిఫరెన్స్ శైలి)',
  /const drawPageFrame = \(\): void => \{[\s\S]{0,220}?\}/.test(src) &&
    !/const drawPageFrame = \(\): void => \{[\s\S]{0,220}?pdf\.rect\(/.test(src)
);
check('అలంకారం (గీతలు + బిందువు) తీసేయబడింది', !/ornamentY/.test(src));
check(
  'రిఫరెన్స్ లాగా ఫుటర్ (బ్రాండ్ + పుట సంఖ్య) ఉంది',
  /Sri Sampoorna Jathaka Maha Grantha', marginMm, a4HeightMm - 5/.test(src) &&
    /setTextColor\(102, 102, 102\)/.test(src)
);
check('కుండలి చక్రాలు కత్తిరించబడవు', /data-pdf-atomic/.test(src));

/* ── 4b. “sheet k of N” ముక్కలు నిషేధం ─────────────────────────── */
const shrink = Number(/export const MAX_SINGLE_SHEET_SHRINK = ([\d.]+)/.exec(src)?.[1] ?? 0);
check('ఒక ఆకుకు కుదించే పరిమితి నిర్వచించబడింది', shrink >= 0.6 && shrink <= 0.8, String(shrink));
check('ఒక ఆకు కుదింపు లాజిక్ వాడబడుతోంది', /oneSheetFactor/.test(src) && /oneSheetFactor >= MAX_SINGLE_SHEET_SHRINK/.test(src));
check('దామాషా కుదింపు (వెడల్పు–ఎత్తు రెండూ)', /printableWidthMm \* factor/.test(src) && /fullHeightMm \* factor/.test(src));
check('కుదించిన పుట కేంద్రీకరణ', /xMm: marginMm \+ \(printableWidthMm - widthMm\) \/ 2/.test(src));
check('షీట్ లేఅవుట్ పారామీటర్ (x/వెడల్పు) ఉంది', /layout\?: \{ xMm: number; widthMm: number \}/.test(src));
check('“sheet k of N” షరతు ఉనికిలో ఉంది (అరుదైన అతి పొడవు పుటలకే)', /sheetTotal > 1/.test(src));

/* ── 5. లోపం సందేశం యూజర్‌కు చేరుతుంది ─────────────────────────── */
check('గ్లిఫ్ లోపం తెలుగు సందేశంగా చూపబడుతుంది', /ఫాంట్\|అక్షరాలు/.test(view) && /err instanceof Error/.test(view));
check('తప్పు PDF మౌనంగా ఇవ్వబడదు', !/catch \{\s*\/\* ఫాంట్ API/.test(src.split('ensureTeluguGlyphs')[1] ?? ''));

/* ── 6. సంబంధిత గేట్లు ఉన్నాయి ─────────────────────────────────── */
for (const gate of ['verify:print-a4', 'verify:pdf-match', 'verify:book-parity', 'verify:headings']) {
  check(`గేట్ ఉంది: ${gate}`, typeof pkg.scripts[gate] === 'string');
}

console.log(`\n${fails.length === 0 ? '✓' : '✗'} PDF నాణ్యత: ${pass} పాస్ · ${fails.length} విఫలం (${dpi} DPI · PNG · గ్లిఫ్ కాపలా)`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
