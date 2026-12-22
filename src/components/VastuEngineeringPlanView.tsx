import React, { useMemo, useState } from 'react';
import {
  generateEngineeringVastuPlan,
  renderEngineeringPlanSVG,
  type BuildingType,
  type EngineeringPlanResult,
} from '../engine/vastuEngineeringPlan.ts';
import { analyseNamaVastu, type NamaVastuResult, DIK_BY_ID } from '../engine/vastuShastraEngine.ts';
import { Building2, Hammer, Printer, AlertTriangle, ShieldCheck, Sparkles } from 'lucide-react';
import type { DikInfo } from '../engine/vastuShastraEngine.ts';

interface VastuEngineeringPlanViewProps {
  defaultName?: string;
  defaultPlaceName?: string;
  defaultLat?: number;
  defaultLng?: number;
  defaultTzOffsetHours?: number;
  lang?: 'te' | 'en';
}

const BUILDING_TYPES: BuildingType[] = ['G+0', 'G+1', 'G+2', 'G+3'];

const ROAD_OPTIONS: { id: DikInfo['id']; labelTe: string; labelEn: string }[] = [
  { id: 'N', labelTe: 'ఉత్తరం', labelEn: 'North' },
  { id: 'S', labelTe: 'దక్షిణం', labelEn: 'South' },
  { id: 'E', labelTe: 'తూర్పు', labelEn: 'East' },
  { id: 'W', labelTe: 'పడమర', labelEn: 'West' },
  { id: 'NE', labelTe: 'ఈశాన్యం', labelEn: 'North-East' },
  { id: 'NW', labelTe: 'వాయవ్యం', labelEn: 'North-West' },
  { id: 'SE', labelTe: 'ఆగ్నేయం', labelEn: 'South-East' },
  { id: 'SW', labelTe: 'నైరుతి', labelEn: 'South-West' },
];

