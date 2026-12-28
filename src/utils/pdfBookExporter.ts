import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { GRANTHA_PAGES } from '../engine/granthaPageMap.ts';

/** ముద్రణ నాణ్యత — పుస్తకాన్ని అచ్చు వేయించేవారికి 300 DPI కావాలి. */
export interface PdfExportOptions {
  /**
   * రెండరింగ్ స్కేల్. 960 CSS px వెడల్పు పుటను ఇంత రెట్లు పెంచి canvas లోకి తీస్తాము.
   * 2.45 × 960 = 2352 px / 198 mm ≈ 302 DPI — ముద్రణ ప్రమాణం.
   * 1.85 (పాత విలువ) = 228 DPI — తెరపై బాగానే ఉంటుంది, అచ్చులో సన్నంగా కనిపిస్తుంది.
   */
  renderScale?: number;
  /** JPEG నాణ్యత (0–1). పాఠ్యం ఉన్న పుటలకు 0.96 సిఫారసు. PNG ఎంపికలో ఉపయోగం లేదు. */
  jpegQuality?: number;
  /**
   * పుట చిత్రం నమూనా: `PNG` (నష్టరహితం — పాఠ్యం అతి స్పష్టం, ఫైల్ పెద్దది) లేదా
   * `JPEG` (చిన్నది, కానీ అంచుల్లో మసక). డిఫాల్ట్ **PNG** — “అచ్చు పుస్తకం” నాణ్యత.
   */
  imageFormat?: 'PNG' | 'JPEG';
}

/**
 * ఎగుమతి సమయంలో పుట 194 mm (733 px @96dpi) వెడల్పుతో రెండర్ అవుతుంది —
 * అదే A4 ముద్రణ కొలత. DPI లెక్క ఈ వెడల్పు మీదే.
 */
const PAGE_RENDER_WIDTH_PX = 733;
const A4_PRINTABLE_WIDTH_MM = 198;
const MM_PER_INCH = 25.4;

/** రెండరింగ్ స్కేల్ ఇచ్చినప్పుడు A4 ముద్రణ రిజల్యూషన్ (DPI). */
export function renderDpi(renderScale: number): number {
  return Math.round((PAGE_RENDER_WIDTH_PX * renderScale) / (A4_PRINTABLE_WIDTH_MM / MM_PER_INCH));
}

/** ముద్రణ ప్రమాణం — 733 px × 3.2 = 2346 px / 198 mm ≈ 301 DPI. */
/**
 * పుట రెండర్ స్కేల్. 194mm వెడల్పు × ఈ స్కేల్ ⇒ ముద్రణ రిజల్యూషన్.
 * 3.2 ⇒ **≈301 DPI** (A4 పుట 2346 px వెడల్పు) — అచ్చు పుస్తక ప్రమాణం.
 *
 * 2026-12-28 సవరణ: 2.2 (≈207 DPI) తో PDF ముద్రించినప్పుడు తెలుగు అక్షరాల అంచులు
 * మసకగా (సోడీ/జిరాక్స్ లాగా) కనిపించాయి. ఇప్పుడు 300 DPI + **నష్టరహిత PNG**
 * డిఫాల్ట్ — ఫైల్ పెద్దది అవుతుంది, కానీ అదే “అచ్చు పుస్తకం” నాణ్యత.
 */
export const PRINT_RENDER_SCALE = 3.2;
/** వేగవంతమైన ప్రివ్యూ — ~208 DPI (తెరపై చూడటానికి మాత్రమే). */
export const SCREEN_RENDER_SCALE = 2.2;

/**
 * ఒక పుట ఈ నిష్పత్తి వరకు పొడవైతే కోయము — కొద్దిగా కుదించి ఒకే A4 షీటులో
 * ఇమిడ్చేస్తాము (పుస్తకంలో “sheet 1 of 2” అనే అసహజ విభజన రాకూడదు).
 */
export const SINGLE_SHEET_FIT_RATIO = 1.3;

/**
 * ఒక పుట ఒక A4 ఆకుపై ఇమడాలంటే ఎంత వరకు కుదించవచ్చు.
 * 0.68 ⇒ 8.8pt పాఠ్యం 6.0pt అవుతుంది — చిన్నదే కానీ చదవగలిగేది, మరియు
 * అచ్చు పుస్తకంలో ఒకే పుట కొనసాగింపు షీట్లుగా తెగదు (పాత PDF లో 46 పుటలకు
 * 78 షీట్లు — 59 “sheet k of N” ముక్కలు — అదే “సోడీ”గా కనిపించడానికి కారణం).
 */
export const MAX_SINGLE_SHEET_SHRINK = 0.68;

/** పుట కొద్దిగా పొడవైతే వాడే “దట్టమైన” అక్షర సోపానం (ఒకే A4 లో ఇమడటానికి). */
export const PDF_FIT_TIGHT_CLASS = 'pdf-fit-tight';
/** ఇంకా పొడవైతే — అత్యంత దట్టమైన సోపానం. */
export const PDF_FIT_TIGHTEST_CLASS = 'pdf-fit-tightest';

/** A4 ముద్రణ లేఅవుట్‌ను తెరపై అమలు చేసే క్లాస్ (index.css లో నియమాలు). */
export const A4_EXPORT_CLASS = 'pdf-a4-export';

