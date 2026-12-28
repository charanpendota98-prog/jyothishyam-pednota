import React from 'react';
import { ACCURACY } from '../engine/accuracySummary.ts';
import type { CompleteChartResult } from '../engine/ephemeris.ts';
import type { CompleteTeluguJathakamReport } from '../engine/teluguJathakam.ts';
import { TELUGU_PLANETS, TELUGU_RASIS } from '../engine/teluguJathakam.ts';
import {
  referrerFooterLine,
  referrerIntroHeading,
  type ReferrerBrand,
} from '../engine/referrerBook.ts';
import type { CompleteVerificationAndAnalysisReport } from '../engine/jathakaVerifications.ts';
import type { AstroVisionMasterReport } from '../engine/astroVisionAndTransitEngine.ts';
import type { SiddhantaAdvancedAppendicesReport } from '../engine/siddhantaAdvancedAppendices.ts';
import type { UpayaPariharaReport } from '../engine/upayaPariharaEngine.ts';
import type { SampoornaLifeChronicleReport } from '../engine/sampoornaLifeChronicleEngine.ts';
import { computeSampradayaSamanyaya } from '../engine/sampradayaSamanyayaEngine.ts';
import { generateTajikaVarshaphalaReport } from '../engine/tajikaVarshaphalaEngine.ts';
import {
  GRANTHA_PAGE_COUNT,
  GRANTHA_PAGES,
  granthaAnchor,
  granthaPartsTe,
} from '../engine/granthaPageMap.ts';
import { maskSourceNamesTe } from '../engine/sourceDisclosure.ts';
import { pageNumberOf } from '../engine/granthaOrder.ts';
import { buildGranthaProvenance } from '../engine/granthaProvenanceEngine.ts';
import { formatDatesTe, toDisplayDate } from '../engine/dateFormat.ts';
import { CORE_READING_PAGES, SECOND_READING_PAGES, isReferencePage, readingPathLineTe } from '../engine/readingPath.ts';
import { computeYogaVichara } from '../engine/yogaVicharaEngine.ts';
import { computeAshtakavargaPhala } from '../engine/ashtakavargaPhalaEngine.ts';
import {
  buildVargaChakraPages,
  buildShodasavargaMatrix,
  buildSayanaRows,
  buildDrikBala,
  buildUpagrahaGroups,
  buildMaitriPage,
  buildPrasthara,
  VARGA_META,
} from '../engine/granthaExtendedPages.ts';
import { computeAvakahada, MAITRI_TE } from '../engine/avakahadaEngine.ts';
import { generateKundaliSookshmaNadiReport } from '../engine/kundaliSookshmaNadiEngine.ts';
import { computeJeevitaVistara } from '../engine/jeevitaVistaraEngine.ts';
import { computeAntardashaPhalaBook } from '../engine/antardashaPhalaBookEngine.ts';
import type { AntardashaPhalaBook } from '../engine/antardashaPhalaBookEngine.ts';
import { computeGrahaSahayaka, AREAS } from '../engine/grahaSahayakaEngine.ts';
import { computeBhavaGrahaVistara } from '../engine/bhavaGrahaVistaraEngine.ts';
import { computePanchaPakshi } from '../engine/panchaPakshiEngine.ts';
import { computeVargaVimshopaka, computeVargaBheda } from '../engine/vargaVimsopakaEngine.ts';
import {
  MUHURTA_ACTIVITIES,
  searchFavorableMuhurtas,
  type MuhurtaActivityId,
} from '../engine/muhurtaEngine.ts';
import { computeGocharaReport } from '../engine/gocharaVedhaEngine.ts';
import { computeGrahaAvastha } from '../engine/grahaAvasthaEngine.ts';
import { computeDashaGocharaSamanvaya } from '../engine/dashaGocharaSamanvayaEngine.ts';
import { computeShubhaKala } from '../engine/shubhaKalaEngine.ts';
import { placeNameTe } from '../engine/placeNamesTe.ts';
import {
  buildGranthaPrayoga,
  granthaPrayogaSummaryTe,
  granthaSampradayaNoteTe,
} from '../engine/granthaPrayogaEngine.ts';

interface ClassicalJathakaPdfDocumentProps {
  chart: CompleteChartResult;
  jathakam: CompleteTeluguJathakamReport;
  verificationReport: CompleteVerificationAndAnalysisReport;
  astroVisionReport: AstroVisionMasterReport;
  advancedAppendices: SiddhantaAdvancedAppendicesReport;
  upayaReport: UpayaPariharaReport;
  lifeChronicle: SampoornaLifeChronicleReport;
  /** రిఫరర్ / పండిట్ ముద్ర — ఉంటే ప్రతి పుట అడుగున & మొదటి పుటలో ముద్రించబడుతుంది. */
  referrer?: ReferrerBrand | null;
  /** పండితుడు టైప్ చేసిన వ్యాఖ్యలు — చివరి పుటలో ముద్రించబడతాయి (యూజర్ ఇంటర్ఫేస్ నుంచి). */
  panditRemarks?: string;
}

/** ప్రతి పుట అడుగున పండిట్ ముద్ర — చిన్న ఫోటో · పేరు · ఫోన్ — ఒకే లైనులో. */
/** నక్షత్ర దేవత / గ్రహ నామాలు — ఇంగ్లీష్ నుంచి తెలుగు (పాఠ్యం మొత్తం తెలుగులో ఉండాలి). */
const NAKSHATRA_DEITY_TE: Record<string, string> = {
  'Ashwini Kumaras': 'అశ్వినీ కుమారులు',
  Yama: 'యముడు',
  Agni: 'అగ్ని',
  Brahma: 'బ్రహ్మ',
  Prajapati: 'ప్రజాపతి',
  Soma: 'సోముడు',
  Rudra: 'రుద్రుడు',
  Aditi: 'అదితి',
  Brihaspati: 'బృహస్పతి',
  Sarpa: 'సర్ప దేవతలు',
  Nagas: 'నాగ దేవతలు',
  Pitris: 'పితృ దేవతలు',
  Bhaga: 'భగుడు',
  Aryaman: 'అర్యముడు',
  Savitar: 'సవితుడు',
  Tvashtar: 'త్వష్ట',
  Vishvakarma: 'విశ్వకర్మ',
  Vayu: 'వాయువు',
  'Indra-Agni': 'ఇంద్రాగ్నులు',
  Indra: 'ఇంద్రుడు',
  Mitra: 'మిత్రుడు',
  Nirriti: 'నిరృతి',
  'Apah (Cosmic Waters)': 'ఆపః దేవతలు (జలం)',
  Vishvedevas: 'విశ్వేదేవతలు',
  Vishnu: 'విష్ణువు',
  'Eight Vasus': 'అష్ట వసువులు',
  Varuna: 'వరుణుడు',
  'Aja Ekapada': 'అజ ఏకపాదుడు',
  'Ahir Budhnya': 'అహిర్బుధ్న్యుడు',
  Pushan: 'పూషుడు',
};

