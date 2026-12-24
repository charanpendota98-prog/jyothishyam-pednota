/**
 * granthaExtendedPages.ts — విస్తృత గణన పుటల డేటా (గ్రంథ పుటలు 38–44)
 * ---------------------------------------------------------------------------
 * ఈ పుటలు కొత్త గణితం కాదు: ఇంజిన్ ఇప్పటికే లెక్కించిన డేటాను (షోడశవర్గం,
 * సాయన రేఖాంశాలు, దృక్ బలం, ఉపగ్రహ గణాలు, మైత్రి) పుస్తక రూపంలోకి సిద్ధం చేస్తాయి.
 *
 * మూలం (AstroSuite LifeSign పోలిక తర్వాత చేర్చినవి):
 *   38–39 షోడశవర్గ చక్రాలు I / II
 *   40    షోడశవర్గ పట్టిక + వర్గాధిపతులు
 *   41    దృక్ బలం (గ్రహ + భావ)
 *   42    సాయన (ఖగోళ) రేఖాంశాలు
 *   43    ఉపగ్రహ గణాలు — ధూమాది / గుళికాది + చక్రం
 *   44    మైత్రి త్రయం — స్థిర / తాత్కాలిక / పంచధా
 */
import type { CompleteChartResult, PlanetPosition } from './ephemeris.ts';
import { computeVargaVimshopaka } from './vargaVimsopakaEngine.ts';
import { computeUpagrahas } from './upagrahaEngine.ts';
import { computeAvakahada } from './avakahadaEngine.ts';
import { drikBalaVirupas } from './shadbalaDeepEngine.ts';
import { TELUGU_RASIS } from './rasiNames.ts';
import {
  buildContributorBindus,
  CONTRIBUTORS,
  CONTRIBUTOR_TE,
} from './ashtakavargaTables.ts';

const norm360 = (v: number) => ((v % 360) + 360) % 360;

/** డిగ్రీలను ° ′ ″ గా — పట్టికల కోసం. */
export const dmsOf = (lon: number): string => {
  const total = norm360(lon);
  const d = Math.floor(total);
  const mFull = (total - d) * 60;
  const m = Math.floor(mFull);
  const s = Math.round((mFull - m) * 60);
  const sFix = s === 60 ? 0 : s;
  const mFix = s === 60 ? m + 1 : m;
  return `${String(d).padStart(3, ' ')}° ${String(mFix).padStart(2, '0')}′ ${String(sFix).padStart(2, '0')}″`;
};

/** ఆ రాశి (0–11) పేరు — తెలుగు. */
const rasiTe = (signIndex: number): string =>
  TELUGU_RASIS[((signIndex % 12) + 12) % 12]?.nameTe ?? '';

/** వర్గ పేర్లు (D-కోడ్ → తెలుగు + ఆంగ్ల అర్థం). */
export const VARGA_META: Record<string, { nameTe: string; shortTe: string; areaTe: string }> = {
  d2Sign: { nameTe: 'హోరా (D2)', shortTe: 'D2', areaTe: 'ధనం · కుటుంబం' },
  d3Sign: { nameTe: 'ద్రేక్కాణ (D3)', shortTe: 'D3', areaTe: 'తోబుట్టువులు · ధైర్యం' },
  d4Sign: { nameTe: 'చతుర్థాంశ (D4)', shortTe: 'D4', areaTe: 'ఇల్లు · ఆస్తి' },
  d7Sign: { nameTe: 'సప్తాంశ (D7)', shortTe: 'D7', areaTe: 'సంతానం · సృజన' },
  d9Sign: { nameTe: 'నవాంశ (D9)', shortTe: 'D9', areaTe: 'భాగ్యం · వివాహం' },
  d10Sign: { nameTe: 'దశాంశ (D10)', shortTe: 'D10', areaTe: 'ఉద్యోగం · కీర్తి' },
  d12Sign: { nameTe: 'ద్వాదశాంశ (D12)', shortTe: 'D12', areaTe: 'తల్లిదండ్రులు' },
  d16Sign: { nameTe: 'షోడశాంశ (D16)', shortTe: 'D16', areaTe: 'వాహనం · సుఖం' },
  d20Sign: { nameTe: 'వింశాంశ (D20)', shortTe: 'D20', areaTe: 'ఆధ్యాత్మికత · ఉపాసన' },
  d24Sign: { nameTe: 'చతుర్వింశాంశ (D24)', shortTe: 'D24', areaTe: 'విద్య · నేర్పు' },
  d27Sign: { nameTe: 'భాంశ / సప్తవింశాంశ (D27)', shortTe: 'D27', areaTe: 'బలం · సహజశక్తి' },
  d30Sign: { nameTe: 'త్రింశాంశ (D30)', shortTe: 'D30', areaTe: 'అరిష్టం · దోషం' },
  d40Sign: { nameTe: 'ఖవేదాంశ (D40)', shortTe: 'D40', areaTe: 'మాతృకృప · శుభాశుభం' },
  d45Sign: { nameTe: 'అక్షవేదాంశ (D45)', shortTe: 'D45', areaTe: 'పితృకృప · సంపత్తి' },
  d60Sign: { nameTe: 'షష్ట్యంశ (D60)', shortTe: 'D60', areaTe: 'గత జన్మ కర్మ ఫలం' },
  d1Sign: { nameTe: 'రాశి (D1)', shortTe: 'D1', areaTe: 'శరీరం · సమస్త జీవితం' },
};