export const VastuEngineeringPlanView: React.FC<VastuEngineeringPlanViewProps> = ({
  defaultName,
  defaultPlaceName,
  defaultLat,
  defaultLng,
  defaultTzOffsetHours,
  lang = 'te',
}) => {
  const [name, setName] = useState(defaultName || '');
  const [placeName, setPlaceName] = useState(defaultPlaceName || '');
  const [lat, setLat] = useState(defaultLat || 17.385);
  const [lng, setLng] = useState(defaultLng || 78.4867);
  const [buildingType, setBuildingType] = useState<BuildingType>('G+2');
  const [plotLength, setPlotLength] = useState(40);
  const [plotWidth, setPlotWidth] = useState(30);
  const [roadSide, setRoadSide] = useState<DikInfo['id']>('N');
  const [svgData, setSvgData] = useState<string>('');
  const [result, setResult] = useState<EngineeringPlanResult | null>(null);

  const namaResult = useMemo(() => {
    if (!name) return null;
    try {
      return analyseNamaVastu(name);
    } catch {
      return null;
    }
  }, [name]);

  const nameDirections = useMemo<{ purposeTe: string; dikTe: string; dik: DikInfo['id'] }[]>(() => {
    if (!namaResult) return [];
    return [
      { purposeTe: 'ప్రధాన ద్వారం', dikTe: DIK_BY_ID[namaResult.entranceDik]?.nameTe ?? 'ఈశాన్యం', dik: namaResult.entranceDik },
      { purposeTe: 'పూజా గది', dikTe: DIK_BY_ID[namaResult.entranceDik]?.nameTe ?? 'ఈశాన్యం', dik: namaResult.entranceDik },
      { purposeTe: 'వంటగది', dikTe: DIK_BY_ID['SE']?.nameTe ?? 'ఆగ్నేయం', dik: 'SE' },
      { purposeTe: 'నిద్ర ముట్ట', dikTe: DIK_BY_ID[namaResult.sleepHeadDik]?.nameTe ?? 'నైరుతి', dik: namaResult.sleepHeadDik },
    ];
  }, [namaResult]);

  const handleGenerate = () => {
    const res = generateEngineeringVastuPlan({
      name,
      placeName,
      lat,
      lng,
      buildingType,
      plotLengthFt: plotLength,
      plotWidthFt: plotWidth,
      roadSide,
      nameDirectionsTe: nameDirections,
    });
    setResult(res);
    setSvgData(renderEngineeringPlanSVG(res, lang));
  };

  if (!result) {
    handleGenerate();
    return <div className="py-20 text-center text-[#EDE8E0]/50">ప్లాన్ జనరేట్ అవుతోంది...</div>;
  }

  return (
    <div className="space-y-6">
      <section className="no-print bg-[#0F1326] border border-[#C9A96E]/35 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C9A96E] mb-2">
              <Building2 className="w-6 h-6" />
              వాస్తు + ఇంజనీరింగ్ ప్లాన్ (Vastu + Engineering Plan)
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F4F0E8]">
              మీ ఇల్లు ప్లాన్ — వాస్తు + ఇంజనీరింగ్
            </h1>
            <p className="text-[#EDE8E0]/60 mt-1">
              మీ పేరు, ప్రదేశం, స్థల కొలతలు మరియు రోడ్డు వైపు ఆధారంగా అద్భుతమైన ఇల్లు ప్లాన్‌ను జనరేట్ చేస్తున్నాం.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full border font-mono-tabular text-xs font-bold border-white/10 ${
              result.vastuScore >= 75
                ? 'bg-[#5BBFB5]/20 text-[#5BBFB5] border-[#5BBFB5]/40'
                : result.vastuScore >= 55
                ? 'bg-[#C9A96E]/20 text-[#C9A96E] border-[#C9A96E]/40'
                : 'bg-[#D47B7B]/20 text-[#D47B7B] border-[#D47B7B]/40'
            }`}>
              వాస్తు స్కోర్: {result.vastuScore}%
            </span>
          </div>
        </div>
      </section>

      <section className="no-print grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
            <h3 className="text-xs font-bold text-[#C9A96E] mb-4 flex items-center gap-2">
              <Hammer className="w-5 h-5" /> స్థలం & బిల్డింగ్ వివరాలు (Plot & Building Details)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-[#EDE8E0]/80 mb-1">
                  పేరు (Name)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-[#090C18] border border-white/15 rounded-xl px-4 py-3 min-h-[48px] text-sm text-[#EDE8E0] focus:outline-none focus:border-[#C9A96E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#EDE8E0]/80 mb-1">
                  ప్రదేశం (Place)
                </label>
                <input
                  type="text"
                  value={placeName}
                  onChange={(e) => setPlaceName(e.target.value)}
                  className="w-full bg-[#090C18] border border-white/15 rounded-xl px-4 py-3 min-h-[48px] text-sm text-[#EDE8E0] focus:outline-none focus:border-[#C9A96E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#EDE8E0]/80 mb-1">
                  స్థల పొడవు (Plot Length ft)
                </label>
                <input
                  type="number"
                  value={plotLength}
                  onChange={(e) => setPlotLength(Number(e.target.value) || 30)}
                  className="w-full bg-[#090C18] border border-white/15 rounded-xl px-4 py-3 min-h-[48px] text-sm text-[#EDE8E0] focus:outline-none focus:border-[#C9A96E]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#EDE8E0]/80 mb-1">
                  స్థల వెడల్పు (Plot Width ft)
                </label>
                <input
                  type="number"
                  value={plotWidth}
                  onChange={(e) => setPlotWidth(Number(e.target.value) || 30)}
                  className="w-full bg-[#090C18] border border-white/15 rounded-xl px-4 py-3 min-h-[48px] text-sm text-[#EDE8E0] focus:outline-none focus:border-[#C9A96E]"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-[#EDE8E0]/80 mb-1">
                  బిల్డింగ్ రకం (Building Type)
                </label>
                <div className="flex gap-2">
                  {BUILDING_TYPES.map((bt) => (
                    <button
                      key={bt}
                      onClick={() => setBuildingType(bt)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
                        buildingType === bt
                          ? 'bg-[#C9A96E] text-[#090C18] border-[#C9A96E] font-bold'
                          : 'bg-[#090C18] border-white/10 text-[#EDE8E0]/70 hover:border-[#C9A96E]/40'
                      }`}
                    >
                      {bt}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-[#EDE8E0]/80 mb-1">
                  రోడ్డు వైపు (Road Side)
                </label>
                <div className="flex flex-wrap gap-2">
                  {ROAD_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setRoadSide(opt.id)}
                      className={`px-3 py-1.5 text-xs font-bold rounded-md border transition-colors cursor-pointer ${
                        roadSide === opt.id
                          ? 'bg-[#C9A96E] text-[#090C18] border-[#C9A96E] font-bold'
                          : 'bg-[#090C18] border-white/10 text-[#EDE8E0]/70 hover:border-[#C9A96E]/40'
                      }`}
                    >
                      {opt.labelTe}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-white/10">
              <button
                onClick={handleGenerate}
                className="w-full py-4 min-h-[56px] bg-[#C9A96E] text-[#090C18] font-bold text-base rounded-xl hover:opacity-90 transition-opacity flex items-center justify-center gap-3 shadow-lg"
              >
                <Hammer className="w-6 h-6" /> 🏠 ప్లాన్ జనరేట్ చేయండి (Generate Plan)
              </button>
              <p className="text-center text-[11px] text-[#EDE8E0]/50 mt-2">పై వివరాలు నింపి ఈ బటన్ నొక్కండి — ప్లాన్, దోషాలు, పరిహారాలు వెంటనే వస్తాయి</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-1 space-y-4">
          <div className="bg-[#090C18]/50 border border-white/10 rounded-xl p-4">
            <h3 className="text-xs font-bold text-[#C9A96E] mb-3">నామ వాస్తు (Nama Vastu)</h3>
            {namaResult ? (
              <div className="space-y-3 text-sm text-[#EDE8E0]/75">
                <div>
                  <span className="text-[10px] font-bold text-[#5BBFB5] block">అక్షరం:</span>
                  <span className="font-mono-tabular text-[#EDE8E0]">{namaResult.matchedSyllable}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#5BBFB5] block">నక్షత్రం:</span>
                  <span className="font-mono-tabular text-[#EDE8E0]">{namaResult.nakshatraTe}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-[#5BBFB5] block">శుభ దిక్కు:</span>
                  <span className="font-mono-tabular text-[#C9A96E]">{DIK_BY_ID[namaResult.entranceDik]?.nameTe ?? 'ఈశాన్యం'}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#EDE8E0]/50">పేరు నమోదు చేయండి.</p>
            )}
          </div>
        </div>
      </section>

      {result && (
        <>
          <div className="vastu-plan-print space-y-6">
          <section className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
            <h3 className="text-xs font-bold text-[#C9A96E] mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5" /> ఇంజనీరింగ్ ఫ్లాన్ ప్లాన్ (Engineering Floor Plan)
            </h3>
            <div
              dangerouslySetInnerHTML={{ __html: svgData }}
              className="w-full max-w-4xl mx-auto my-4"
            />
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
                <div className="text-[11px] font-mono-tabular text-[#C9A96E]">ప్లేస్ వైశాల్యం</div>
                <div className="text-lg font-bold text-[#EDE8E0] mt-1">{result.plotAreaSqFt.toLocaleString()} స.అడుగు</div>
              </div>
              <div className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
                <div className="text-[11px] font-mono-tabular text-[#C9A96E]">నిర్మాణ వైశాల్యం</div>
                <div className="text-lg font-bold text-[#EDE8E0] mt-1">{result.totalBuiltUpAreaSqFt.toLocaleString()} స.అడుగు</div>
              </div>
              <div className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
                <div className="text-[11px] font-mono-tabular text-[#C9A96E]">గదుల సంఖ్య</div>
                <div className="text-lg font-bold text-[#EDE8E0] mt-1">{result.roomCount}</div>
              </div>
            </div>
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {result.floors.map((floor) => (
              <div key={floor.floor} className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
                <h3 className="text-xs font-bold text-[#C9A96E] mb-3">
                  {floor.floor + 1}వ కమల (Floor {floor.floor + 1})
                </h3>
                <div className="space-y-3">
                  {floor.rooms.map((room) => {
                    const dikInfo = DIK_BY_ID[room.dik];
                    return (
                      <div key={room.id} className="flex items-start justify-between gap-3 p-3 bg-[#0F1326] border border-white/5 rounded-lg">
                        <div>
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-xs font-bold text-[#EDE8E0]">{room.nameTe}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                              room.vastuScore >= 85 ? 'bg-[#5BBFB5]/20 text-[#5BBFB5]' : 'bg-[#C9A96E]/20 text-[#C9A96E]'
                            }`}>
                              {room.vastuScore}%
                            </span>
                          </div>
                          <div className="text-[11px] text-[#EDE8E0]/70">
                            {dikInfo.nameTe} దిక్కు · {room.width.toFixed(0)}′ × {room.height.toFixed(0)}′
                          </div>
                        </div>
                        <span className="text-[11px] font-mono-tabular text-[#C9A96E]">{room.adviceTe}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="bg-[#090C18]/50 border border-[#D47B7B]/35 rounded-xl p-5">
              <h3 className="text-xs font-bold text-[#D47B7B] mb-3 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" /> దోషాలు (Doshas)
              </h3>
              {result.doshasTe.length > 0 ? (
                <ul className="space-y-2 text-[#EDE8E0]/75 text-sm">
                  {result.doshasTe.map((d, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#D47B7B] font-bold">⚠</span> {d}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-[#5BBFB5] text-sm">దోషాలు లేవు.</p>
              )}
            </div>
            <div className="bg-[#090C18]/50 border border-[#5BBFB5]/35 rounded-xl p-5">
              <h3 className="text-xs font-bold text-[#5BBFB5] mb-3 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5" /> పరిహారాలు (Remedies)
              </h3>
              <ul className="space-y-2 text-[#EDE8E0]/75 text-sm">
                {result.remediesTe.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#5BBFB5] font-bold">✓</span> {r}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
              <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
                <Sparkles className="w-5 h-5" /> సూచనలు (Recommendations)
              </h3>
              <ul className="space-y-2 text-[#EDE8E0]/75 text-sm">
                {result.recommendationsTe.map((r, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="text-[#C9A96E] font-bold">•</span> {r}
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="bg-[#090C18]/50 border border-[#C9A96E]/35 rounded-xl p-5">
            <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5" /> తుది తీర్మానం (Final Verdict)
            </h3>
            <div className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
              <p className="text-lg font-bold text-[#EDE8E0]">{result.verdictTe}</p>
            </div>
          </section>
          </div>

          <section className="no-print flex justify-end">
            <button
              onClick={() => window.print()}
              className="px-6 py-3.5 min-h-[52px] bg-[#C9A96E] text-[#090C18] border border-[#C9A96E] rounded-xl text-sm font-bold hover:bg-[#d8b97e] transition-colors flex items-center gap-2 shadow-lg"
            >
              <Printer className="w-5 h-5" /> 🖨️ ప్రింట్ (Print Plan)
            </button>
          </section>
        </>
      )}
    </div>
  );
};

export default VastuEngineeringPlanView;