const GRAHA_NAME_TE: Record<string, string> = {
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

/**
 * ప్రతి పుట అడుగున **ఒకే లైను** బ్రాండ్ ముద్ర:
 * [ఫోటో] పేరు · హోదా · ఊరు · ఫోన్ — ఎడమవైపు గ్రంథం పేరు.
 * పేరు పొడవుగా ఉన్నా లేఅవుట్ చెడకూడదు (ellipsis + title). పండిట్ లేకపోతే యాప్ లైను.
 */
const ReferrerBrandFooter: React.FC<{ referrer?: ReferrerBrand | null }> = ({ referrer }) => {
  if (!referrer) {
    return (
      <div
        className="referrer-brand-footer mt-2 pt-1 border-t border-[#4A4032]/50 flex items-center justify-center gap-2 text-[8.4px] text-[#5C3A21]"
        data-app-footer="1"
      >
        <span className="font-semibold tracking-wide">జ్యోతిష్యం · దృగ్గణిత తెలుగు జాతక గ్రంథం</span>
        <span className="opacity-70">శుభం భవతు</span>
      </div>
    );
  }
  return (
    <div
      className="referrer-brand-footer mt-2 pt-1 border-t border-[#4A4032]/50 flex items-center justify-center gap-1.5 text-[8.6px] text-[#5C3A21]"
      data-referrer-footer="1"
      title={referrerFooterLine(referrer)}
    >
      {referrer.photoDataUrl ? (
        <img
          src={referrer.photoDataUrl}
          alt={referrer.name}
          className="w-[15px] h-[15px] rounded-full object-cover border border-[#4A4032] shrink-0"
        />
      ) : null}
      <span className="font-semibold whitespace-nowrap overflow-hidden text-ellipsis max-w-full">
        {referrerFooterLine(referrer)}
      </span>
    </div>
  );
};

/** మొదటి పుట — పెద్ద ఫోటోతో పండిట్ పరిచయం & వారి కథ (సమర్పణ). */
const ReferrerIntroBlock: React.FC<{ referrer?: ReferrerBrand | null }> = ({ referrer }) => {
  if (!referrer) return null;
  return (
    <div className="mt-3 border-2 border-[#7A1818] bg-[#FBF6E9] p-2.5" data-referrer-intro="1">
      <div className="text-center text-[11px] font-bold text-[#7A1818] border-b border-[#4A4032]/50 pb-1 mb-2">
        {referrerIntroHeading(referrer)}
      </div>
      <div className="flex items-start gap-3">
        {referrer.photoDataUrl ? (
          <img
            src={referrer.photoDataUrl}
            alt={referrer.name}
            className="w-[112px] h-[112px] object-cover border-2 border-double border-[#4A4032] shadow-md shrink-0"
          />
        ) : (
          <div className="w-[112px] h-[112px] border-2 border-dashed border-[#4A4032]/60 shrink-0 flex items-center justify-center text-[9px] text-[#8B6914] text-center leading-tight">
            ఫోటో<br />జోడించండి
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="text-[14px] font-bold text-[#7A1818] leading-tight">
            {referrer.titleTe ? `${referrer.titleTe} ` : ''}{referrer.name}
          </div>
          {referrer.placeTe ? (
            <div className="text-[9.6px] text-[#4A3B2C] mt-0.5">📍 {referrer.placeTe}</div>
          ) : null}
          <div className="mt-1 inline-flex items-center gap-1.5 border border-[#7A1818]/40 bg-[#FFFDF6] px-2 py-[3px]">
            <span className="text-[9px] text-[#7A1818] font-semibold">సంప్రదింపు ఫోన్</span>
            <span className="text-[11px] font-bold text-[#181412] tracking-wide">{referrer.phone}</span>
          </div>
          {referrer.storyTe ? (
            <p className="text-[9.4px] text-[#181412] leading-relaxed text-justify mt-1.5 whitespace-pre-line">
              {referrer.storyTe}
            </p>
          ) : (
            <p className="text-[9.4px] text-[#4A3B2C] leading-relaxed mt-1.5 italic">
              ఈ సంపూర్ణ జాతక మహాగ్రంథం {referrer.name} గారి మార్గదర్శనంలో అందించబడినది.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

const YOGA_TIER_TE: Record<string, string> = {
  raja: 'రాజయోగ వర్గం',
  dhana: 'ధనయోగ వర్గం',
  mahapurusha: 'మహాపురుష వర్గం',
  chandra: 'చంద్ర యోగ వర్గం',
  surya: 'సూర్య యోగ వర్గం',
  dosha: 'దోష వర్గం',
  general: 'సామాన్య యోగం',
};

type ClassicalVargaKey =
  | 'd1Sign'
  | 'd9Sign'
  | 'd10Sign'
  | 'd2Sign'
  | 'd3Sign'
  | 'd4Sign'
  | 'd7Sign'
  | 'd12Sign'
  | 'd16Sign'
  | 'd20Sign'
  | 'd24Sign'
  | 'd27Sign'
  | 'd30Sign'
  | 'd40Sign'
  | 'd45Sign'
  | 'd60Sign';

/**
 * Pure Classical South Indian 4x4 Box Kundali Table (Maroon & Black Ink on Ivory/White Paper)
 * Layout follows the traditional Telugu peetham printed-jathakam format
 */
const ClassicalSouthIndianChakraBox: React.FC<{
  chart: CompleteChartResult;
  vargaKey: ClassicalVargaKey;
  titleTe: string;
  subtitleTe: string;
  mandiSign?: number;
  gulikaSign?: number;
  compact?: boolean;
}> = ({
  chart,
  vargaKey,
  titleTe,
  subtitleTe,
  mandiSign,
  gulikaSign,
  compact = false,
}) => {
  const ascSign =
    vargaKey === 'd1Sign'
      ? chart.ascendant.signIndex
      : chart.ascendant[vargaKey];

  const getCellContent = (signIdx: number) => {
    const isLagna = ascSign === signIdx;
    const planetsHere = chart.planets.filter((p) => {
      const pSign = vargaKey === 'd1Sign' ? p.signIndex : p[vargaKey];
      return pSign === signIdx;
    });
    const hasMandi = mandiSign === signIdx;
    const hasGulika = gulikaSign === signIdx;
    const rasiShort = TELUGU_RASIS[signIdx]?.nameTe.split(' ')[0] ?? '';

    return (
      <div
        className={`w-full h-full flex flex-col justify-between ${
          compact ? 'p-1 min-h-[52px]' : 'p-1.5 min-h-[72px]'
        } relative ${isLagna ? 'bg-[#FBF3B4]' : 'bg-[#FFFEFA]'}`}
      >
        <div className="flex items-center justify-between text-[9px] leading-none border-b border-[#4A4032]/25 pb-0.5">
          <span className="text-[#6E5528] font-semibold">{rasiShort}</span>
          {isLagna && (
            <span className="px-1 py-0.2 bg-[#7A1818] text-white font-bold text-[8.5px] rounded-[2px]">
              లగ్నం
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1 my-auto py-0.5">
          {planetsHere.map((p) => {
            const shortTe = TELUGU_PLANETS[p.id]?.shortTe ?? p.name.slice(0, 2);
            return (
              <span
                key={p.id}
                className={`font-bold ${
                  compact ? 'text-[10.5px]' : 'text-[12px]'
                } leading-tight ${
                  p.id === 'Sun' || p.id === 'Mars'
                    ? 'text-[#8B1A1A]'
                    : p.id === 'Jupiter' || p.id === 'Venus'
                      ? 'text-[#144D3E]'
                      : 'text-[#181412]'
                }`}
              >
                {shortTe}
                {p.isRetrograde && p.id !== 'Rahu' && p.id !== 'Ketu' ? '(వ)' : ''}
              </span>
            );
          })}
          {hasMandi && (
            <span className="text-[10px] font-bold text-[#6E260E] underline">
              మాం
            </span>
          )}
          {hasGulika && (
            <span className="text-[9.5px] font-semibold text-[#5C3A21]">
              (గుళి)
            </span>
          )}
        </div>

        <div className="absolute top-0 right-1 text-[7.5px] font-semibold text-[#1F1B16] leading-none">
          {signIdx + 1}
        </div>
      </div>
    );
  };

  return (
    <div
      data-pdf-atomic="chakra"
      className="border border-[#1F1B16] bg-[#FCF8CE] text-[#181412]"
    >
      <div className="grid grid-cols-4 border-collapse">
        {/* Row 1: Pisces (11), Aries (0), Taurus (1), Gemini (2) */}
        <div className="border border-[#4A4032]">{getCellContent(11)}</div>
        <div className="border border-[#4A4032]">{getCellContent(0)}</div>
        <div className="border border-[#4A4032]">{getCellContent(1)}</div>
        <div className="border border-[#4A4032]">{getCellContent(2)}</div>

        {/* Row 2: Aquarius (10), Center 2x2 Box, Cancer (3) */}
        <div className="border border-[#4A4032]">{getCellContent(10)}</div>
        <div className="col-span-2 row-span-2 border-2 border-[#7A1818] bg-[#FBF5E6] flex flex-col items-center justify-center p-2 text-center">
          <div className="text-[9px] text-[#7A1818] font-bold tracking-wider">
            || శ్రీరస్తు - శుభమస్తు ||
          </div>
          <div
            className={`${
              compact ? 'text-xs' : 'text-sm'
            } font-bold text-[#7A1818] mt-0.5`}
          >
            {titleTe}
          </div>
          <div className="text-[9.5px] text-[#4A3B2C] mt-0.5">{subtitleTe}</div>
          <div className="text-[9.5px] font-bold text-[#144D3E] mt-1">
            లగ్నం: {TELUGU_RASIS[ascSign]?.nameTe.split(' ')[0]}
          </div>
        </div>
        <div className="border border-[#4A4032]">{getCellContent(3)}</div>

        {/* Row 3: Capricorn (9), [Center], Leo (4) */}
        <div className="border border-[#4A4032]">{getCellContent(9)}</div>
        <div className="border border-[#4A4032]">{getCellContent(4)}</div>

        {/* Row 4: Sagittarius (8), Scorpio (7), Libra (6), Virgo (5) */}
        <div className="border border-[#4A4032]">{getCellContent(8)}</div>
        <div className="border border-[#4A4032]">{getCellContent(7)}</div>
      </div>
      <ChakraLegend chart={chart} />
    </div>
  );
};

/**
 * చక్రం కింద సంకేత వివరణ — రిఫరెన్స్ (AstroSuite) శైలి: చిన్న పెట్టెలు, “చం = చంద్రుడు”.
 */
const ChakraLegend: React.FC<{ chart: CompleteChartResult }> = ({ chart }) => {
  const ids = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'];
  const present = ids.filter((id) => chart.planets.some((p) => p.id === id));
  return (
    <div className="flex flex-wrap gap-x-1.5 gap-y-1 px-1 py-1 border-t border-[#1F1B16] bg-[#FCF8CE]">
      {present.map((id) => {
        const abbr = TELUGU_PLANETS[id]?.shortTe ?? id;
        const full = TELUGU_PLANETS[id]?.nameTe ?? id;
        return (
          <span
            key={`leg-${id}`}
            className="inline-flex items-center gap-1 border border-[#1F1B16] bg-[#FBF6D8] px-1.5 py-[1px] text-[7.6px] leading-tight text-[#1F1B16]"
          >
            <strong className="font-bold">{abbr}</strong> = {full}
          </span>
        );
      })}
    </div>
  );
};

/**
 * Sripati Bhava Chalita 4x4 Classical Box (shows shifted planets in their true Chalita Bhava)
 */
const ClassicalBhavaChalitaBox: React.FC<{
  chart: CompleteChartResult;
  verificationReport: CompleteVerificationAndAnalysisReport;
}> = ({ chart, verificationReport }) => {
  const ascSign = chart.ascendant.signIndex;

  const getCellContent = (signIdx: number) => {
    const houseNum = ((signIdx - ascSign + 12) % 12) + 1;
    const isLagna = houseNum === 1;
    const row = verificationReport.bhavaChalitaTable.find(
      (b) => b.bhavaNumber === houseNum
    );
    const rasiShort = TELUGU_RASIS[signIdx]?.nameTe.split(' ')[0] ?? '';

    return (
      <div
        className={`w-full h-full flex flex-col justify-between p-1.5 min-h-[68px] relative ${
          isLagna ? 'bg-[#FBF3B4]' : 'bg-[#FFFEFA]'
        }`}
      >
        <div className="flex items-center justify-between text-[9px] leading-none border-b border-[#4A4032]/25 pb-0.5">
          <span className="text-[#6E5528] font-semibold">
            {houseNum}వ భా. ({rasiShort})
          </span>
          {isLagna && (
            <span className="px-1 py-0.2 bg-[#7A1818] text-white font-bold text-[8px] rounded-[2px]">
              లగ్న మధ్యం
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-1 my-auto py-0.5">
          {row && row.chalitaPlanetsTe.length > 0 ? (
            row.chalitaPlanetsTe.map((pName, i) => (
              <span
                key={`chalita-p-${pName}-${i}`}
                className="font-bold text-[10.5px] text-[#7A1818] leading-tight"
              >
                {pName.split(' ')[0]}
              </span>
            ))
          ) : (
            <span className="text-[9px] text-[#8B6914]/50">—</span>
          )}
        </div>

        <div className="text-right text-[7.5px] text-[#5C3A21] font-mono-tabular leading-none">
          మధ్య: {row?.madhyaDMS.split(' ')[0] ?? ''}
        </div>
      </div>
    );
  };

  return (
    <div
      data-pdf-atomic="chakra"
      className="border border-[#1F1B16] bg-[#FCF8CE] text-[#181412]"
    >
      <div className="grid grid-cols-4 border-collapse">
        <div className="border border-[#4A4032]">{getCellContent(11)}</div>
        <div className="border border-[#4A4032]">{getCellContent(0)}</div>
        <div className="border border-[#4A4032]">{getCellContent(1)}</div>
        <div className="border border-[#4A4032]">{getCellContent(2)}</div>

        <div className="border border-[#4A4032]">{getCellContent(10)}</div>
        <div className="col-span-2 row-span-2 border-2 border-[#7A1818] bg-[#FBF5E6] flex flex-col items-center justify-center p-2 text-center">
          <div className="text-[9px] text-[#7A1818] font-bold">
            || శ్రీపతి పద్ధతి ||
          </div>
          <div className="text-xs font-bold text-[#7A1818] mt-0.5">
            భావ చలిత కుండలి (Bhava Chalita)
          </div>
          <div className="text-[9px] text-[#4A3B2C] mt-0.5">
            భావ సంధి & చలిత గ్రహ స్థితి
          </div>
          <div className="text-[9px] font-bold text-[#144D3E] mt-1">
            10వ మధ్యం (MC): {chart.midheaven.formattedDMS}
          </div>
        </div>
        <div className="border border-[#4A4032]">{getCellContent(3)}</div>

        <div className="border border-[#4A4032]">{getCellContent(9)}</div>
        <div className="border border-[#4A4032]">{getCellContent(4)}</div>

        <div className="border border-[#4A4032]">{getCellContent(8)}</div>
        <div className="border border-[#4A4032]">{getCellContent(7)}</div>
        <div className="border border-[#4A4032]">{getCellContent(6)}</div>
        <div className="border border-[#4A4032]">{getCellContent(5)}</div>
      </div>
    </div>
  );
};

/** పుస్తక పుటల సంఖ్య — ఒకే మూలం (PDF హెడర్, UI టెక్స్ట్ రెండూ ఇదే చదువుతాయి) */
export const JATHAKAM_PDF_PAGES = GRANTHA_PAGE_COUNT;


/** 81 భుక్తి ఫలాలు — మూడు పుటలుగా (మహాదశ 3 చొప్పున). */
const BhuktiPhalaPage: React.FC<{
  adBook: AntardashaPhalaBook;
  part: number;
  id: string;
  header: React.ReactNode;
  referrer?: ReferrerBrand | null;
  /** జన్మ తేదీ — దీనికి ముందు ముగిసిన భుక్తులు † తో గుర్తించబడతాయి (అస్పష్టత నివారణ). */
  birthDate?: string;
}> = ({ adBook, part, id, header, referrer = null, birthDate = '' }) => (
  <section id={id} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
    {header}
    <div className="mb-1.5 text-[9px] text-[#5C3A21] leading-snug">
      {adBook.methodNoteTe} <span className="text-[#7A1818]">{adBook.sourceNoteTe}</span>
    </div>

    {adBook.sections.slice(part * 3, part * 3 + 3).map((sec) => (
      <div key={sec.lord} className="mb-2 border border-[#4A4032]">
        <div className="bg-[#F3E8CE] px-2 py-1 flex flex-wrap items-baseline justify-between gap-1">
          <span className="grantha-h4 text-[10px] font-bold">
            {sec.lordTe} మహాదశ — {sec.house}వ భావం · సగటు బలం {sec.scoreAvg}%
          </span>
          <span className="text-[8.5px] font-mono-tabular text-[#5C3A21]">{sec.startLocal} → {sec.endLocal}</span>
        </div>
        <div className="px-2 py-1 text-[8.6px] leading-snug text-justify border-b border-[#4A4032]/40">{sec.summaryTe}</div>
        <table className="w-full border-collapse text-[8.1px] leading-tight">
          <thead>
            <tr className="bg-[#F9F4E8] text-[#5C3A21]">
              <th className="py-0.5 px-1 text-left w-[11%]">భుక్తి</th>
              <th className="py-0.5 px-1 text-left w-[13%]">కాలం</th>
              <th className="py-0.5 px-1 text-left w-[52%]">ఫలం</th>
              <th className="py-0.5 px-1 text-left w-[24%]">జాగ్రత్త · పరిహారం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/25">
            {sec.rows.map((r, i) => (
              <tr key={`${r.bhuktiLord}-${i}`} className={r.isRunning ? 'bg-[#FDF0D5]' : i % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#FAF6EC]'}>
                <td className="py-[2px] px-1 align-top">
                  <div className="font-semibold text-[#7A1818]">
                    {r.bhuktiLordTe.split(' ')[0]}
                    {r.isRunning ? ' ★' : ''}
                    {birthDate && r.endLocal.slice(0, 10) < birthDate ? ' †' : ''}
                  </div>
                  <div className="text-[7.1px]">{r.relationTe} · {r.dignityTe.split('(')[0]}</div>
                </td>
                <td className="py-[2px] px-1 align-top font-mono-tabular text-[7.4px]">{r.startLocal}<br />{r.endLocal}</td>
                <td className="py-[2px] px-1 align-top">
                  <strong>{r.headlineTe}</strong> {r.phalaTe}
                </td>
                <td className="py-[2px] px-1 align-top text-[7.6px]">
                  <div className="text-[#7A1818]">{r.cautionTe}</div>
                  <div className="text-[#144D3E]">{r.remedyTe}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ))}
    <div className="text-[8px] text-[#5C3A21] text-right">
      ★ = ప్రస్తుతం నడుస్తున్న భుక్తి · † = జన్మకు ముందే ముగిసిన భుక్తి (మహాదశ మొత్తం
      9 భుక్తుల పూర్తి చక్రం చూపబడుతోంది; ఈ జాతకంలో ఆ భాగం గతించింది) · మొత్తం 81 భుక్తులు ·{' '}
      {adBook.currentPathTe}
    </div>
    <ReferrerBrandFooter referrer={referrer} />
      </section>
);

/**
 * పుస్తకంలోని ప్రతి వాక్యాన్ని మూల-గ్రంథ ముసుగు ద్వారా పంపుతుంది.
 * JSX చెట్టులో string పిల్లలు మాత్రమే మారుతాయి — className/అంకెలు మారవు.
 */
function maskDeep(node: React.ReactNode): React.ReactNode {
  // పుస్తకంలో ప్రతి స్ట్రింగ్ ఇక్కడి నుంచే వెళ్తుంది → తేదీలు మొత్తం DD-MM-YYYY రూపంలో
  // ముద్రితమవుతాయి (లోపల లెక్కలకు ISO రూపమే ఉంటుంది).
  if (typeof node === 'string') return formatDatesTe(maskSourceNamesTe(node));
  if (Array.isArray(node)) {
    // ముసుగు వేసిన తర్వాత కొత్త array అవుతుంది — React కీ హెచ్చరిక రాకుండా కీ ఇస్తాం.
    return node.map((child, i) => {
      const masked = maskDeep(child);
      if (React.isValidElement(masked) && masked.key == null) {
        return React.cloneElement(masked, { key: `mk-${i}` });
      }
      return masked;
    });
  }
  if (React.isValidElement(node)) {
    const el = node as React.ReactElement<Record<string, unknown> & { children?: React.ReactNode }>;
    const props = el.props ?? {};
    const nextProps: Record<string, unknown> = {};
    let propsChanged = false;
    for (const [key, value] of Object.entries(props)) {
      if (key === 'children' || typeof value === 'function' || value == null) {
        nextProps[key] = value;
        continue;
      }
      const masked = maskValueDeep(value);
      if (masked !== value) propsChanged = true;
      nextProps[key] = masked;
    }
    const maskedChildren = props.children === undefined ? undefined : maskDeep(props.children);
    if (!propsChanged && maskedChildren === props.children) return el;
    return React.cloneElement(
      el as React.ReactElement<Record<string, unknown>>,
      nextProps,
      maskedChildren
    );
  }
  return node;
}

/**
 * పిల్ల కాంపొనెంట్లకు వెళ్లే డేటా (object/array) లోపల ఉన్న వాక్యాలను కూడా ముసుగు చేస్తుంది.
 * ఉదా. `rows={[{ noteTe: 'మూలం: …' }]}` — ఇది children కాదు, prop; అందుకే విడిగా.
 */
function maskValueDeep(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') return formatDatesTe(maskSourceNamesTe(value));
  if (depth > 6 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    let changed = false;
    const out = value.map((v) => {
      const m = maskValueDeep(v, depth + 1);
      if (m !== v) changed = true;
      return m;
    });
    return changed ? out : value;
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  let changed = false;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    const m = maskValueDeep(v, depth + 1);
    if (m !== v) changed = true;
    out[k] = m;
  }
  return changed ? out : value;
}

/** పుస్తక మూలాన్ని ముసుగుతో చుట్టే చిన్న సహాయకం. */
function maskBookSources(node: React.ReactElement): React.ReactElement {
  return maskDeep(node) as React.ReactElement;
}

export const ClassicalJathakaPdfDocument: React.FC<
  ClassicalJathakaPdfDocumentProps
> = ({
  chart,
  jathakam,
  verificationReport,
  astroVisionReport,
  advancedAppendices,
  upayaReport,
  lifeChronicle,
  referrer = null,
  panditRemarks = '',
}) => {
  const TOTAL_PAGES = JATHAKAM_PDF_PAGES;
  const currentYear = new Date().getFullYear();
  const varshaphalaReport = React.useMemo(
    () => generateTajikaVarshaphalaReport(chart, currentYear),
    [chart, currentYear]
  );
  const samanyaya = React.useMemo(() => computeSampradayaSamanyaya(chart), [chart]);
  const yogaVichara = React.useMemo(() => computeYogaVichara(chart), [chart]);
  const avPhala = React.useMemo(() => computeAshtakavargaPhala(chart), [chart]);
  const avakahada = React.useMemo(() => computeAvakahada(chart), [chart]);
  const sookshma = React.useMemo(() => generateKundaliSookshmaNadiReport(chart), [chart]);
  const vistara = React.useMemo(() => computeJeevitaVistara(chart), [chart]);
  const adBook = React.useMemo(() => computeAntardashaPhalaBook(chart), [chart]);
  const sahayaka = React.useMemo(() => computeGrahaSahayaka(chart), [chart]);
  const vistaraDeep = React.useMemo(() => computeBhavaGrahaVistara(chart), [chart]);
  const avastha = React.useMemo(() => computeGrahaAvastha(chart), [chart]);
  const samanvaya = React.useMemo(() => computeDashaGocharaSamanvaya(chart), [chart]);
  const shubhaKala = React.useMemo(() => computeShubhaKala(chart), [chart]);
  const panchaPakshi = React.useMemo(() => computePanchaPakshi(chart), [chart]);
  /** వర్గబేద — దశావర్గ బల సమన్వయం (రిఫరెన్స్ PDF లోని “VargaBheda” కి సమానం). */
  const vargaBheda = React.useMemo(() => computeVargaBheda(computeVargaVimshopaka(chart)), [chart]);
  /** కళి దినం (కలి ఆహర్గణం) — కలియుగ ప్రారంభం (క్రీ.పూ. 3102 ఫిబ్రవరి 18, JD 588465.5) నుంచి గడిచిన రోజులు. */
  const kaliDinam = Math.floor((chart.julianDay ?? 0) - 588465.5);

  /** శీర్షికలో మాట ఆధారంగా పుట సంఖ్య (పఠన మార్గదర్శిని కోసం). */
  const pageOf = (keyword: string): string => {
    const hit = GRANTHA_PAGES.find((pg) => pg.titleTe.includes(keyword));
    return hit ? String(hit.num) : '—';
  };

  /** పఠన మార్గదర్శిని — 24 ప్రశ్నలు, రెండు కాలమ్లలో 12 వరుసలు.  */
  const READING_GUIDE_ROWS: Array<Array<[string, string]>> = (() => {
    const pairs: Array<[string, string]> = [
      ['నా లగ్నం, రాశి, నక్షత్రం ఏమిటి?', pageOf('ముఖపత్రం')],
      ['ఇప్పుడు ఏ దశ నడుస్తోంది?', pageOf('మహాదశా')],
      ['నా భావ చక్రం, భావ చలితం, ఉపగ్రహాలు?', pageOf('భావ చలితం')],
      ['రాబోయే 12 నెలలు ఎలా ఉన్నాయి?', pageOf('దశా × గోచార')],
      ['నా వ్యక్తిత్వం, శరీరం ఎలా ఉంటాయి?', pageOf('1. తను')],
      ['నా దశల పూర్తి పట్టిక (81 భుక్తులు)?', pageOf('81 మహాదశా')],
      ['నా ధనం, కుటుంబం, మాట?', pageOf('2. ధన')],
      ['నా దశలకు ఫలాలు?', pageOf('భుక్తి ఫలాలు')],
      ['ధైర్యం, సహోదరులు, ప్రయత్నం?', pageOf('3. సహజ')],
      ['నా జీవన రంగాలు (ఆరోగ్యం/ధనం/వృత్తి)?', pageOf('జీవిత విస్తర')],
      ['ఇల్లు, భూమి, విద్య, తల్లి?', pageOf('4. సుఖ')],
      ['నా గ్రహ సహాయకులు ఎవరు?', pageOf('గ్రహ సహాయకులు')],
      ['సంతానం, బుద్ధి, పూర్వ పుణ్యం?', pageOf('5. సుత')],
      ['నా 16 వర్గాలు (D1–D60)?', pageOf('షోడశవర్గ')],
      ['శత్రువులు, రోగం, రుణం?', pageOf('6. శత్రు')],
      ['నా ఉపగ్రహాలు (ధూమాది)?', pageOf('ఉపగ్రహ గణాలు')],
      ['వివాహం, భాగస్వామి?', pageOf('7. కళత్ర')],
      ['నా జైమిని కారకులు, ఆరూఢ?', pageOf('జైమిని')],
      ['ఆయుష్షు, మారకం, గూఢ విద్య?', pageOf('8. ఆయుర్')],
      ['నా గ్రహ మైత్రి (స్థిర/తాత్కాలిక)?', pageOf('మైత్రి త్రయం')],
      ['భాగ్యం, ధర్మం, గురువు?', pageOf('9. భాగ్య')],
      ['నా గ్రహ అవస్థలు, ఇష్ట/కష్ట ఫలం?', pageOf('గ్రహ అవస్థలు')],
      ['వృత్తి, కీర్తి, అధికారం?', pageOf('10. కర్మ')],
      ['రాబోయే గోచారం, సాడే సాతి?', pageOf('గోచార')],
      ['ఆదాయం, లాభం, కోరికలు?', pageOf('11. లాభ')],
      ['ఉద్యోగం/వివాహానికి శుభ ముహూర్తం?', pageOf('శుభ ముహూర్తాలు')],
      ['వ్యయం, మోక్షం, విదేశం?', pageOf('12. వ్యయ')],
      ['నా జన్మ పక్షి (పంచపక్షి)?', pageOf('పంచపక్షి')],
    ];
    const rows: Array<Array<[string, string]>> = [];
    for (let i = 0; i < pairs.length; i += 2) rows.push(pairs.slice(i, i + 2));
    return rows;
  })();

  /**
   * లక్ష్యాల వారీ శుభ కాలాలు — ఉద్యోగం · వివాహం · వ్యాపారం · గృహప్రవేశం.
   * ముహూర్త చింతామణి నియమాలతో `searchFavorableMuhurtas` రాబోయే 60 రోజులను స్కాన్ చేసి,
   * ప్రతి లక్ష్యానికి అత్యుత్తమ 3 తేదీలను ఇస్తుంది (కల్పిత తేదీలు లేవు).
   */
  const goalMuhurtas = React.useMemo(() => {
    const goals: { id: MuhurtaActivityId; titleTe: string }[] = [
      { id: 'udyogam', titleTe: 'ఉద్యోగం / వృత్తి ప్రారంభం' },
      { id: 'vivaha', titleTe: 'వివాహం / నిశ్చయం' },
      { id: 'vyaparam', titleTe: 'వ్యాపారం ప్రారంభం' },
      { id: 'grihapravesham', titleTe: 'గృహప్రవేశం' },
    ];
    const startIso = new Date().toISOString().slice(0, 10);
    return goals.map((g) => {
      let top: ReturnType<typeof searchFavorableMuhurtas> = [];
      try {
        const list = searchFavorableMuhurtas(
          g.id,
          startIso,
          60,
          chart.input.lat,
          chart.input.lng,
          chart.input.tzOffsetHours,
          chart,
          { minScore: 60 }
        );
        top = [...list].sort((a, b) => b.shubhaScore - a.shubhaScore).slice(0, 3);
      } catch {
        top = [];
      }
      return { ...g, top, config: MUHURTA_ACTIVITIES[g.id] };
    });
  }, [chart]);
  const granthaPrayoga = React.useMemo(() => buildGranthaPrayoga(chart), [chart]);

  const granthaSampradayaNote = React.useMemo(() => granthaSampradayaNoteTe(chart), [chart]);
  const gochara = React.useMemo(() => {
    const moon = chart.planets.find((p) => p.id === 'Moon');
    return computeGocharaReport(moon?.signIndex ?? 0, Math.floor((moon?.siderealLon ?? 0) / (360 / 27)), {
      tzOffsetHours: chart.input.tzOffsetHours ?? 5.5,
      siderealMode: (chart.input.ayanamsa as never) ?? 'lahiri',
    });
  }, [chart]);

  // ఒక్క చూపులో సమాధానాలు — ప్రతి ప్రశ్నకూ ఇంజిన్ విలువ, పక్కన ఆ విషయపు పుట.
  const glanceAnswers = React.useMemo(() => {
    const pageOf = (needle: string): number | null =>
      GRANTHA_PAGES.find((pg) => pg.titleTe.includes(needle))?.num ?? null;
    const dom = (id: string) => vistara.domains.find((d) => d.id === id);
    const line = (id: string) => {
      const d = dom(id);
      if (!d) return '—';
      const w = d.timing?.[0];
      return `${d.verdictTe} (${d.scorePct}%). తగిన కాలం: ${w ? `${w.periodTe} — ${w.yearsTe.split('→')[0].trim()} నుంచి` : 'కాలం లెక్కలో లేదు'}`;
    };
    return [
      { qTe: 'నా జీవితం మొత్తం ఎలా ఉంటుంది?', aTe: `${vistara.overallTe}. అత్యుత్తమ రంగం: ${vistara.bestDomainTe}; శ్రద్ధ అవసరమైన రంగం: ${vistara.watchDomainTe}.`, pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'ఇప్పుడు నా జీవితంలో ఏ దశ నడుస్తోంది?', aTe: samanvaya.runningTe, pageNum: pageOf('దశా × గోచార') },
      { qTe: 'వివాహం ఎప్పుడు?', aTe: line('marriage'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'ఉద్యోగం / వృత్తిలో పెరుగుదల ఎప్పుడు?', aTe: line('career'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'డబ్బు, ఆస్తి, పొదుపు ఎలా?', aTe: line('wealth'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'ఆరోగ్యం ఎలా ఉంటుంది?', aTe: line('health'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'పిల్లలు, కుటుంబ వృద్ధి?', aTe: line('children'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'విదేశ యాత్ర / స్థల మార్పు?', aTe: line('foreign'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'చదువు, నైపుణ్యం?', aTe: line('education'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'ఆధ్యాత్మికత, ధర్మ మార్గం?', aTe: line('spirituality'), pageNum: pageOf('జీవిత విస్తర') },
      { qTe: 'నాకు బలమైన గ్రహం ఏది?', aTe: `${avastha.strongestTe} — ${avastha.summaryTe.split(';')[0]}.`, pageNum: pageOf('గ్రహ అవస్థలు') },
      { qTe: 'బలహీన గ్రహం ఏది, దానిపై శ్రద్ధ ఎందుకు?', aTe: `${avastha.weakestTe} — అవస్థలు బలహీనంగా ఉన్నందున ఆ గ్రహం ఇచ్చే ఫలం ఆలస్యంగా వస్తుంది; పరిహార పుట చూడండి.`, pageNum: pageOf('గ్రహ అవస్థలు') },
      {
        qTe: 'నాలో ఏ దోషం ఉంది?',
        aTe: (() => {
          const present = vistaraDeep.doshas.filter((d) => d.present);
          if (!present.length) return `${vistaraDeep.doshas.length} దోషాలు పరిశీలించాం — ఏదీ ఏర్పడలేదు.`;
          return present
            .map((d) => `${d.nameTe}${d.severityTe === 'తీవ్రం' ? ' (తీవ్రం)' : ''}`)
            .join(' · ') + ` — మొత్తం ${vistaraDeep.doshas.length} లో ${present.length} ఏర్పడ్డాయి; భంగం/పరిహారం ఆ పుటలో.`;
        })(),
        pageNum: pageOf('దోష సూక్ష్మ'),
      },
      { qTe: 'ఏ భావం బలంగా, ఏది బలహీనంగా ఉంది?', aTe: `బలమైన భావం ${avPhala.strongestHouse} (సర్వాష్టక ${avPhala.rows[avPhala.strongestHouse - 1]?.bindus ?? 0} బిందువులు), బలహీనం ${avPhala.weakestHouse} (సర్వాష్టక ${avPhala.rows[avPhala.weakestHouse - 1]?.bindus ?? 0} బిందువులు).`, pageNum: pageOf('అష్టకవర్గ భావ') },
      { qTe: 'నా జాతకానుసారం మంచి తేదీలు ఏవి?', aTe: shubhaKala.windows.flatMap((w) => w.dates).length ? `ఉదా. ${shubhaKala.windows.flatMap((w) => w.dates).sort((a, b) => b.favourableCount - a.favourableCount)[0]?.dateISO} — కార్యం వారీగా పూర్తి జాబితా పక్క పుటలో.` : 'తగిన తేదీలు దొరకలేదు.', pageNum: pageOf('శుభ ముహూర్తాలు') },
      { qTe: 'నాకు ఇష్ట దిక్కు ఏది?', aTe: `${shubhaKala.directions[0]?.directionTe} (${shubhaKala.directions[0]?.lordTe}); వృత్తికి ${shubhaKala.directions[1]?.directionTe}.`, pageNum: pageOf('శుభ ముహూర్తాలు') },
      { qTe: 'సాడే సాతి ఉందా?', aTe: gochara.sadeSati.active ? `ఉంది — ${gochara.sadeSati.phaseTe}. ${gochara.sadeSati.noteTe}` : `లేదు. ${gochara.sadeSati.noteTe}`, pageNum: pageOf('గోచార ఫలం') },
      { qTe: 'ఈ సంవత్సరం ఎలా ఉంది?', aTe: samanvaya.summaryTe, pageNum: pageOf('దశా × గోచార') },
      { qTe: 'ఏ నెలలో జాగ్రత్త పడాలి?', aTe: `అత్యంత అనుకూలం ${samanvaya.strongestMonth?.monthTe} (${samanvaya.strongestMonth?.score}/100); అత్యంత తక్కువ ${samanvaya.weakestMonth?.monthTe} (${samanvaya.weakestMonth?.score}/100).`, pageNum: pageOf('దశా × గోచార') },
    ];
  }, [vistara, avastha, yogaVichara, avPhala, samanvaya, shubhaKala, gochara]);
  const mandiObj = advancedAppendices.upagrahas.find((u) => u.id === 'Mandi');
  const gulikaObj = advancedAppendices.upagrahas.find((u) => u.id === 'Gulika');

  /** సూచికలో పొడవైన శీర్షికలను చిన్నదిగా — “—”, “(” వద్ద ఆపి, ఎక్కువైతే … */
  const granthaShortTitleTe = (title: string): string => {
    const base = title.split(' — ')[0].split(' (')[0].trim();
    if (base.length <= 40) return base;
    const cut = base.slice(0, 40);
    const space = cut.lastIndexOf(' ');
    return `${(space >= 20 ? cut.slice(0, space) : cut).trimEnd()}…`;
  };

  /**
   * ప్రతి పుటపై ఒకే విధమైన “రన్నింగ్ హెడ్” — మూడు స్థాయిలు:
   *   1. మాస్ట్‌హెడ్ (గ్రంథం పేరు · ప్రమాణం) + కుడివైపు పుట సంఖ్యా ఫలకం
   *   2. అధ్యాయ శీర్షిక (ఈ పుట ఏమి చెబుతుంది)
   *   3. జాతకుని గుర్తింపు వరుస
   * ఫలకం `nowrap` — ఇది శీర్షిక మీదకి ఎప్పుడూ రాదు (పాత లేఅవుట్‌లో
   * పొడవైన శీర్షిక మడతపడి “పుట 35 / 46” దాని మీద పడిపోయేది).
   */
  const PageHeaderStrip: React.FC<{ pageNum: number; pageTitleTe: string }> = ({
    pageNum,
    pageTitleTe,
  }) => (
    // రిఫరెన్స్ (AstroSuite 118 పుటలు) లో ప్రతి పుట **రన్నింగ్ హెడ్ లేదు** —
    // పైన ఏమీ ఉండదు, కేవలం అడుగున బ్రాండ్ + పుట సంఖ్య. అందుకే ఇక్కడ
    // గ్రంథ నామం / జాతకుని వరుస / “పుట n / 61” ఫలకం తీసేశాం; ఈ పుట విషయం
    // ఒకే చిన్న ఎరుపు వాక్యంగా మిగిలింది (దృష్టి సాగదీయదు).
    <header className="grantha-runhead grantha-runhead-min">
      <div className="grantha-headline grantha-headline-min grantha-headline-chapter">{pageTitleTe}</div>
      <div className="grantha-folio-min">పుట {pageNum} / {TOTAL_PAGES}</div>
    </header>
  );

  const saptaIds = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];
  // ప్రమాణ పట్టిక — ప్రతి వాక్యానికి ఆధారం (ఇంజిన్ నుంచే, చేతితో కాదు)
  const provenance = buildGranthaProvenance(chart);

  return maskBookSources(
    <div className="classical-grantha-root space-y-8 text-[#181412]" data-tiny-ok>
      {/* ===================================================================== */}
      {/* COVER: శ్రీ గణేశ చిత్రం · గ్రంథ నామం · జాతక పరిచయం (LifeSign ముఖచిత్ర శైలి) */}
      {/* ===================================================================== */}
      <section
        id={`grantha-p${pageNumberOf(61)}`}
        className="classical-grantha-page bg-[#FFFDF6] border-[4px] border-double border-[#7A1818] p-6 shadow-xl print-avoid-break"
      >
        <PageHeaderStrip pageNum={pageNumberOf(61)} pageTitleTe="ముఖచిత్రం — శ్రీ గణేశ స్తుతి · గ్రంథ నామం · జాతక పరిచయం" />

        <div className="text-center mt-1">
          <div className="text-[11px] font-bold text-[#7A1818] tracking-[0.28em]">|| శ్రీ గణాధిపతయే నమః ||</div>
          <img
            src="/ganesha-vignette.jpg"
            alt="శ్రీ గణేశ"
            loading="eager"
            className="mx-auto mt-2 mb-2 h-[86mm] w-auto object-contain"
          />
          <div className="text-[9.5px] italic text-[#5C3A21] leading-snug">
            &ldquo;వక్రతుండ మహాకాయ సూర్యకోటి సమప్రభ | నిర్విఘ్నం కురు మే దేవ సర్వకార్యేషు సర్వదా ||&rdquo;
          </div>
          <h1 className="text-[21px] font-bold text-[#7A1818] mt-2 leading-tight">
            శ్రీ సంపూర్ణ దృగ్గణిత జాతక మహాగ్రంథం
          </h1>
          <div className="text-[10.5px] text-[#4A3B2C] font-semibold mt-1">
            {JATHAKAM_PDF_PAGES} పుటలు · {granthaPartsTe().length} భాగాలు · దృక్ సిద్ధాంత ప్రమాణం · చిత్రపక్ష (లహిరి) అయనాంశం{' '}
            {chart.ayanamsaFormatted}
          </div>
        </div>

        {/* జాతక పరిచయం — ఒక్క చూపులో */}
        <div className="mt-3 border-2 border-[#7A1818] bg-[#FBF6E9] p-3">
          <div className="text-center grantha-h4 text-[10px] font-bold mb-1.5 tracking-wider">
            జాతక పరిచయం (Horoscope Identity)
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
            <div><span className="text-[#5C3A21]">జాతకుడు:</span> <strong className="text-[#7A1818]">{chart.input.name}</strong></div>
            <div><span className="text-[#5C3A21]">జన్మ తేదీ:</span> <strong>{chart.input.date}</strong></div>
            <div><span className="text-[#5C3A21]">జన్మ సమయం:</span> <strong>{chart.input.time}</strong></div>
            <div><span className="text-[#5C3A21]">స్థలం:</span> <strong>{placeNameTe(chart.input.city)}</strong></div>
            <div><span className="text-[#5C3A21]">లగ్నం:</span> <strong>{TELUGU_RASIS[chart.ascendant.signIndex]?.nameTe ?? '—'}</strong></div>
            <div><span className="text-[#5C3A21]">జన్మ నక్షత్రం:</span> <strong>{jathakam.janmaNakshatramTe ?? chart.panchanga?.nakshatra?.name ?? '—'}</strong></div>
            <div><span className="text-[#5C3A21]">తిథి:</span> <strong>{jathakam.tithiTe.split(' (')[0]}</strong></div>
            <div><span className="text-[#5C3A21]">వారం:</span> <strong>{jathakam.vasaramTe}</strong></div>
          </div>
        </div>

        <div className="mt-3 text-center text-[10px] italic text-[#5C3A21]">
          <strong className="not-italic text-[#7A1818]">జననీ శ్లోకం: </strong>
          &ldquo;జననీ జన్మభూమిశ్చ స్వర్గాదపి గరీయసి&rdquo; — తల్లి, జన్మభూమి స్వర్గం కన్నా గొప్పవి.
        </div>

        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 1: MUKHAPATRAM, SWASTISRI PROCLAMATION, PANCHANGA, D1 & D9, SPHUTAS */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(1)}`} className="classical-grantha-page bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl print-avoid-break">
        <PageHeaderStrip
          pageNum={pageNumberOf(1)}
          pageTitleTe="ముఖపత్రం, పంచాంగం, రాశి-నవాంశ చక్రాలు & నిరయన గ్రహ స్ఫుటములు"
        />

        {/* శ్రీ మంగళ శ్లోకం — సంక్షిప్తం (పూర్తి ముఖచిత్రం మొదటి పుటపై ఉంది) */}
        <div className="text-center border-b-2 border-[#7A1818] pb-2 mb-3 bg-[#FBF6E9] p-2 border border-[#4A4032]">
          <div className="text-[10.5px] font-bold text-[#7A1818] tracking-widest">
            || శ్రీ గణాధిపతయే నమః · అవిఘ్నమస్తు ||
          </div>
          <div className="text-[10px] text-[#5C3A21] italic mt-0.5">
            &ldquo;ఆదిత్యాయ చ సోమాయ మంగళాయ బుధాయ చ | గురు శుక్ర శనిభ్యశ్చ రాహవే కేతవే నమః ||&rdquo;
          </div>
          <div className="text-[10px] text-[#4A3B2C] font-semibold mt-0.5">
            కలియుగ శాలివాహన శక దృగ్గణిత పద్ధతి · జూలియన్ దినం: {chart.julianDay.toFixed(4)}
          </div>
        </div>

        {/* సమర్పణ — పండితుల ఫోటో & కథ: మొదటి పుటలోనే, పెద్దగా (యథా పాఠకుల ఆకాంక్ష) */}
        <ReferrerIntroBlock referrer={referrer} />

        {/* SwastiSri Formal Horoscope Proclamation Box */}
        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5 mb-3.5 text-[11px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">స్వస్తిశ్రీ జన్మపత్రికా వాక్య ప్రమాణము: </strong>
          {advancedAppendices.swastiSriProclamationTe}
        </div>

        {/* Two-Column Master Panchanga & Janma Vivaralu Table */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3.5">
          <table className="w-full border-collapse border border-[#4A4032] text-[10.5px]">
            <thead>
              <tr>
                <th colSpan={2} className="bg-[#7A1818] text-white py-1 px-2.5 text-left font-bold">
                  1. జన్మ వివరములు & పంచాంగ అంగములు (Birth & Panchanga Details)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#8B6914]/40">
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] w-2/5 border-r border-[#4A4032]/40">
                  జాతకుని పేరు & లింగం
                </td>
                <td className="py-1 px-2 font-bold text-[#7A1818]">
                  {chart.input.name} ({(chart.input.gender ?? 'male') === 'female' ? 'స్త్రీ / అమ్మాయి' : 'పురుషుడు / అబ్బాయి'})
                </td>
              </tr>
              <tr className="bg-[#F9F4E8]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  జన్మ తేదీ & సమయం (ఇష్టఘడియలు)
                </td>
                <td className="py-1 px-2 font-bold">
                  {chart.input.date} · {chart.input.time} ({jathakam.udayadiIshtaGhatikaluTe})
                </td>
              </tr>
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  జన్మ స్థలం (అక్షాంశ-రేఖాంశాలు)
                </td>
                <td className="py-1 px-2">
                  {placeNameTe(chart.input.city)} ({chart.input.lat.toFixed(2)}°N, {chart.input.lng.toFixed(2)}°E)
                </td>
              </tr>
              <tr className="bg-[#F9F4E8]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  తెలుగు సంవత్సరం, ఆయనం, ఋతువు
                </td>
                <td className="py-1 px-2 font-semibold">
                  {jathakam.samvatsaramTe} · {jathakam.ayanamTe.split(' (')[0]} · {jathakam.rituvuTe.split(' (')[0]}
                </td>
              </tr>
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  మాసం, పక్షం & తిథి
                </td>
                <td className="py-1 px-2">
                  {jathakam.masamTe.split(' (')[0]} · {jathakam.pakshamTe.split(' (')[0]} · <strong>{jathakam.tithiTe.split(' (')[0]}</strong>
                </td>
              </tr>
              <tr className="bg-[#F9F4E8]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  వాసరం (వారం), నిత్య యోగం & కరణం
                </td>
                <td className="py-1 px-2">
                  {jathakam.vasaramTe} · {jathakam.yogamTe.split(' (')[0]} · {jathakam.karanamTe.split(' (')[0]}
                </td>
              </tr>
              <tr className="bg-[#F9F4E8]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  కళి దినం (కలి ఆహర్గణం)
                </td>
                <td className="py-1 px-2 font-mono-tabular">
                  {kaliDinam.toLocaleString('en-IN')} రోజులు (కలియుగాది క్రీ.పూ. 3102 ఫిబ్రవరి 18 నుంచి · JD {chart.julianDay.toFixed(2)})
                </td>
              </tr>
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  సూర్యోదయం – సూర్యాస్తమయం
                </td>
                <td className="py-1 px-2 font-mono-tabular">
                  {jathakam.suryodayamTe} – {jathakam.suryastamayamTe} (దినమానం: {jathakam.dinamanamTe})
                </td>
              </tr>
            </tbody>
          </table>

          <table className="w-full border-collapse border border-[#4A4032] text-[10.5px]">
            <thead>
              <tr>
                <th colSpan={2} className="bg-[#7A1818] text-white py-1 px-2.5 text-left font-bold">
                  2. ముఖ్య జాతక సూచికలు (Horoscope Key Signatures)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#8B6914]/40">
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] w-2/5 border-r border-[#4A4032]/40">
                  జన్మ రాశి (చంద్ర రాశి) & అధిపతి
                </td>
                <td className="py-1 px-2 font-bold text-[#7A1818]">
                  {jathakam.janmaRasiTe} (అధిపతి: {jathakam.janmaRasiAdhipatiTe.split(' (')[0]})
                </td>
              </tr>
              <tr className="bg-[#F9F4E8]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  జన్మ నక్షత్రం, పాదం & నామాక్షరం
                </td>
                <td className="py-1 px-2 font-bold text-[#144D3E]">
                  {jathakam.janmaNakshatramTe} — {jathakam.janmaPadam}వ పాదం (అక్షరం: &ldquo;{jathakam.namaAksharamTe}&rdquo; | {jathakam.allFourPadaAksharaluTe})
                </td>
              </tr>
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  జన్మ లగ్నం, నవాంశ & దశాంశ లగ్నం
                </td>
                <td className="py-1 px-2 font-bold">
                  {jathakam.janmaLagnamTe} · D9: {jathakam.navamsaLagnamTe.split(' ')[0]} · D10: {jathakam.dasamsaLagnamTe.split(' ')[0]}
                </td>
              </tr>
              <tr className="bg-[#F9F4E8]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  గణం, యోని, నాడి & రజ్జువు
                </td>
                <td className="py-1 px-2">
                  {jathakam.ganaTe.split(' (')[0]} · {jathakam.yoniTe.split(' (')[0]} · {jathakam.nadiTe.split(' (')[0]} · {jathakam.rajjuTe.split(' (')[0]}
                </td>
              </tr>
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  జన్మకాల వింశోత్తరి దశా శేషం
                </td>
                <td className="py-1 px-2 font-bold text-[#7A1818]">
                  {jathakam.dashaBalanceAtBirthTe}
                </td>
              </tr>
              <tr className="bg-[#F9F4E8]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  మాంది (Mandi) & గుళిక (Gulika)
                </td>
                <td className="py-1 px-2 font-semibold">
                  మాంది: {mandiObj?.rasiNameTe} ({mandiObj?.degreeInSignFormatted}) · గుళిక: {gulikaObj?.rasiNameTe} ({gulikaObj?.degreeInSignFormatted})
                </td>
              </tr>
              <tr className="bg-[#FFFEFA]">
                <td className="py-1 px-2 font-semibold text-[#5C3A21] border-r border-[#4A4032]/40">
                  ఆత్మకారకుడు (AK) & ఆరూఢ లగ్నం (AL)
                </td>
                <td className="py-1 px-2 font-semibold">
                  AK: {jathakam.jaiminiKarakas[0]?.planetNameTe} · AL: {jathakam.arudhaPadas[0]?.rasiNameTe.split(' ')[0]} · UL: {jathakam.arudhaPadas[1]?.rasiNameTe.split(' ')[0]}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* నక్షత్ర గుణాలు (Star Qualities) — రిఫరెన్స్ PDF లోని “Star Qualities” కి సమానం */}
        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-3.5">
          <div className="text-[10.5px] font-bold text-[#7A1818] mb-1">
            నక్షత్ర గుణాలు (Star Qualities) — {jathakam.janmaNakshatramTe.split(' (')[0]} · {jathakam.janmaPadam}వ పాదం
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-3 gap-y-0.5 text-[9.6px] leading-snug">
            <div>
              నక్షత్రాధిపతి:{' '}
              <strong>{GRAHA_NAME_TE[String(chart.panchanga?.nakshatra?.lord ?? '')] ?? String(chart.panchanga?.nakshatra?.lord ?? '—')}</strong>
            </div>
            <div>
              నక్షత్ర దేవత:{' '}
              <strong>{NAKSHATRA_DEITY_TE[String(chart.panchanga?.nakshatra?.deity ?? '')] ?? String(chart.panchanga?.nakshatra?.deity ?? '—')}</strong>
            </div>
            <div>గణం: <strong>{jathakam.ganaTe.split(' (')[0]}</strong></div>
            <div>యోని: <strong>{jathakam.yoniTe.split(' (')[0]}</strong></div>
            <div>నాడి: <strong>{jathakam.nadiTe.split(' (')[0]}</strong></div>
            <div>రజ్జువు: <strong>{jathakam.rajjuTe.split(' (')[0]}</strong></div>
            <div>నామాక్షరం: <strong>{jathakam.namaAksharamTe}</strong></div>
            <div>నక్షత్రం గడిచిన భాగం: <strong>{(chart.panchanga?.nakshatra?.percentElapsed ?? 0)}%</strong></div>
          </div>
        </div>

        {/* Side-by-Side Classical South Indian Rasi (D1) & Navamsa (D9) Chakras with Mandi & Gulika */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-3.5">
          <ClassicalSouthIndianChakraBox
            chart={chart}
            vargaKey="d1Sign"
            titleTe="రాశి చక్రం (D1 Rasi Kundali)"
            subtitleTe="నవగ్రహములు + మాంది (మాం) & గుళిక (గుళి)"
            mandiSign={mandiObj?.rasiIndex}
            gulikaSign={gulikaObj?.rasiIndex}
          />
          <ClassicalSouthIndianChakraBox
            chart={chart}
            vargaKey="d9Sign"
            titleTe="నవాంశ చక్రం (D9 Navamsa Kundali)"
            subtitleTe="ధర్మ, కళత్ర & గ్రహ అంతర్బల చక్రం"
            mandiSign={mandiObj?.navamsaIndex}
            gulikaSign={gulikaObj?.navamsaIndex}
          />
        </div>

        {/* Complete Nirayana Graha & Upagraha Sphuta Table (with KP Sub-Lord) */}
        <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] leading-snug">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-1 px-2 text-left font-bold">మీ ప్రశ్న</th>
              <th className="py-1 px-2 text-left font-bold w-[9%]">పుట</th>
              <th className="py-1 px-2 text-left font-bold border-l border-white/30">మీ ప్రశ్న</th>
              <th className="py-1 px-2 text-left font-bold w-[9%]">పుట</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {READING_GUIDE_ROWS.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                {row.map(([q, pg], j) => (
                  <React.Fragment key={j}>
                    <td className={`py-1 px-2 ${j === 2 ? 'border-l border-[#4A4032]/40' : ''}`}>{q}</td>
                    <td className="py-1 px-2 font-mono-tabular font-bold text-[#7A1818] whitespace-nowrap">{pg}</td>
                  </React.Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* రాహు పాత సంప్రదాయం — మధ్యమ (పంచాంగం) మరియు సత్య (ఆస్కులేటింగ్) రెండూ */}
        <div className="mt-2 border-t border-[#4A4032]/40 pt-1.5 text-[9.5px] leading-snug text-[#5C3A21]">
          <strong className="text-[#7A1818]">రాహు పాత సంప్రదాయం:</strong>{' '}
          ఈ గ్రంథం మధ్యమ రాహును (తెలుగు పంచాంగ పత్రికల ముద్రిత జాతక ప్రమాణం) వాడుతుంది —
          మధ్యమ రాహు{' '}
          <span className="font-semibold">
            {TELUGU_RASIS[Math.floor(chart.nodeSphuta.meanSiderealLon / 30)]?.nameTe.split(' ')[0]}{' '}
            {(chart.nodeSphuta.meanSiderealLon % 30).toFixed(2)}°
          </span>
          , సత్య రాహు{' '}
          <span className="font-semibold">
            {TELUGU_RASIS[Math.floor(chart.nodeSphuta.trueSiderealLon / 30)]?.nameTe.split(' ')[0]}{' '}
            {(chart.nodeSphuta.trueSiderealLon % 30).toFixed(2)}°
          </span>{' '}
          (భేదం {chart.nodeSphuta.differenceDeg.toFixed(2)}°). కేతువు ఎల్లప్పుడూ రాహువుకు సరిగ్గా 180° ఎదురుగా.
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 3: ఒక్క చూపులో సమాధానాలు — 19 ప్రశ్నలకు ఈ జాతకం ఇచ్చే ఉత్తరం          */}
      {/* ===================================================================== */}
<section id={`grantha-p${pageNumberOf(3)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(3)} pageTitleTe="ఒక్క చూపులో సమాధానాలు — మనిషి అడిగే 19 ప్రశ్నలకు ఈ జాతకం ఇచ్చే ఉత్తరం" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-2 text-[9px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఈ పుటను ముందుగా చదవండి: </strong>
          ఒక మనిషి తన జాతకం గురించి అడిగే ముఖ్య ప్రశ్నలన్నీ ఇక్కడ ఒకే చోట — సమాధానం ఒక్క వాక్యంలో,
          పక్కనే ఆ విషయం పూర్తిగా వివరించిన పుట సంఖ్య. వివరాలు కావాలంటే ఆ పుటకు వెళ్లండి.
          ప్రతి సమాధానం ఈ కుండలి గణన నుంచే — ఏదీ స్థిరంగా రాయబడలేదు.
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[8.2px] leading-snug">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[26%]">ప్రశ్న</th>
              <th className="py-0.5 px-1 text-left w-[66%]">ఈ జాతకం ఇచ్చే సమాధానం</th>
              <th className="py-0.5 px-1 text-right w-[8%]">పుట</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {glanceAnswers.map((g, idx) => (
              <tr key={g.qTe} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[2.5px] px-1 align-top font-semibold text-[#7A1818]">{g.qTe}</td>
                <td className="py-[2.5px] px-1 align-top">{g.aTe}</td>
                <td className="py-[2.5px] px-1 align-top text-right font-mono font-bold">{g.pageNum ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 border-t border-[#4A4032] pt-1.5 text-[8px] text-[#5C3A21] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">గుర్తుంచుకోండి: </strong>
          ఇది “అన్నీ మంచే జరుగుతుంది” అనే పుస్తకం కాదు. ఎక్కడ బలం ఉందో, ఎక్కడ శ్రమ పడాల్సి ఉంటుందో —
          రెండూ ఇక్కడ ఉన్నాయి. దశలు, గోచారాలు మారుతుంటాయి కాబట్టి ఈ సమాధానాలు ఈ రోజు
          ({samanvaya.asOfISO}) నాటివి; పుస్తకంలోని కాలరేఖ పుటలు ముందు మార్పులను చూపుతాయి.
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>
      {/* ===================================================================== */}
      {/* PAGE: ఒక్క చూపులో — 16 ముఖ్య అంకెలు (At a Glance)                              */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(37)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(37)} pageTitleTe="ఒక్క చూపులో — మీ జాతకం 16 ముఖ్య అంకెలు" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5 mb-3 text-[10.5px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఈ పుట ఎందుకు: </strong>
          గ్రంథం పొడవు — కానీ మీ జాతకానికి మూలమైన 16 అంకెలు ఇవే. ఇవి సరిపోలితే మిగిలిన ప్రతి పుట
          (దశలు, యోగాలు, గోచారం) స్వయంచాలకంగా ఇవే అంకెల నుండి లెక్కించబడతాయి. ఏదైనా తప్పు అనిపిస్తే
          ఈ 16 అంకెలను ముందు సరిచూసుకోండి.
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {[
            ['జాతకుడు', `${chart.input.name}`, ''],
            ['జన్మ తేదీ', `${chart.input.date}`, ''],
            ['జన్మ సమయం', `${chart.input.time}`, `ఇష్టఘడియలు ${jathakam.udayadiIshtaGhatikaluTe}`],
            ['జన్మ స్థలం', placeNameTe(chart.input.city), `${chart.input.lat.toFixed(2)}°N · ${chart.input.lng.toFixed(2)}°E`],
            ['లగ్నం', TELUGU_RASIS[chart.ascendant.signIndex]?.nameTe ?? '—', `${(chart.ascendant.activeLon ?? 0).toFixed(2)}°`],
            ['తిథి', `${jathakam.tithiTe.split(' (')[0]}`, `${jathakam.pakshamTe.split(' (')[0]} · ${(chart.panchanga?.tithi?.percentElapsed ?? 0)}%`],
            ['వారం', `${jathakam.vasaramTe}`, ''],
            ['నక్షత్రం', `${jathakam.janmaNakshatramTe}`, `పాదం ${chart.panchanga?.nakshatra?.pada ?? '—'} · ${(chart.panchanga?.nakshatra?.percentElapsed ?? 0)}%`],
            ['నక్షత్రాధిపతి', GRAHA_NAME_TE[String(chart.panchanga?.nakshatra?.lord ?? '')] ?? String(chart.panchanga?.nakshatra?.lord ?? '—'), ''],
            ['నక్షత్ర దేవత', NAKSHATRA_DEITY_TE[String(chart.panchanga?.nakshatra?.deity ?? '')] ?? String(chart.panchanga?.nakshatra?.deity ?? '—'), ''],
            ['యోగం', `${jathakam.yogamTe.split(' (')[0]}`, ''],
            ['కరణం', `${jathakam.karanamTe.split(' (')[0]}`, ''],
            ['సూర్యోదయం', `${chart.panchanga?.sunTimes?.sunriseLocal ?? '—'}`, `దినమానం ${(chart.panchanga?.sunTimes?.dayDurationHours ?? 0).toFixed(2)} గం.`],
            ['సూర్యాస్తమయం', `${chart.panchanga?.sunTimes?.sunsetLocal ?? '—'}`, `అభిజిత్ ${chart.panchanga?.muhurtas?.abhijitMuhurta ?? '—'}`],
            ['జూలియన్ దినం', `${(chart.julianDay ?? 0).toFixed(4)}`, 'JD'],
            ['కలి దినం', kaliDinam.toLocaleString('en-IN'), 'కలియుగాది నుండి'],
          ].map(([label, value, sub], i) => (
            <div key={i} className={`border border-[#4A4032] p-2 ${i % 2 === 0 ? 'bg-[#FBF6E9]' : 'bg-[#FFFEFA]'}`}>
              <div className="text-[9px] uppercase tracking-wide text-[#7A1818] font-bold">{label}</div>
              <div className="text-[12px] font-bold text-[#2B1B0E] leading-tight break-words">{value}</div>
              {sub ? <div className="text-[9px] text-[#5C3A21] leading-tight">{sub}</div> : null}
            </div>
          ))}
        </div>

        <div className="mt-3 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[9.5px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఆయనాంశ: </strong>
          {chart.ayanamsaFormatted ?? '—'} (లహిరి) ·{' '}
          <strong className="text-[#7A1818]">గణన శకం: </strong>
          స్విస్ ఎఫెమెరిస్ ఆధారిత ఖగోళ గణన ·{' '}
          <strong className="text-[#7A1818]">ఫలిత భాష: </strong>
          తెలుగు (సంస్కృత పారిభాషిక పదాలతో)
        </div>

        <div className="mt-3 border-t-2 border-[#7A1818] pt-2 text-center text-[9.5px] text-[#5C3A21]">
          ఓం తత్ సత్ · సర్వం శ్రీ కృష్ణార్పణమస్తు ·{' '}
          <span className="font-bold text-[#7A1818]">16 ముఖ్య అంకెలు — ఒక్క చూపులో సమాప్తం</span>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 2: విషయ సూచిక — గ్రంథ పుట చిట్టా (granthaPageMap) నుంచే          */}
      {/* ===================================================================== */}
<section id={`grantha-p${pageNumberOf(2)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(2)} pageTitleTe="విషయ సూచిక (Table of Contents)" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5 mb-3 text-[10px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఈ గ్రంథాన్ని ఎలా చదవాలి: </strong>
          మొదటి పుటలో మూల కుండలి (D1 · D9 · స్ఫుటాలు · పంచాంగం). తర్వాత భావ చలితం, షోడశవర్గాలు,
          <strong> గ్రహ అవస్థలు</strong> (బాలాది · దీప్తాది · జాగ్రదాది · గ్రహ యుద్ధం · అస్తంగతం), షడ్బలం, అష్టకవర్గం,
          కాల చక్రం (81 భుక్తులు), నవగ్రహ-ద్వాదశ భావ విచారాలు, యోగ-దోష పరిశీలన, పరిహారాలు,
          <strong> దశా × గోచార సమన్వయం</strong> (రాబోయే 12 నెలలు · ప్రత్యంతర దశలు), <strong>గోచార ఫలం</strong>
          (సాడే సాతి · వేధ), చివరగా పఠన మార్గదర్శిని, గణన పద్ధతి మరియు 16 ముఖ్య అంకెల సారాంశం.
          ఏ అంశాన్ని ఎక్కడ వెతకాలో క్రింది సూచిక చెబుతుంది.
        </div>

        <div className="space-y-1.5">
          {granthaPartsTe().map((part) => (
            <div key={part.partTe}>
              <div className="grantha-toc-part text-[9px] font-bold text-[#7A1818] tracking-wide border-b border-[#4A4032]/60 pb-0.5 mb-0.5">
                {part.partTe}
              </div>
              {/* మీ రిఫరెన్స్ PDF లాగా ఒకే నిలువు వరుస + చుక్కల గీత + కుడివైపు పుట సంఖ్య */}
              <ol className="grantha-toc-list space-y-[0.5mm]">
                {part.pages.map((pg) => (
                  <li key={pg.id} className="grantha-toc-row flex items-baseline gap-1 text-[8.4px] leading-[1.35]">
                    <a href={`#${pg.id}`} className="text-[#181412] hover:text-[#7A1818]">
                      {pg.titleTe}
                    </a>
                    <span className="flex-1 min-w-[6px] border-b border-dotted border-[#4A4032]/60" />
                    {isReferencePage(pg.num) ? (
                      <span className="text-[7.2px] text-[#8B6914] shrink-0">సూచన</span>
                    ) : null}
                    <span className="font-mono font-bold text-[#7A1818] w-5 text-right shrink-0">{pg.num}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>

        {/* తొందరగా చదివేవారికి — 61 పుటలు కాదు, 18 పుటలు చాలు */}
        <div className="mt-2 border-2 border-[#7A1818] bg-[#FFFDF6] px-2 py-[3px]" data-core-reading="1">
          <div className="text-[9px] leading-snug text-[#7A1818]">
            <strong>తొందర ఉంటే — ఈ {CORE_READING_PAGES.length} పుటలు చాలు: </strong>
            <span className="font-mono-tabular text-[#181412]">{readingPathLineTe()}</span>
            <span className="text-[#5C3A21]"> (ముఖచిత్రం · పంచాంగం · 16 అంకెలు · షడ్బలం · భావ సూక్ష్మం · 12 జీవన భావాలు)</span>
          </div>
          <div className="text-[8.2px] leading-snug text-[#5C3A21] mt-0.5">
            <strong>తర్వాత కావాలంటే (పుటలు): </strong>
            <span className="font-mono-tabular">{readingPathLineTe(SECOND_READING_PAGES)}</span>
            {' '}· “సూచన” గుర్తు ఉన్నవి వివర పట్టికలు — దాటవచ్చు ·
            {' '}మొత్తం {TOTAL_PAGES} పుటలు, {granthaPartsTe().length} భాగాలు; ఈ సూచిక నంబర్లే ముద్రిత పుట నంబర్లు.
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 24: GRANTHA MANDALA — SOURCE APPENDIX                             */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(35)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(35)} pageTitleTe="పఠన మార్గదర్శిని — మీ ప్రశ్నకు సమాధానం ఏ పుటలో" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5 mb-3 text-[10.5px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఎలా చదవాలి: </strong>
          గ్రంథం {JATHAKAM_PDF_PAGES} పుటలు. మీ మనసులో ఉన్న ప్రశ్నను ఎడమవైపు వెతకండి —
          కుడివైపు ఆ సమాధానం ఉన్న పుట. (పుట సంఖ్యలు విషయ సూచికతో సరిపోతాయి.)
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] leading-snug">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-1 px-2 text-left font-bold">మీ ప్రశ్న</th>
              <th className="py-1 px-2 text-left font-bold w-[10%]">పుట</th>
              <th className="py-1 px-2 text-left font-bold border-l border-white/30">మీ ప్రశ్న</th>
              <th className="py-1 px-2 text-left font-bold w-[10%]">పుట</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {READING_GUIDE_ROWS.map((row, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                {row.map(([q, pg], j) => (
                  <React.Fragment key={j}>
                    <td className={`py-1 px-2 ${j === 2 ? 'border-l border-[#4A4032]/40' : ''}`}>{q}</td>
                    <td className="py-1 px-2 font-mono-tabular font-bold text-[#7A1818] whitespace-nowrap">{pg}</td>
                  </React.Fragment>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 text-[9.5px] text-[#5C3A21] leading-snug text-justify">
          <strong className="text-[#7A1818]">చిట్కా: </strong>
          మొదట పుట {pageNumberOf(3)} చదవండి — 19 ప్రశ్నలకు ఒక్క చూపులో సమాధానాలు అక్కడ ఉన్నాయి.
          తర్వాత మీకు ముఖ్యమైన అంశం మాత్రమే లోతుగా చదవండి. గ్రంథం మొత్తం ఒకేసారి చదవాల్సిన అవసరం లేదు.
        </div>

        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* PAGE 2: SRIPATI BHAVA CHALITA TABLE & KUNDALI, ALL 11 UPAGRAHAS & PANCHADHA MAITRI */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(4)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(4)}
          pageTitleTe="భావ చక్రం & భావ పట్టిక (శ్రీపతి), 11 ఉపగ్రహ స్ఫుటములు & పంచధా మైత్రి"
        />

        {/* Top Split: Bhava Chalita Kundali + Sripati 12 Bhava Cusps Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 mb-3.5 items-start">
          <div className="lg:col-span-5">
            <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
              3. భావ చక్రం — శ్రీపతి భావ చలిత కుండలి (Bhava Chart)
            </h3>
            <ClassicalBhavaChalitaBox
              chart={chart}
              verificationReport={verificationReport}
            />
            <div className="mt-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[9.5px] leading-snug">
              <strong className="text-[#7A1818]">లగ్న శాస్త్ర ప్రమాణం ({jathakam.lagnaShastraPramanam.lagnaNameTe}): </strong>
              యోగకారకులు: <strong>{jathakam.lagnaShastraPramanam.yogakarakaGrahaTe}</strong> · శుభులు: {jathakam.lagnaShastraPramanam.shubhaGrahaluTe} · పాపులు: {jathakam.lagnaShastraPramanam.papaGrahaluTe} · బాధక స్థానం: {jathakam.lagnaShastraPramanam.badhakaSthanamTe} ({jathakam.lagnaShastraPramanam.badhakadhipatiTe}).
            </div>
          </div>

          <div className="lg:col-span-7">
            <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
              4. భావ పట్టిక — ద్వాదశ భావ స్ఫుటాలు (Bhava Table · Arambha-Madhya-Antya)
            </h3>
            <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
              <thead>
                <tr className="bg-[#7A1818] text-white">
                  <th className="py-1 px-1.5 text-left border border-[#4A4032]">భావం</th>
                  <th className="py-1 px-1.5 text-left border border-[#4A4032]">భావ ఆరంభం</th>
                  <th className="py-1 px-1.5 text-left border border-[#4A4032]">భావ మధ్యం (Cusp)</th>
                  <th className="py-1 px-1.5 text-left border border-[#4A4032]">భావ అంత్యం</th>
                  <th className="py-1 px-1.5 text-left border border-[#4A4032]">చలిత గ్రహాలు & మార్పు</th>
                </tr>
              </thead>
              <tbody>
                {verificationReport.bhavaChalitaTable.map((bc, idx) => (
                  <tr
                    key={bc.bhavaNumber}
                    className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}
                  >
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                      {bc.bhavaNumber}. {bc.bhavaNameTe.split(' (')[0]} ({bc.madhyaRasiTe.split(' ')[0]})
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular">
                      {bc.arambhaDMS}
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular font-bold text-[#144D3E]">
                      {bc.madhyaDMS}
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular">
                      {bc.antyaDMS}
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50">
                      {bc.chalitaPlanetsTe.length > 0
                        ? bc.chalitaPlanetsTe.map((p) => p.split(' ')[0]).join(', ')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── ప్రత్యేక రాశి చక్రం (Special Rasi Chakra) — LifeSign నెం.17 / AstroSuite #18 ── */}
        <div className="mb-3.5">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            4ఎ. ప్రత్యేక రాశి చక్రం — రాశి · భావం · గ్రహం · భావ మధ్యం ఒకే చూపులో (Special Rasi Chakra)
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 border-t border-l border-[#4A4032]">
            {Array.from({ length: 12 }, (_, sIdx) => {
              const houseNum = ((sIdx - chart.ascendant.signIndex + 12) % 12) + 1;
              const bc = verificationReport.bhavaChalitaTable.find((b) => b.bhavaNumber === houseNum);
              const planetsHere = chart.planets.filter((pl) => pl.signIndex === sIdx);
              const rasiName = TELUGU_RASIS[sIdx]?.nameTe.split(' ')[0] ?? '';
              const isLagna = houseNum === 1;
              return (
                <div
                  key={`special-rasi-${sIdx}`}
                  className={`border-r border-b border-[#4A4032] px-1.5 py-1 ${
                    isLagna ? 'bg-[#FBF3B4]' : sIdx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'
                  }`}
                >
                  <div className="flex items-baseline justify-between text-[8.4px] leading-none">
                    <span className="font-bold text-[#7A1818]">{rasiName}</span>
                    <span className="text-[7.6px] text-[#6E5528]">
                      {houseNum}వ భా.{isLagna ? ' · లగ్నం' : ''}
                    </span>
                  </div>
                  <div className="text-[8px] leading-tight mt-0.5 text-[#181412] min-h-[2.6mm]">
                    {planetsHere.length > 0
                      ? planetsHere
                          .map((pl) => TELUGU_PLANETS[pl.id]?.nameTe?.split(' (')[0] ?? pl.name)
                          .join(' · ')
                      : '—'}
                  </div>
                  <div className="text-[7.4px] leading-none text-[#5C3A21] font-mono-tabular mt-0.5">
                    మధ్యం {bc?.madhyaDMS ?? '—'}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-[8.2px] leading-snug text-[#5C3A21] mt-1 text-justify">
            <strong className="text-[#7A1818]">చదవడం ఎలా: </strong>
            ప్రతి గడిలో రాశి పేరు, ఆ రాశిపై పడే భావం, ఆ రాశిలోని గ్రహాలు (D1 ప్రకారం) మరియు
            శ్రీపతి పద్ధతిలో ఆ భావ మధ్య స్ఫుటం ఉన్నాయి. లగ్న రాశి గడి పసుపు రంగులో ఉంటుంది —
            భావ సంఖ్య లగ్నం నుంచే లెక్కించబడుతుంది.
          </div>
        </div>

        {/* All 11 Upagrahas Table */}
        <div className="mb-3.5">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            5. ఏకాదశ ఉపగ్రహ & అప్రకాశా గ్రహ స్ఫుట పట్టిక (All 11 Upagrahas: Mandi, Gulika, Dhuma, Vyatipata, Parivesha, Indrachapa, Upaketu, Kala, Mrityu, Ardhaprahara, Yamaghantaka)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">ఉపగ్రహం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">స్ఫుటం (DMS)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">రాశి (D1) & డిగ్రీ</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">నవాంశ (D9)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">నక్షత్రం (పాదం)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">భావం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">గణిత సూత్రం & శాస్త్ర ఫలితం</th>
              </tr>
            </thead>
            <tbody>
              {advancedAppendices.upagrahas.map((u, idx) => (
                <tr key={u.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {u.nameTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-mono-tabular">
                    {u.formattedDMS}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-semibold">
                    {u.rasiNameTe} ({u.degreeInSignFormatted})
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50">
                    {u.navamsaNameTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 text-[#144D3E] font-semibold">
                    {u.nakshatraNameTe} ({u.pada})
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-bold">
                    {u.houseFromLagna}వ భావం
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50">
                    <strong>{u.formulaTe}:</strong> {u.phalaTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Panchadha Maitri 7x7 Matrix */}
        <div>
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            6. పంచధా మైత్రి చక్రం (Naisargika + Tatkalika = 5-Fold Planetary Compound Friendship Matrix)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">గ్రహం (స్థిత రాశి)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">రాశ్యాధిపతితో మైత్రి</th>
                {saptaIds.map((pid) => (
                  <th key={pid} className="py-1 px-1.5 text-center border border-[#4A4032]">
                    {TELUGU_PLANETS[pid]?.shortTe}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {verificationReport.panchadhaMaitriMatrix.map((pm, idx) => (
                <tr key={pm.planetId} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {pm.planetNameTe.split(' ')[0]} ({pm.placedRasiTe.split(' ')[0]})
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-semibold text-[#144D3E]">
                    {pm.rasiLordTe.split(' ')[0]}: {pm.panchadhaWithLordTe.split(' (')[0]}
                  </td>
                  {saptaIds.map((targetId) => {
                    const rel = pm.relationsByPlanet[targetId] ?? '—';
                    return (
                      <td
                        key={targetId}
                        className={`py-0.5 px-1.5 border border-[#4A4032]/50 text-center ${
                          rel.includes('అధిమిత్ర') || rel === 'మిత్ర'
                            ? 'text-[#144D3E] font-bold'
                            : rel.includes('శత్రు')
                              ? 'text-[#8B1A1A]'
                              : ''
                        }`}
                      >
                        {rel}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ── పుట 42: సాయన రేఖాంశాలు ── */}
      <section
        id={`grantha-p${pageNumberOf(42)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip
          pageNum={pageNumberOf(42)}
          pageTitleTe="సాయన (ఖగోళ) రేఖాంశాలు — నిరయన తులన · అయనాంశ"
        />
        <div className="mb-1.5 border border-[#4A4032] bg-[#FBF6E9] px-2 py-1 text-[8.6px]">
          <strong className="text-[#7A1818]">అయనాంశ: </strong>
          {buildSayanaRows(chart).ayanamsaDms}
          <span className="text-[#5C3A21]"> · {buildSayanaRows(chart).noteTe}</span>
        </div>
        <table className="w-full border-collapse text-[8.4px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-[#FBF6E9]">
              <th className="py-1 px-1 text-left w-[14%]">గ్రహం</th>
              <th className="py-1 px-1 text-left w-[24%]">నిరయన (సిద్ధాంత)</th>
              <th className="py-1 px-1 text-left w-[14%]">రాశి</th>
              <th className="py-1 px-1 text-left w-[24%]">సాయన (ఖగోళ)</th>
              <th className="py-1 px-1 text-left w-[12%]">రాశి</th>
              <th className="py-1 px-1 text-right">భేదం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {buildSayanaRows(chart).rows.map((r, idx) => (
              <tr key={r.nameTe} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-semibold text-[#7A1818]">
                  {r.glyph} {r.nameTe}
                </td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-mono-tabular">{r.siderealDms}</td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40">{r.siderealRasiTe}</td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-mono-tabular">{r.tropicalDms}</td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40">{r.tropicalRasiTe}</td>
                <td className="py-0.5 px-1 text-right font-mono-tabular text-[#5C3A21]">{r.deltaDms}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.2px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఎందుకు రెండూ? </strong>
          తెలుగు పంచాంగాలు, ముద్రిత జాతకాలు అన్నీ <em>నిరయన</em> (లహిరి అయనాంశ) విలువలే.
          పాశ్చాత్య పద్ధతి (Western), కొన్ని ఆధునిక విశ్లేషణలు <em>సాయన</em> విలువలు వాడతాయి.
          రెండూ ఇక్కడే ఇచ్చాము — ఏ గ్రంథంతోనైనా పోల్చుకోవడానికి.
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ── పుట 44: మైత్రి త్రయం ── */}
      <section
        id={`grantha-p${pageNumberOf(44)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip
          pageNum={pageNumberOf(44)}
          pageTitleTe="మైత్రి త్రయం — స్థిర (నైసర్గిక) · తాత్కాలిక · పంచధా మైత్రి"
        />
        <div className="mb-1.5 text-[8.2px] text-[#5C3A21] leading-snug">{buildMaitriPage(chart).noteTe}</div>
        {(
          [
            ['permanent', '44. స్థిర (నైసర్గిక) మైత్రి'],
            ['temporal', '44.1 తాత్కాలిక మైత్రి'],
            ['compound', '44.2 పంచధా మైత్రి (స్థిర + తాత్కాలిక)'],
          ] as const
        ).map(([key, title]) => (
          <div key={key} className="mb-2">
            <h3 className="text-[9.5px] font-bold text-[#7A1818] mb-0.5">{title}</h3>
            <table className="w-full border-collapse text-[7.2px] leading-tight">
              <thead>
                <tr className="bg-[#F3E8CE] text-[#5C3A21]">
                  <th className="py-0.5 px-1 text-left w-[18%]">నుంచి ↓ / కు →</th>
                  {buildMaitriPage(chart).bodiesTe.map((b) => (
                    <th key={b} className="py-0.5 px-0.5 text-center">{b}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8B6914]/40">
                {buildMaitriPage(chart)[key].map((row, idx) => (
                  <tr key={row.labelTe} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                    <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-semibold text-[#7A1818] whitespace-nowrap">
                      {row.labelTe}
                    </td>
                    {row.cellsTe.map((cell, cellIdx) => (
                      <td key={cellIdx} className="py-0.5 px-0.5 text-center border-r border-[#4A4032]/20">
                        <span
                          className={
                            cell.includes('అతిమిత్ర') || cell.includes('మిత్ర')
                              ? 'text-[#144D3E]'
                              : cell.includes('శత్రు')
                                ? 'text-[#8B1A1A]'
                                : 'text-[#5C3A21]'
                          }
                        >
                          {cell}
                        </span>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ── పుట 43: ఉపగ్రహ గణాలు ── */}
      <section
        id={`grantha-p${pageNumberOf(43)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip
          pageNum={pageNumberOf(43)}
          pageTitleTe="ఉపగ్రహ గణాలు — ధూమాది (సూర్య ఆధారిత) & గుళికాది (కాల ఆధారిత) · రాశి చక్రం"
        />
        <div className="mb-1.5 text-[8.2px] text-[#5C3A21] leading-snug">
          సూర్యోదయం {buildUpagrahaGroups(chart).sunriseTe} · సూర్యాస్తమయం {buildUpagrahaGroups(chart).sunsetTe} ·{' '}
          {buildUpagrahaGroups(chart).noteTe}
        </div>

        {(['dhumadi', 'gulikadi'] as const).map((group) => (
          <div key={group} className="mb-2.5">
            <h3 className="grantha-h4 text-[10px] font-bold mb-1">
              {group === 'dhumadi'
                ? '43. ధూమాది గణం — సూర్యుని నుంచి లెక్కించే ఉపగ్రహాలు'
                : '43.1 గుళికాది గణం — దిన విభాగాల (కాల) ఆధారిత ఉపగ్రహాలు'}
            </h3>
            <table className="w-full border-collapse text-[8px] leading-tight">
              <thead>
                <tr className="bg-[#F3E8CE] text-[#5C3A21]">
                  <th className="py-0.5 px-1 text-left w-[16%]">ఉపగ్రహం</th>
                  <th className="py-0.5 px-1 text-left w-[14%]">స్ఫుటం</th>
                  <th className="py-0.5 px-1 text-left w-[14%]">రాశి</th>
                  <th className="py-0.5 px-1 text-left w-[8%]">భావం</th>
                  <th className="py-0.5 px-1 text-left">స్వభావం</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8B6914]/40">
                {buildUpagrahaGroups(chart)[group].map((r, idx) => (
                  <tr key={r.nameTe} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                    <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-semibold text-[#7A1818]">{r.nameTe}</td>
                    <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-mono-tabular">{r.dms}</td>
                    <td className="py-0.5 px-1 border-r border-[#4A4032]/40">{r.rasiTe}</td>
                    <td className="py-0.5 px-1 border-r border-[#4A4032]/40 text-center">{r.house}</td>
                    <td className="py-0.5 px-1 text-[#5C3A21]">{r.natureTe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

        <h3 className="grantha-h4 text-[10px] font-bold mb-1">43.2 ఉపగ్రహ రాశి చక్రం</h3>
        <div className="grid grid-cols-2 gap-1 text-[8px]">
          {buildUpagrahaGroups(chart)
            .occupancy.filter((o) => o.bodiesTe.length > 0)
            .map((o) => (
              <div key={o.signIndex} className="border border-[#4A4032]/50 px-1.5 py-0.5">
                <span className="font-semibold text-[#7A1818]">{o.rasiTe}</span>
                <span className="text-[#5C3A21]"> — {o.bodiesTe.join(' · ')}</span>
              </div>
            ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 7: COMPLETE 9 MAHADASHA × 9 BHUKTI (81 ANTARDASHAS) EXACT DATES MATRIX */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(9)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(9)}
          pageTitleTe="వింశోత్తరి 120-సంవత్సరాల 9 మహాదశలు × 9 భుక్తులు (81 అంతర్దశల తేదీల సంపూర్ణ పట్టిక)"
        />

        <div className="mb-2 text-[11px] bg-[#FBF6E9] border border-[#4A4032] p-2">
          <strong className="text-[#7A1818]">ప్రస్తుత నడుస్తున్న దశ: </strong>
          <strong>{jathakam.currentDashaPhalamTe.mahadashaTe}</strong> — భుక్తి:{' '}
          <strong>{jathakam.currentDashaPhalamTe.antardashaTe}</strong> — ప్రత్యంతర దశ:{' '}
          <strong>{jathakam.currentDashaPhalamTe.pratyantardashaTe}</strong> ({jathakam.currentDashaPhalamTe.periodRange})
        </div>

        {/* 3x3 Grid of All 9 Mahadashas and their 9 Bhuktis */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {jathakam.sampoornaDashaKalachakram.map((md, mdIdx) => {
            // జన్మలో నడుస్తున్న మొదటి మహాదశ మొత్తం 20 సం. ఉన్నా, ఈ జాతకంలో మిగిలినది
            // తక్కువ — శీర్షికలో రెండూ చెప్పాలి, లేకుంటే పొందిక లేని సంఖ్యలు కనిపిస్తాయి.
            const mdStartMs = new Date(`${md.startDate}T00:00:00Z`).getTime();
            const mdEndMs = new Date(`${md.endDate}T00:00:00Z`).getTime();
            const spanYears = Number.isFinite(mdStartMs + mdEndMs)
              ? (mdEndMs - mdStartMs) / 86400000 / 365.25
              : md.years;
            const isPartialMaha = spanYears < md.years - 0.6;
            return (
            <div
              key={md.lordId}
              className={`border ${
                md.isCurrent ? 'border-2 border-[#7A1818]' : 'border-[#4A4032]'
              } bg-[#FFFEFA]`}
            >
              <div
                className={`px-2 py-1 text-[10.5px] font-bold flex items-center justify-between ${
                  md.isCurrent
                    ? 'bg-[#7A1818] text-white'
                    : 'bg-[#F3E8CE] text-[#7A1818] border-b border-[#4A4032]'
                }`}
              >
                <span>
                  {md.lordTe.split(' ')[0]} మహాదశ ({md.years} సం.
                  {isPartialMaha ? ` — జన్మ నుంచి మిగిలినది ${spanYears.toFixed(1)} సం.` : ''})
                </span>
                <span className="font-mono-tabular text-[9px]">
                  {md.startDate} → {md.endDate}
                </span>
              </div>
              <table className="w-full border-collapse text-[9.5px]">
                <thead>
                  <tr className="bg-[#F9F4E8] text-[#5C3A21] border-b border-[#4A4032]/40">
                    <th className="py-0.5 px-1.5 text-left">భుక్తి (అంతర్దశ)</th>
                    <th className="py-0.5 px-1.5 text-right">ప్రారంభం</th>
                    <th className="py-0.5 px-1.5 text-right">ముగింపు</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#8B6914]/25">
                  {md.antardashasTe.map((ad, aIdx) => (
                    <tr
                      key={aIdx}
                      className={
                        ad.isCurrent
                          ? 'bg-[#FDF0D5] font-bold text-[#7A1818]'
                          : aIdx % 2 === 0
                            ? 'bg-[#FFFEFA]'
                            : 'bg-[#FAF6EC]'
                      }
                    >
                      <td className="py-0.5 px-1.5">
                        {ad.bhuktiLordTe.split(' ')[0]} భుక్తి {ad.isCurrent ? '★' : ''}
                      </td>
                      <td className="py-0.5 px-1.5 text-right font-mono-tabular">
                        {ad.startDate}
                      </td>
                      <td className="py-0.5 px-1.5 text-right font-mono-tabular">
                        {ad.endDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            );
          })}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 3: 6 DIVISIONAL VARGA KUNDALIS (D2, D3, D4, D7, D10, D12) & VAISHESHIKAMSA */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(5)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(5)}
          pageTitleTe="షోడశవర్గ చక్ర మాలిక (D2, D3, D4, D7, D10, D12), షోడశవర్గ పట్టిక & వైశేషికాంశ బలం"
        />

        {/* 6 Divisional Varga Kundalis Grid */}
        <div className="mb-3.5">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            7. షడ్వర్గ / దశవర్గ కుండలి మాలిక (D10 దశాంశ, D2 హోరా, D3 ద్రేక్కాణ, D4 చతుర్థాంశ, D7 సప్తాంశ, D12 ద్వాదశాంశ)
          </h3>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
            <ClassicalSouthIndianChakraBox
              chart={chart}
              vargaKey="d10Sign"
              titleTe="దశాంశ చక్రం (D10)"
              subtitleTe="ఉద్యోగం, వృత్తి & రాజయోగం"
              compact
            />
            <ClassicalSouthIndianChakraBox
              chart={chart}
              vargaKey="d2Sign"
              titleTe="హోరా చక్రం (D2)"
              subtitleTe="ధన సంపద & కుటుంబ బలం"
              compact
            />
            <ClassicalSouthIndianChakraBox
              chart={chart}
              vargaKey="d3Sign"
              titleTe="ద్రేక్కాణ చక్రం (D3)"
              subtitleTe="సహోదర & పరాక్రమ బలం"
              compact
            />
            <ClassicalSouthIndianChakraBox
              chart={chart}
              vargaKey="d4Sign"
              titleTe="చతుర్థాంశ (D4)"
              subtitleTe="భూమి, గృహ & స్థిరాస్తులు"
              compact
            />
            <ClassicalSouthIndianChakraBox
              chart={chart}
              vargaKey="d7Sign"
              titleTe="సప్తాంశ చక్రం (D7)"
              subtitleTe="సంతానం & వంశ వృద్ధి"
              compact
            />
            <ClassicalSouthIndianChakraBox
              chart={chart}
              vargaKey="d12Sign"
              titleTe="ద్వాదశాంశ (D12)"
              subtitleTe="తల్లిదండ్రుల సుకృతం & వంశం"
              compact
            />
          </div>
        </div>

        {/* Complete 10-Varga Summary Table */}
        <div className="mb-3.5">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            8. దశవర్గ రాశి స్థితి పట్టిక (D1 నుండి D60 వరకు గ్రహాల వర్గ రాశులు)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">గ్రహం</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D1 రాశి</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D2 హోరా</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D3 ద్రేక్కాణ</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D4 తుర్యాంశ</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D7 సప్తాంశ</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D9 నవాంశ</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D10 దశాంశ</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D12 ద్వాదశాంశ</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D30 త్రింశాంశ</th>
                <th className="py-1 px-1 text-left border border-[#4A4032]">D60 షష్ట్యంశ</th>
              </tr>
            </thead>
            <tbody>
              {jathakam.shodashavargaTable.map((sv, idx) => (
                <tr key={sv.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {sv.nameTe.split(' ')[0]} {sv.vargottama ? '★' : ''}
                  </td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50 font-semibold">{sv.d1Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50">{sv.d2Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50">{sv.d3Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50">{sv.d4Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50">{sv.d7Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50 font-bold text-[#144D3E]">{sv.d9Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50 font-semibold">{sv.d10Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50">{sv.d12Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50">{sv.d30Te.split(' ')[0]}</td>
                  <td className="py-0.5 px-1 border border-[#4A4032]/50">{sv.d60Te.split(' ')[0]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dasavarga Vaisheshikamsa & Pushkara Navamsa Table */}
        <div>
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            9. దశవర్గ వైశేషికాంశ బలం, వింశోపక బలం (/20) & పుష్కర నవాంశ / పుష్కర భాగ పట్టిక
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">గ్రహం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">స్వ/ఉచ్చ వర్గాలు</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">వైశేషికాంశ స్థాయి (Amsa Dignity)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">వింశోపక బలం (/20)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">వర్గోత్తమ / పుష్కర నవాంశ స్థితి</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">శాస్త్ర ఫలితం</th>
              </tr>
            </thead>
            <tbody>
              {advancedAppendices.vaisheshikamsaTable.map((v, idx) => (
                <tr key={v.planetId} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {v.planetNameTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-mono-tabular">
                    {v.dignifiedVargasCount} వర్గాలు — {v.dignifiedVargaCodes.map((c) => c.replace(/^D(\d+)\((.*)\)$/, 'D$1 $2')).join(', ') || 'సాధారణ'}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-bold text-[#144D3E]">
                    {v.amsaTitleTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-mono-tabular font-bold">
                    {v.vimshopakaScore} / 20 ({v.vimshopakaPercent}%)
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-semibold">
                    {v.pushkaraNoteTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50">
                    {v.phalaTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ═══════════════════════════════════════════════════════════════════
          విస్తృత గణన పుటలు (38–44) — AstroSuite LifeSign పోలిక తర్వాత చేర్చినవి.
          ఇవి కొత్త గణితం కాదు: ఇంజిన్ ఇప్పటికే లెక్కించిన డేటా పుస్తక రూపం.
          ═══════════════════════════════════════════════════════════════════ */}

      {/* ── పుట 38: షోడశవర్గ చక్రాలు I ── */}
      <section
        id={`grantha-p${pageNumberOf(38)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip
          pageNum={pageNumberOf(38)}
          pageTitleTe="శోడశవర్గ చక్రాలు I — D16 · D20 · D24 · D27 · D30 · D40 · D45 · D60"
        />
        <div className="mb-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.6px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">సూక్ష్మ వర్గ చక్రాలు (భాగం I): </strong>
          షోడశవర్గంలోని సూక్ష్మ విభాగాలు — వాహన సుఖం (D16), ఆధ్యాత్మిక ఉపాసన (D20), విద్యా నేర్పు (D24),
          సహజ బలం (D27), అరిష్ట దోషం (D30). ప్రతి చక్రం తన లగ్నాన్ని బట్టే గీయబడుతుంది.
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5">
          {buildVargaChakraPages(chart)
            .slice(0, 8)
            .map((v) => (
              <ClassicalSouthIndianChakraBox
                key={v.meta.key}
                chart={chart}
                vargaKey={v.meta.key as ClassicalVargaKey}
                titleTe={`${v.meta.nameTe}`}
                subtitleTe={v.meta.areaTe}
                compact
              />
            ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ── పుట 39: షోడశవర్గ చక్రాలు II + వర్గాధిపతులు ── */}
      <section
        id={`grantha-p${pageNumberOf(39)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip
          pageNum={pageNumberOf(39)}
          pageTitleTe="షడ్వర్గ చక్రాలు II — D2 · D3 · D4 · D7 · D9 · D10 · D12 · వర్గ లగ్నాధిపతులు"
        />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 mb-3">
          {buildVargaChakraPages(chart)
            .slice(8)
            .map((v) => (
              <ClassicalSouthIndianChakraBox
                key={v.meta.key}
                chart={chart}
                vargaKey={v.meta.key as ClassicalVargaKey}
                titleTe={`${v.meta.nameTe}`}
                subtitleTe={v.meta.areaTe}
                compact
              />
            ))}
        </div>
        <h3 className="text-[10.5px] font-bold text-[#7A1818] mb-1">
          39. వర్గ లగ్నాధిపతులు — ప్రతి వర్గానికి అధిపతి గ్రహం
        </h3>
        <table className="w-full border-collapse text-[8.2px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-[#FBF6E9]">
              <th className="py-1 px-1 text-left w-[22%]">వర్గం</th>
              <th className="py-1 px-1 text-left w-[26%]">పరిధి</th>
              <th className="py-1 px-1 text-left w-[26%]">వర్గ లగ్నం</th>
              <th className="py-1 px-1 text-left">చక్ర స్థితి</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {buildVargaChakraPages(chart).map((v, idx) => (
              <tr key={v.meta.key} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-semibold text-[#7A1818]">
                  {v.meta.nameTe}
                </td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40">{v.meta.areaTe}</td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40">{v.lagnaRasiTe}</td>
                <td className="py-0.5 px-1 text-[#5C3A21]">
                  {v.occupancy
                    .filter((o) => o.bodiesTe.length > 0)
                    .map((o) => `${o.rasiTe}: ${o.bodiesTe.join('·')}`)
                    .join(' | ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ── పుట 40: షోడశవర్గ పట్టిక ── */}
      <section
        id={`grantha-p${pageNumberOf(40)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip
          pageNum={pageNumberOf(40)}
          pageTitleTe="షోడశవర్గ పట్టిక — ప్రతి గ్రహం 16 వర్గాల్లో ఏ రాశిలో, ఏ గౌరవంతో, ఏ భావంలో"
        />
        <div className="mb-1.5 text-[8.4px] text-[#5C3A21] leading-snug">
          ప్రతి కణంలో: <span className="font-semibold">రాశి</span> · గౌరవం · భావ సంఖ్య.
          D1 = రాశి, D9 = నవాంశ … D60 = షష్ట్యంశ. (వర్గ గణన: పారాశర షోడశవర్గ పద్ధతి)
        </div>
        <table className="w-full border-collapse text-[7.6px] leading-[1.2]">
          <thead>
            <tr className="bg-[#7A1818] text-[#FBF6E9]">
              <th className="py-0.5 px-0.5 text-left">గ్రహం</th>
              {['d1Sign', 'd2Sign', 'd3Sign', 'd4Sign', 'd7Sign', 'd9Sign', 'd10Sign', 'd12Sign', 'd16Sign', 'd20Sign', 'd24Sign', 'd27Sign', 'd30Sign', 'd40Sign', 'd45Sign', 'd60Sign'].map((k) => (
                <th key={k} className="py-0.5 px-0 text-center">{VARGA_META[k]?.shortTe ?? k}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {buildShodasavargaMatrix(chart).map((row, idx) => (
              <tr key={row.bodyTe} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-1 px-0.5 border-r border-[#4A4032]/40 font-semibold text-[#7A1818] whitespace-nowrap">
                  {row.bodyTe}
                </td>
                {row.cells.map((cell, cellIdx) => (
                  <td key={cellIdx} className="py-1 px-0 text-center align-top border-r border-[#4A4032]/20">
                    <div className="font-semibold text-[#181412] leading-tight">{cell.rasiTe}</div>
                    <div className="text-[6.6px] text-[#8B6914] leading-tight">{cell.dignityTe.slice(0, 10)}</div>
                    <div className="text-[6.6px] text-[#144D3E] leading-tight">{cell.house}వ</div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {/* వర్గబేద — రిఫరెన్స్ PDF లోని “VargaBheda” కి సమానం */}
        <div className="mt-2 border border-[#4A4032] bg-[#FBF6E9] p-2">
          <div className="grantha-h4 text-[10px] font-bold mb-1">
            వర్గబేద (VargaBheda) — దశావర్గ బల సమన్వయం
          </div>
          <table className="w-full border-collapse text-[8.6px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="border border-[#4A4032] py-0.5 px-1 text-left">గ్రహం</th>
                <th className="border border-[#4A4032] py-0.5 px-1 text-center">D1 రాశి</th>
                <th className="border border-[#4A4032] py-0.5 px-1 text-center">D9 రాశి</th>
                <th className="border border-[#4A4032] py-0.5 px-1 text-center">D10 రాశి</th>
                <th className="border border-[#4A4032] py-0.5 px-1 text-left">వర్గబేద తీర్పు</th>
              </tr>
            </thead>
            <tbody>
              {vargaBheda.map((r, i) => (
                <tr key={r.bodyId} className={i % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="border border-[#4A4032]/40 py-0.5 px-1 font-semibold">{r.nameTe}</td>
                  <td className="border border-[#4A4032]/40 py-0.5 px-1 text-center">{r.d1RasiTe}</td>
                  <td className="border border-[#4A4032]/40 py-0.5 px-1 text-center">{r.d9RasiTe}</td>
                  <td className="border border-[#4A4032]/40 py-0.5 px-1 text-center">{r.d10RasiTe}</td>
                  <td className="border border-[#4A4032]/40 py-0.5 px-1">
                    <span className={r.hasBheda ? 'text-[#8B1A1A] font-bold' : 'text-[#144D3E] font-bold'}>
                      {r.hasBheda ? 'భేదం ఉంది' : 'భేదం లేదు (స్థిరం)'}
                    </span>
                    <span className="text-[#5C3A21]"> · {r.bhedaTe}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-[8.2px] text-[#5C3A21] mt-1 text-justify">
            <strong className="text-[#7A1818]">ఎలా చదవాలి: </strong>
            ఒక గ్రహం D1 లో ఉన్న రాశి నుంచి D9/D10 లో వేరే రాశికి మారితే దానికి “భేదం” ఉందని;
            అంటే ఆ గ్రహం ఇచ్చే ఫలం స్థిరంగా ఉండదు, పరిస్థితిని బట్టి మారుతుందని అర్థం. భేదం లేకపోతే
            ఆ గ్రహ ఫలం స్థిరం, నమ్మదగినది. (పారాశర వర్గబేద పద్ధతి · D1 రాశి · D9 నవాంశ · D10 దశాంశ.)
          </div>
        </div>

        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 6: JAIMINI KARAKAS, JAIMINI CHARA DASHA, 22ND DREKKANA, PAPA SAMYAM & SADE SATI */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(8)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(8)}
          pageTitleTe="జైమిని కారకులు, జైమిని చర రాశి దశా కాలచక్రం, పాప సామ్యం & ఏలినాటి శని"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-3.5">
          {/* Jaimini Chara Karakas + Arudha Padas */}
          <div>
            <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-1">
              15. మహర్షి జైమిని సప్త చరకారకులు & ఆరూఢ పాదాలు
            </h3>
            <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] mb-2">
              <thead>
                <tr className="bg-[#7A1818] text-white">
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">కారకత్వం</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">గ్రహం</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">డిగ్రీ</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">నవాంశ (D9)</th>
                </tr>
              </thead>
              <tbody>
                {jathakam.jaiminiKarakas.map((jk, idx) => (
                  <tr key={jk.karakaCode} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                      {jk.karakaNameTe} ({jk.karakaCode})
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold">
                      {jk.planetNameTe}
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular">
                      {jk.degreeFormatted}
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50">
                      {jk.navamsaRasiTe}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Papa Samyam */}
            <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-1">
              16. కుజ దోష & పాప సామ్య పాయింట్ల పట్టిక (Papa Samyam)
            </h3>
            <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
              <thead>
                <tr className="bg-[#7A1818] text-white">
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">గ్రహం</th>
                  <th className="py-0.5 px-1.5 text-center border border-[#4A4032]">లగ్నం నుండి</th>
                  <th className="py-0.5 px-1.5 text-center border border-[#4A4032]">చంద్రుని నుండి</th>
                  <th className="py-0.5 px-1.5 text-center border border-[#4A4032]">శుక్రుని నుండి</th>
                </tr>
              </thead>
              <tbody>
                {astroVisionReport.papaSamyam.rows.map((pr, idx) => (
                  <tr key={pr.planetId} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold">
                      {pr.planetNameTe}
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 text-center font-mono-tabular">
                      {pr.fromLagnaHouse}వ భా. ({pr.fromLagnaPoints} Pt)
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 text-center font-mono-tabular">
                      {pr.fromMoonHouse}వ భా. ({pr.fromMoonPoints} Pt)
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 text-center font-mono-tabular">
                      {pr.fromVenusHouse}వ భా. ({pr.fromVenusPoints} Pt)
                    </td>
                  </tr>
                ))}
                <tr className="bg-[#FBF0D9] font-bold">
                  <td className="py-0.5 px-1.5 border border-[#4A4032] text-[#7A1818]">మొత్తం పాపం</td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032] text-center font-mono-tabular">
                    {astroVisionReport.papaSamyam.totalFromLagna}
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032] text-center font-mono-tabular">
                    {astroVisionReport.papaSamyam.totalFromMoon}
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032] text-center font-mono-tabular">
                    {astroVisionReport.papaSamyam.totalFromVenus}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Jaimini Chara Rasi Dasha 12 Rasis Table */}
          <div>
            <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-1">
              17. మహర్షి జైమిని చర రాశి దశా కాలచక్రం (12 Rasi Mahadashas)
            </h3>
            <table className="w-full border-collapse border border-[#4A4032] text-[9px]">
              <thead>
                <tr className="bg-[#7A1818] text-white">
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">దశా రాశి (భావం)</th>
                  <th className="py-0.5 px-1 text-center border border-[#4A4032]">సం.</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">కాలం (వయస్సు)</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">AL/UL & కారకులు</th>
                </tr>
              </thead>
              <tbody>
                {lifeChronicle.jaiminiCharaDashaReport.mahadashas.map((cd, idx) => (
                  <tr
                    key={`chara-maha-${cd.cycleIndex}-${cd.orderIndex}-${cd.rasiIndex}`}
                    className={
                      cd.isCurrent
                        ? 'bg-[#FDF0D5] font-bold text-[#7A1818]'
                        : idx % 2 === 0
                          ? 'bg-[#FFFEFA]'
                          : 'bg-[#F9F4E8]'
                    }
                  >
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                      {cd.orderIndex + 1}. {cd.rasiNameTe.split(' ')[0]} ({cd.houseFromLagna}వ భా.) {cd.isCurrent ? '★' : ''}
                    </td>
                    <td className="py-0.5 px-1 border border-[#4A4032]/50 text-center font-mono-tabular font-bold">
                      {cd.durationYears}y
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular">
                      {cd.startDate.slice(0, 4)}–{cd.endDate.slice(0, 4)} ({cd.startAge}–{cd.endAge} సం.)
                    </td>
                    <td className="py-0.5 px-1.5 border border-[#4A4032]/50">
                      ఆరూఢ లగ్నం {cd.houseFromAL} · ఉపపదం {cd.houseFromUL} {cd.karakasInSignTe && cd.karakasInSignTe.length > 0 ? `· ${cd.karakasInSignTe[0].split(' ')[0]}` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Lifetime Sade Sati 3 Cycles (9 Phases) Table */}
        <div>
          <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-1">
            18. జీవితకాల ఏలినాటి శని (Sade Sati 3 Cycles — 9 Phases) కాలచక్ర పట్టిక
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">విడత & దశ</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">శని సంచార రాశి</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">ప్రారంభం – ముగింపు</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">వయస్సు</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">ఆ సమయంలో దశ</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">ప్రభావం & పరిహార సూచన</th>
              </tr>
            </thead>
            <tbody>
              {astroVisionReport.sadeSatiPhases.map((sc, idx) => (
                <tr key={`sadesati-${sc.cycleNumber}-${idx}`} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {sc.cycleNumber}వ విడత · {sc.phaseNameTe.split(' (')[0]}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-semibold">
                    {sc.transitRasiTe} ({sc.houseFromMoon}వ ఇంట)
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-mono-tabular">
                    {sc.startDateStr} → {sc.endDateStr}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-mono-tabular">
                    {sc.startAge} – {sc.endAge}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-semibold text-[#144D3E]">
                    {sc.overlappingDashaTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50">
                    <strong>{sc.bodyPartTe}:</strong> {sc.phalaAndPariharaTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ── పుట 45–46: ప్రస్థార అష్టకవర్గ పట్టిక ── */}
      {[0, 1].map((part) => {
        const prasthara = buildPrasthara(chart);
        const start = part === 0 ? 0 : 4;
        const slice = prasthara.planets.slice(start, start + 4);
        const pageNum = pageNumberOf(part === 0 ? 45 : 46);
        return (
          <section
            key={pageNum}
            id={`grantha-p${pageNum}`}
            className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
          >
            <PageHeaderStrip
              pageNum={pageNum}
              pageTitleTe={`ప్రస్థార అష్టకవర్గ పట్టిక ${part === 0 ? 'I' : 'II'} — ${slice
                .map((p) => p.planetTe)
                .join(' · ')}`}
            />
            <div className="mb-1.5 text-[8.2px] text-[#5C3A21] leading-snug">{prasthara.noteTe}</div>
            {slice.map((planet) => (
              <div key={planet.planetEn} className="mb-2.5">
                <h3 className="text-[9.5px] font-bold text-[#7A1818] mb-0.5">
                  {planet.glyph} {planet.planetTe} — మొత్తం {planet.total} బిందువులు
                </h3>
                <table className="w-full border-collapse text-[7.4px] leading-tight">
                  <thead>
                    <tr className="bg-[#F3E8CE] text-[#5C3A21]">
                      <th className="py-0.5 px-1 text-left w-[13%]">సాక్షి</th>
                      {prasthara.signNames.map((sig) => (
                        <th key={sig} className="py-0.5 px-0 text-center">{sig.slice(0, 4)}</th>
                      ))}
                      <th className="py-0.5 px-1 text-right w-[7%]">మొత్తం</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8B6914]/40">
                    {planet.contributors.map((row, idx) => (
                      <tr key={row.nameTe} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                        <td className="py-0.5 px-1 border-r border-[#4A4032]/40">{row.nameTe}</td>
                        {row.cells.map((cell, cellIdx) => (
                          <td
                            key={cellIdx}
                            className={`py-0.5 px-0 text-center border-r border-[#4A4032]/20 ${
                              cell ? 'font-bold text-[#7A1818]' : 'text-[#B9A98A]'
                            }`}
                          >
                            {cell ? '1' : '·'}
                          </td>
                        ))}
                        <td className="py-0.5 px-1 text-right font-mono-tabular">{row.total}</td>
                      </tr>
                    ))}
                    <tr className="bg-[#FBF0D9] font-bold text-[#7A1818]">
                      <td className="py-0.5 px-1 border-r border-[#4A4032]/40">రాశి మొత్తం</td>
                      {planet.signTotals.map((t, i) => (
                        <td key={i} className="py-0.5 px-0 text-center border-r border-[#4A4032]/20 font-mono-tabular">
                          {t}
                        </td>
                      ))}
                      <td className="py-0.5 px-1 text-right font-mono-tabular">{planet.total}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            ))}
            <ReferrerBrandFooter referrer={referrer} />
          </section>
        );
      })}

      {/* ===================================================================== */}
      {/* PAGE 8: HOROSCOPE EXECUTIVE IDENTITY & NAVAGRAHA INDIVIDUAL LIFE PREDICTIONS (PART 1: SUN TO JUPITER) */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(10)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(10)}
          pageTitleTe="జాతకుని సమగ్ర జీవిత స్వరూపం & నవగ్రహ వ్యక్తిగత జీవిత ఫలితములు (భాగం-1)"
        />

        {/* Horoscope Executive Identity Box */}
        <div className="border-2 border-[#7A1818] bg-[#FBF6E9] p-3 mb-3.5 text-[10px] leading-snug space-y-1.5">
          <div className="font-bold text-[#7A1818] text-xs border-b border-[#4A4032]/50 pb-1 flex items-center justify-between">
            <span>19. {lifeChronicle.horoscopeExecutiveIdentity.swaroopaTitleTe}</span>
            <span className="text-[#144D3E]">జాతక బల స్కోరు: {lifeChronicle.horoscopeExecutiveIdentity.overallLifeFortuneScore}%</span>
          </div>
          <ul className="space-y-1 list-none">
            <li>
              <strong className="text-[#7A1818]">• స్వభావం & వ్యక్తిత్వం: </strong>
              {lifeChronicle.horoscopeExecutiveIdentity.physicalAndMentalConstitutionTe}
            </li>
            <li>
              <strong className="text-[#144D3E]">• జీవన లక్ష్యం & యోగం: </strong>
              {lifeChronicle.horoscopeExecutiveIdentity.atmakarakaAndSoulMissionTe}
            </li>
            <li>
              <strong className="text-[#5C3A21]">• లగ్న-రాశి సమన్వయం: </strong>
              {lifeChronicle.horoscopeExecutiveIdentity.lagnaAndChandraSynthesisTe}
            </li>
          </ul>
        </div>

        {/* Navagraha Deep Individual Life Predictions: First 5 Planets (Sun, Moon, Mars, Mercury, Jupiter) */}
        <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-2">
          20. నవగ్రహ వ్యక్తిగత జీవిత ఫలితములు — రవి, చంద్ర, కుజ, బుధ, గురు గ్రహాల స్పష్టమైన విశ్లేషణ
        </h3>
        <div className="space-y-2">
          {lifeChronicle.navagrahaLifePredictions.slice(0, 5).map((gp) => (
            <div
              key={gp.planetId}
              className="border border-[#4A4032] bg-[#FFFEFA] p-2 text-[9.5px] leading-snug"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F3E8CE] border-b border-[#4A4032] px-2 py-1 -mx-2 -mt-2 mb-1.5 font-bold">
                <span className="text-[#7A1818] text-[10.5px]">
                  {gp.glyph} {gp.planetNameTe} — {gp.houseNumber}వ భావం · {gp.rasiAndDegreeTe} · {gp.lordshipHousesTe}
                </span>
                <span className="text-[#144D3E] text-[9px]">
                  {gp.functionalRoleTe} | నక్షత్రం: {gp.nakshatraAndPadaTe}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[9px] bg-[#FAF6EC] px-2 py-1 border border-[#4A4032]/30 mb-1">
                <div><strong>వర్గ స్థితి:</strong> D9: {gp.navamsaRasiTe} · D10: {gp.dasamsaRasiTe}</div>
                <div><strong>హోదా:</strong> {gp.dignityAndAvasthaTe}</div>
                <div><strong>బలం:</strong> {gp.shadbalaAndIshtaTe}</div>
              </div>
              <ul className="space-y-0.5 list-none">
                <li>
                  <strong className="text-[#7A1818]">• గ్రహ ఫలితం: </strong>
                  {gp.positionalPhalamTe}
                </li>
                <li>
                  <strong className="text-[#144D3E]">• వృత్తి & ధన ప్రభావం: </strong>
                  {gp.careerAndWealthImpactTe}
                </li>
                <li>
                  <strong className="text-[#5C3A21]">• దశా కాలం & పరిహారం: </strong>
                  {gp.dashaBhuktiPhalamTe} <span className="font-semibold text-[#7A1818]">· {gp.specificPariharaTe}</span>
                </li>
              </ul>
            </div>
          ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 4: SHADBALA, ISHTA/KASHTA PHALA, 12-HOUSE BHAVA BALA & AVASTHAS */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(6)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(6)}
          pageTitleTe="షడ్బల పిండం, ఇష్ట-కష్ట ఫలములు, ద్వాదశ భావ బలం & త్రివిధ గ్రహావస్థలు"
        />

        {/* Table 4A: Shadbala + Ishta Phala & Kashta Phala Merged Table */}
        <div className="mb-4">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            10. సప్తగ్రహ షడ్బల పిండం మరియు ఇష్ట ఫల - కష్ట ఫల పట్టిక (Shadbala & Ishta-Kashta Phala in Shashtiamsas)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] leading-snug">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">గ్రహం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">స్థాన బలం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">దిగ్బలం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">కాల బలం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">చేష్టా బలం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">మొత్తం రూపాలు · అవసర బలం %</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">ఉచ్చ బలం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">ఇష్ట ఫలం (/60)</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">కష్ట ఫలం (/60)</th>
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">దశా ఫల నిర్ణయం</th>
              </tr>
            </thead>
            <tbody>
              {jathakam.shadbalaTableTe.map((sb, idx) => {
                const ik = advancedAppendices.ishtaKashtaTable.find(
                  (r) => r.planetId === sb.id
                );
                return (
                  <tr key={sb.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                      {sb.nameTe}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular">
                      {sb.sthanaBala.toFixed(1)}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular">
                      {sb.digBala.toFixed(1)}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular">
                      {sb.kalaBala.toFixed(1)}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular">
                      {sb.cheshtaBala.toFixed(1)}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular font-bold">
                      {sb.totalRupas} ({sb.ratioPercent}%)
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular">
                      {ik?.uchchaBala ?? 30}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular font-bold text-[#144D3E]">
                      {ik?.ishtaPhala ?? 30}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular font-bold text-[#8B1A1A]">
                      {ik?.kashtaPhala ?? 30}
                    </td>
                    <td className="py-1 px-1.5 border border-[#4A4032]/50 text-[9.5px]">
                      {ik?.dashaVerdictTe}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-1 text-[8.5px] leading-snug text-[#5C3A21]">
            ※ కుండలీకరణ శాతం = ఆ గ్రహానికి శాస్త్రం విధించిన <strong>అవసర బలానికి</strong> ఉన్న నిష్పత్తి
            (ఉదా. 8.45 రూపాలు ÷ అవసరం 5.50 రూపాలు = 154%). 100%కి మించడం అంటే అవసరం కంటే ఎక్కువ బలం ఉందని —
            లోపం కాదు; 100% కంటే తక్కువ ఉంటే ఆ గ్రహం బలహీనుడు.
          </p>
        </div>

        {/* Table 4B: Dwadasha Bhava Bala (12 Houses Strength & Kartari Table) */}
        <div className="mb-4">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            11. ద్వాదశ భావ బల పట్టిక & కర్తరి యోగ స్థితి (12-House Bhava Bala in Virupas & Rupas)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] leading-snug">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">భావం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">రాశి & భావాధిపతి</th>
                <th className="py-1 px-2 text-right border border-[#4A4032]">భావాధిపతి బలం</th>
                <th className="py-1 px-2 text-right border border-[#4A4032]">భావ దిగ్బలం</th>
                <th className="py-1 px-2 text-right border border-[#4A4032]">భావ దృష్టి బలం</th>
                <th className="py-1 px-2 text-right border border-[#4A4032]">మొత్తం విరూపాలు (రూపాలు)</th>
                <th className="py-1 px-2 text-center border border-[#4A4032]">ర్యాంక్</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">శుభ/పాప కర్తరి & భావ స్థితి</th>
              </tr>
            </thead>
            <tbody>
              {advancedAppendices.bhavaBalaTable.map((bb, idx) => (
                <tr key={bb.houseNumber} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {bb.bhavaNameTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-semibold">
                    {bb.rasiNameTe} ({bb.lordNameTe.split(' ')[0]})
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 text-right font-mono-tabular">
                    {bb.bhavadhipatiBala}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 text-right font-mono-tabular">
                    {bb.bhavaDigbala}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 text-right font-mono-tabular">
                    {bb.bhavaDrishtiBala}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 text-right font-mono-tabular font-bold text-[#144D3E]">
                    {bb.totalVirupas} ({bb.totalRupas} రూ.)
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 text-center font-mono-tabular font-bold">
                    #{bb.rank}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    {bb.kartariStatusTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Table 4C: Tri-Vidha Graha Avasthas */}
        <div>
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            12. త్రివిధ గ్రహావస్థలు (Baladi, Jagradadi & Deeptadi Avasthas)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] leading-snug">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">గ్రహం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">బాలాది అవస్థ (ఫల శాతం)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">జాగ్రదాది అవస్థ</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">దీప్తాది అవస్థ</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">అవస్థా ఫలిత సారాంశం</th>
              </tr>
            </thead>
            <tbody>
              {verificationReport.triVidhaAvasthas.map((av, idx) => (
                <tr key={av.planetId} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {av.planetNameTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-semibold">
                    {av.baladiAvasthaTe} ({av.baladiStrengthPct}%)
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    {av.jagradadiAvasthaTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-bold text-[#144D3E]">
                    {av.deeptadiAvasthaTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    {av.overallEffectTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 5: BHINNASHTAKAVARGA 7×12 MATRIX, SHODHYA PINDA & SUDARSHANA CHAKRA */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(7)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(7)}
          pageTitleTe="భిన్నాష్టకవర్గ, సర్వాష్టకవర్గ, శోధ్య పిండ సాధన & సుదర్శన చక్ర సమన్వయం"
        />

        {/* Table 5A: Complete Bhinnashtakavarga 7×12 + Sarvashtakavarga + Shodhya Pinda */}
        <div className="mb-4">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            13. భిన్నాష్టకవర్గ & సర్వాష్టకవర్గ బిందు పట్టిక + త్రికోణ/ఏకాధిపత్య శోధన & శోధ్య పిండములు
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] leading-snug">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">గ్రహం</th>
                {TELUGU_RASIS.map((r) => (
                  <th key={r.index} className="py-1 px-1 text-center border border-[#4A4032]">
                    {r.nameTe.slice(0, 2)}
                  </th>
                ))}
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">మొత్తం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">రాశి పిండం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">గ్రహ పిండం</th>
                <th className="py-1 px-1.5 text-right border border-[#4A4032]">శోధ్య పిండం</th>
              </tr>
            </thead>
            <tbody>
              {advancedAppendices.ashtakavargaShodhana.map((row, idx) => (
                <tr key={row.planetId} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-1 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {row.planetNameTe.split(' ')[0]}
                  </td>
                  {row.bavBySign.map((b, sIdx) => (
                    <td
                      key={sIdx}
                      className={`py-1 px-1 border border-[#4A4032]/50 text-center font-mono-tabular ${
                        b >= 5 ? 'font-bold text-[#144D3E]' : b <= 2 ? 'text-[#8B1A1A]' : ''
                      }`}
                    >
                      {b}
                    </td>
                  ))}
                  <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular font-bold">
                    {row.totalRawBindus}
                  </td>
                  <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular">
                    {row.rasiPinda}
                  </td>
                  <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular">
                    {row.grahaPinda}
                  </td>
                  <td className="py-1 px-1.5 border border-[#4A4032]/50 text-right font-mono-tabular font-bold text-[#7A1818]">
                    {row.shodhyaPinda}
                  </td>
                </tr>
              ))}
              <tr className="bg-[#FBF0D9] font-bold">
                <td className="py-1.5 px-1.5 border border-[#4A4032] text-[#7A1818]">
                  సర్వాష్టకవర్గం (సర్వ అష్టకవర్గ బిందువులు)
                </td>
                {advancedAppendices.sarvashtakavargaBySign.map((sv, sIdx) => (
                  <td
                    key={sIdx}
                    className={`py-1.5 px-1 border border-[#4A4032] text-center font-mono-tabular ${
                      sv >= 30 ? 'text-[#144D3E]' : sv < 25 ? 'text-[#8B1A1A]' : 'text-[#181412]'
                    }`}
                  >
                    {sv}
                  </td>
                ))}
                <td className="py-1.5 px-1.5 border border-[#4A4032] text-right font-mono-tabular text-[#7A1818]">
                  {chart.ashtakavarga.totalBindus}
                </td>
                <td colSpan={3} className="py-1.5 px-1.5 border border-[#4A4032] text-center text-[9.5px] text-[#144D3E]">
                  28+ బిందువులు గల రాశులలో శుభ ఫలితాలు
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* శోధన నియమాల పారదర్శక గమనిక — BPHS 67–69 (పిన్-టు-పిన్ నియమాలు) */}
        <div className="mb-3 border border-[#4A4032] bg-[#FBF6E9] px-2 py-1.5 text-[8.8px] leading-[1.45] text-[#3B2A1A] text-justify">
          <strong className="text-[#7A1818]">శోధన నియమాలు (బృహత్ పరాశర హోరా శాస్త్రం 67–69): </strong>
          <span className="text-[#5C3A21]">
            త్రికోణం — ఏదైనా సున్నా ఉంటే శోధనం లేదు · మూడూ సమానమైతే మూడూ సున్నా · లేకపోతే మూడింటి నుంచీ
            చిన్న విలువ తీసేయబడుతుంది. ఏకాదిపత్యం — రెండు రాశులూ గ్రహ-ఆక్రమితమైతే గానీ, ఏదైనా సున్నా అయితే గానీ
            శోధనం ఉండదు; ఒకటి ఆక్రమితం, మరొకటి ఖాళీ అయితే ఖాళీ రాశి ఆక్రమిత విలువకు సరిపోతుంది (లేదా సున్నా);
            రెండూ ఖాళీ అయితే సమానమైతే రెండూ సున్నా, అసమానమైతే పెద్దది చిన్నదానికి సమానం. పిండం —
            రాశి గుణకారాలు 7·10·8·4·10·5·7·8·9·5·11·12, గ్రహ గుణకారాలు సూర్యుడు 5 · చంద్రుడు 5 · కుజుడు 8 ·
            బుధుడు 5 · గురువు 10 · శుక్రుడు 7 · శని 5. ఆక్రమణంలో లగ్నం, రాహు, కేతువులు కూడా లెక్కిస్తారు.
          </span>
        </div>

        {/* Table 5B: Sudarshana Chakra 3-Fold Synthesis (Lagna, Chandra, Surya Kundali) */}
        <div>
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            14. మహర్షి పరాశర సుదర్శన చక్ర త్రి-కోణ సమన్వయ పట్టిక (Lagna - Chandra - Surya 12-House Synthesis)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px] leading-snug">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">భావం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">లగ్న చక్రం నుండి (రాశి & గ్రహాలు)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">చంద్ర లగ్నం నుండి (రాశి & గ్రహాలు)</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">సూర్య లగ్నం నుండి (రాశి & గ్రహాలు)</th>
                <th className="py-1 px-2 text-right border border-[#4A4032]">త్రి-చక్ర బలం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">సుదర్శన సమన్వయ ఫలితం</th>
              </tr>
            </thead>
            <tbody>
              {advancedAppendices.sudarshanaTable.map((sr, idx) => (
                <tr key={sr.houseNumber} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {sr.bhavaSignificanceTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    <strong>{sr.fromLagnaRasiTe}:</strong> {sr.fromLagnaPlanetsTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    <strong>{sr.fromChandraRasiTe}:</strong> {sr.fromChandraPlanetsTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    <strong>{sr.fromSuryaRasiTe}:</strong> {sr.fromSuryaPlanetsTe}
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 text-right font-mono-tabular font-bold text-[#144D3E]">
                    {sr.fortificationScore}%
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    {sr.synthesisVerdictTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ── పుట 41: దృక్ బలం ── */}
      <section
        id={`grantha-p${pageNumberOf(41)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip
          pageNum={pageNumberOf(41)}
          pageTitleTe="దృక్ బలం — గ్రహాలపై పడే దృష్టి & ప్రతి భావ ధ్రువంపై గ్రహ దృష్టి (పారాశర షడ్బల అ.26)"
        />
        <div className="mb-1.5 text-[8.4px] text-[#5C3A21] leading-snug">
          {buildDrikBala(chart).noteTe}
        </div>
        <h3 className="grantha-h4 text-[10px] font-bold mb-1">గ్రహ దృక్ బలం (విరూపాలు)</h3>
        <table className="w-full border-collapse text-[8px] leading-tight mb-2.5">
          <thead>
            <tr className="bg-[#F3E8CE] text-[#5C3A21]">
              <th className="py-0.5 px-1 text-left w-[20%]">గ్రహం</th>
              <th className="py-0.5 px-1 text-right w-[14%]">దృక్ బలం</th>
              <th className="py-0.5 px-1 text-left">ఫలితం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {buildDrikBala(chart).grahaRows.map((r, idx) => (
              <tr key={r.nameTe} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-semibold text-[#7A1818]">{r.nameTe}</td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 text-right font-mono-tabular">{r.drikBala}</td>
                <td className="py-0.5 px-1">{r.noteTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="grantha-h4 text-[10px] font-bold mb-1">
          41.1 భావ దృక్ బలం — 12 భావ ధ్రువాలపై గ్రహ దృష్టి
        </h3>
        <table className="w-full border-collapse text-[7.6px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-[#FBF6E9]">
              <th className="py-0.5 px-1 text-left w-[7%]">భావం</th>
              <th className="py-0.5 px-1 text-left w-[12%]">రాశి · ధ్రువం</th>
              <th className="py-0.5 px-1 text-right w-[10%]">మొత్తం</th>
              <th className="py-0.5 px-1 text-left">దృష్టి ఇచ్చే గ్రహాలు (విరూపాలు)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {buildDrikBala(chart).bhavaRows.map((r, idx) => (
              <tr key={r.house} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 font-semibold text-[#7A1818]">{r.house}</td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40">
                  {r.signTe} · {r.cuspDms}
                </td>
                <td className="py-0.5 px-1 border-r border-[#4A4032]/40 text-right font-mono-tabular">{r.total}</td>
                <td className="py-0.5 px-1">
                  {r.contributions.map((c) => `${c.nameTe} ${c.virupas}`).join(' · ') || '—'}
                  <span className="text-[#8B6914]"> — {r.verdictTe}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: DWADASHA BHAVA DEEP II — భావాలు 7–12                              */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(15)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(15)} pageTitleTe="ద్వాదశ భావ సూక్ష్మ విచారం II — భావాలు 7–12 (ఆధారం · అధిపతి · నివాసులు · దృష్టి · బలం · కాలం)" />
        <div className="mb-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[9px] leading-snug">
          <strong className="text-[#7A1818]">బలమైన భావం: </strong>{vistaraDeep.strongBhavaTe} · <strong className="text-[#7A1818]">శ్రద్ధార్హ భావం: </strong>{vistaraDeep.weakBhavaTe}
        </div>
        <div className="space-y-2">
          {vistaraDeep.bhavas.slice(6, 12).map((bh) => (
            <div key={bh.house} className="border border-[#4A4032]">
              <div className="flex flex-wrap items-baseline justify-between gap-1 bg-[#F3E8CE] px-2 py-1">
                <span className="grantha-h4 text-[10px] font-bold">{bh.house}. {bh.titleTe}</span>
                <span className="text-[8.4px]">
                  {bh.rasiTe} · సర్వాష్టక <strong>{bh.sav}</strong> · {bh.savBandTe} · అధిపతి {bh.lordTe} {bh.lordHouse}వ భావంలో · <strong className="text-[#144D3E]">{bh.scorePct}%</strong>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 px-2 py-1 text-[8.2px] leading-snug">
                {bh.sections.map((sec) => (
                  <div key={sec.headingTe}>
                    <span className="font-bold text-[#5C3A21]">{sec.headingTe}: </span>
                    {sec.bodyTe}
                  </div>
                ))}
              </div>
              <div className="border-t border-[#4A4032]/40 px-2 py-1 text-[8.4px] leading-snug">
                <div><strong className="text-[#7A1818]">తీర్పు: </strong>{bh.verdictTe}</div>
                <div><strong className="text-[#144D3E]">పరిహారం: </strong>{bh.remedyTe}</div>
              </div>
            </div>
          ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: NAVAGRAHA DEEP I — సూర్యుడు · చంద్రుడు · కుజుడు                    */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(16)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(16)} pageTitleTe="నవగ్రహ సూక్ష్మ విచారం I — సూర్యుడు · చంద్రుడు · కుజుడు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)" />
        <div className="mb-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[9px]">
          <strong className="text-[#7A1818]">బలమైన గ్రహం: </strong>{vistaraDeep.strongestGrahaTe} · <strong className="text-[#7A1818]">బలహీన గ్రహం: </strong>{vistaraDeep.weakestGrahaTe}
        </div>
        <div className="space-y-2">
          {vistaraDeep.grahas.slice(0, 3).map((g) => (
            <div key={g.id} className="border border-[#4A4032]">
              <div className="flex flex-wrap items-baseline justify-between gap-1 bg-[#F3E8CE] px-2 py-1">
                <span className="grantha-h4 text-[10px] font-bold">{g.nameTe} — {g.rasiTe} {g.degreeTe} · {g.house}వ భావం</span>
                <span className="text-[8.4px]">{g.nakshatraTe} · {g.dignityTe} · {g.motionTe} · {g.shadbalaRank > 0 ? `షడ్బల ${g.shadbalaVirupas.toFixed(1)} v. (ర్యాంక్ ${g.shadbalaRank}/7)` : 'ఛాయా గ్రహం — షడ్బలం వర్తించదు'} · <strong className="text-[#144D3E]">{g.scorePct}%</strong></span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 px-2 py-1 text-[8.2px] leading-snug">
                {g.sections.map((sec) => (
                  <div key={sec.headingTe}>
                    <span className="font-bold text-[#5C3A21]">{sec.headingTe}: </span>
                    {sec.bodyTe}
                  </div>
                ))}
              </div>
              <div className="border-t border-[#4A4032]/40 px-2 py-1 text-[8.4px] leading-snug">
                <div><strong className="text-[#7A1818]">తీర్పు: </strong>{g.verdictTe} <span className="text-[#5C3A21]">| జాగ్రత్త: {g.cautionTe}</span></div>
                <div><strong className="text-[#144D3E]">పరిహారం: </strong>{g.remedyTe}</div>
              </div>
            </div>
          ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: NAVAGRAHA DEEP II — బుధుడు · గురువు · శుక్రుడు                    */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(17)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(17)} pageTitleTe="నవగ్రహ సూక్ష్మ విచారం II — బుధుడు · గురువు · శుక్రుడు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)" />
        <div className="space-y-2">
          {vistaraDeep.grahas.slice(3, 6).map((g) => (
            <div key={g.id} className="border border-[#4A4032]">
              <div className="flex flex-wrap items-baseline justify-between gap-1 bg-[#F3E8CE] px-2 py-1">
                <span className="grantha-h4 text-[10px] font-bold">{g.nameTe} — {g.rasiTe} {g.degreeTe} · {g.house}వ భావం</span>
                <span className="text-[8.4px]">{g.nakshatraTe} · {g.dignityTe} · {g.motionTe} · {g.shadbalaRank > 0 ? `షడ్బల ${g.shadbalaVirupas.toFixed(1)} v. (ర్యాంక్ ${g.shadbalaRank}/7)` : 'ఛాయా గ్రహం — షడ్బలం వర్తించదు'} · <strong className="text-[#144D3E]">{g.scorePct}%</strong></span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 px-2 py-1 text-[8.2px] leading-snug">
                {g.sections.map((sec) => (
                  <div key={sec.headingTe}>
                    <span className="font-bold text-[#5C3A21]">{sec.headingTe}: </span>
                    {sec.bodyTe}
                  </div>
                ))}
              </div>
              <div className="border-t border-[#4A4032]/40 px-2 py-1 text-[8.4px] leading-snug">
                <div><strong className="text-[#7A1818]">తీర్పు: </strong>{g.verdictTe} <span className="text-[#5C3A21]">| జాగ్రత్త: {g.cautionTe}</span></div>
                <div><strong className="text-[#144D3E]">పరిహారం: </strong>{g.remedyTe}</div>
              </div>
            </div>
          ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: NAVAGRAHA DEEP III — శని · రాహువు · కేతువు                        */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(18)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(18)} pageTitleTe="నవగ్రహ సూక్ష్మ విచారం III — శని · రాహువు · కేతువు (స్థానం · కర్మ · బలం · సంబంధం · ఫలం · కాలం)" />
        <div className="space-y-2">
          {vistaraDeep.grahas.slice(6, 9).map((g) => (
            <div key={g.id} className="border border-[#4A4032]">
              <div className="flex flex-wrap items-baseline justify-between gap-1 bg-[#F3E8CE] px-2 py-1">
                <span className="grantha-h4 text-[10px] font-bold">{g.nameTe} — {g.rasiTe} {g.degreeTe} · {g.house}వ భావం</span>
                <span className="text-[8.4px]">{g.nakshatraTe} · {g.dignityTe} · {g.motionTe} · {g.shadbalaRank > 0 ? `షడ్బల ${g.shadbalaVirupas.toFixed(1)} v. (ర్యాంక్ ${g.shadbalaRank}/7)` : 'ఛాయా గ్రహం — షడ్బలం వర్తించదు'} · <strong className="text-[#144D3E]">{g.scorePct}%</strong></span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 px-2 py-1 text-[8.2px] leading-snug">
                {g.sections.map((sec) => (
                  <div key={sec.headingTe}>
                    <span className="font-bold text-[#5C3A21]">{sec.headingTe}: </span>
                    {sec.bodyTe}
                  </div>
                ))}
              </div>
              <div className="border-t border-[#4A4032]/40 px-2 py-1 text-[8.4px] leading-snug">
                <div><strong className="text-[#7A1818]">తీర్పు: </strong>{g.verdictTe} <span className="text-[#5C3A21]">| జాగ్రత్త: {g.cautionTe}</span></div>
                <div><strong className="text-[#144D3E]">పరిహారం: </strong>{g.remedyTe}</div>
              </div>
            </div>
          ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: DOSHA DEEP — దోష పరిశీలన                                        */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(19)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(19)} pageTitleTe="దోష సూక్ష్మ పరిశీలన — ఏర్పడ్డాయా · భంగం ఉందా · ప్రభావం · పరిహారం · కాలం" />

        <div className="mb-2 grid grid-cols-3 gap-1.5 text-[9px]">
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">పరిశీలించిన దోషాలు <strong className="text-[#7A1818]">{vistaraDeep.doshas.length}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">ఏర్పడినవి <strong className="text-[#7A1818]">{vistaraDeep.doshas.filter((d) => d.present).length}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">తీవ్రమైనవి <strong className="text-[#7A1818]">{vistaraDeep.doshas.filter((d) => d.severityTe === 'తీవ్రం').length}</strong></div>
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[8.2px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[12%]">దోషం</th>
              <th className="py-0.5 px-1 text-left w-[8%]">స్థితి</th>
              <th className="py-0.5 px-1 text-left w-[20%]">ఆధారం (ఈ కుండలిలో)</th>
              <th className="py-0.5 px-1 text-left w-[14%]">భంగం / ఉపశమనం</th>
              <th className="py-0.5 px-1 text-left w-[16%]">ప్రభావం</th>
              <th className="py-0.5 px-1 text-left w-[15%]">పరిహారం</th>
              <th className="py-0.5 px-1 text-left w-[15%]">కాలం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {vistaraDeep.doshas.map((d, idx) => (
              <tr key={d.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top">
                  <div className="font-bold text-[#7A1818]">{d.nameTe}</div>
                  <div className="text-[7.2px] text-[#6E5528]">{d.sourceTe}</div>
                </td>
                <td className="py-[3px] px-1 align-top">
                  <div className={d.present ? 'font-bold text-[#7A1818]' : 'text-[#144D3E]'}>{d.present ? `ఉంది · ${d.severityTe}` : 'లేదు'}</div>
                </td>
                <td className="py-[3px] px-1 align-top">{d.evidenceTe}</td>
                <td className="py-[3px] px-1 align-top">{d.bhangaTe}</td>
                <td className="py-[3px] px-1 align-top">{d.effectTe}</td>
                <td className="py-[3px] px-1 align-top text-[#144D3E]">{d.remedyTe}</td>
                <td className="py-[3px] px-1 align-top text-[7.4px]">{d.timingTe || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.8px] leading-relaxed">
          <strong className="text-[#7A1818]">చదవడం ఎలా: </strong>
          ఇక్కడ ఏ దోషమూ "ఉంది/లేదు" అని మాత్రమే చెప్పబడలేదు — ఆ దోషం ఏ గ్రహ స్థితి నుంచి వచ్చింది (సంఖ్యలతో),
          భంగం (ఉపశమనం) ఉందా, ఏ దశలో స్పష్టమవుతుంది, ఏ పరిహారం సరిపోతుంది — అన్నీ ఒకే వరుసలో ఉన్నాయి.
          దోషం అనేది శాపం కాదు; గ్రహ స్థితి యొక్క ఒత్తిడి. పరిహారం + క్రమశిక్షణతో అది ఫలాన్ని ఇవ్వదు.
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 9: NAVAGRAHA PREDICTIONS (PART 2: VENUS TO KETU) + MARRIAGE & CAREER BLUEPRINTS */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(11)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(11)}
          pageTitleTe="నవగ్రహ వ్యక్తిగత ఫలితములు (భాగం-2), వివాహ భాగస్వామి & ఉద్యోగ-వ్యాపార బ్లూప్రింట్"
        />

        {/* Remaining 4 Planets: Venus, Saturn, Rahu, Ketu */}
        <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-2">
          21. నవగ్రహ వ్యక్తిగత జీవిత ఫలితములు — శుక్ర, శని, రాహు, కేతు గ్రహాల స్పష్టమైన విశ్లేషణ
        </h3>
        <div className="space-y-2 mb-3.5">
          {lifeChronicle.navagrahaLifePredictions.slice(5, 9).map((gp) => (
            <div
              key={gp.planetId}
              className="border border-[#4A4032] bg-[#FFFEFA] p-2 text-[9.5px] leading-snug"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F3E8CE] border-b border-[#4A4032] px-2 py-1 -mx-2 -mt-2 mb-1.5 font-bold">
                <span className="text-[#7A1818] text-[10.5px]">
                  {gp.glyph} {gp.planetNameTe} — {gp.houseNumber}వ భావం · {gp.rasiAndDegreeTe} · {gp.lordshipHousesTe}
                </span>
                <span className="text-[#144D3E] text-[9px]">
                  {gp.functionalRoleTe} | నక్షత్రం: {gp.nakshatraAndPadaTe}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-[9px] bg-[#FAF6EC] px-2 py-1 border border-[#4A4032]/30 mb-1">
                <div><strong>వర్గ స్థితి:</strong> D9: {gp.navamsaRasiTe} · D10: {gp.dasamsaRasiTe}</div>
                <div><strong>హోదా:</strong> {gp.dignityAndAvasthaTe}</div>
                <div><strong>బలం:</strong> {gp.shadbalaAndIshtaTe}</div>
              </div>
              <ul className="space-y-0.5 list-none">
                <li>
                  <strong className="text-[#7A1818]">• గ్రహ ఫలితం: </strong>
                  {gp.positionalPhalamTe}
                </li>
                <li>
                  <strong className="text-[#144D3E]">• వృత్తి & ధన ప్రభావం: </strong>
                  {gp.careerAndWealthImpactTe}
                </li>
                <li>
                  <strong className="text-[#5C3A21]">• దశా కాలం & పరిహారం: </strong>
                  {gp.dashaBhuktiPhalamTe} <span className="font-semibold text-[#7A1818]">· {gp.specificPariharaTe}</span>
                </li>
              </ul>
            </div>
          ))}
        </div>

        {/* Marriage & Career Side-by-Side Deep Blueprints */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-[9.5px] leading-snug">
          <div className="border-2 border-[#7A1818] bg-[#FBF6E9] p-3 space-y-1.5">
            <div className="font-bold text-[#7A1818] text-xs border-b border-[#4A4032] pb-1">
              22. వివాహ & జీవిత భాగస్వామి విశ్లేషణ (Marriage & Spouse)
            </div>
            <div className="bg-[#FFFEFA] p-1.5 border border-[#4A4032]/40">
              <strong>7వ భావం:</strong> {lifeChronicle.marriageBlueprint.seventhHouseRasiTe} (అధిపతి: {lifeChronicle.marriageBlueprint.seventhLordTe} - {lifeChronicle.marriageBlueprint.seventhLordHouse}వ ఇంట) | <strong>D9 సప్తమం:</strong> {lifeChronicle.marriageBlueprint.navamsaSeventhRasiTe}
              <br />
              <strong>దారకారకుడు (DK):</strong> {lifeChronicle.marriageBlueprint.darakarakaPlanetTe} | <strong>ఉపపాదం (UL):</strong> {lifeChronicle.marriageBlueprint.upapadaLagnaRasiTe}
            </div>
            <ul className="space-y-1 list-none">
              <li>
                <strong className="text-[#7A1818]">• భాగస్వామి స్వభావం: </strong>
                {lifeChronicle.marriageBlueprint.spouseNatureAndAppearanceTe}
              </li>
              <li>
                <strong className="text-[#144D3E]">• కుటుంబం & వృత్తి: </strong>
                {lifeChronicle.marriageBlueprint.spouseCareerAndFamilyTe}
              </li>
              <li>
                <strong className="text-[#7A1818]">• దిక్కు & వివాహ కాలం: </strong>
                {lifeChronicle.marriageBlueprint.marriageDirectionAndTimingTe}
              </li>
              <li>
                <strong className="text-[#5C3A21]">• పొందిక సూచన: </strong>
                {lifeChronicle.marriageBlueprint.maritalHarmonyAndPapaSamyaTe}
              </li>
            </ul>
          </div>

          <div className="border-2 border-[#7A1818] bg-[#FBF6E9] p-3 space-y-1.5">
            <div className="font-bold text-[#7A1818] text-xs border-b border-[#4A4032] pb-1">
              23. ఉద్యోగ, వ్యాపార & ఆర్థిక విశ్లేషణ (Career & Wealth)
            </div>
            <div className="bg-[#FFFEFA] p-1.5 border border-[#4A4032]/40">
              <strong>10వ భావం:</strong> {lifeChronicle.careerWealthBlueprint.tenthHouseRasiTe} (అధిపతి: {lifeChronicle.careerWealthBlueprint.tenthLordTe} - {lifeChronicle.careerWealthBlueprint.tenthLordHouse}వ ఇంట) | <strong>D10 లగ్నం:</strong> {lifeChronicle.careerWealthBlueprint.dasamsaLagnaRasiTe}
              <br />
              <strong>అమాత్యకారకుడు:</strong> {lifeChronicle.careerWealthBlueprint.amatyakarakaPlanetTe} | <strong>ధన వృద్ధి వయస్సు:</strong> {lifeChronicle.careerWealthBlueprint.peakFinancialAgesTe}
            </div>
            <ul className="space-y-1 list-none">
              <li>
                <strong className="text-[#7A1818]">• ఉద్యోగమా? వ్యాపారమా?: </strong>
                {lifeChronicle.careerWealthBlueprint.jobVsBusinessVerdictTe}
              </li>
              <li>
                <strong className="text-[#144D3E]">• అనుకూల రంగాలు: </strong>
                {lifeChronicle.careerWealthBlueprint.recommendedSectorsTe.join(' · ')}
              </li>
              <li>
                <strong className="text-[#7A1818]">• ఆస్తులు & గృహ యోగం: </strong>
                {lifeChronicle.careerWealthBlueprint.wealthAndPropertyYogasTe}
              </li>
              <li>
                <strong className="text-[#5C3A21]">• విదేశీ యోగం: </strong>
                {lifeChronicle.careerWealthBlueprint.foreignTravelAndSettlementTe}
              </li>
            </ul>
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 10: BIRTH-TO-100 YEARS 7 LIFE EPOCHS CHRONICLE & 9 MAHADASHA PHALALU */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(12)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(12)}
          pageTitleTe="బాల్యం నుండి శతాయుష్షు వరకు 7 జీవిత పర్వాల విశ్లేషణ & మహాదశా ఫలితాలు"
        />

        <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-2">
          24. వయస్సు వారీగా 7 జీవిత పర్వాల స్పష్టమైన ఫలితాలు (0 నుండి 100 సం.ల వరకు)
        </h3>
        <div className="space-y-1.5 mb-3.5">
          {lifeChronicle.sevenLifeEpochs.map((ep) => (
            <div
              key={ep.epochNumber}
              className="border border-[#4A4032] bg-[#FFFEFA] p-2 text-[9px] leading-snug"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 bg-[#F3E8CE] border-b border-[#4A4032] px-2 py-0.5 -mx-2 -mt-2 mb-1 font-bold">
                <span className="text-[#7A1818] text-[10px]">
                  {ep.titleTe} — వయస్సు: {ep.ageRangeTe} ({ep.calendarYearsTe})
                </span>
                <span className="text-[#144D3E]">
                  {ep.statusBadgeTe} ({ep.fortuneScorePct}% బలం) | దశలు: {ep.activeVimshottariDashasTe}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-0.5">
                <div><strong className="text-[#7A1818]">• విద్య / వృత్తి / ధనం:</strong> {ep.educationCareerWealthTe}</div>
                <div><strong className="text-[#144D3E]">• కుటుంబం & ఆరోగ్యం:</strong> {ep.familyMarriageProgenyTe}</div>
                <div className="md:col-span-2 text-[#5C3A21]"><strong>• సూచన:</strong> {ep.cautionsAndGuidanceTe}</div>
              </div>
            </div>
          ))}
        </div>

        {/* 9 Mahadasha Predictions Summary Table */}
        <div>
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            25. నవ మహాదశల జీవితకాల ఫలిత సారాంశం (9 Vimshottari Mahadasha Predictions)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">మహాదశ & కాలం</th>
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">వయస్సు</th>
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">గ్రహ స్థితి</th>
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">మహాదశా ఫలిత సారాంశం</th>
              </tr>
            </thead>
            <tbody>
              {jathakam.sampoornaDashaKalachakram.map((md, idx) => (
                <tr
                  key={`vim-report-${md.lordId}-${md.startDate}-${idx}`}
                  className={
                    md.isCurrent
                      ? 'bg-[#FDF0D5] font-semibold'
                      : idx % 2 === 0
                        ? 'bg-[#FFFEFA]'
                        : 'bg-[#F9F4E8]'
                  }
                >
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818] whitespace-nowrap">
                    {md.lordTe.split(' ')[0]} ({md.startDate.slice(0, 4)}–{md.endDate.slice(0, 4)})
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular whitespace-nowrap">
                    {md.ageRangeTe}
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 whitespace-nowrap">
                    {md.planetHouse}వ భా. ({md.planetRasiTe.split(' ')[0]})
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50">
                    {md.predictionTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 19: JEEVITA VISTARA — DOMAIN-WISE DEEP READING                     */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(26)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(26)} pageTitleTe="జీవిత విస్తర — ప్రతి జీవన రంగం లోతైన విచారం (శాస్త్రం · విశ్లేషణ · కాలం · పరిహారం)" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-2 text-[9.5px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">సమగ్ర తీర్పు: </strong>{vistara.overallTe}
          <div className="mt-0.5"><strong className="text-[#144D3E]">అత్యుత్తమ రంగం: </strong>{vistara.bestDomainTe}</div>
          <div><strong className="text-[#7A1818]">శ్రద్ధ అవసరమైన రంగం: </strong>{vistara.watchDomainTe}</div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-[8.2px] leading-tight">
          {vistara.domains.map((d) => (
            <div key={d.id} className="border border-[#4A4032] bg-[#FFFEFA] p-1.5">
              <div className="flex items-baseline justify-between border-b border-[#4A4032]/40 pb-0.5 mb-0.5">
                <span className="font-bold text-[#7A1818] text-[9px]">{d.number}. {d.titleTe}</span>
                <span className="font-bold text-[#144D3E]">{d.scorePct}% · {d.verdictTe}</span>
              </div>
              <div className="text-[7.6px] text-[#6E5528] mb-0.5">{d.subtitleTe} · భావాలు {d.housesTe}</div>
              <div className="mb-0.5"><strong>శాస్త్రం: </strong>{d.foundationTe}</div>
              {d.analysis.slice(0, 2).map((a, i) => (
                <div key={i} className="mb-0.5">
                  <strong className="text-[#5C3A21]">{a.headingTe}: </strong>{a.bodyTe}
                </div>
              ))}
              {d.strengthsTe.length > 0 && (
                <div className="text-[#144D3E]">బలం: {d.strengthsTe.slice(0, 2).join(' · ')}</div>
              )}
              {d.cautionsTe.length > 0 && (
                <div className="text-[#7A1818]">జాగ్రత్త: {d.cautionsTe.slice(0, 2).join(' · ')}</div>
              )}
              {d.timing.length > 0 && (
                <div className="text-[7.6px]">
                  <strong>కాలం: </strong>
                  {d.timing.slice(0, 2).map((t) => `${t.periodTe} (${t.yearsTe})${t.isRunning ? ' ★' : ''}`).join(' · ')}
                </div>
              )}
              <div className="text-[#5C3A21]">పరిహారం: {d.remedyTe}</div>
            </div>
          ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 16: YOGA VICHARA — ప్రతి యోగానికి ఆధారం, బలం, ఫలం               */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(23)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(23)} pageTitleTe="యోగ విచారం — ప్రతి యోగానికి ఆధారం · బలం · ఫలం · జాగ్రత్త" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5 mb-2 text-[9.5px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">సారాంశం: </strong>{yogaVichara.summaryTe}{' '}
          <strong className="text-[#7A1818]">తీర్పు: </strong>{yogaVichara.verdictTe}
        </div>

        <div className="grid grid-cols-4 gap-1.5 mb-2 text-[9px]">
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">ఏర్పడిన యోగాలు <strong className="text-[#7A1818]">{yogaVichara.activeCount}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">రాజ యోగాలు <strong className="text-[#7A1818]">{yogaVichara.rajaYogaCount}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">ధన యోగాలు <strong className="text-[#7A1818]">{yogaVichara.dhanaYogaCount}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">పరిశీలించిన సూత్రాలు <strong className="text-[#7A1818]">{yogaVichara.findings.length}</strong></div>
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[8.4px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[17%]">యోగం</th>
              <th className="py-0.5 px-1 text-left w-[13%]">స్థితి · బలం</th>
              <th className="py-0.5 px-1 text-left w-[27%]">ఆధారం (ఈ కుండలిలో)</th>
              <th className="py-0.5 px-1 text-left w-[43%]">ఫలం · జాగ్రత్త</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {yogaVichara.findings.map((y, idx) => (
              <tr key={y.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top">
                  <div className="font-bold text-[#7A1818]">{y.nameTe}</div>
                  <div className="text-[7.4px] text-[#6E5528]">{YOGA_TIER_TE[y.tier] ?? y.tier}</div>
                </td>
                <td className="py-[3px] px-1 align-top">
                  <div className={y.present ? 'font-bold text-[#144D3E]' : 'text-[#8A7A66]'}>
                    {y.present ? `ఏర్పడింది · ${y.strengthPct}%` : 'ఏర్పడలేదు'}
                  </div>
                  <div className="text-[7.4px]">{y.present ? y.strengthTe : '—'}</div>
                </td>
                <td className="py-[3px] px-1 align-top">{y.evidenceTe}</td>
                <td className="py-[3px] px-1 align-top">
                  <div>{y.phalamTe}</div>
                  {y.cautionTe && <div className="text-[#7A1818] mt-0.5">జాగ్రత్త: {y.cautionTe}</div>}
                  <div className="text-[7.2px] text-[#6E5528] mt-0.5">{y.sutraTe}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 border border-[#4A4032] bg-[#FBF6E9] p-2">
          <div className="text-[9.5px] font-bold text-[#7A1818] mb-1">దశాధిపతుల యోగ సంబంధం — ఏ దశలో ఏ యోగం ఫలిస్తుంది</div>
          <div className="grid grid-cols-3 gap-1 text-[8.4px]">
            {yogaVichara.dashaLordYogas.map((d) => (
              <div key={d.planetTe} className="border border-[#4A4032]/40 bg-[#FFFEFA] px-1.5 py-1">
                <strong className="text-[#7A1818]">{d.planetTe}</strong>
                <div>{d.yogasTe.length ? d.yogasTe.join(' · ') : 'ప్రత్యేక యోగం లేదు'}</div>
              </div>
            ))}
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 17: ASHTAKAVARGA BHAVA PHALA & AVAKAHADA                        */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(24)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(24)} pageTitleTe="అష్టకవర్గ భావ ఫలాలు & అవకహడా చక్రం — బిందువుల నుంచే తీర్పు" />

        <div className="grid grid-cols-5 gap-1.5 mb-2 text-[9px]">
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">మొత్తం బిందువులు <strong className="text-[#7A1818]">{avPhala.totalBindus}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">సగటు <strong className="text-[#7A1818]">{avPhala.averageBindus.toFixed(2)}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">కేంద్ర సగటు <strong>{avPhala.kendraAvg.toFixed(1)}</strong> · త్రికోణ <strong>{avPhala.trikonaAvg.toFixed(1)}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">దుస్థాన సగటు <strong>{avPhala.dusthanaAvg.toFixed(1)}</strong> · ఉపచయ <strong>{avPhala.upachayaAvg.toFixed(1)}</strong></div>
          <div className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">బలవత్ {avPhala.bandCounts.strong} · మధ్యమ {avPhala.bandCounts.moderate} · శ్రద్ధార్హ {avPhala.bandCounts.weak}</div>
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[8.4px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[14%]">భావం · రాశి</th>
              <th className="py-0.5 px-1 text-center w-[6%]">బిందువులు</th>
              <th className="py-0.5 px-1 text-left w-[12%]">బ్యాండ్</th>
              <th className="py-0.5 px-1 text-left w-[18%]">భావాధిపతి స్థితి</th>
              <th className="py-0.5 px-1 text-left w-[28%]">ఫలం</th>
              <th className="py-0.5 px-1 text-left w-[22%]">పరిహారం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {avPhala.rows.map((r, idx) => (
              <tr key={r.house} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top">
                  <div className="font-bold text-[#7A1818]">{r.house}. {r.houseNameTe}</div>
                  <div className="text-[7.4px]">{r.signTe} · {r.houseThemeTe}</div>
                </td>
                <td className="py-[3px] px-1 align-top text-center font-bold text-[#144D3E]">{r.bindus}</td>
                <td className="py-[3px] px-1 align-top">
                  <div className="font-semibold">{r.bandLabelTe}</div>
                  <div className="text-[7.2px]">{r.bandRangeTe}</div>
                </td>
                <td className="py-[3px] px-1 align-top">
                  <div>{r.lordTe}</div>
                  <div className="text-[7.4px]">{r.lordPlacementTe} · రాశి బిందువులు {r.lordRasiBindus}</div>
                </td>
                <td className="py-[3px] px-1 align-top">{r.phalaTe}</td>
                <td className="py-[3px] px-1 align-top text-[#144D3E]">{r.pariharaTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-1.5 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[9px] leading-relaxed">
          <div><strong className="text-[#7A1818]">బలమైన భావాలు: </strong>{avPhala.strongHousesTe}</div>
          <div><strong className="text-[#7A1818]">శ్రద్ధార్హ భావాలు: </strong>{avPhala.weakHousesTe}</div>
          <div><strong className="text-[#7A1818]">లగ్న–సప్తమ నిష్పత్తి: </strong>{avPhala.lagnaSeventhNoteTe}</div>
          <div><strong className="text-[#7A1818]">రాశి క్రమం: </strong>{avPhala.rasiRankingTe}</div>
        </div>

        <div className="mt-2">
          <h3 className="grantha-h4 text-[10px] font-bold mb-1">అవకహడా చక్రం — నామ, రాశి, నక్షత్ర ప్రమాణాలు</h3>
          <div className="grid grid-cols-3 gap-1 text-[8.4px]">
            {avakahada.rows.map((r) => (
              <div key={r.key} className="border border-[#4A4032]/40 bg-[#FFFEFA] px-1.5 py-[3px]">
                <span className="text-[#6E5528]">{r.labelTe}: </span>
                <strong className="text-[#7A1818]">{r.valueTe}</strong>
                {r.noteTe && <span className="text-[7.4px]"> — {r.noteTe}</span>}
              </div>
            ))}
          </div>
          <div className="mt-1 border border-[#4A4032] bg-[#FBF6E9] px-1.5 py-1 text-[8.6px] leading-relaxed">
            <strong className="text-[#7A1818]">ఘట చక్రం: </strong>{avakahada.ghata.janmaRasiTe} · {avakahada.ghata.tithiGroupTe} — {avakahada.ghata.meaningTe}
            <div className="mt-0.5"><strong className="text-[#7A1818]">పంచధా మైత్రి: </strong>{avakahada.summaryTe}</div>
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: DWADASHA BHAVA DEEP I — భావాలు 1–6                                */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(14)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(14)} pageTitleTe="ద్వాదశ భావ సూక్ష్మ విచారం I — భావాలు 1–6 (ఆధారం · అధిపతి · నివాసులు · దృష్టి · బలం · కాలం)" />
        <div className="mb-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[9px] leading-snug">
          <strong className="text-[#7A1818]">సమగ్ర సమన్వయం: </strong>{vistaraDeep.synthesisTe}
          <div className="text-[8px] text-[#5C3A21] mt-0.5">{vistaraDeep.methodNoteTe}</div>
        </div>
        <div className="space-y-2">
          {vistaraDeep.bhavas.slice(0, 6).map((bh) => (
            <div key={bh.house} className="border border-[#4A4032]">
              <div className="flex flex-wrap items-baseline justify-between gap-1 bg-[#F3E8CE] px-2 py-1">
                <span className="grantha-h4 text-[10px] font-bold">{bh.house}. {bh.titleTe}</span>
                <span className="text-[8.4px]">
                  {bh.rasiTe} · సర్వాష్టక <strong>{bh.sav}</strong> · {bh.savBandTe} · అధిపతి {bh.lordTe} {bh.lordHouse}వ భావంలో · <strong className="text-[#144D3E]">{bh.scorePct}%</strong>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 px-2 py-1 text-[8.2px] leading-snug">
                {bh.sections.map((sec) => (
                  <div key={sec.headingTe}>
                    <span className="font-bold text-[#5C3A21]">{sec.headingTe}: </span>
                    {sec.bodyTe}
                  </div>
                ))}
              </div>
              <div className="border-t border-[#4A4032]/40 px-2 py-1 text-[8.4px] leading-snug">
                <div><strong className="text-[#7A1818]">తీర్పు: </strong>{bh.verdictTe}</div>
                <div><strong className="text-[#144D3E]">పరిహారం: </strong>{bh.remedyTe}</div>
              </div>
            </div>
          ))}
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>
      {/* ── పుట 47–58: ద్వాదశ భావ విస్తరం — ప్రతి భావానికి ఒక ప్రత్యేక పుట (LifeSign 17 పుటల శైలి) ── */}
      {vistaraDeep.bhavas.map((bh, idx) => {
        const pageNum = pageNumberOf(47 + idx);
        return (
          <section
            key={`bhava-vistara-${bh.house}`}
            id={`grantha-p${pageNum}`}
            className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
          >
            <PageHeaderStrip
              pageNum={pageNum}
              pageTitleTe={`ద్వాదశ భావ విస్తరం — ${bh.house}. ${bh.titleTe} (${bh.rasiTe})`}
            />

            {/* భావ ముఖ్య సంగ్రహం */}
            <div className="border-2 border-[#7A1818] bg-[#FBF6E9] p-2.5 mb-3 text-[10px] leading-relaxed text-justify">
              <div className="font-bold text-[#7A1818] text-[11px] mb-1">
                {bh.house}. {bh.titleTe} · {bh.rasiTe} · అధిపతి {bh.lordTe}
              </div>
              <div className="text-[#3B2A1A]">{bh.themeTe}</div>
              <div className="mt-1 text-[#144D3E] font-semibold">{bh.verdictTe}</div>
            </div>

            {/* భావ కారక సంఖ్యలు */}
            <table className="w-full border-collapse border border-[#4A4032] text-[9px] mb-3">
              <thead>
                <tr className="bg-[#7A1818] text-white">
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">అంశం</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">వివరం</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">అంశం</th>
                  <th className="py-0.5 px-1.5 text-left border border-[#4A4032]">వివరం</th>
                </tr>
              </thead>
              <tbody>
                <tr className="bg-[#FFFEFA]">
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-semibold text-[#5C3A21]">భావాధిపతి</td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {bh.lordTe} ({bh.lordHouse}వ భావంలో · {bh.lordDignityTe} · షడ్బల నిష్పత్తి {bh.lordShadbalaRatio.toFixed(2)})
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-semibold text-[#5C3A21]">నివాస గ్రహాలు</td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50">
                    {bh.occupantsTe.length ? `${bh.occupantsTe.join(', ')} (${bh.occupantNatureTe})` : 'ఖాళీ'}
                  </td>
                </tr>
                <tr className="bg-[#F9F4E8]">
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-semibold text-[#5C3A21]">దృష్టి</td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50">
                    {bh.aspectersTe.length ? bh.aspectersTe.join(', ') : 'ఎవరూ లేరు'} · శుభ {bh.beneficAspects} / పాప {bh.maleficAspects}
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-semibold text-[#5C3A21]">అష్టకవర్గ బిందువులు</td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular">
                    {bh.sav} ({bh.savBandTe}) · భావ బలం {bh.scorePct}%
                  </td>
                </tr>
                <tr className="bg-[#FFFEFA]">
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-semibold text-[#5C3A21]">భావ వర్గం</td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50" colSpan={3}>{bh.houseClassTe}</td>
                </tr>
              </tbody>
            </table>

            {/* సూక్ష్మ విచారాలు */}
            <div className="space-y-1.5 mb-3">
              {bh.sections.map((sec) => (
                <div key={sec.headingTe} className="text-[9.5px] leading-snug">
                  <div className="font-bold text-[#7A1818]">{sec.headingTe}</div>
                  <div className="text-[#241C14] text-justify">{sec.bodyTe}</div>
                </div>
              ))}
            </div>

            {/* కాలం & పరిహారం */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[9px]">
              <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
                <div className="font-bold text-[#7A1818] mb-0.5">ఫలం కనిపించే కాలం (దశా · గోచారం)</div>
                <ul className="list-disc pl-3.5 space-y-0.5">
                  {bh.timingTe.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </div>
              <div className="border border-[#4A4032] bg-[#FFFDF6] p-2">
                <div className="font-bold text-[#7A1818] mb-0.5">పరిహారం</div>
                <div className="text-justify">{bh.remedyTe}</div>
              </div>
            </div>
            <ReferrerBrandFooter referrer={referrer} />
          </section>
        );
      })}

      <BhuktiPhalaPage part={0} adBook={adBook} referrer={referrer} birthDate={chart.input.date} id={`grantha-p${pageNumberOf(27)}`}
        header={<PageHeaderStrip pageNum={pageNumberOf(27)} pageTitleTe="వింశోత్తరి భుక్తి ఫలాలు (1/3) — 81 అంతర్దశలకు విడివిడి ఫలితం" />} />

      {/* ===================================================================== */}
      {/* PAGE: దశా × గోచార సమన్వయం — రాబోయే 12 నెలలు · ప్రత్యంతర దశలు          */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(31)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(31)} pageTitleTe={`దశా × గోచార సమన్వయం — ${samanvaya.asOfISO} నుంచి రాబోయే 12 నెలలు`} />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-2 text-[9px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">నడుస్తున్న కాలం: </strong>
          {samanvaya.runningTe}
          <div className="mt-0.5">{samanvaya.summaryTe}</div>
        </div>

        <div className="text-[8.6px] font-bold text-[#7A1818] mb-0.5">నెలవారీ కాలరేఖ</div>
        <table className="w-full border-collapse border border-[#4A4032] text-[7.6px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[10%]">నెల</th>
              <th className="py-0.5 px-1 text-left w-[8%]">మహాదశ / భుక్తి</th>
              <th className="py-0.5 px-1 text-left w-[7%]">ప్రత్యంతర</th>
              <th className="py-0.5 px-1 text-left w-[19%]">రాశి మార్పులు (గోచారం)</th>
              <th className="py-0.5 px-1 text-left w-[11%]">శని · గురు · రాహు<br />జన్మ రాశి నుంచి</th>
              <th className="py-0.5 px-1 text-right w-[5%]">సర్వాష్టక</th>
              <th className="py-0.5 px-1 text-right w-[6%]">స్కోరు</th>
              <th className="py-0.5 px-1 text-left w-[34%]">తీర్మానం (గణన నుంచే)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {samanvaya.months.map((m, idx) => (
              <tr key={m.startISO} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[2px] px-1 align-top font-semibold text-[#7A1818]">
                  {m.monthTe}
                  <div className="font-normal text-[6.6px] text-[#5C3A21]">
                    {m.startISO.slice(5)} → {m.endISO.slice(5)}
                  </div>
                </td>
                <td className="py-[2px] px-1 align-top">
                  {m.mdTe} / {m.adTe}
                </td>
                <td className="py-[2px] px-1 align-top">{m.pdTe}</td>
                <td className="py-[2px] px-1 align-top">{m.ingressTe}</td>
                <td className="py-[2px] px-1 align-top">{m.keyTransitsTe}</td>
                <td className="py-[2px] px-1 align-top text-right font-mono-tabular">{m.savBindus}</td>
                <td className="py-[2px] px-1 align-top text-right font-bold">{m.score}</td>
                <td className="py-[2px] px-1 align-top">{m.verdictTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-1.5 text-[8.6px] font-bold text-[#7A1818] mb-0.5">
          నడుస్తున్న భుక్తిలో ప్రత్యంతర దశలు (9)
        </div>
        <table className="w-full border-collapse border border-[#4A4032] text-[7.6px]">
          <tbody>
            <tr className="bg-[#F9F4E8]">
              {samanvaya.pratyantars.slice(0, 5).map((p) => (
                <td
                  key={`${p.startISO}-a`}
                  className={`px-1 py-[2px] align-top border border-[#4A4032]/40 ${
                    p.running ? 'bg-[#FBF0C9] font-bold text-[#7A1818]' : ''
                  }`}
                >
                  {p.lordTe}
                  {p.running ? ' ★' : ''}
                  <div className="font-normal text-[6.6px]">
                    {p.startISO.slice(0, 7)} → {p.endISO.slice(0, 7)}
                  </div>
                  <div className="font-normal text-[6.6px] text-[#5C3A21]">{p.widthTe}</div>
                </td>
              ))}
            </tr>
            <tr className="bg-[#F9F4E8]">
              {samanvaya.pratyantars.slice(5).map((p) => (
                <td
                  key={`${p.startISO}-b`}
                  className={`px-1 py-[2px] align-top border border-[#4A4032]/40 ${
                    p.running ? 'bg-[#FBF0C9] font-bold text-[#7A1818]' : ''
                  }`}
                >
                  {p.lordTe}
                  {p.running ? ' ★' : ''}
                  <div className="font-normal text-[6.6px]">
                    {p.startISO.slice(0, 7)} → {p.endISO.slice(0, 7)}
                  </div>
                  <div className="font-normal text-[6.6px] text-[#5C3A21]">{p.widthTe}</div>
                </td>
              ))}
            </tr>
          </tbody>
        </table>

        <div className="mt-1.5 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[7.8px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">తీర్మానం ఎలా లెక్కించబడింది: </strong>
          {samanvaya.methodNoteTe}
          <div className="mt-0.5">
            దశా కాలం ముగింపు తేదీలు నక్షత్ర గతి ఆధారంగా 365.25 రోజుల సంవత్సరంతో; గోచార రాశి మార్పులు దృక్ సిద్ధాంత
            స్థానాల నుంచి నెల మొదటి/చివరి రోజు పోలికతో తీసుకోబడ్డాయి.
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 11: DWADASHA BHAVA PHALITALU (ALL 12 HOUSES) & ALL 12 GRANTHA CITATIONS */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(13)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(13)}
          pageTitleTe="ద్వాదశ భావ సంపూర్ణ ఫలితములు (1–12 భావాలు) & 12 ప్రాచీన గ్రంథాల ప్రమాణ విశ్లేషణ"
        />

        {/* Dwadasha Bhava Phalitalu Complete Table */}
        <div className="mb-3.5">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            26. ద్వాదశ భావ ఫలిత పట్టిక — 12 భావాల స్పష్టమైన ఫలితాలు (All 12 Houses Summary)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032] w-1/5">భావం & రాశి</th>
                <th className="py-1 px-2 text-left border border-[#4A4032] w-1/5">భావాధిపతి & గ్రహ స్థితి</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">భావ ఫలిత విశ్లేషణ</th>
              </tr>
            </thead>
            <tbody>
              {jathakam.dwadashaBhavaPhalitalu.map((bh, idx) => (
                <tr key={bh.bhavaNumber} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    <div>{bh.titleTe.split('(')[0]}</div>
                    <div className="text-[8.5px] text-[#5C3A21]">{bh.rasiNameTe} · {bh.strengthTe.split(' (')[0]}</div>
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50">
                    <div>అధిపతి: <strong>{bh.adhipatiTe.split(' ')[0]}</strong> ({bh.adhipatiPlacedHouse}వ ఇంట)</div>
                    <div className="text-[#144D3E]">
                      గ్రహాలు: {bh.occupantsTe.length > 0 ? bh.occupantsTe.join(', ') : '—'}
                    </div>
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 leading-snug">
                    {bh.predictionTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* All 12 Classical Sanskrit Grantha Citations */}
        <div>
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            27. ద్వాదశ ప్రాచీన జ్యోతిష్య మహాగ్రంథాల ముఖ్య తీర్పులు (12 Classical Grantha Verdicts)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {jathakam.granthaPramanaResearch.map((gr, idx) => (
              <div
                key={`grantha-${gr.granthaNameTe}-${idx}`}
                className="border border-[#4A4032] bg-[#FBF6E9] p-1.5 text-[9px] leading-snug"
              >
                <div className="font-bold text-[#7A1818] flex items-center justify-between border-b border-[#4A4032]/30 pb-0.5 mb-0.5">
                  <span>{gr.granthaNameTe.split('(')[0].trim()}</span>
                  <span className="text-[#144D3E]">{gr.authorTe.split('(')[0].trim()}</span>
                </div>
                <div className="font-semibold text-[#5C3A21] mb-0.5">• {gr.topicTitleTe}</div>
                <div className="text-[#144D3E] font-bold">ఫలితం: {gr.keyVerdictTe}</div>
              </div>
            ))}
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>
      <BhuktiPhalaPage part={1} adBook={adBook} referrer={referrer} birthDate={chart.input.date} id={`grantha-p${pageNumberOf(28)}`}
        header={<PageHeaderStrip pageNum={pageNumberOf(28)} pageTitleTe="వింశోత్తరి భుక్తి ఫలాలు (2/3) — 81 అంతర్దశలకు విడివిడి ఫలితం" />} />
      <BhuktiPhalaPage part={2} adBook={adBook} referrer={referrer} birthDate={chart.input.date} id={`grantha-p${pageNumberOf(29)}`}
        header={<PageHeaderStrip pageNum={pageNumberOf(29)} pageTitleTe="వింశోత్తరి భుక్తి ఫలాలు (3/3) — 81 అంతర్దశలకు విడివిడి ఫలితం" />} />

      {/* ===================================================================== */}
      {/* PAGE: గ్రహ అవస్థలు — బాలాది · దీప్తాది · జాగ్రదాది · యుద్ధం · అస్తంగతం   */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(30)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(30)} pageTitleTe="గ్రహ అవస్థలు — బాలాది · దీప్తాది · జాగ్రదాది · గ్రహ యుద్ధం · అస్తంగతం" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-2 text-[9px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">అవస్థ అంటే ఏమిటి: </strong>
          గ్రహం ఏ రాశిలో ఉంది అనేది ఒక విషయం; ఆ గ్రహం ఇప్పుడు <em>ఎంత బలంగా పనిచేస్తోంది</em> అనేది వేరే విషయం.
          అదే అవస్థ. బృహత్ పారాశర 45వ అధ్యాయంలో మూడు కోణాల నుంచి చెప్పబడింది —
          <strong> బాలాది</strong> (రాశిలోని డిగ్రీ), <strong>దీప్తాది</strong> (స్థాన గౌరవం),
          <strong> జాగ్రదాది</strong> (మేల్కొన్నదా నిద్రలో ఉందా). మూడూ కలిపి ఇక్కడ చూపబడ్డాయి.
          <div className="mt-0.5 text-[#5C3A21]">{avastha.summaryTe}</div>
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[7.8px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[10%]">గ్రహం</th>
              <th className="py-0.5 px-1 text-left w-[9%]">స్థానం</th>
              <th className="py-0.5 px-1 text-left w-[7%]">బాలాది</th>
              <th className="py-0.5 px-1 text-left w-[8%]">దీప్తాది</th>
              <th className="py-0.5 px-1 text-left w-[9%]">జాగ్రదాది</th>
              <th className="py-0.5 px-1 text-left w-[9%]">అస్తంగత / యుద్ధం</th>
              <th className="py-0.5 px-1 text-left w-[48%]">ఈ గ్రహం ఇక్కడ ఎలా పనిచేస్తుంది</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {avastha.rows.map((r, idx) => {
              // ఛాయా గ్రహాలకు (రాహు · కేతు) బాలాది/దీప్తాది/జాగ్రదాది అవస్థలు వర్తించవు —
              // నాలుగు “—” లు ముద్రించడం కంటే ఒకే మాట రాయడం పండితులకు స్పష్టం.
              const noAvastha = r.baladiTe === '—' || r.jagradadiTe === '—';
              return (
              <tr key={r.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top font-bold text-[#7A1818]">{r.nameTe}</td>
                <td className="py-[3px] px-1 align-top">
                  {r.rasiTe} {r.degreeInSign.toFixed(2)}°
                </td>
                {noAvastha ? (
                  <td colSpan={4} className="py-[3px] px-1 align-top text-[#5C3A21] italic">
                    వర్తించదు — ఛాయా గ్రహానికి బాలాది/దీప్తాది/జాగ్రదాది అవస్థలు లేవు; స్థాన బలమే ప్రధానం
                  </td>
                ) : (
                  <>
                    <td className="py-[3px] px-1 align-top">{r.baladiTe}</td>
                    <td className="py-[3px] px-1 align-top">{r.deeptadiTe}</td>
                    <td className="py-[3px] px-1 align-top">{r.jagradadiTe}</td>
                    <td className="py-[3px] px-1 align-top">
                      {r.combustionDeg !== null ? (
                        <span className="text-[#7A1818] font-semibold">అస్తంగత ({r.combustionDeg.toFixed(1)}°)</span>
                      ) : r.warResult ? (
                        <span className="text-[#7A1818] font-semibold">{r.warResult === 'won' ? 'యుద్ధ విజేత' : 'యుద్ధ ఓటమి'}</span>
                      ) : (
                        'బాధ లేదు'
                      )}
                    </td>
                  </>
                )}
                <td className="py-[3px] px-1 align-top">
                  <div className="font-semibold">{r.compactTe}</div>
                  <div className="text-[6.8px] text-[#4A3B2C] leading-snug">
                    {r.combustionDeg !== null
                      ? `సూర్యునికి ${r.combustionDeg.toFixed(1)}° దూరం — అస్తంగత కోణం లోపు; ఫలం మరుగున`
                      : r.warResult
                        ? r.warNoteTe
                        : `${r.baladiTe === 'యువ' ? 'నిండు బలం' : r.baladiTe === '—' ? 'స్థాన బలమే ప్రధానం' : 'ఫల భాగం పరిమితం'} — ${r.jagradadiTe === 'జాగ్రత్' ? 'మేల్కొని పనిచేస్తుంది' : r.jagradadiTe === 'స్వప్న' ? 'సగం ఫలం' : r.jagradadiTe === 'సుషుప్తి' ? 'ఆలస్యంగా ఫలించే తత్వం' : 'అవస్థలు వర్తించవు'}`}
                  </div>
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-2 grid grid-cols-2 gap-2 text-[8.4px] leading-snug">
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">గ్రహ యుద్ధం (గ్రహ యుద్ధ నియమం)</div>
            <ul className="list-disc pl-3 space-y-0.5">
              {avastha.warsTe.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
            <div className="mt-1 text-[7.6px] text-[#5C3A21]">
              ఒకే రాశిలో 1° లోపు నిలిచిన రెండు తారా గ్రహాలు యుద్ధం చేస్తాయి; ఉత్తర శరం (అక్షాంశం) ఎక్కువ ఉన్నది గెలుస్తుంది.
            </div>
          </div>
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">అవస్థల ఫల భాగం</div>
            <div className="grid grid-cols-5 gap-1 text-center text-[7.6px]">
              {['బాల ¼', 'కుమార ½', 'యువ 1', 'వృద్ధ ¼', 'మృత 0'].map((x) => (
                <div key={x} className="border border-[#4A4032]/40 px-0.5 py-0.5">
                  {x}
                </div>
              ))}
            </div>
            <div className="mt-1 text-[7.6px] text-[#5C3A21]">{avastha.methodNoteTe}</div>
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 12: 6 LIFE PILLARS (FULL), DOSHA PARIKSHANA, ALL 9 PLANET REMEDIES & COLOPHON */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(20)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(20)}
          pageTitleTe="జీవిత 6 ప్రధాన రంగాలు, సంపూర్ణ దోష పరీక్ష, వేదోక్త ఉపాయ-పరిహార మంజరి & స్వస్తి వాక్యం"
        />

        {/* 6 Life Pillars Complete Unabridged Table */}
        <div className="mb-3.5">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            28. జీవిత 6 ప్రధాన రంగాల స్పష్టమైన విశ్లేషణ (విద్య, ఉద్యోగం, ధనం, వివాహం, ఆరోగ్యం & భాగ్యోదయం)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032] w-1/5">జీవిత రంగం & భావాలు</th>
                <th className="py-1 px-2 text-center border border-[#4A4032] w-14">బలం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">ముఖ్య జాతక ఫలితాలు & అనుకూల కాలం</th>
              </tr>
            </thead>
            <tbody>
              {jathakam.jeevitaPradhanaRangalu.map((lp, idx) => (
                <tr key={lp.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-1 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    <div>{lp.titleTe}</div>
                    <div className="text-[8.5px] text-[#5C3A21] font-normal">భావాలు: {lp.keyHousesTe}</div>
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 text-center font-mono-tabular font-bold text-[#144D3E]">
                    {lp.scorePercent}%
                  </td>
                  <td className="py-1 px-2 border border-[#4A4032]/50 leading-snug">
                    <ul className="space-y-0.5 list-none">
                      {lp.analysisParagraphsTe.map((para, pIdx) => (
                        <li key={`lp-para-${lp.id}-${pIdx}`}>• {para}</li>
                      ))}
                    </ul>
                    <div className="text-[#7A1818] font-semibold mt-0.5">
                      ★ యోగ కాలం: {lp.favorablePeriodsTe} | పరిహారం: {lp.shastraGuidanceTe}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Dosha Parikshana + Upaya & Pariharas Table */}
        <div className="mb-3.5">
          <h3 className="grantha-h3 text-xs font-bold uppercase mb-1">
            29. దోష పరీక్ష (కుజ, కాలసర్ప, గండమూల, ఏలినాటి శని) & వేదోక్త నవగ్రహ శాంతి పరిహార పట్టిక
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-2 text-left border border-[#4A4032]">గ్రహం / దోషం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">జాతకంలో పీడా కారణం</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">బీజ మంత్రం & జప సంఖ్య</th>
                <th className="py-1 px-2 text-left border border-[#4A4032]">దాన ద్రవ్యములు, రత్నం & ఆరాధ్య క్షేత్రం</th>
              </tr>
            </thead>
            <tbody>
              {upayaReport.maleficInfluences.map((rem, idx) => (
                <tr key={rem.planetId} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    {rem.planetNameTe} — {rem.severityLabelTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50">
                    {rem.afflictionReasonsTe[0] ?? 'దశా/గోచార రక్షణ కొరకు'}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50 font-semibold text-[#144D3E]">
                    {rem.mantraUpaya.beejaMantraTe} · {rem.mantraUpaya.japaCountTe}
                  </td>
                  <td className="py-0.5 px-2 border border-[#4A4032]/50">
                    <strong>దానం:</strong> {rem.danaUpaya.danaItemsTe} · <strong>రత్నం:</strong> {TELUGU_PLANETS[rem.planetId]?.ratnamTe ?? 'రత్నం'} · <strong>క్షేత్రం:</strong> {rem.templeAndSevaUpaya.kshetraNameTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Lucky Gemstones, Numerology & Royal Siddhanti Colophon Seal */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[10px]">
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5">
            <div className="font-bold text-[#7A1818] border-b border-[#4A4032]/40 pb-1 mb-1">
              30. రత్న ధారణ, ఇష్టదేవత & అదృష్ట సూచికలు (Gemstone & Favorable Points)
            </div>
            <div><strong>జీవన రత్నం (Life Stone):</strong> {astroVisionReport.adrushtaSoochika.lifeGemstoneTe}</div>
            <div><strong>భాగ్య రత్నం (Lucky Stone):</strong> {astroVisionReport.adrushtaSoochika.beneficGemstoneTe} · {astroVisionReport.adrushtaSoochika.fortuneGemstoneTe}</div>
            <div><strong>అదృష్ట సంఖ్యలు & వారములు:</strong> {astroVisionReport.adrushtaSoochika.luckyNumbers} · {astroVisionReport.adrushtaSoochika.luckyDaysTe}</div>
            <div><strong>అదృష్ట రంగులు & దిక్కు:</strong> {astroVisionReport.adrushtaSoochika.luckyColorsTe} · {astroVisionReport.adrushtaSoochika.favorableDirectionTe}</div>
            <div><strong>ఆరాధ్య ఇష్టదేవత:</strong> {verificationReport.jaiminiDevataNirnaya.ishtaDevataTe}</div>
          </div>

          <div className="border-2 border-[#7A1818] bg-[#FBF6E9] p-2.5 flex flex-col justify-between text-center">
            <div className="text-[10.5px] font-bold text-[#7A1818]">
              || స్వస్తి ప్రజాభ్యః పరిపాలయంతాం న్యాయేన మార్గేణ మహీం మహీశాః |
              <br />
              గోబ్రాహ్మణేభ్యః శుభమస్తు నిత్యం లోకాః సమస్తాః సుఖినో భవంతు ||
            </div>
            <div className="text-[10px] font-bold text-[#144D3E] mt-1">
              || గ్రహారాజ్య బలేనైవ లోకాః తిష్ఠంతి సర్వదా · సర్వే గ్రహాః శుభకరా భవంతు ||
            </div>
            <div className="text-[9.5px] text-[#4A3B2C] mt-1.5 border-t border-[#4A4032]/40 pt-1">
              శ్రీ సంపూర్ణ దృగ్గణిత తెలుగు జాతక మహాగ్రంథం · పుట {pageNumberOf(21)} సమాప్తం
            </div>
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 13: TAJIKA VARSHAPHALA & 12-MONTH FORECAST CALENDAR              */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(21)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip
          pageNum={pageNumberOf(21)}
          pageTitleTe={`తాజిక నీలకంఠీ వర్షఫలం (${varshaphalaReport.targetYear}–${varshaphalaReport.targetYear + 1}) & 12-నెలల దినచర్య ఫలితాలు`}
        />

        {/* Varsha Pravesha, Muntha & Varsheshwara Summary Box */}
        <div className="mb-3 border-2 border-[#7A1818] bg-[#FBF6E9] p-2.5 text-[10px]">
          <div className="font-bold text-[#7A1818] border-b border-[#4A4032]/40 pb-1 mb-1.5 flex items-center justify-between">
            <span>వర్ష ప్రవేశ ముహూర్తం, ముంథా స్థితి &amp; వర్షేశ్వర (Year Lord) నిర్ణయం</span>
            <span className="text-[#144D3E]">వయస్సు: {varshaphalaReport.runningYearOfLife}వ వర్షం · స్కోరు: {varshaphalaReport.annualOverallScorePct}%</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-1.5">
            <div>
              <strong>వర్ష ప్రవేశ తేదీ & సమయం:</strong> {varshaphalaReport.varshaPraveshaDate} · {varshaphalaReport.varshaPraveshaWeekdayTe} · {varshaphalaReport.varshaPraveshaTime}
            </div>
            <div>
              <strong>వర్ష లగ్నం:</strong> {varshaphalaReport.varshaLagnaRasiTe} — అధిపతి {varshaphalaReport.varshaLagnaLordTe}
            </div>
            <div>
              <strong>ముంథా రాశి & భావం:</strong> {varshaphalaReport.munthaRasiTe} (వర్ష లగ్నం నుండి {varshaphalaReport.munthaHouseFromVarshaLagna}వ భావం)
            </div>
            <div>
              <strong>వర్షేశ్వరుడు (Year Lord):</strong> {varshaphalaReport.varsheshwaraPlanetTe} · {varshaphalaReport.varsheshwaraPanchavargiyaBala} వి.బలం
            </div>
          </div>
          <div className="text-[9.5px] leading-snug text-[#2B1E16] border-t border-[#4A4032]/30 pt-1">
            <strong>ముంథా ఫలితం:</strong> {varshaphalaReport.munthaDetailedVerdictTe} <strong>వార్షిక తీర్పు:</strong> {varshaphalaReport.annualExecutiveSummaryTe}
          </div>
        </div>

        {/* Varsha Kundali & Mudda Dasha + Sahams Side by Side */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-3">
          <div className="md:col-span-5">
            <ClassicalSouthIndianChakraBox
              chart={varshaphalaReport.varshaChart}
              vargaKey="d1Sign"
              titleTe={`వర్ష కుండలి (${varshaphalaReport.targetYear})`}
              subtitleTe={`వర్ష లగ్నం: ${varshaphalaReport.varshaLagnaRasiTe.split(' ')[0]}`}
              compact
            />
          </div>
          <div className="md:col-span-7 space-y-2">
            <div>
              <h4 className="grantha-h4 text-[10px] font-bold mb-1">
                32. 365-రోజుల ముద్ద వింశోత్తరి దశా కాలచక్రం (Mudda Annual Dasha)
              </h4>
              <table className="w-full border-collapse border border-[#4A4032] text-[8.4px]">
                <thead>
                  <tr className="bg-[#7A1818] text-white">
                    <th className="py-0.5 px-1.5 text-left border border-[#4A4032] w-[20%]">ముద్ద దశ</th>
                    <th className="py-0.5 px-1.5 text-center border border-[#4A4032] w-[9%]">రోజులు</th>
                    <th className="py-0.5 px-1.5 text-left border border-[#4A4032] w-[33%]">కాల వ్యవధి</th>
                    <th className="py-0.5 px-1.5 text-left border border-[#4A4032] w-[38%]">ప్రధాన ఫలితం</th>
                  </tr>
                </thead>
                <tbody>
                  {varshaphalaReport.muddaDashas.map((md, idx) => (
                    <tr key={md.lordId} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                      <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                        {md.lordNameTe} ({md.houseInVarsha}వ భా.)
                      </td>
                      <td className="py-0.5 px-1.5 border border-[#4A4032]/50 text-center font-mono-tabular">
                        {md.daysCount}
                      </td>
                      <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular whitespace-nowrap">
                        {md.startDate} → {md.endDate}
                      </td>
                      <td className="py-0.5 px-1.5 border border-[#4A4032]/50 leading-snug">
                        {md.phalamTe}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border border-[#4A4032] bg-[#FBF6E9] p-1.5 text-[9px]">
              <div className="font-bold text-[#7A1818] mb-0.5">
                33. సప్త సహమములు (7 Tajika Sahams) & తాజిక యోగాలు:
              </div>
              <div className="flex flex-wrap gap-x-3 gap-y-0.5">
                {varshaphalaReport.sahams.map((s) => (
                  <span key={s.id}>
                    <strong>{s.nameTe.split(' ')[0]}:</strong> {s.rasiNameTe.split(' ')[0]} ({s.degreeFormatted})
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* 12-Month Calendar Forecast Table */}
        <div>
          <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-1">
            34. 12-నెలల మాసవారీ సవివర జాతక ఫలితాలు (Month-by-Month 12-Month Forecast)
          </h3>
          <table className="w-full border-collapse border border-[#4A4032] text-[9px]">
            <thead>
              <tr className="bg-[#7A1818] text-white">
                <th className="py-1 px-1.5 text-left border border-[#4A4032] w-28">మాసం & తేదీలు</th>
                <th className="py-1 px-1.5 text-center border border-[#4A4032] w-16">రవి సంచారం</th>
                <th className="py-1 px-1.5 text-center border border-[#4A4032] w-10">స్కోరు</th>
                <th className="py-1 px-1.5 text-left border border-[#4A4032]">కెరీర్, ఆర్థికం, కుటుంబం & మాస పరిహారం</th>
                <th className="py-1 px-1.5 text-left border border-[#4A4032] w-24">శుభ తేదీలు</th>
              </tr>
            </thead>
            <tbody>
              {varshaphalaReport.twelveMonthForecasts.map((m, idx) => (
                <tr key={m.monthNumber} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-bold text-[#7A1818]">
                    <div>{m.monthNumber}. {m.calendarMonthLabelTe}</div>
                    <div className="text-[8px] font-mono-tabular text-[#5C3A21] font-normal">{m.dateRangeTe}</div>
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 text-center font-semibold text-[#144D3E]">
                    {m.sunTransitRasiTe.split(' ')[0]}
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 text-center font-mono-tabular font-bold text-[#7A1818]">
                    {m.fortuneScorePct}%
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 leading-tight">
                    <strong>వృత్తి/ధనం:</strong> {m.careerAndWealthTe} <strong>పరిహారం:</strong> {m.monthlyRemedyTe}
                  </td>
                  <td className="py-0.5 px-1.5 border border-[#4A4032]/50 font-mono-tabular text-[8.5px] text-[#144D3E]">
                    {m.auspiciousDatesTe}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 23: GRAHA SAHAYAKA — ఏ గ్రహం ఏ రంగానికి సహాయం                     */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(34)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(34)} pageTitleTe="గ్రహ సహాయకులు — ఏ గ్రహం ఏ జీవన రంగానికి తోడ్పడుతుంది" />

        <table className="w-full border-collapse border border-[#4A4032] text-[8.4px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[12%]">గ్రహం</th>
              <th className="py-0.5 px-1 text-left w-[8%]">భావం · స్థితి</th>
              {AREAS.map((a) => (
                <th key={a.id} className="py-0.5 px-1 text-center w-[7%]">{a.labelTe}</th>
              ))}
              <th className="py-0.5 px-1 text-left w-[16%]">బలమైన రంగం</th>
              <th className="py-0.5 px-1 text-left w-[14%]">బలహీన రంగం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {sahayaka.rows.map((r, idx) => (
              <tr key={r.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top font-bold text-[#7A1818]">{r.nameTe}</td>
                <td className="py-[3px] px-1 align-top">{r.house} · {r.dignityTe.split('(')[0]}</td>
                {AREAS.map((a) => {
                  const v = r.scores[a.id] ?? 0;
                  return (
                    <td key={a.id} className={`py-[3px] px-1 text-center ${v >= 70 ? 'text-[#144D3E] font-bold' : v < 45 ? 'text-[#7A1818]' : ''}`}>{v}</td>
                  );
                })}
                <td className="py-[3px] px-1 align-top">{r.bestAreaTe}</td>
                <td className="py-[3px] px-1 align-top">{r.weakAreaTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-1.5 grid grid-cols-3 gap-1.5 text-[8.6px]">
          {AREAS.map((a) => (
            <div key={a.id} className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">
              <strong className="text-[#7A1818]">{a.labelTe}</strong> — సగటు {(sahayaka.averages[a.id] ?? 0).toFixed(1)}
              <div className="text-[7.6px]">ప్రధాన భావాలు {a.primaryHouses.join('/')} · కారకుడు {a.karakaTe}</div>
            </div>
          ))}
        </div>

        <div className="mt-1.5 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.8px] leading-relaxed">
          <div><strong className="text-[#7A1818]">రంగాల క్రమం: </strong>{sahayaka.areaRankingTe}</div>
          <div><strong className="text-[#7A1818]">గ్రహాల క్రమం: </strong>{sahayaka.planetRankingTe}</div>
          <div><strong className="text-[#7A1818]">సమన్వయం: </strong>{sahayaka.synthesisTe}</div>
          <div className="text-[7.6px] text-[#5C3A21] mt-0.5">{sahayaka.methodNoteTe} {sahayaka.scaleNoteTe}</div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 14: SAPTA — సప్త-సంప్రదాయ సమన్వయం (multi-school convergence)        */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(22)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(22)} pageTitleTe="పండిత విచారణ — సప్త-సంప్రదాయ సమన్వయం (Multi-School Convergence)" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5 mb-2 text-[10.5px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">పద్ధతి: </strong>
          ఒకే భావాన్ని ఏడు స్వతంత్ర సంప్రదాయాలు విడివిడిగా లెక్కించాయి — పారాశరీ (భావేశ స్థానం · క్షేత్రం · నివాసులు),
          అష్టకవర్గ (సర్వాష్టకవర్గ బిందువులు, సగటు 28.08), జైమిని (చర కారకులు AK…DK · రాశి దృష్టి), వింశోత్తరి
          (మహాదశా/భుక్తి అధిపతుల భావ సంబంధం), కేపీ (కస్ప్ సబ్-లార్డ్, 249 ఉప-విభాగం), చరదశ (నడుస్తున్న జైమిని రాశి దశ · రాశి దృష్టి),
          తాజిక (ఈ సంవత్సరపు వర్ష లగ్నం · ముంథ · వర్షేశుడు). ప్రతి స్కోరు −2 … +2.
          ఒక్క పద్ధతి తీర్పు కాదు — సగటు <em>మరియు</em> వ్యాప్తి రెండూ చూడాలి. లగ్నం {samanyaya.lagnaRasiTe} · జన్మ నక్షత్రం {samanyaya.lagnaMasaTe}.
        </div>

        <div className="grid grid-cols-4 gap-1 mb-2 text-[9px]">
          {samanyaya.karakas.map((k) => (
            <div key={k.code} className="border border-[#4A4032]/50 bg-[#FBF6E9] px-1.5 py-1">
              <span className="font-bold text-[#7A1818]">{k.code}</span> · {k.labelTe}
              <div className="text-[#5C3A21]">{k.planetTe} ({k.degreeInSign.toFixed(2)}°)</div>
            </div>
          ))}
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[9.5px]">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-1 px-1.5 text-left font-bold w-[17%]">భావం (జీవనాంగం)</th>
              <th className="py-1 px-1 text-center font-bold">పారా</th>
              <th className="py-1 px-1 text-center font-bold">అష్ట</th>
              <th className="py-1 px-1 text-center font-bold">జైమి</th>
              <th className="py-1 px-1 text-center font-bold">వింశో</th>
              <th className="py-1 px-1 text-center font-bold">కేపీ</th>
              <th className="py-1 px-1 text-center font-bold">చరదశ</th>
              <th className="py-1 px-1 text-center font-bold">తాజిక</th>
              <th className="py-1 px-1 text-center font-bold">సగటు</th>
              <th className="py-1 px-1 text-center font-bold">వ్యా.</th>
              <th className="py-1 px-1 text-left font-bold">ప్రధాన తీర్పు / కాలం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {samanyaya.domains.map((d, idx) => {
              const tone = d.consensusScore >= 0.6 ? '#1F6B5E' : d.consensusScore <= -0.6 ? '#9C3B12' : '#7A5A12';
              const cell = (v: number) => (
                <td
                  className="py-0.5 px-1 text-center font-mono"
                  style={{ color: v >= 1 ? '#1F6B5E' : v <= -1 ? '#9C3B12' : '#5C3A21' }}
                >
                  {v > 0 ? '+' : ''}{v.toFixed(1)}
                </td>
              );
              const vs = d.verdicts;
              return (
                <tr key={d.house} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                  <td className="py-0.5 px-1.5 leading-tight">
                    <span className="font-bold text-[#7A1818]">{d.house}.</span> {d.domainTe}
                  </td>
                  {cell(vs[0].score)}
                  {cell(vs[1].score)}
                  {cell(vs[2].score)}
                  {cell(vs[3].score)}
                  {cell(vs[4].score)}
                  {cell(vs[5]?.score ?? 0)}
                  {cell(vs[6]?.score ?? 0)}
                  <td className="py-0.5 px-1 text-center font-bold font-mono" style={{ color: tone }}>
                    {d.consensusScore > 0 ? '+' : ''}{d.consensusScore.toFixed(2)}
                  </td>
                  <td className="py-0.5 px-1 text-center font-mono text-[#5C3A21]">{d.spread.toFixed(1)}</td>
                  <td className="py-0.5 px-1.5 leading-tight text-[8.5px]">
                    {d.phalaTe}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2 text-[9px] leading-relaxed">
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">సమగ్ర స్థితి</div>
            {samanyaya.samasyayaTe}
          </div>
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">పద్ధతుల భారం</div>
            {samanyaya.prabhutvaTe}
            <div className="mt-1 text-[8.5px] text-[#5C3A21]">
              గమనిక: 6/8/12 భావాల్లో ఎక్కువ స్కోరు అంటే ఆ భావ విషయాలు (రోగం/ఋణం/ఆటంకాలు) సక్రియం — “శుభం” అని అర్థం కాదు.
            </div>
          </div>
        </div>

        <div className="mt-2 border-t border-[#4A4032] pt-1.5 text-[8.5px] text-[#5C3A21] leading-relaxed">
          ప్రమాణం: ప్రతి తీర్పు వెనుక లెక్క ఉంది (గణన వివరాలు ఇంటరాక్టివ్ గ్రంథంలో); ప్రతి తీర్పుకు గ్రంథ నియమం ఉంది.
          ఇవన్నీ యాంత్రికంగా సరిచూడబడతాయి — స్కోరు పరిధి, ప్రతి తీర్పుకు ఆధారం, సగటు/వ్యాప్తి గణితం,
          కారకుల అనన్యత, చరదశ/తాజిక ఆధారాలు, దశా కిటికీ తేదీలు. జాతకం చెప్పలేని అంశాలు (పేరు, హోదా, ఆయుర్దాయ సంఖ్య, వ్యాధి నిర్ధారణ) ఇక్కడ కల్పించబడవు.
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: శుభ ముహూర్తాలు & శుభ దిక్కులు — ఈ జాతకుడికి కచ్చితమైన తేదీలు       */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(32)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(32)} pageTitleTe={`శుభ ముహూర్తాలు & శుభ దిక్కులు — ${shubhaKala.asOfISO} నుంచి`} />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-2 text-[9px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఈ పుట ఏమి ఇస్తుంది: </strong>
          పెళ్లి, గృహప్రవేశం, వ్యాపారం మొదలుపెట్టడానికి ఇక పంచాంగం వెతకాల్సిన అవసరం లేదు —
          ఈ జాతకుడి జన్మ నక్షత్రానికి తారాబలం, చంద్రబలం, తిథి-నక్షత్ర-యోగ శుద్ధి కలిసిన తేదీలు ఇక్కడ ఉన్నాయి.
          <div className="mt-0.5 text-[#5C3A21]">{shubhaKala.summaryTe}</div>
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[7.8px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[13%]">కార్యం</th>
              <th className="py-0.5 px-1 text-left w-[11%]">తేదీ · వారం</th>
              <th className="py-0.5 px-1 text-left w-[12%]">తిథి</th>
              <th className="py-0.5 px-1 text-left w-[16%]">నక్షత్రం · తార</th>
              <th className="py-0.5 px-1 text-left w-[17%]">అభిజిత్ / శుభ సమయం</th>
              <th className="py-0.5 px-1 text-right w-[6%]">అంశాలు</th>
              <th className="py-0.5 px-1 text-left w-[10%]">రాహుకాలం</th>
              <th className="py-0.5 px-1 text-left w-[15%]">ఏమి చూసి నిర్ణయించాం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {shubhaKala.windows.map((w, wi) =>
              w.dates.length === 0 ? (
                <tr key={w.id} className="bg-[#FFFEFA]">
                  <td className="py-[3px] px-1 align-top font-bold text-[#7A1818]">{w.labelTe}</td>
                  <td colSpan={7} className="py-[3px] px-1 align-top text-[#8A6A20]">
                    {w.noteTe}
                  </td>
                </tr>
              ) : (
                w.dates.map((d, di) => (
                  <tr key={`${w.id}-${d.dateISO}`} className={wi % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                    <td className="py-[3px] px-1 align-top font-bold text-[#7A1818]">
                      {di === 0 ? w.labelTe : ''}
                      {di === 0 && <div className="font-normal text-[6.6px] text-[#5C3A21]">{w.whyTe}</div>}
                    </td>
                    <td className="py-[3px] px-1 align-top">
                      <span className="font-semibold">{d.dateISO}</span>
                      <div className="text-[6.8px]">{d.dayTe}</div>
                    </td>
                    <td className="py-[3px] px-1 align-top">{d.tithiTe}</td>
                    <td className="py-[3px] px-1 align-top">
                      {d.nakshatraTe}
                      <div className="text-[6.8px] text-[#144D3E]">{d.tarabalaTe}</div>
                    </td>
                    <td className="py-[3px] px-1 align-top">{d.timeSlotTe}</td>
                    <td className="py-[3px] px-1 align-top text-right font-mono-tabular">
                      {d.favourableCount}/8
                    </td>
                    <td className="py-[3px] px-1 align-top">{d.rahuKalam}</td>
                    <td className="py-[3px] px-1 align-top text-[6.8px]">{d.gradeTe}</td>
                  </tr>
                ))
              )
            )}
          </tbody>
        </table>

        <div className="mt-2 text-[8.6px] font-bold text-[#7A1818] mb-0.5">
          శుభ దిక్కులు — ఈ జాతకానికి ఏ పనికి ఏ ముఖం
        </div>
        <table className="w-full border-collapse border border-[#4A4032] text-[8px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[20%]">ఏ పనికి</th>
              <th className="py-0.5 px-1 text-left w-[20%]">ఆధారం</th>
              <th className="py-0.5 px-1 text-left w-[9%]">శుభ దిక్కు</th>
              <th className="py-0.5 px-1 text-left w-[51%]">ఎలా ఉపయోగించాలి</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {shubhaKala.directions.map((d, i) => (
              <tr key={i} className={i % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top font-semibold text-[#7A1818]">{d.purposeTe}</td>
                <td className="py-[3px] px-1 align-top">{d.lordTe}</td>
                <td className="py-[3px] px-1 align-top font-bold text-[#144D3E]">{d.directionTe}</td>
                <td className="py-[3px] px-1 align-top">{d.whyTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 grid grid-cols-2 gap-2 text-[7.6px] leading-snug">
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">తేదీలు ఎలా తీసుకోబడ్డాయి</div>
            {shubhaKala.methodNoteTe}
          </div>
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">జాగ్రత్తగా చదవండి</div>
            ఇవి <strong>సిద్ధమైన తేదీలు</strong> — తుది ముహూర్తం కాదు. కుటుంబ సంప్రదాయం, పెళ్లి కూటమి,
            స్థలం, పురోహితుడి అనుమతి చూసి తుది నిర్ణయం తీసుకోవాలి. ఒక తేదీ ఇక్కడ లేకపోతే అది
            “అశుభం” అని కాదు — ఆ రోజు తారాబలం లేదా చంద్రబలం ఈ జాతకుడికి సరిపోలేదని మాత్రమే.
            ఏ తేదీనైనా నిశ్చయించుకున్నాక, ఆ రోజు రాహుకాలం మరియు భద్ర వదిలి ముహూర్తం పెట్టుకోవడం ఆచారం.
          </div>
        </div>
        {/* లక్ష్యాల వారీ శుభ కాలాలు — LifeSign "Favourable Periods" కి సమానం */}
        <div className="mt-2.5">
          <h3 className="text-xs font-bold text-[#7A1818] uppercase mb-1">
            లక్ష్యాల వారీ శుభ కాలాలు — ఉద్యోగం · వివాహం · వ్యాపారం · గృహం (రాబోయే 60 రోజులు)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {goalMuhurtas.map((g) => (
              <div key={g.id} className="border border-[#4A4032] bg-[#FBF6E9] p-1.5 text-[8.8px] leading-snug">
                <div className="font-bold text-[#7A1818]">{g.titleTe}</div>
                <div className="text-[8px] text-[#5C3A21] mb-1">
                  ప్రధాన గ్రహాలు: {g.config.primaryGrahamsTe}
                </div>
                {g.top.length === 0 ? (
                  <div className="text-[#8B1A1A]">ఈ 60 రోజుల్లో 60% కన్నా మంచి ముహూర్తం లేదు — తర్వాత కాలంలో చూడాలి.</div>
                ) : (
                  <table className="w-full border-collapse text-[8.2px]">
                    <thead>
                      <tr className="bg-[#7A1818] text-white">
                        <th className="py-0.5 px-1 text-left border border-[#4A4032]">తేదీ</th>
                        <th className="py-0.5 px-1 text-left border border-[#4A4032]">వారం · తిథి · నక్షత్రం</th>
                        <th className="py-0.5 px-1 text-right border border-[#4A4032]">స్కోరు · తరగతి</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.top.map((m, i) => (
                        <tr key={m.date} className={i % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                          <td className="py-0.5 px-1 border border-[#4A4032]/40 font-mono-tabular font-bold">{m.date}</td>
                          <td className="py-0.5 px-1 border border-[#4A4032]/40">
                            {m.dayNameTe} · {m.tithiNameTe} · {m.nakshatraNameTe}
                          </td>
                          <td className="py-0.5 px-1 border border-[#4A4032]/40 text-right font-mono-tabular text-[#144D3E]">
                            {m.shubhaScore}% · {m.gradeTe.split(' ')[0]}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            ))}
          </div>
          <div className="text-[8.2px] text-[#5C3A21] mt-1 text-justify">
            <strong className="text-[#7A1818]">పద్ధతి: </strong>
            ముహూర్త చింతామణి & కాలామృతం నియమాల ప్రకారం తిథి · వారం · నక్షత్రం · తారాబలం · చంద్రబలం ·
            లగ్నం — అన్నీ కలిపి 100 పాయింట్ల స్కోరు; 60% పైన ఉన్న తేదీలలో అత్యుత్తమ 3 చూపించాం.
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE: GOCHARA — నడుస్తున్న గోచారం · సాడే సాతి · వేధ                    */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(33)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(33)} pageTitleTe={`గోచార ఫలం — ${gochara.asOfISO} నాటి గ్రహ సంచారం (జన్మ రాశి ${gochara.janmaRasiTe} నుంచి) · సాడే సాతి · వేధ`} />

        <div className="mb-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[9.5px] leading-snug text-justify">
          <strong className="text-[#7A1818]">గోచార నియమం: </strong>
          గోచారం జన్మ రాశి (చంద్ర రాశి) నుంచి లెక్కిస్తారు — లగ్నం నుంచి కాదు.
          జన్మ రాశి <strong>{gochara.janmaRasiTe}</strong>, జన్మ నక్షత్రం <strong>{gochara.janmaNakshatraTe}</strong>.
          <div className="mt-0.5">{gochara.summaryTe}</div>
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[8.4px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[10%]">గ్రహం</th>
              <th className="py-0.5 px-1 text-left w-[13%]">గోచార స్థానం</th>
              <th className="py-0.5 px-1 text-left w-[6%]">భావం</th>
              <th className="py-0.5 px-1 text-left w-[8%]">ఫలం</th>
              <th className="py-0.5 px-1 text-left w-[15%]">వేధ (నిరోధం)</th>
              <th className="py-0.5 px-1 text-left w-[24%]">వివరణ</th>
              <th className="py-0.5 px-1 text-left w-[11%]">తదుపరి రాశి</th>
              <th className="py-0.5 px-1 text-right w-[6%]">రోజులు</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {gochara.grahas.map((g, idx) => (
              <tr key={g.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top font-bold text-[#7A1818]">
                  {g.nameTe}{g.isRetrograde ? ' (వ)' : ''}
                </td>
                <td className="py-[3px] px-1 align-top">
                  {g.signTe} {g.degreeInSign.toFixed(2)}°<div className="text-[7.2px]">{g.nakshatraTe}-{g.pada}</div>
                </td>
                <td className="py-[3px] px-1 align-top text-center font-semibold">{g.houseFromMoon}</td>
                <td className="py-[3px] px-1 align-top">
                  <span className={g.verdict === 'good' ? 'text-[#144D3E] font-bold' : g.verdict === 'bad' ? 'text-[#7A1818] font-bold' : 'text-[#8A6A20] font-bold'}>
                    {g.verdictTe}
                  </span>
                </td>
                <td className="py-[3px] px-1 align-top">
                  {g.vedhaBy && g.vedhaHouse ? `${g.vedhaBy} — ${g.vedhaHouse}వ భావం నుంచి` : 'వేధ లేదు'}
                </td>
                <td className="py-[3px] px-1 align-top">{g.effectTe}</td>
                <td className="py-[3px] px-1 align-top">{g.nextIngressSignTe}<div className="text-[7.2px]">{g.nextIngressISO}</div></td>
                <td className="py-[3px] px-1 align-top text-right font-mono-tabular">{g.daysToIngress}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 grid grid-cols-2 gap-2 text-[8.6px] leading-snug">
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">సాడే సాతి (గోచార శని)</div>
            <div className={gochara.sadeSati.active ? 'font-bold text-[#7A1818]' : 'font-bold text-[#144D3E]'}>
              {gochara.sadeSati.active ? `నడుస్తోంది — ${gochara.sadeSati.phaseTe}` : 'ఇప్పుడు లేదు'}
            </div>
            {gochara.sadeSati.active && (
              <div className="mt-0.5">
                కాలం: <strong>{gochara.sadeSati.startISO?.slice(0, 10)} → {gochara.sadeSati.endISO?.slice(0, 10)}</strong>
              </div>
            )}
            <div className="mt-0.5 text-[#5C3A21]">{gochara.sadeSati.noteTe}</div>
            <div className="mt-1 grid grid-cols-2 gap-1">
              <div className={`border px-1 py-0.5 ${gochara.ashtamaShani ? 'border-[#7A1818] font-bold text-[#7A1818]' : 'border-[#4A4032]/40'}`}>
                అష్టమ శని: {gochara.ashtamaShani ? 'ఉంది' : 'లేదు'}
              </div>
              <div className={`border px-1 py-0.5 ${gochara.kantakaShani ? 'border-[#7A1818] font-bold text-[#7A1818]' : 'border-[#4A4032]/40'}`}>
                కంటక శని: {gochara.kantakaShani ? 'ఉంది' : 'లేదు'}
              </div>
            </div>
          </div>

          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-0.5">రాబోయే రాశి మార్పులు (సంచార క్రమం)</div>
            <ol className="list-decimal ml-4 space-y-0.5">
              {gochara.upcomingIngresses.slice(0, 7).map((u, i) => (
                <li key={`${u.grahaId}-${i}`}>
                  <strong>{u.grahaTe}</strong> → {u.signTe} · {u.dateISO} ({u.daysAway} రోజులు)
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.6px] leading-relaxed">
          <strong className="text-[#7A1818]">చదవడం ఎలా: </strong>
          ఇది ఈ రోజు నాటి గోచారం — జన్మ కుండలి శాశ్వతం, గోచారం ప్రతి రోజూ మారుతుంది.
          పై పట్టికలో “భావం” అనేది జన్మ రాశి నుంచి లెక్కించిన స్థానం; వేధ ఉన్న శుభ గోచారం ఫలించదు (ఫలదీపిక 26),
          సూర్యుడు–శని మినహాయింపు. సాడే సాతి 7½ సంవత్సరాల శని సంచారం — ఇది శిక్షణా కాలం, శాపం కాదు:
          ఇక్కడ శ్రమ పడ్డది తర్వాత స్థిరంగా నిలుస్తుంది.
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      {/* ===================================================================== */}
      {/* PAGE 18: SOOKSHMA NADI — KP SUB LORDS, PARIVARTANA, BADHAKA             */}
      {/* ===================================================================== */}
      <section id={`grantha-p${pageNumberOf(25)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(25)} pageTitleTe="సూక్ష్మ నాడీ విచారం — కేపీ సబ్-లార్డ్ · పరివర్తన · బాధక-మారక" />

        <h3 className="grantha-h4 text-[10px] font-bold mb-1">కేపీ (కృష్ణమూర్తి) స్టార్-లార్డ్ · సబ్-లార్డ్ పట్టిక — 249 ఉప-విభాగ క్రమం</h3>
        <table className="w-full border-collapse border border-[#4A4032] text-[8.4px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left w-[16%]">అంశం</th>
              <th className="py-0.5 px-1 text-left w-[12%]">రాశి · అంశ</th>
              <th className="py-0.5 px-1 text-left w-[16%]">నక్షత్రం · తారాధిపతి</th>
              <th className="py-0.5 px-1 text-left w-[10%]">సబ్-లార్డ్</th>
              <th className="py-0.5 px-1 text-left w-[10%]">సూచిత భావాలు</th>
              <th className="py-0.5 px-1 text-left w-[36%]">కేపీ తీర్పు</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {sookshma.kpSubLordTable.map((k, idx) => (
              <tr key={`${k.entityTitleTe}-${idx}`} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top font-bold text-[#7A1818]">{k.entityTitleTe}</td>
                <td className="py-[3px] px-1 align-top">{k.rasiNameTe} · {k.degreeFormatted}</td>
                <td className="py-[3px] px-1 align-top">{k.nakshatraNameTe} · {k.starLordTe}</td>
                <td className="py-[3px] px-1 align-top font-semibold text-[#144D3E]">{k.subLordTe}</td>
                <td className="py-[3px] px-1 align-top">{k.signifiedHouses.join(', ')}</td>
                <td className="py-[3px] px-1 align-top">{k.kpVerdictTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 grid grid-cols-1 gap-1.5">
          <div>
            <h3 className="grantha-h4 text-[10px] font-bold mb-1">కేపీ జీవన ఘటనల తీర్పు — కస్ప్ సబ్-లార్డ్ ఆధారంగా</h3>
            <table className="w-full border-collapse border border-[#4A4032] text-[8.4px] leading-tight">
              <thead>
                <tr className="bg-[#7A1818] text-white">
                  <th className="py-0.5 px-1 text-left w-[14%]">రంగం</th>
                  <th className="py-0.5 px-1 text-left w-[8%]">కస్ప్</th>
                  <th className="py-0.5 px-1 text-left w-[12%]">కస్ప్ సబ్-లార్డ్</th>
                  <th className="py-0.5 px-1 text-left w-[14%]">అనుకూల భావాలు</th>
                  <th className="py-0.5 px-1 text-left w-[52%]">తీర్పు</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#8B6914]/40">
                {sookshma.kpLifeEventVerdicts.map((k, idx) => (
                  <tr key={`${k.domainTe}-${idx}`} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                    <td className="py-[3px] px-1 align-top font-semibold text-[#7A1818]">{k.domainTe}</td>
                    <td className="py-[3px] px-1 align-top">{k.primaryCusp}</td>
                    <td className="py-[3px] px-1 align-top">{k.cuspSubLordTe}</td>
                    <td className="py-[3px] px-1 align-top">{k.favorableHouses}</td>
                    <td className="py-[3px] px-1 align-top">{k.verdictTe}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {sookshma.parivartanaYogas.length > 0 && (
            <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.8px]">
              <div className="font-bold text-[#7A1818] mb-0.5">పరివర్తన యోగాలు (ఇరువురి గ్రహాలు ఇచ్చిపుచ్చుకున్న స్థానాలు) — {sookshma.parivartanaYogas.length}</div>
              {sookshma.parivartanaYogas.map((p, idx) => (
                <div key={idx} className="mb-0.5">
                  <strong>{p.typeTe}</strong> · {p.planet1Te} ({p.house1}) ↔ {p.planet2Te} ({p.house2}) — {p.effectTe}{' '}
                  <span className="text-[#5C3A21]">{p.descriptionTe}</span>
                </div>
              ))}
            </div>
          )}

          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.8px] leading-relaxed">
            <div className="font-bold text-[#7A1818] mb-0.5">బాధక · మారక విచారం</div>
            <div>లగ్న స్వభావం: {sookshma.badhakaMarakaDiagnostic.lagnaModalityTe} · బాధక భావం {sookshma.badhakaMarakaDiagnostic.badhakaHouse} ({sookshma.badhakaMarakaDiagnostic.badhakaRasiTe}) · బాధకేశుడు {sookshma.badhakaMarakaDiagnostic.badhakeshPlanetTe} — {sookshma.badhakaMarakaDiagnostic.badhakeshPlacedHouse}వ భావంలో.</div>
            <div>{sookshma.badhakaMarakaDiagnostic.badhakaImpactTe}</div>
            <div className="text-[#144D3E]">పరిహారం: {sookshma.badhakaMarakaDiagnostic.badhakaRemedyTe}</div>
            <div>మారక భావాలు {sookshma.badhakaMarakaDiagnostic.marakaHouses.join(', ')} · అధిపతులు {sookshma.badhakaMarakaDiagnostic.marakaLordsTe.join(', ')}</div>
            <div className="text-[#7A1818]">{sookshma.badhakaMarakaDiagnostic.marakaCautionTe}</div>
          </div>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>

      <section id={`grantha-p${pageNumberOf(36)}`} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
        <PageHeaderStrip pageNum={pageNumberOf(36)} pageTitleTe="గణన పద్ధతి — ప్రతి అంకె ఎలా లెక్కించబడింది" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-2 text-[9px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">పద్ధతి: </strong>
          ప్రతి అంకె ఏ సూత్రంతో, ఏ గ్రంథ ప్రమాణంతో వచ్చిందో ఇక్కడ చూపబడింది — సూత్రంలో ప్రవేశించిన సంఖ్యలతో సహా,
          కాబట్టి ఎవరైనా స్వతంత్రంగా తిరిగి లెక్కించి సరిచూసుకోవచ్చు. {granthaPrayogaSummaryTe(granthaPrayoga)}.
        </div>

        <table className="w-full border-collapse border border-[#4A4032] text-[7.4px] leading-tight">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="py-0.5 px-1 text-left font-bold w-[16%]">అంశం</th>
              <th className="py-0.5 px-1 text-left font-bold w-[21%]">ఈ జాతకంలో విలువ</th>
              <th className="py-0.5 px-1 text-left font-bold w-[47%]">సూత్రం (ప్రవేశించిన సంఖ్యలతో)</th>
              <th className="py-0.5 px-1 text-left font-bold w-[16%]">గ్రంథ ప్రమాణం</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#8B6914]/40">
            {provenance.rows.map((row, idx) => (
              <tr key={row.id} className={idx % 2 === 0 ? 'bg-[#FFFEFA]' : 'bg-[#F9F4E8]'}>
                <td className="py-[3px] px-1 align-top font-semibold text-[#7A1818]">{row.subjectTe}</td>
                <td className="py-[3px] px-1 align-top text-[#181412]">{row.valueTe}</td>
                <td className="py-[3px] px-1 align-top text-[#4A3B2C]">{row.derivationTe}</td>
                <td className="py-[3px] px-1 align-top text-[#144D3E]">{row.sourceTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-2 border border-[#4A4032] bg-[#FBF6E9] p-2 text-[8.2px] leading-relaxed">
          <div className="font-bold text-[#7A1818] mb-0.5">ఈ జాతకం చెప్పలేని అంశాలు (ఊహించబడవు)</div>
          <ul className="list-disc pl-3 space-y-[2px] text-[#4A3B2C]">
            {provenance.unverifiableTe.map((u, i) => (
              <li key={i}>{u}</li>
            ))}
          </ul>
        </div>
        <ReferrerBrandFooter referrer={referrer} />
      </section>
      {/* ── పుట 59: పండితుడి వ్యాఖ్యలు & సిఫారసులు (LifeSign Add/View Remarks) ── */}
      <section
        id={`grantha-p${pageNumberOf(59)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip pageNum={pageNumberOf(59)} pageTitleTe="పండితుడి వ్యాఖ్యలు · సిఫారసులు · తదుపరి చర్యలు" />

        {/* గణన ఆధారిత సూచనలు — ఈ జాతకానికి మాత్రమే (అందరికీ ఒకటే మాట రాకుండా) */}
        <div className="border-2 border-[#4A4032] bg-[#FFFDF6] p-2.5 mb-3">
          <div className="grantha-h4 text-[10px] font-bold mb-1">
            గణన ఆధారిత సూచనలు — ఈ జాతకానికి
          </div>
          <ul className="text-[9.4px] leading-relaxed text-justify text-[#241C14] pl-4 list-disc space-y-0.5">
            <li>
              మొదట శ్రద్ధ పెట్టవలసిన భావం: <strong>{vistaraDeep.weakBhavaTe}</strong> — పరిహారం మొదట ఇక్కడికే.
            </li>
            <li>
              బలహీన గ్రహం: <strong>{vistaraDeep.weakestGrahaTe}</strong> — దీని దశ/అంతర్దశలో నెమ్మది.
            </li>
            <li>
              ఈ జాతకుని బలమైన భావం: <strong>{vistaraDeep.strongBhavaTe}</strong> — ఇక్కడ ఆశించిన ఫలం సిద్ధిస్తుంది.
            </li>
            {vistaraDeep.doshas
              .filter((d) => d.present)
              .slice(0, 2)
              .map((d) => (
                <li key={d.id}>
                  {d.nameTe}: {d.remedyTe}
                </li>
              ))}
          </ul>
        </div>

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2.5 mb-3 text-[10px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఈ పుట ఎవరికి: </strong>
          గ్రంథాన్ని అందించే పండితుడు ఈ పుటలో తన స్వంత మాటల్లో — ఈ జాతకుని విషయంలో
          ఏ అంశాన్ని ఎప్పుడు గమనించాలి, ఏ పరిహారం చేయించాలి, ఏ తేదీలు ముఖ్యం — అని రాసుకోవచ్చు.
          ఇది గణన కాదు; పండితుడి అనుభవం. (యాప్‌లో టైప్ చేసిన వ్యాఖ్యలు ఇక్కడ ముద్రణ అవుతాయి.)
        </div>

        {panditRemarks.trim() ? (
          <div className="border-2 border-[#7A1818] bg-[#FFFDF6] p-3 mb-3">
            <div className="grantha-h4 text-[10px] font-bold mb-1.5">పండితుడి వ్యాఖ్యలు</div>
            {panditRemarks
              .split(/\n+/)
              .filter((line) => line.trim())
              .map((line, i) => (
                <p key={i} className="text-[10px] leading-[1.5] text-justify mb-1.5 text-[#241C14]">
                  {line.trim()}
                </p>
              ))}
          </div>
        ) : (
          <div className="border border-[#4A4032]/60 bg-[#FFFDF6] p-3 mb-3">
            <div className="text-[9px] text-[#5C3A21] mb-2">రాయడానికి చోటు (చేత్తో రాసుకోవచ్చు):</div>
            {Array.from({ length: 18 }, (_, i) => (
              <div key={i} className="border-b border-[#4A4032]/35 h-[7.2mm]" />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[9px]">
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-1">గమనించవలసిన 3 అంశాలు</div>
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="border-b border-[#4A4032]/35 h-[6mm]" />
            ))}
          </div>
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-1">చేయించవలసిన పరిహారాలు</div>
            {Array.from({ length: 3 }, (_, i) => (
              <div key={i} className="border-b border-[#4A4032]/35 h-[6mm]" />
            ))}
          </div>
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-1">తదుపరి సంప్రదింపు తేదీ</div>
            <div className="border-b border-[#4A4032]/35 h-[6mm]" />
            <div className="mt-2 text-[8.4px] text-[#5C3A21]">
              సంతకం: ______________________
            </div>
          </div>
        </div>

        {/* పండితుడి ముద్ర & సంతకం — ఫోటో · పేరు · ఫోన్ · తేదీ (ఒకే బ్లాక్) */}
        <div className="mt-2 border-2 border-[#7A1818] bg-[#FFFDF6] p-2 flex items-end justify-between gap-2" data-pandit-signature="1">
          <div className="flex items-center gap-2 min-w-0">
            {referrer?.photoDataUrl ? (
              <img
                src={referrer.photoDataUrl}
                alt={referrer?.name ?? 'పండితుడు'}
                className="w-[34px] h-[34px] rounded-full object-cover border border-[#4A4032] shrink-0"
              />
            ) : (
              <div className="w-[34px] h-[34px] rounded-full border border-dashed border-[#4A4032]/70 shrink-0" />
            )}
            <div className="min-w-0 text-[8.6px] leading-tight text-[#4A3B2C]">
              <div className="font-bold text-[#7A1818] truncate">
                {referrer ? `${referrer.titleTe ? `${referrer.titleTe} ` : ''}${referrer.name}` : 'పండితుడి పేరు'}
              </div>
              <div className="truncate">
                {referrer ? `ఫోన్: ${referrer.phone}${referrer.placeTe ? ` · ${referrer.placeTe}` : ''}` : 'ఫోన్: ______________'}
              </div>
            </div>
          </div>
          <div className="text-[8.4px] text-[#5C3A21] text-right shrink-0">
            <div className="mb-3">సంతకం / ముద్ర</div>
            <div>తేదీ: ______-______-__________</div>
          </div>
        </div>

        <ReferrerBrandFooter referrer={referrer} />
      </section>
      {/* ── పుట 60: పంచపక్షి (జన్మ పక్షి నిర్ణయం) ── */}
      <section
        id={`grantha-p${pageNumberOf(60)}`}
        className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl"
      >
        <PageHeaderStrip pageNum={pageNumberOf(60)} pageTitleTe="పంచపక్షి — జన్మ పక్షి నిర్ణయం (నక్షత్రం · పక్షం)" />

        <div className="border border-[#4A4032] bg-[#FBF6E9] p-2 mb-2 text-[9px] leading-relaxed text-justify">
          <strong className="text-[#7A1818]">ఈ పుట ఏమి ఇస్తుంది: </strong>
          పంచపక్షి శాస్త్రం ప్రకారం ప్రతి మనిషికి జన్మ నక్షత్రం + జన్మ పక్షం ఆధారంగా ఒక పక్షి
          (గద్ధ · గూబ · కాకి · కోడి · నెమలి) నిర్ణయమవుతుంది. ఈ పుటలో ఈ జాతకుని పక్షి, మరియు
          ఐదు పక్షుల నక్షత్ర పట్టిక (శుక్ల · కృష్ణ పక్షాలు) ఇస్తున్నాం.
        </div>

        <div className="border-2 border-[#7A1818] bg-[#FFFDF6] p-2.5 mb-2.5">
          <div className="text-[11px] font-bold text-[#7A1818] mb-1">
            జన్మ పక్షి: {panchaPakshi.bird.nameTe} ({panchaPakshi.bird.nameEn}) · {panchaPakshi.pakshaTe}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-[9px]">
            <div>నక్షత్రం: <strong>{panchaPakshi.nakshatraNumber}. {panchaPakshi.nakshatraNameTe}</strong></div>
            <div>పక్షం: <strong>{panchaPakshi.pakshaTe} ({panchaPakshi.pakshaEn})</strong></div>
            <div>తిథి సంఖ్య: <strong>{panchaPakshi.tithiNumber}</strong> ({panchaPakshi.pakshaTe})</div>
            <div>భూతం: <strong>{panchaPakshi.bird.elementTe}</strong></div>
          </div>
          <p className="text-[9.4px] leading-relaxed mt-1.5 text-justify">
            <strong className="text-[#7A1818]">స్వభావం: </strong>{panchaPakshi.bird.natureTe}. తమిళ సంప్రదాయంలో
            పేరు: {panchaPakshi.bird.tamilTe}.
            అదే నక్షత్రం శుక్లపక్షంలో <strong>{panchaPakshi.shuklaBirdTe}</strong>,
            కృష్ణపక్షంలో <strong>{panchaPakshi.krishnaBirdTe}</strong> అవుతుంది — ఈ జాతకం
            <strong> {panchaPakshi.pakshaTe}</strong> కాబట్టి <strong>{panchaPakshi.bird.nameTe}</strong>.
          </p>
        </div>

        <div className="text-[9px] font-bold text-[#7A1818] mb-1">ఐదు పక్షుల నక్షత్ర విభజన (పంచపక్షి శాస్త్రం)</div>
        <table className="w-full border-collapse border border-[#4A4032] text-[8.6px] mb-2.5">
          <thead>
            <tr className="bg-[#7A1818] text-white">
              <th className="border border-[#4A4032] py-0.5 px-1 text-left">పక్షి</th>
              <th className="border border-[#4A4032] py-0.5 px-1 text-left">భూతం</th>
              <th className="border border-[#4A4032] py-0.5 px-1 text-left">శుక్లపక్షం — నక్షత్రాలు</th>
              <th className="border border-[#4A4032] py-0.5 px-1 text-left">కృష్ణపక్షం — నక్షత్రాలు</th>
            </tr>
          </thead>
          <tbody>
            {panchaPakshi.table.map((row, i) => (
              <tr
                key={row.bird.id}
                className={
                  row.bird.id === panchaPakshi.bird.id
                    ? 'bg-[#FBF0D9] font-bold'
                    : i % 2 === 0
                      ? 'bg-[#FFFEFA]'
                      : 'bg-[#F9F4E8]'
                }
              >
                <td className="border border-[#4A4032]/50 py-0.5 px-1">{row.bird.nameTe}</td>
                <td className="border border-[#4A4032]/50 py-0.5 px-1">{row.bird.elementTe}</td>
                <td className="border border-[#4A4032]/50 py-0.5 px-1">{row.shuklaRangeTe}</td>
                <td className="border border-[#4A4032]/50 py-0.5 px-1">{row.krishnaRangeTe}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[8.8px] leading-relaxed">
          <div className="border border-[#4A4032] bg-[#FBF6E9] p-2">
            <div className="font-bold text-[#7A1818] mb-1">పద్ధతి (ప్రమాణం)</div>
            <p className="text-justify">{panchaPakshi.methodTe}</p>
            <p className="text-justify mt-1">
              పక్ష నిర్ణయం: జన్మ సమయంలో చంద్రుడు సూర్యుని నుంచి 0°–180° దూరంలో ఉంటే శుక్లపక్షం,
              180°–360° ఉంటే కృష్ణపక్షం. ఇది ఈ జాతక చక్రంలోని స్పష్ట గ్రహ స్థానాల నుంచే లెక్కించబడింది.
            </p>
          </div>
          <div className="border border-[#4A4032] bg-[#FFFDF6] p-2">
            <div className="font-bold text-[#7A1818] mb-1">జాగ్రత్త (నిజాయితీ)</div>
            <p className="text-justify">{panchaPakshi.cautionTe}</p>
            <p className="text-justify mt-1">
              <strong>ఇంకా చేర్చనిది: </strong>పక్షి యామ క్రియలు (తినడం · నడవడం · పరుగు · నిద్ర · మరణం),
              రోజు/రాత్రి 5 యామాల సమయ విభజన — ఇవి ప్రత్యేక యామ పట్టికతో తర్వాతి కూర్పులో.
            </p>
          </div>
        </div>

        {/* ── గ్రంథాంత నిజాయితీ ప్రకటన (ప్రతి ముద్రణలోనూ ఉండాలి; పుట సంఖ్య పెరగకూడదు) ── */}
        <div className="mt-2 border-t-2 border-double border-[#7A1818] pt-1 text-center text-[8.2px] leading-snug text-[#5C3A21]">
          <strong className="text-[#7A1818]">నిజాయితీ ప్రకటన: </strong>
          ఇది సాంప్రదాయ జ్యోతిష్య పరిశీలన — శాస్త్రీయంగా నిరూపిత భవిష్యవాణి కాదు, ఫలితాలకు హామీ లేదు.
          వైద్య, న్యాయ, ఆర్థిక నిర్ణయాలకు నిపుణుల సలహా తప్పనిసరి; జాతకం మార్గదర్శనం మాత్రమే.
        </div>

        <ReferrerBrandFooter referrer={referrer} />
      </section>
    </div>
  );
};