/** చక్రాల పుటల్లో వాడే 15 వర్గాలు (D1 తప్ప — అది పుట 1 లో ఉంది). */
export const VARGA_ORDER_SIXTEEN = [
  'd16Sign',
  'd20Sign',
  'd24Sign',
  'd27Sign',
  'd30Sign',
  'd40Sign',
  'd45Sign',
  'd60Sign',
  'd2Sign',
  'd3Sign',
  'd4Sign',
  'd7Sign',
  'd9Sign',
  'd10Sign',
  'd12Sign',
] as const;

export type VargaFieldKey = (typeof VARGA_ORDER_SIXTEEN)[number] | 'd1Sign';

export interface VargaChakraPage {
  meta: { key: VargaFieldKey; nameTe: string; shortTe: string; areaTe: string };
  lagnaRasiTe: string;
  /** 12 రాశుల్లో ఏ గ్రహాలు ఉన్నాయి (signIndex → గ్రహ నామాలు). */
  occupancy: { signIndex: number; rasiTe: string; bodiesTe: string[] }[];
}

const BODY_TE: Record<string, string> = {
  Sun: 'సూర్యుడు',
  Moon: 'చంద్రుడు',
  Mars: 'కుజుడు',
  Mercury: 'బుధుడు',
  Jupiter: 'గురువు',
  Venus: 'శుక్రుడు',
  Saturn: 'శని',
  Rahu: 'రాహువు',
  Ketu: 'కేతువు',
};

const signOf = (body: PlanetPosition, key: VargaFieldKey): number =>
  key === 'd1Sign' ? body.signIndex : (body[key] as number);

/**
 * పుట 38–39: షోడశవర్గ చక్రాలు — ప్రతి వర్గానికి లగ్న రాశి + గ్రహ నివాసం.
 */
export function buildVargaChakraPages(chart: CompleteChartResult): VargaChakraPage[] {
  const ascendant = chart.ascendant as unknown as Record<string, number>;
  return VARGA_ORDER_SIXTEEN.map((key) => {
    const meta = VARGA_META[key];
    const occupancy: VargaChakraPage['occupancy'] = [];
    for (let signIndex = 0; signIndex < 12; signIndex += 1) {
      const bodiesTe = chart.planets
        .filter((p) => signOf(p, key) === signIndex)
        .map((p) => BODY_TE[p.id] ?? p.name);
      const isLagna = (ascendant[key] as number) === signIndex;
      occupancy.push({
        signIndex,
        rasiTe: rasiTe(signIndex),
        bodiesTe: isLagna ? ['లగ్నం', ...bodiesTe] : bodiesTe,
      });
    }
    return {
      meta: { key, nameTe: meta.nameTe, shortTe: meta.shortTe, areaTe: meta.areaTe },
      lagnaRasiTe: rasiTe(ascendant[key] as number),
      occupancy,
    };
  });
}

export interface ShodasavargaMatrixRows {
  bodyTe: string;
  glyph: string;
  cells: { shortTe: string; rasiTe: string; dignityTe: string; house: number }[];
}