export interface PdfExportProgress {
  isExporting: boolean;
  currentPage: number;
  totalPages: number;
  statusMessageTe: string;
}

const UNSUPPORTED_COLOR_FN_REGEX = /(?:oklab|oklch|lab|lch|color)\([^()]+\)/gi;

let sharedColorCanvasCtx: CanvasRenderingContext2D | null = null;

function getColorCanvasCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!sharedColorCanvasCtx) {
    const canvas = document.createElement('canvas');
    canvas.width = 1;
    canvas.height = 1;
    sharedColorCanvasCtx = canvas.getContext('2d', { willReadFrequently: true });
  }
  return sharedColorCanvasCtx;
}

/**
 * Converts a single CSS color token (such as `oklab(...)`, `oklch(...)`, `color(srgb ...)`)
 * into an html2canvas-safe `rgb(r, g, b)` or `rgba(r, g, b, a)` string using the browser's
 * native 2D canvas color parser.
 */
export function convertCssColorToRgb(colorToken: string, fallback = 'rgba(0, 0, 0, 0)'): string {
  const trimmed = colorToken.trim();
  if (!trimmed || trimmed === 'none' || trimmed === 'transparent') {
    return trimmed || fallback;
  }
  const ctx = getColorCanvasCtx();
  if (!ctx) return fallback;

  try {
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0)';
    ctx.fillStyle = trimmed;
    ctx.fillRect(0, 0, 1, 1);
    const data = ctx.getImageData(0, 0, 1, 1).data;
    const r = data[0];
    const g = data[1];
    const b = data[2];
    const a = data[3];
    if (a === 0) return 'rgba(0, 0, 0, 0)';
    if (a === 255) return `rgb(${r}, ${g}, ${b})`;
    return `rgba(${r}, ${g}, ${b}, ${Number((a / 255).toFixed(3))})`;
  } catch {
    return fallback;
  }
}

/**
 * Replaces any `oklab(...)`, `oklch(...)`, `lab(...)`, `lch(...)`, or `color(...)`
 * occurrences inside a computed CSS value (e.g., `box-shadow`, `linear-gradient`, `border-color`)
 * with standard `rgb()` / `rgba()` strings that html2canvas 1.4.1 can parse.
 */
