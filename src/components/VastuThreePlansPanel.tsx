/**
 * VastuThreePlansPanel.tsx — ఒకే ప్లాట్‌కు **మూడు వాస్తు ప్రణాళికలు** (A · B · C) ఒకేసారి.
 *
 * ప్రతి కార్డులో: పేరు · ముఖం · స్కోరు (ఎలా వచ్చిందో సహా) · యజమాని పేరు + గ్రామం
 * (శీర్షిక బ్లాక్) · ప్రవేశ ద్వారం · గది-జోన్ పట్టిక · బలాలు · జాగ్రత్తలు · పరిహారాలు.
 * ముద్రణకు సిద్ధం (Ctrl+P → A4).
 */
import { useMemo, useState } from 'react';
import { Printer, Home, Ruler, Compass } from 'lucide-react';
import type { PlotUnit, PlotUse, Dik8 } from '../engine/vastuPlotPlannerEngine.ts';
import { buildVastuThreePlans } from '../engine/vastuThreePlans.ts';

interface Props {
  defaultName?: string;
  defaultVillage?: string;
  isTe?: boolean;
  /** లగ్నం/చంద్ర రాశి — జాతకం నుంచి వచ్చిన సమాచారం (ఐచ్ఛికం) */
  lagnaTe?: string;
  moonSignTe?: string;
  fourthLordTe?: string;
}