/**
 * పుట 40: షోడశవర్గ పట్టిక — ప్రతి గ్రహానికి 15 వర్గాల్లో రాశి + గౌరవం + భావం.
 */
export function buildShodasavargaMatrix(chart: CompleteChartResult): ShodasavargaMatrixRows[] {
  const report = computeVargaVimshopaka(chart);
  // VargaCode ఇంజిన్‌లో 'D1'…'D60' రూపంలో ఉంటుంది (ఇక్కడ d1Sign కీలు కాదు).
  const order = ['D1', 'D2', 'D3', 'D4', 'D7', 'D9', 'D10', 'D12', 'D16', 'D20', 'D24', 'D27', 'D30', 'D40', 'D45', 'D60'];
  return report.rows.map((row) => ({
    bodyTe: row.nameTe,
    glyph: row.glyph,
    cells: order.map((code) => {
      const cell = row.cells.find((c) => c.code === code);
      return {
        shortTe: code,
        rasiTe: cell?.rasiTe ?? '—',
        dignityTe: cell?.dignityTe ?? '',
        house: cell?.house ?? 0,
      };
    }),
  }));
}

export interface SayanaRowTe {
  nameTe: string;
  glyph: string;
  siderealDms: string;
  siderealRasiTe: string;
  tropicalDms: string;
  tropicalRasiTe: string;
  deltaDms: string;
}

/**
 * పుట 42: సాయన (ఖగోళ) రేఖాంశాలు — నిరయన తులనతో.
 */
export function buildSayanaRows(chart: CompleteChartResult): {
  rows: SayanaRowTe[];
  ayanamsaDms: string;
  noteTe: string;
} {
  const rows: SayanaRowTe[] = chart.planets.map((p) => {
    const sid = norm360(p.siderealLon);
    const trop = norm360(p.tropicalLon);
    return {
      nameTe: BODY_TE[p.id] ?? p.name,
      glyph: p.glyph,
      siderealDms: dmsOf(sid),
      siderealRasiTe: rasiTe(Math.floor(sid / 30)),
      tropicalDms: dmsOf(trop),
      tropicalRasiTe: rasiTe(Math.floor(trop / 30)),
      deltaDms: dmsOf(norm360(sid - trop)),
    };
  });
  return {
    rows,
    ayanamsaDms: chart.ayanamsaFormatted || dmsOf(chart.ayanamsaDeg),
    noteTe:
      'నిరయన = సాయన − అయనాంశ. తెలుగు పంచాంగ సంప్రదాయం నిరయన (లహిరి) పద్ధతిని వాడుతుంది; సాయనం పాశ్చాత్య ఖగోళ గణనకు ఉపయోగం.',
  };
}

export interface DrikBalaRowTe {
  nameTe: string;
  drikBala: number;
  noteTe: string;
}

export interface BhavaDrikBalaRowTe {
  house: number;
  signTe: string;
  cuspDms: string;
  total: number;
  contributions: { nameTe: string; virupas: number }[];
  verdictTe: string;
}

/**
 * పుట 41: దృక్ బలం — గ్రహాలపై పడే దృష్టి బలం + ప్రతి భావ ధ్రువంపై గ్రహ దృష్టి.
 * (పారాశర షడ్బల అ.26 స్ఫుట దృష్టి — drishtiTables)
 */