export function sanitizeCssValueString(cssValue: string): string {
  if (!cssValue) return cssValue;
  if (
    !/(?:oklab|oklch|lab|lch|color)\(/i.test(cssValue) &&
    !/\bin\s+okl(?:ab|ch)\b/i.test(cssValue)
  ) {
    return cssValue;
  }

  // Strip gradient color-space interpolation tokens (e.g. "linear-gradient(to right in oklab, ...)")
  let cleaned = cssValue.replace(
    /\s+in\s+(?:oklab|oklch|srgb|srgb-linear|hsl|hwb)\b(?:\s+(?:shorter|longer|increasing|decreasing)\s+hue)?/gi,
    ''
  );

  // Replace every oklab(...), oklch(...), color(...) occurrence with rgba(...)
  cleaned = cleaned.replace(UNSUPPORTED_COLOR_FN_REGEX, (match) =>
    convertCssColorToRgb(match, 'rgb(139, 105, 20)')
  );

  return cleaned;
}

const COLOR_STYLE_PROPS = [
  'color',
  'backgroundColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'textDecorationColor',
  'webkitTextStrokeColor',
  'outlineColor',
  'columnRuleColor',
] as const;

/**
 * Sanitizes a cloned Document and root element inside html2canvas's `onclone` hook
 * so that Tailwind CSS v4's `oklab()` / `oklch()` / `color-mix()` computed values
 * are converted to standard `rgb()` / `rgba()` inline styles before html2canvas parses them.
 */
export function sanitizeCloneForHtml2Canvas(
  clonedDoc: Document,
  clonedRootEl: HTMLElement,
  defaultBgColor = '#FFFEFA'
): void {
  const win = clonedDoc.defaultView;
  if (!win) return;

  // Collect ancestors of clonedRootEl (including body and documentElement) plus all descendants
  const ancestors: Element[] = [];
  let curr: Element | null = clonedRootEl.parentElement;
  while (curr) {
    ancestors.push(curr);
    curr = curr.parentElement;
  }

  const elements: Element[] = [
    ...ancestors,
    clonedRootEl,
    ...Array.from(clonedRootEl.querySelectorAll('*')),
  ];

  // Snapshot and convert computed styles to inline rgb()/rgba()
  for (let i = 0; i < elements.length; i++) {
    const el = elements[i] as HTMLElement;
    if (!el.style) continue;

    const cs = win.getComputedStyle(el);

    for (const prop of COLOR_STYLE_PROPS) {
      const val = cs[prop as keyof CSSStyleDeclaration] as string | undefined;
      if (val && /(?:oklab|oklch|lab|lch|color)\(/i.test(val)) {
        (el.style as unknown as Record<string, string>)[prop] = convertCssColorToRgb(val);
      }
    }

    if (
      cs.boxShadow &&
      cs.boxShadow !== 'none' &&
      /(?:oklab|oklch|lab|lch|color)\(/i.test(cs.boxShadow)
    ) {
      const sanitizedShadow = sanitizeCssValueString(cs.boxShadow);
      el.style.boxShadow = /(?:oklab|oklch|lab|lch|color)\(/i.test(sanitizedShadow)
        ? 'none'
        : sanitizedShadow;
    }

    if (
      cs.textShadow &&
      cs.textShadow !== 'none' &&
      /(?:oklab|oklch|lab|lch|color)\(/i.test(cs.textShadow)
    ) {
      const sanitizedTextShadow = sanitizeCssValueString(cs.textShadow);
      el.style.textShadow = /(?:oklab|oklch|lab|lch|color)\(/i.test(sanitizedTextShadow)
        ? 'none'
        : sanitizedTextShadow;
    }

    if (
      cs.backgroundImage &&
      cs.backgroundImage !== 'none' &&
      (/(?:oklab|oklch|lab|lch|color)\(/i.test(cs.backgroundImage) ||
        /\bin\s+okl/i.test(cs.backgroundImage))
    ) {
      const sanitizedBgImg = sanitizeCssValueString(cs.backgroundImage);
      el.style.backgroundImage = /(?:oklab|oklch|lab|lch|color)\(/i.test(sanitizedBgImg)
        ? 'none'
        : sanitizedBgImg;
    }
  }

  // Ensure html and body have explicit safe RGB backgrounds for parseBackgroundColor()
  if (clonedDoc.documentElement) {
    clonedDoc.documentElement.style.backgroundColor = defaultBgColor;
  }
  if (clonedDoc.body) {
    clonedDoc.body.style.backgroundColor = defaultBgColor;
  }
}

/**
 * Generates and downloads a real multi-page A4 .pdf file directly from all
 * `.classical-grantha-page` elements inside the provided container.
 * Works 100% reliably inside cross-origin sandboxed iframes where window.print() is blocked.
 */
/**
 * ముద్రణ అక్షరాలను ముందే లోడ్ చేయడం — ఇది లేకపోతే html2canvas క్యాన్వాస్
 * తెలుగు అక్షరాలు లేని ఫాల్‌బ్యాక్ ఫాంట్‌తో గీస్తుంది; PDF లో అక్షరాలన్నీ
 * ఖాళీ చతురస్రాలుగా (tofu) ముద్రణ అవుతాయి. మొదటి ప్రయత్నంలో ఇదే జరిగింది.
 * ఇక్కడ వెబ్‌ఫాంట్లను (self-hosted @fontsource) బలవంతంగా లోడ్ చేసి,
 * అన్నీ సిద్ధమైన తర్వాత మాత్రమే రెండరింగ్ మొదలుపెడతాము.
 */
export async function preloadGranthaPdfFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const families = [
    "'Noto Sans Telugu'",
    "'Noto Serif Telugu'",
    "'Noto Sans Devanagari'",
    "'Noto Sans Symbols 2'",
    "'JetBrains Mono'",
    "'Cormorant Garamond'",
  ];
  const weights = [400, 500, 600, 700];
  // తెలుగు + దేవనాగరి + లాటిన్ + అంకెలు — అన్ని గ్లిఫ్ సమూహాలను నమూనాగా ఇస్తాము.
  const sample = 'అ ఆ క్ష శ్రీ ౧౨౩ ॐ अ आ 123 ABC జాతకం';
  try {
    await Promise.all(
      families.flatMap((family) =>
        weights.map((weight) =>
          document.fonts.load(`${weight} 16px ${family}`, sample).catch(() => undefined)
        )
      )
    );
    await document.fonts.ready;
  } catch {
    /* ఫాంట్ API దొరకని పరిసరాల్లో ఎగుమతి ఆగకూడదు — క్రింది గ్లిఫ్ తనిఖీ నిర్ణయిస్తుంది. */
  }
}

/**
 * **గ్లిఫ్ హామీ** — తెలుగు అక్షరాలు నిజంగా గీయగలమా అని నిర్ధారణ.
 *
 * ఇది లేకపోతే: ఫాంట్ లోడ్ కాకముందే html2canvas గీస్తే PDF లో అక్షరాలన్నీ
 * ఖాళీ చతురస్రాలు (▯▯▯) అవుతాయి — అంటే పనికిరాని PDF. అలాంటి ఫైల్ ఇవ్వడం కంటే
 * స్పష్టమైన తెలుగు లోపంతో ఆగడం మంచిది: యూజర్ మళ్లీ నొక్కితే సరి.
 *
 * తనిఖీ రెండు స్థాయిలు:
 *   1. `document.fonts.check()` — ఫాంట్ ముఖం సిద్ధమా
 *   2. క్యాన్వాస్ కొలత — తెలుగు పదం వెడల్పు ఫాల్‌బ్యాక్ ఫాంట్ వెడల్పుతో సమానమా
 *      (సమానమంటే అది గీయలేదు — tofu)
 */
export async function ensureTeluguGlyphs(timeoutMs = 8000): Promise<void> {
  if (typeof document === 'undefined') return;
  const families = ["'Noto Sans Telugu'", "'Noto Serif Telugu'"];
  const sample = 'క్ష జాతకం శ్రీ ౧౨౩';

  const ready = (): boolean => {
    if (!document.fonts || typeof document.fonts.check !== 'function') return true;
    return families.every((f) => document.fonts.check(`400 16px ${f}`, 'అ'));
  };

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline && !ready()) {
    await document.fonts.load(`400 16px 'Noto Sans Telugu'`, sample).catch(() => undefined);
    await document.fonts.load(`400 16px 'Noto Serif Telugu'`, sample).catch(() => undefined);
    await new Promise((r) => setTimeout(r, 150));
  }
  if (!ready()) {
    throw new Error(
      'ముద్రణ ఫాంట్లు సిద్ధం కాలేదు — PDF తయారు చేయలేదు (తప్పు అక్షరాల PDF ఇవ్వము). ' +
        'దయచేసి ఒక క్షణం ఆగి మళ్లీ “PDF డౌన్‌లోడ్” నొక్కండి.'
    );
  }

  // క్యాన్వాస్ కొలత — ఫాంట్ లోడ్ అయినా గ్లిఫ్ లేకపోతే ఇక్కడ పట్టుబడుతుంది.
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return;
  const widthWith = (font: string): number => {
    ctx.font = font;
    return ctx.measureText(sample).width;
  };
  const telugu = widthWith(`16px 'Noto Sans Telugu', monospace`);
  const fallback = widthWith(`16px monospace`);
  if (Math.abs(telugu - fallback) < 0.5) {
    throw new Error(
      'తెలుగు అక్షరాలు గీయడం సాధ్యం కాలేదు (ఫాంట్ లోడ్ విఫలం) — PDF తయారు చేయలేదు. ' +
        'పేజీని ఒకసారి రిఫ్రెష్ చేసి మళ్లీ ప్రయత్నించండి.'
    );
  }
}

/**
 * పుస్తకంలోని బొమ్మలు (ఉదా. ముఖచిత్రంపై శ్రీ గణేశ చిత్రం) కెన్వాస్‌పై పడే ముందు
 * బ్రౌజర్ మెమొరీలో పూర్తిగా డీకోడ్ అయ్యాయని నిర్ధారిస్తుంది. లేకపోతే html2canvas
 * ఖాళీ బాక్స్ గీస్తుంది. 4 సెకన్ల లోపు రాకపోయినా ఎగుమతి ఆగదు.
 */
async function preloadImages(root: HTMLElement): Promise<void> {
  const imgs = Array.from(root.querySelectorAll('img'));
  if (imgs.length === 0) return;
  await Promise.all(
    imgs.map(async (img) => {
      try {
        if (!img.complete) {
          await new Promise<void>((resolve) => {
            const done = () => resolve();
            img.addEventListener('load', done, { once: true });
            img.addEventListener('error', done, { once: true });
            setTimeout(done, 4000);
          });
        }
        await img.decode?.().catch(() => undefined);
      } catch {
        /* బొమ్మ దొరకని పరిసరాల్లో ఎగుమతి ఆగకూడదు */
      }
    })
  );
}

export async function exportClassicalJathakaToPdf(
  containerEl: HTMLElement,
  personName: string,
  birthDate: string,
  onProgress?: (progress: PdfExportProgress) => void,
  selectedPages?: number[],
  options?: PdfExportOptions
): Promise<void> {
  const renderScale = options?.renderScale ?? PRINT_RENDER_SCALE;
  const jpegQuality = options?.jpegQuality ?? 0.96;
  // నష్టరహిత PNG డిఫాల్ట్ — పాఠ్య అంచులు (తెలుగు గుండ్రని అక్షరాలు) మసకబారకుండా.
  const imageFormat: 'PNG' | 'JPEG' = options?.imageFormat ?? 'PNG';
  const allPages = Array.from(
    containerEl.querySelectorAll<HTMLElement>('.classical-grantha-page')
  );

  if (allPages.length === 0) {
    throw new Error('No Jathaka pages found to export.');
  }

  // Filter to selected pages if provided, otherwise export all pages
  const pages =
    selectedPages && selectedPages.length > 0
      ? allPages.filter((_, idx) => selectedPages.includes(idx + 1))
      : allPages;

  if (pages.length === 0) {
    throw new Error('No selected Jathaka pages found to export.');
  }

  const totalPages = pages.length;

  // అక్షరాలను ముందే సిద్ధం చేయి (తెలుగు tofu నివారణ).
  onProgress?.({
    isExporting: true,
    currentPage: 0,
    totalPages,
    statusMessageTe: `ముద్రణ అక్షరాలు సిద్ధమవుతున్నాయి… (Preparing Telugu print fonts)`,
  });
  await preloadGranthaPdfFonts();
  // **గ్లిఫ్ హామీ** — తెలుగు అక్షరాలు లేని PDF ఎప్పుడూ ఇవ్వము.
  await ensureTeluguGlyphs();
  // ముఖచిత్రంపై శ్రీ గణేశ చిత్రం మొదలైన బొమ్మలు ముందే డీకోడ్ అవ్వాలి.
  await preloadImages(containerEl);

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pdf.setProperties({
    title: `సంపూర్ణ జాతక మహాగ్రంథం — ${personName}`,
    subject: `Vedic jathakam, ${personName}, born ${birthDate}`,
    author: 'Sri Sampoorna Jathaka Maha Grantha',
    creator: 'Jyothishyam Pednota',
    keywords: `jathakam, horoscope, vedic astrology, ${personName}, ${birthDate}`,
  });

  // ముద్రణ క్లాస్ కంటైనర్‌పై పెడతాము — `.pdf-a4-export .classical-grantha-page`
  // నియమాలు (8.4pt పాఠ్యం, 6.7pt పట్టికలు, min-height:0) అప్పుడే అమలవుతాయి.
  // (ఇంతకుముందు పుట మీదే పెట్టడంతో ఆ నియమాలు ఎప్పుడూ పట్టుకోలేదు — ప్రతి పుట
  //  పూర్తి స్క్రీన్ పరిమాణంలో రెండు–మూడు A4 షీట్లుగా తెగిపోయేది.)
  containerEl.classList.add(A4_EXPORT_CLASS);

  const physicalStartSheetByPageIndex = new Map<number, number>();

  const a4WidthMm = 210;
  const a4HeightMm = 297;
  // పుట చట్రం కోసం కంటెంట్ మార్జిన్: బయటి మరూన్ గీత 4.6mm, లోపలి బంగారు గీత 6.4mm;
  // కంటెంట్ 8.5mm నుంచి మొదలవుతుంది — ఫ్రేమ్ ఎప్పుడూ కంటెంట్‌ను తాకదు.
  const marginMm = 8.5;
  const frameOuterMm = 4.6;
  const frameInnerMm = 6.4;
  const printableWidthMm = a4WidthMm - marginMm * 2;
  const printableHeightMm = a4HeightMm - marginMm * 2;

  // ముద్రణ నియమం: ప్రతి షీట్ పూర్తి A4 వెడల్పులోనే ముద్రించాలి — ఎప్పుడూ కుదించకూడదు.
  // ఒక గ్రంథ పుట (section) A4 కంటే పొడవుగా ఉంటే, దాన్ని నిలువుగా A4 షీట్లుగా
  // విభజిస్తాము — ప్రతి షీట్ అదే గ్రంథ-పుట సంఖ్యతో ముద్రించబడుతుంది
  // (నిజమైన అచ్చు పుస్తకాల్లా: "పుట 27 / 37" తరువాతి షీట్‌లో "continued").
  let sheetCount = 0;

  /** ప్రతి షీటుకూ పూర్తి-పుట డబుల్ ఫ్రేమ్ (మరూన్ + బంగారు) — పుస్తక పుటలా. */
  const drawPageFrame = (): void => {
    pdf.setLineWidth(1.1);
    pdf.setDrawColor(122, 24, 24);
    pdf.rect(frameOuterMm, frameOuterMm, a4WidthMm - frameOuterMm * 2, a4HeightMm - frameOuterMm * 2);
    pdf.setLineWidth(0.35);
    pdf.setDrawColor(201, 169, 110);
    pdf.rect(frameInnerMm, frameInnerMm, a4WidthMm - frameInnerMm * 2, a4HeightMm - frameInnerMm * 2);
  };

  const addSheet = (): void => {
    if (sheetCount > 0) {
      pdf.addPage('a4', 'portrait');
    }
    sheetCount += 1;
    drawPageFrame();
  };

  for (let i = 0; i < totalPages; i++) {
    const pageEl = pages[i];
    // గ్రంథంలో ఈ పుట స్థానం (ఎంపిక చేసిన పుటలు ఎగుమతి అయినా సరైన సంఖ్యే ముద్రణ అవుతుంది)
    const meta = GRANTHA_PAGES[allPages.indexOf(pageEl)];
    const logicalNum = meta?.num ?? i + 1;

    onProgress?.({
      isExporting: true,
      currentPage: i + 1,
      totalPages,
      statusMessageTe: `సంపూర్ణ జాతక మహాగ్రంథం PDF తయారవుతోంది... పుట ${logicalNum} / ${GRANTHA_PAGES.length} · ${renderDpi(renderScale)} DPI (Generating Page ${i + 1} of ${totalPages})`,
    });

    // Give UI thread a frame to paint progress bar
    await new Promise((resolve) => setTimeout(resolve, 40));

    // A4 ముద్రణ కొలతలు — మొబైల్‌లోనూ, డెస్క్‌టాప్‌లోనూ ఒకే లేఅవుట్.
    // 194 mm వెడల్పు + pt ఫాంట్లు (index.css: .pdf-a4-export) — అచ్చులో నిజమైన పరిమాణం.
    // ── ఒక పుట = ఒక A4 షీట్ ─────────────────────────────────────────────
    // పుట స్వల్పంగా పొడవైతే (ఉదా. 300mm) కోయకుండా కొద్దిగా చిన్న అక్షర
    // సోపానం వాడతాము — పాఠ్యం తెగదు, షీట్లు పెరగవు, ముద్రణ నాణ్యత మారదు.
    const mmPerPx = 25.4 / 96;
    const probeMm = pageEl.getBoundingClientRect().height * mmPerPx;
    pageEl.classList.remove(PDF_FIT_TIGHT_CLASS, PDF_FIT_TIGHTEST_CLASS);
    if (probeMm > 280 * 1.02) pageEl.classList.add(PDF_FIT_TIGHT_CLASS);
    if (probeMm > 280 * 1.16) pageEl.classList.add(PDF_FIT_TIGHTEST_CLASS);

    const prevWidth = pageEl.style.width;
    const prevMaxWidth = pageEl.style.maxWidth;
    pageEl.style.width = '194mm';
    pageEl.style.maxWidth = '194mm';
    pageEl.classList.add(A4_EXPORT_CLASS);

    try {
      // ముద్రణ నియమం: ప్రతి షీట్ పూర్తి A4 వెడల్పులోనే — ఎప్పుడూ కుదింపు లేదు.
      // ముందు పుటను మొత్తం ఒకసారి రెండరిస్తాము (html2canvas క్లోన్ నిజ ఎత్తు అదే),
      // తరువాత అవసరమైతే ఆ canvas నే A4 ఎత్తు ముక్కలుగా కోస్తాము.
      // చివరి ముక్క ఖాళీగా ఉంటే (బార్డర్/ప్యాడింగ్ మాత్రమే) దాన్ని వదిలేస్తాము.
      const startSheet = sheetCount + 1;
      const footerBase = `Sri Sampoorna Jathaka Maha Grantha  ·  page ${logicalNum} / ${GRANTHA_PAGES.length}`;

      // కుండలి చక్రాలు మధ్యలో తెగకూడదు — కట్ పాయింట్లను చార్ట్ ఎగువ సరిహద్దుకు జరుపుతాము.
      const pageRect = pageEl.getBoundingClientRect();
      const atomicBlocksCss = Array.from(
        pageEl.querySelectorAll<HTMLElement>('[data-pdf-atomic]')
      )
        .map((el) => {
          const r = el.getBoundingClientRect();
          return { top: r.top - pageRect.top, bottom: r.bottom - pageRect.top };
        })
        .sort((a, b) => a.top - b.top);

      const canvas = await html2canvas(pageEl, {
        scale: renderScale,
        useCORS: true,
        backgroundColor: '#FFFEFA',
        logging: false,
        windowWidth: 820,
        onclone: (clonedDoc, clonedEl) => {
          sanitizeCloneForHtml2Canvas(clonedDoc, clonedEl, '#FFFEFA');
        },
      });

      const imgWidthPx = canvas.width;
      const imgHeightPx = canvas.height;
      const pxPerMm = imgWidthPx / printableWidthMm;
      const fullHeightMm = imgHeightPx / pxPerMm;
      // ఒక్క A4 షీట్‌లో పట్టే గరిష్ర ఎత్తు (px) — కింద పుట-సంఖ్యకు కొద్దిగా చోటు వదిలి.
      const maxSliceHeightPx = Math.max(50, Math.floor((printableHeightMm - 2.5) * pxPerMm));

      const addSheetImage = (
        dataUrl: string,
        heightMm: number,
        sheetIndex: number,
        sheetTotal: number,
        layout?: { xMm: number; widthMm: number }
      ): void => {
        addSheet();
        const xMm = layout?.xMm ?? marginMm;
        const widthMm = layout?.widthMm ?? printableWidthMm;
        pdf.addImage(dataUrl, imageFormat, xMm, marginMm, widthMm, heightMm, undefined, 'SLOW');

        // పుట-సంఖ్య ప్లేట్ (cartouche): అడుగు ఫ్రేమ్ గీతను కలిపే బంగారు చట్రం —
        // అచ్చు పుస్తకాల్లో పుట సంఖ్య ఎలా ఉంటుందో అలా.
        // పొడవైన పుట అనేక A4 షీట్లుగా కోసినప్పుడు — "continued" అనే మసక మాట కాకుండా
        // ఏ షీటు, మొత్తం ఎన్ని అని స్పష్టంగా ముద్రిస్తాము (అచ్చు పుస్తకంలో ఎలా ఉంటుందో అలా).
        const label =
          sheetTotal > 1 ? `${footerBase}  ·  sheet ${sheetIndex + 1} of ${sheetTotal}` : footerBase;
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(6.2);
        const plateWidth = Math.min(a4WidthMm - 40, pdf.getTextWidth(label) + 8);
        const plateHeight = 4.6;
        const plateTop = a4HeightMm - frameOuterMm - plateHeight / 2;
        const plateLeft = a4WidthMm / 2 - plateWidth / 2;
        pdf.setFillColor(255, 254, 250);
        pdf.setDrawColor(201, 169, 110);
        pdf.setLineWidth(0.35);
        pdf.rect(plateLeft, plateTop, plateWidth, plateHeight, 'FD');
        pdf.setTextColor(122, 24, 24);
        pdf.text(label, a4WidthMm / 2, plateTop + plateHeight / 2 + 1.1, { align: 'center' });

        // పొట్టి పుట అడుగున మిగిలిన ఖాళీ సహజంగా కనిపించేలా — పుస్తక శైలి అలంకారం
        // (బంగారు గీతలు + మరూన్ బిందువు). కంటెంట్ ముగిసిన 9mm కింద గీస్తాము.
        const contentBottomMm = marginMm + heightMm;
        const ornamentY = contentBottomMm + 9;
        if (ornamentY < a4HeightMm - frameOuterMm - 24) {
          const cx = a4WidthMm / 2;
          pdf.setDrawColor(201, 169, 110);
          pdf.setLineWidth(0.4);
          pdf.line(cx - 26, ornamentY, cx - 7, ornamentY);
          pdf.line(cx + 7, ornamentY, cx + 26, ornamentY);
          pdf.setFillColor(122, 24, 24);
          pdf.circle(cx, ornamentY, 1.3, 'F');
          pdf.setFillColor(201, 169, 110);
          pdf.circle(cx - 5, ornamentY, 0.55, 'F');
          pdf.circle(cx + 5, ornamentY, 0.55, 'F');
        }
      };

      // ఒక గ్రంథ-పుట = ఒక A4 షీట్ అనేది పుస్తక నియమం. పుట కొద్దిగా పొడవైతే
      // (≤ 30%) కోయకుండా సూక్ష్మంగా కుదిస్తాము — పాఠ్యం తెగదు, షీట్లు పెరగవు.
      // 30% కంటే ఎక్కువ పొడవైతే మాత్రమే క్రింద కోత విధానం అమలవుతుంది.
      // ఒక పుట = ఒక ఆకు (పుస్తక నియమం). కొద్దిగా పొడవైనా **దామాషాగా కుదిస్తాము** —
      // “sheet 1 of 2” ముక్కలు పుస్తకంలో ఎప్పుడూ ఉండకూడదు. చాలా పొడవైతే మాత్రమే కోత.
      const oneSheetFactor = fullHeightMm > 0 ? printableHeightMm / fullHeightMm : 1;
      if (oneSheetFactor >= MAX_SINGLE_SHEET_SHRINK) {
        const data =
          imageFormat === 'PNG' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', jpegQuality);
        const factor = Math.min(1, oneSheetFactor);
        const widthMm = printableWidthMm * factor;
        const heightMm = fullHeightMm * factor;
        addSheetImage(data, heightMm, 0, 1, {
          xMm: marginMm + (printableWidthMm - widthMm) / 2,
          widthMm,
        });
      } else {
        // పొడవుైన పుట — A4 ఎత్తు ముక్కలుగా కోత; ఖాళీ చివరి ముక్క వదిలివేయి.
        const sliceCanvas = document.createElement('canvas');
        const sliceCtx = sliceCanvas.getContext('2d', { willReadFrequently: true });
        if (!sliceCtx) throw new Error('Canvas 2D context unavailable for page slicing.');
        try {
          const pxPerCss = imgWidthPx / Math.max(1, pageRect.width);
          // ప్రతి షీటు నిండా నింపి కోస్తాము (కాగితం వృథా కాకూడదు); చివరి ముక్క
          // ఖాళీగా ఉంటే ముద్రించము — షీటు అడుగున "sheet k of N" స్పష్టంగా ఉంటుంది.
          let srcY = 0;
          let sliceIdx = 0;
          // కోత ముక్కలను ముందుగా సేకరించి, మొత్తం ఎన్ని షీట్లు అని తెలిశాకే ముద్రిస్తాము —
          // అప్పుడే "sheet 1 of 3" లాంటి సంఖ్య నిజంగా సరిపోతుంది.
          const slices: { data: string; heightMm: number }[] = [];
          while (srcY < imgHeightPx) {
            let sliceHeightPx = Math.min(maxSliceHeightPx, imgHeightPx - srcY);
            // ఈ కట్ ఏదైనా చక్రం మధ్యలో పడితే, ఆ చక్రం ఎగువ సరిహద్దుకు జరుపు —
            // చక్రం తదుపరి షీట్‌లో పూర్తిగా వస్తుంది (సగం చార్ట్ కనిపించదు).
            if (srcY + sliceHeightPx < imgHeightPx) {
              const cutCss = (srcY + sliceHeightPx) / pxPerCss;
              const startCss = srcY / pxPerCss;
              const hit = atomicBlocksCss.find((b) => cutCss > b.top + 2 && cutCss < b.bottom - 2);
              if (hit) {
                const headroom = hit.top - startCss;
                const blockFitsNextSheet = (hit.bottom - hit.top) * pxPerCss <= maxSliceHeightPx;
                if (blockFitsNextSheet && headroom >= maxSliceHeightPx / pxPerCss * 0.3) {
                  sliceHeightPx = Math.max(1, Math.floor(hit.top * pxPerCss) - srcY);
                }
              }
            }
            sliceCanvas.width = imgWidthPx;
            sliceCanvas.height = sliceHeightPx;
            sliceCtx.fillStyle = '#FFFEFA';
            sliceCtx.fillRect(0, 0, imgWidthPx, sliceHeightPx);
            sliceCtx.drawImage(canvas, 0, srcY, imgWidthPx, sliceHeightPx, 0, 0, imgWidthPx, sliceHeightPx);

            let blank = false;
            if (sliceIdx > 0) {
              // చివరి ముక్క ఖాళీగా ఉందా? — పుట చట్రం (సరిహద్దు గీత) లెక్కించకుండా
              // మధ్య ప్రాంతంలో మాత్రమే ఇంక్ నిష్పత్తిని కొలుస్తాము.
              const mx = Math.floor(imgWidthPx * 0.06);
              const my = Math.floor(sliceHeightPx * 0.06);
              const probeW = Math.max(1, imgWidthPx - mx * 2);
              const probeH = Math.max(1, sliceHeightPx - my * 2);
              const probe = sliceCtx.getImageData(mx, my, probeW, probeH).data;
              let inked = 0;
              let total = 0;
              for (let k = 0; k < probe.length; k += 4 * 37) {
                total += 1;
                if (probe[k] + probe[k + 1] + probe[k + 2] < 700) inked += 1;
              }
              // 6mm కంటే తక్కువ ఎత్తున్న చివరి ముక్కలో పఠనీయమైనది ఏమీ ఉండదు —
              // అది పుట చట్రం మిగిలిన సన్నని గీత మాత్రమే; దాన్ని ముద్రించము.
              blank = sliceHeightPx / pxPerMm < 6 || (total > 0 && inked / total < 0.002);
            }

            if (!blank) {
              slices.push({
                data:
                  imageFormat === 'PNG'
                    ? sliceCanvas.toDataURL('image/png')
                    : sliceCanvas.toDataURL('image/jpeg', jpegQuality),
                heightMm: sliceHeightPx / pxPerMm,
              });
            }
            srcY += sliceHeightPx;
            sliceIdx += 1;
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
          // మొత్తం షీట్ల సంఖ్య ఇప్పుడు తెలుసు — ప్రతి షీటుపై "sheet k of N" ముద్రించు.
          slices.forEach((slice, idx) => addSheetImage(slice.data, slice.heightMm, idx, slices.length));
        } finally {
          sliceCanvas.width = 0;
          sliceCanvas.height = 0;
        }
      }

      // పెద్ద canvas సహజ మెమరీ వెంటనే విడుదల.
      canvas.width = 0;
      canvas.height = 0;

      // ఈ గ్రంథ-పుట ఏ భౌతిక షీట్‌తో మొదలైందో నమోదు (బుక్‌మార్కుల కోసం).
      physicalStartSheetByPageIndex.set(i, startSheet);
    } finally {
      pageEl.style.width = prevWidth;
      pageEl.style.maxWidth = prevMaxWidth;
      pageEl.classList.remove(A4_EXPORT_CLASS, PDF_FIT_TIGHT_CLASS, PDF_FIT_TIGHTEST_CLASS);
    }

    // ప్రతి పుట తరువాత కొద్ది శ్వాస — GC కు, UI కు రెండింటికీ.
    if (i % 3 === 2) {
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
  }

  containerEl.classList.remove(A4_EXPORT_CLASS);

  // ── PDF బుక్‌మార్క్‌లు (outline) ──────────────────────────────────────
  // గ్రంథ పుట చిట్టా (granthaPageMap) నుంచే — విషయ సూచికలోని నంబర్లే ఇక్కడా.
  // jsPDF బుక్‌మార్క్ శీర్షికలను UTF-16 గా ఎన్‌కోడ్ చేయదు; అందుకే ASCII ఆంగ్ల
  // శీర్షికలు వాడుతున్నాము (తెలుగు శీర్షిక అక్షరాలు పాడైపోతాయి).
  try {
    // ఎంపిక చేసిన పుటలు ఎగుమతి అయినప్పుడు సూచిక సంఖ్య కాదు — మొత్తం గ్రంథంలో
    // ఆ పుట స్థానమే బుక్‌మార్క్ శీర్షికకు మూలం (లేకపోతే శీర్షికలు పక్కకు జరుగుతాయి).
    const outlinePages = pages.map((el) => GRANTHA_PAGES[allPages.indexOf(el)]);
    const parentByPart = new Map<string, ReturnType<typeof pdf.outline.add>>();
    let partIdx = 0;
    for (let i = 0; i < totalPages; i++) {
      const meta = outlinePages[i];
      const physicalPage = physicalStartSheetByPageIndex.get(i) ?? i + 1;
      const title = meta
        ? `${meta.num}. ${meta.titleEn.replace(/^\d+\.\s*/, '')}`
        : `Page ${i + 1}`;
      const safeTitle = title.replace(/[^\x20-\x7E]/g, '').trim() || `Page ${i + 1}`;
      const partKey = meta?.partTe ?? '';
      let parent = parentByPart.get(partKey);
      if (meta && !parent) {
        partIdx += 1;
        const partName = meta.partEn || `Part ${partIdx}`;
        parent = pdf.outline.add(null, partName, { pageNumber: physicalPage });
        parentByPart.set(partKey, parent);
      }
      pdf.outline.add(parent ?? null, safeTitle, { pageNumber: physicalPage });
    }
  } catch {
    /* బుక్‌మార్క్‌లు విఫలమైనా PDF డౌన్‌లోడ్ ఆగకూడదు */
  }

  const safeName = personName
    .replace(/[^a-zA-Z0-9_\u0C00-\u0C7F-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 32);

  const fileName = `Sampoorna_Jathakam_${safeName || 'Jathakudu'}_${birthDate}.pdf`;
  pdf.save(fileName);

  onProgress?.({
    isExporting: false,
    currentPage: totalPages,
    totalPages,
    statusMessageTe: `${totalPages}-పుటల గ్రంథం (${sheetCount} A4 షీట్లు) PDF విజయవంతంగా డౌన్‌లోడ్ చేయబడింది! (${fileName})`,
  });
}