export function VastuThreePlansPanel({ defaultName = '', defaultVillage = '', isTe = true, lagnaTe, moonSignTe, fourthLordTe }: Props) {
  const t = (te: string, en: string) => (isTe ? te : en);
  /** ఆంగ్ల మోడ్‌లో తెలుగు పాఠ్యం ఎక్కకూడదు (verify:design నియమం). */
  const pick = (te: string, en: string): string => (isTe ? te : en);
  const pickList = (te: string[], en: string[]): string[] => (isTe ? te : en);

  const [name, setName] = useState(defaultName);
  const [village, setVillage] = useState(defaultVillage);
  const [areaValue, setAreaValue] = useState(1.1);
  const [unit, setUnit] = useState<PlotUnit>('gunta');
  const [widthFt, setWidthFt] = useState(33);
  const [depthFt, setDepthFt] = useState(36);
  const [roadWidth, setRoadWidth] = useState(30);
  const [use, setUse] = useState<PlotUse>('residential');
  const [familySize, setFamilySize] = useState(4);
  const [bedrooms, setBedrooms] = useState(3);
  const [parkingCars, setParkingCars] = useState(1);
  const [selected, setSelected] = useState<'A' | 'B' | 'C'>('A');

  const result = useMemo(() => {
    try {
      return buildVastuThreePlans(
        {
          areaValue: Number.isFinite(areaValue) && areaValue > 0 ? areaValue : 1,
          unit,
          widthFt: widthFt > 0 ? widthFt : undefined,
          depthFt: depthFt > 0 ? depthFt : undefined,
          facing: 'E', // మూడు ప్రణాళికల్లో ముఖం మారుతుంది
          roadWidthFt: roadWidth,
          use,
          familySize,
          bedrooms: use === 'residential' ? bedrooms : undefined,
          parkingCars,
          clientName: name,
          village,
          clientNameEn: name,
          villageEn: village,
        },
        isTe
          ? { lagnaTe, moonSignTe, fourthLordTe }
          : { lagnaEn: lagnaTe, moonSignEn: moonSignTe, fourthLordEn: fourthLordTe }
      );
    } catch (err) {
      console.error('[vastu-three-plans]', err);
      return null;
    }
  }, [name, village, areaValue, unit, widthFt, depthFt, roadWidth, use, familySize, bedrooms, parkingCars, lagnaTe, moonSignTe, fourthLordTe]);

  const inputCls =
    'w-full rounded-lg border border-white/15 bg-[#141932] px-2 py-1.5 text-[12px] font-mono-tabular text-[#EDE8E0]';
  const labelCls = 'text-[10px] uppercase tracking-wider text-[#EDE8E0]/45';

  return (
    <div className="rounded-2xl border border-[#C9A96E]/25 bg-gradient-to-br from-[#141021] to-[#0B0F1E] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-[#C9A96E]">
            <Home className="h-4 w-4" />
            <h3 className="text-sm font-semibold">{t('మూడు వాస్తు ప్రణాళికలు (A · B · C)', 'Three Vastu plans (A · B · C)')}</h3>
          </div>
          <p className="mt-1 text-[11px] text-[#EDE8E0]/55 leading-relaxed max-w-3xl">
            {t(
              'ఒకే ప్లాట్ — మూడు పూర్తి ప్రణాళికలు: తూర్పు · ఉత్తర · పశ్చిమ ముఖం. ప్రతిదానిలో యజమాని పేరు, గ్రామం, కొలతలు, గది-జోన్ అమరిక, తనిఖీలు, స్కోరు, పరిహారాలు.',
              'One plot — three complete plans: east, north and west facing. Each carries the owner name, village, dimensions, room-zone layout, checks, score and remedies.'
            )}
          </p>
        </div>
        <button
          onClick={() => window.print()}
          className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-xs hover:bg-white/5"
        >
          <Printer className="h-3.5 w-3.5" /> {t('ముద్రణ / PDF', 'Print / PDF')}
        </button>
      </div>

      {/* ఇన్‌పుట్‌లు */}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <label className="space-y-1">
          <span className={labelCls}>{t('యజమాని పేరు', 'Owner name')}</span>
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder={t('ఉదా. చరణ్', 'e.g. Charan')} />
        </label>
        <label className="space-y-1">
          <span className={labelCls}>{t('గ్రామం / ప్రాంతం', 'Village / area')}</span>
          <input className={inputCls} value={village} onChange={(e) => setVillage(e.target.value)} placeholder={t('ఉదా. సిద్దిపేట', 'e.g. Siddipet')} />
        </label>
        <label className="space-y-1">
          <span className={labelCls}>{t('ప్లాట్ విస్తీర్ణం', 'Plot area')}</span>
          <div className="flex gap-1">
            <input type="number" min={0} step="0.05" className={inputCls} value={areaValue} onChange={(e) => setAreaValue(Number(e.target.value))} />
            <select className={inputCls} value={unit} onChange={(e) => setUnit(e.target.value as PlotUnit)}>
              <option value="gunta">{t('గుంట', 'gunta')}</option>
              <option value="sqyd">{t('చ.గజం', 'sq.yd')}</option>
              <option value="sqft">{t('చ.అ.', 'sq.ft')}</option>
              <option value="sqm">{t('చ.మీ.', 'sq.m')}</option>
              <option value="acre">{t('ఎకరం', 'acre')}</option>
            </select>
          </div>
        </label>
        <label className="space-y-1">
          <span className={labelCls}>{t('వినియోగం', 'Use')}</span>
          <select className={inputCls} value={use} onChange={(e) => setUse(e.target.value as PlotUse)}>
            <option value="residential">{t('నివాసం', 'Residential')}</option>
            <option value="rental">{t('అద్దె', 'Rental')}</option>
            <option value="commercial">{t('వ్యాపారం', 'Commercial')}</option>
            <option value="mixed">{t('మిశ్రమం', 'Mixed')}</option>
          </select>
        </label>
        <label className="space-y-1">
          <span className={labelCls}>{t('వెడల్పు (అ.)', 'Width (ft)')}</span>
          <input type="number" min={0} className={inputCls} value={widthFt} onChange={(e) => setWidthFt(Number(e.target.value))} />
        </label>
        <label className="space-y-1">
          <span className={labelCls}>{t('పొడవు (అ.)', 'Depth (ft)')}</span>
          <input type="number" min={0} className={inputCls} value={depthFt} onChange={(e) => setDepthFt(Number(e.target.value))} />
        </label>
        <label className="space-y-1">
          <span className={labelCls}>{t('రోడ్డు వెడల్పు (అ.)', 'Road width (ft)')}</span>
          <input type="number" min={0} className={inputCls} value={roadWidth} onChange={(e) => setRoadWidth(Number(e.target.value))} />
        </label>
        <label className="space-y-1">
          <span className={labelCls}>{t('కుటుంబ సభ్యులు / పడకగదులు / కార్లు', 'Family / bedrooms / cars')}</span>
          <div className="flex gap-1">
            <input type="number" min={1} className={inputCls} value={familySize} onChange={(e) => setFamilySize(Number(e.target.value))} />
            <input type="number" min={1} className={inputCls} value={bedrooms} onChange={(e) => setBedrooms(Number(e.target.value))} />
            <input type="number" min={0} className={inputCls} value={parkingCars} onChange={(e) => setParkingCars(Number(e.target.value))} />
          </div>
        </label>
      </div>

      {!result && (
        <div className="rounded-lg border border-[#D46B5E]/30 bg-[#D46B5E]/10 p-3 text-[11px] text-[#D46B5E]">
          {t('ప్లాన్ లెక్కించలేకపోయాం — కొలతలు సరిచూసి మళ్లీ ప్రయత్నించండి.', 'Could not build the plan — check the dimensions and try again.')}
        </div>
      )}

      {result && (
        <>
          {/* సిఫారసు + పోలిక */}
          <div className="rounded-xl border border-[#5BBFB5]/25 bg-[#5BBFB5]/[0.06] p-3">
            <div className="text-[11px] font-semibold text-[#5BBFB5]">
              {t('సిఫారసు', 'Recommendation')}: {result.recommendedCode} — {pick(result.plans.find((p) => p.code === result.recommendedCode)?.nameTe ?? '', result.plans.find((p) => p.code === result.recommendedCode)?.nameEn ?? '')}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-[#EDE8E0]/70">{pick(result.recommendedReasonTe, result.recommendedReasonEn)}</p>
            <p className="mt-1 text-[10.5px] text-[#EDE8E0]/45">
              {t('జాతకం కోసం తయారైంది', 'Prepared for')}: {pick(result.generatedForTe, result.generatedForEn)}
            </p>
          </div>

          {/* మూడు కార్డులు */}
          <div className="grid gap-3 lg:grid-cols-3">
            {result.plans.map((plan) => {
              const active = selected === plan.code;
              return (
                <div
                  key={plan.code}
                  className={`rounded-xl border p-3 space-y-2 ${active ? 'border-[#C9A96E]/60 bg-[#C9A96E]/[0.06]' : 'border-white/10 bg-white/[0.02]'}`}
                >
                  <button onClick={() => setSelected(plan.code)} className="w-full text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-[#C9A96E]/20 px-2 py-0.5 text-[10px] font-bold text-[#C9A96E]">
                        {plan.code} · {t('ర్యాంక్', 'rank')} {plan.rank}
                      </span>
                      <span className="font-mono-tabular text-[13px] font-bold text-[#EDE8E0]">{plan.score}/100</span>
                    </div>
                    <div className="mt-1 text-[12px] font-semibold text-[#EDE8E0]">{pick(plan.nameTe, plan.nameEn)}</div>
                    <div className="flex items-center gap-1 text-[10.5px] text-[#EDE8E0]/55">
                      <Compass className="h-3 w-3" /> {pick(plan.facingLabelTe, plan.facingLabelEn)} · {plan.roomsCount} {t('గదులు', 'rooms')} · {plan.buaSqft} {t('చ.అ. BUA', 'sq.ft BUA')}
                    </div>
                  </button>

                  {/* శీర్షిక బ్లాక్ — పేరు · గ్రామం */}
                  <div className="rounded-lg border border-[#8B6914]/30 bg-[#0B0F1E]/60 p-2">
                    {pickList(plan.titleBlockTe, plan.titleBlockEn).map((line, i) => (
                      <div key={i} className={`text-[10px] leading-snug ${i === 0 ? 'font-semibold text-[#C9A96E]' : 'text-[#EDE8E0]/60'}`}>
                        {line}
                      </div>
                    ))}
                  </div>

                  <div className="text-[10px] leading-snug text-[#EDE8E0]/55">
                    <Ruler className="mr-1 inline h-3 w-3" />
                    {pick(plan.entranceTe, plan.entranceEn)}
                  </div>

                  <div className="text-[10px] leading-snug text-[#5BBFB5]/80">{pick(plan.scoreBreakdownTe, plan.scoreBreakdownEn)}</div>

                  <div className={`rounded-lg border p-2 text-[10px] leading-snug ${plan.brahmasthan.clear ? 'border-[#5BBFB5]/30 bg-[#5BBFB5]/[0.06] text-[#5BBFB5]' : 'border-[#E0A458]/30 bg-[#E0A458]/[0.08] text-[#E0A458]'}`}>
                    {pick(plan.brahmasthan.textTe, plan.brahmasthan.textEn)}
                    <div className="mt-0.5 text-[#EDE8E0]/50">{pick(plan.brahmasthan.remedyTe, plan.brahmasthan.remedyEn)}</div>
                  </div>

                  {/* గది–జోన్ పట్టిక */}
                  <div className="overflow-hidden rounded-lg border border-white/10">
                    <table className="w-full text-[10px]">
                      <thead>
                        <tr className="bg-white/[0.05] text-[#EDE8E0]/50">
                          <th className="px-1.5 py-1 text-left">{t('గది', 'Room')}</th>
                          <th className="px-1.5 py-1 text-left">{t('జోన్', 'Zone')}</th>
                          <th className="px-1.5 py-1 text-right">{t('చ.అ.', 'sq.ft')}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {plan.plan.rooms.slice(0, 10).map((room) => (
                          <tr key={room.id} className="border-t border-white/5">
                            <td className="px-1.5 py-1 text-[#EDE8E0]/80">{pick(room.labelTe, room.labelEn)}</td>
                            <td className="px-1.5 py-1 text-[#EDE8E0]/55">{pick(room.zoneTe || room.zone, room.zoneEn || room.zone)}</td>
                            <td className="px-1.5 py-1 text-right font-mono-tabular text-[#EDE8E0]/60">{Math.round(room.areaSqft)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {plan.strengthsTe.length > 0 && (
                    <div>
                      <div className="text-[10px] font-semibold text-[#5BBFB5]">{t('బలాలు', 'Strengths')}</div>
                      <ul className="mt-0.5 space-y-0.5">
                        {pickList(plan.strengthsTe, plan.strengthsEn).slice(0, 4).map((s, i) => (
                          <li key={i} className="text-[10px] leading-snug text-[#EDE8E0]/60">• {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {plan.watchoutsTe.length > 0 && (
                    <div>
                      <div className="text-[10px] font-semibold text-[#E0A458]">{t('జాగ్రత్తలు', 'Watch-outs')}</div>
                      <ul className="mt-0.5 space-y-0.5">
                        {pickList(plan.watchoutsTe, plan.watchoutsEn).slice(0, 3).map((s, i) => (
                          <li key={i} className="text-[10px] leading-snug text-[#EDE8E0]/60">• {s}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-[10px] leading-snug text-[#EDE8E0]/45">{pick(plan.applicableWhenTe, plan.applicableWhenEn)}</p>
                  <p className="text-[10px] leading-snug text-[#C9A96E]/70">{pick(plan.jathakaFitTe, plan.jathakaFitEn)}</p>
                </div>
              );
            })}
          </div>

          {/* పోలిక + గమనికలు */}
          <div className="grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="text-[11px] font-semibold text-[#C9A96E]">{t('పోలిక', 'Comparison')}</div>
              <ul className="mt-1 space-y-1">
                {pickList(result.compareTe, result.compareEn).map((line, i) => (
                  <li key={i} className="text-[10.5px] leading-snug text-[#EDE8E0]/65">• {line}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
              <div className="text-[11px] font-semibold text-[#C9A96E]">{t('తప్పక చూడాల్సినవి', 'Must check')}</div>
              <ul className="mt-1 space-y-1">
                {pickList(result.notesTe, result.notesEn).map((line, i) => (
                  <li key={i} className="text-[10.5px] leading-snug text-[#EDE8E0]/65">• {line}</li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