export function buildDrikBala(chart: CompleteChartResult): {
  grahaRows: DrikBalaRowTe[];
  bhavaRows: BhavaDrikBalaRowTe[];
  noteTe: string;
} {
  const EN_TO_TE: Record<string, string> = {
    Sun: 'సూర్యుడు', Moon: 'చంద్రుడు', Mars: 'కుజుడు', Mercury: 'బుధుడు',
    Jupiter: 'గురువు', Venus: 'శుక్రుడు', Saturn: 'శని', Rahu: 'రాహువు', Ketu: 'కేతువు',
  };
  const grahaRows: DrikBalaRowTe[] = chart.shadbala.map((s) => ({
    nameTe: EN_TO_TE[s.planet] ?? s.planet,
    drikBala: Math.round(s.drikBala * 100) / 100,
    noteTe:
      s.drikBala >= 15
        ? 'అధిక శుభ దృష్టి — బలం పెరుగుతుంది'
        : s.drikBala > 0
          ? 'సాధారణ శుభ దృష్టి'
          : s.drikBala < 0
            ? 'పాప దృష్టి — బలం తగ్గుతుంది'
            : 'దృష్టి తటస్థం',
  }));

  const grahas7 = chart.planets.filter((p) =>
    ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].includes(p.id)
  ) as (PlanetPosition & { id: 'Sun' | 'Moon' | 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn' })[];

  const bhavaRows: BhavaDrikBalaRowTe[] = chart.houses.map((h) => {
    const cusp = norm360(h.siderealCusp);
    const contributions = grahas7
      .map((p) => ({
        nameTe: BODY_TE[p.id] ?? p.name,
        virupas:
          Math.round(
            drikBalaVirupas(p.id, norm360(cusp - norm360(p.siderealLon))) * 100
          ) / 100,
      }))
      .filter((c) => c.virupas > 0)
      .sort((a, b) => b.virupas - a.virupas);
    const total = Math.round(contributions.reduce((sum, c) => sum + c.virupas, 0) * 100) / 100;
    return {
      house: h.house,
      signTe: rasiTe(h.signIndex),
      cuspDms: dmsOf(cusp),
      total,
      contributions,
      verdictTe:
        total >= 30
          ? 'బలమైన భావం — ఫలితాలు స్పష్టంగా కనిపిస్తాయి'
          : total >= 15
            ? 'మధ్యమ బలం'
            : total > 0
              ? 'అల్ప దృష్టి బలం'
              : 'దృష్టి లేదు',
    };
  });

  return {
    grahaRows,
    bhavaRows,
    noteTe:
      'దృక్ బలం = గ్రహాల స్ఫుట దృష్టి (30°–300°) విరూపాలు. షడ్బలంలో ఇది ఆరవ బలం; భావ ధ్రువం (కస్ప్) పై పడే బలం ఆ భావ ఫలిత స్పష్టతను తెలియజేస్తుంది.',
  };
}

export interface UpagrahaGroupPage {
  dhumadi: { nameTe: string; dms: string; rasiTe: string; house: number; natureTe: string }[];
  gulikadi: { nameTe: string; dms: string; rasiTe: string; house: number; natureTe: string }[];
  occupancy: { signIndex: number; rasiTe: string; bodiesTe: string[] }[];
  sunriseTe: string;
  sunsetTe: string;
  noteTe: string;
}

/**
 * పుట 43: ఉపగ్రహ గణాలు — ధూమాది (సూర్య ఆధారిత) మరియు గుళికాది (కాల ఆధారిత).
 */
export function buildUpagrahaGroups(chart: CompleteChartResult): UpagrahaGroupPage {
  const report = computeUpagrahas(chart);
  const map = (row: (typeof report.rows)[number]) => ({
    nameTe: row.nameTe,
    dms: row.dms,
    rasiTe: row.rasiTe,
    house: row.house,
    natureTe: row.natureTe,
  });
  const dhumadi = report.rows.filter((r) => r.kind === 'sun').map(map);
  const gulikadi = report.rows.filter((r) => r.kind === 'kala').map(map);

  const occupancy: UpagrahaGroupPage['occupancy'] = [];
  for (let signIndex = 0; signIndex < 12; signIndex += 1) {
    const bodiesTe = report.rows
      .filter((r) => r.signIndex === signIndex)
      .map((r) => r.nameTe);
    occupancy.push({ signIndex, rasiTe: rasiTe(signIndex), bodiesTe });
  }

  return {
    dhumadi,
    gulikadi,
    occupancy,
    sunriseTe: report.sunriseTe,
    sunsetTe: report.sunsetTe,
    noteTe: report.methodNoteTe,
  };
}

export interface MaitriTablePage {
  bodiesTe: string[];
  permanent: { labelTe: string; cellsTe: string[] }[];
  temporal: { labelTe: string; cellsTe: string[] }[];
  compound: { labelTe: string; cellsTe: string[] }[];
  noteTe: string;
}

/**
 * పుట 44: మైత్రి త్రయం — స్థిర (నైసర్గిక) · తాత్కాలిక · పంచధా మైత్రి.
 */
export function buildMaitriPage(chart: CompleteChartResult): MaitriTablePage {
  const report = computeAvakahada(chart);
  const maitri = report.maitri;
  const bodiesTe = maitri.map((row) => row.fromTe);
  const build = (pick: (cell: (typeof maitri)[number]['cells'][number]) => string) =>
    maitri.map((row) => ({
      labelTe: row.fromTe,
      cellsTe: row.cells.map(pick),
    }));
  const shortTe = (name: string): string =>
    name
      .replace('సూర్యుడు', 'సూర్య').replace('చంద్రుడు', 'చంద్ర').replace('కుజుడు', 'కుజ')
      .replace('బుధుడు', 'బుధ').replace('గురువు', 'గురు').replace('శుక్రుడు', 'శుక్ర')
      .replace('రాహువు', 'రాహు').replace('కేతువు', 'కేతు').replace('లగ్నం', 'లగ్న');
  return {
    bodiesTe: bodiesTe.map(shortTe),
    permanent: build((c) => c.naturalTe),
    temporal: build((c) => c.temporalTe),
    compound: build((c) => c.compoundTe),
    noteTe:
      'స్థిర మైత్రి = నైసర్గిక (పారాశర స్వభావ సంబంధం) · తాత్కాలిక = రాశి స్థితిని బట్టి (2/3/4/10/11/12 వ భావాలు మిత్రులు) · పంచధా = రెండూ కలిపి అతిమిత్ర/మిత్ర/సమ/శత్రు/అతిశత్రు.',
  };
}

/* ─────────────────────────────────────────────────────────────────────────────
 * పుట 45–46: ప్రస్థార అష్టకవర్గ పట్టిక
 * ఏ గ్రహం (బిందు గ్రహం) ఏ సాక్షి (8 మంది) నుంచి ఏ రాశికి బిందువు పొందింది.
 * ఇదే భిన్నాష్టకవర్గం, సర్వాష్టకవర్గం మూలం — సాక్షి స్థాయి పట్టిక.
 * ───────────────────────────────────────────────────────────────────────────── */
export interface PrastharaPlanet {
  planetEn: string;
  planetTe: string;
  glyph: string;
  contributors: { nameTe: string; cells: number[]; total: number }[];
  signTotals: number[];
  total: number;
}

const PRASHTARA_ORDER = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;

const PRASHTARA_GLYPH: Record<string, string> = {
  Sun: '☉', Moon: '☽', Mars: '♂', Mercury: '☿', Jupiter: '♃', Venus: '♀', Saturn: '♄',
};

export function buildPrasthara(chart: CompleteChartResult): {
  planets: PrastharaPlanet[];
  signNames: string[];
  noteTe: string;
} {
  const planetSigns: Record<string, number> = {};
  for (const p of chart.planets) planetSigns[p.id] = p.signIndex;
  const lagnaSign = chart.ascendant.signIndex;
  const bindus = buildContributorBindus(planetSigns, lagnaSign);

  const planets: PrastharaPlanet[] = PRASHTARA_ORDER.map((planet) => {
    const grid = bindus[planet] ?? [];
    const contributors = CONTRIBUTORS.map((c, idx) => {
      const cells = (grid[idx] ?? new Array(12).fill(false)).map((v) => (v ? 1 : 0));
      return {
        nameTe: CONTRIBUTOR_TE[c],
        cells,
        total: cells.reduce((a: number, b: number) => a + b, 0),
      };
    });
    const signTotals = Array.from({ length: 12 }, (_, signIdx) =>
      contributors.reduce((sum, row) => sum + (row.cells[signIdx] ? 1 : 0), 0)
    );
    return {
      planetEn: planet,
      planetTe: BODY_TE[planet] ?? planet,
      glyph: PRASHTARA_GLYPH[planet] ?? '',
      contributors,
      signTotals,
      total: signTotals.reduce((a, b) => a + b, 0),
    };
  });

  return {
    planets,
    signNames: Array.from({ length: 12 }, (_, i) => rasiTe(i)),
    noteTe:
      'ప్రస్థార అష్టకవర్గం: ప్రతి బిందు గ్రహానికి 8 మంది సాక్షులు (సూర్యుడు … లగ్నం) ఏ రాశులకు బిందువు ఇచ్చారో చూపే మూల పట్టిక. వరుస మొత్తాలు = ఆ రాశి భిన్నాష్టకవర్గ బిందువులు; 12 రాశుల మొత్తం = ఆ గ్రహం మొత్తం బిందువులు (సాధారణంగా 56).',
  };
}
