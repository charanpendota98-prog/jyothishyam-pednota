import React, { useMemo } from 'react';
import { computeJeevitaVistara } from '../engine/jeevitaVistaraEngine.ts';
import type { CompleteChartResult } from '../engine/ephemeris.ts';
import type { AppLanguage } from '../engine/teluguJathakam.ts';
import { BookOpen, Clock, Sparkles, ShieldCheck, Orbit } from 'lucide-react';

interface FutureTabViewProps {
  chart: CompleteChartResult;
  lang?: AppLanguage;
}

export const FutureTabView: React.FC<FutureTabViewProps> = ({
  chart,
  lang = 'te',
}) => {
  const report = useMemo(() => computeJeevitaVistara(chart), [chart]);
  const dashas = chart.dashas;

  // Find upcoming dashas (not yet started)
  const today = new Date().toISOString().slice(0, 10);
  const upcomingDashas = dashas.filter((d) => d.startDate > today).slice(0, 3);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-[#0F1326] border border-[#C9A96E]/35 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C9A96E] mb-2">
              <Orbit className="w-4 h-4" />
              భవిష్యత్ ఫలాలు (Future Predictions)
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F4F0E8]">
              భవిష్యత్ జీవిత దర్శిని
            </h1>
            <p className="text-[#EDE8E0]/60 mt-1">
              రాబోయే దశా కాలాలు మరియు జీవిత రంగాల ట్రెండ్ (Next 10-15 Years Outlook)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full border font-mono-tabular text-xs font-bold border-white/10 bg-[#5BBFB5]/20 text-[#5BBFB5] border-[#5BBFB5]/40">
              Forward View
            </span>
          </div>
        </div>
      </section>

      {/* Overall Assessment */}
      <section className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5" /> sintió ముద్రణ (Overall Assessment)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
            <div className="text-[11px] font-mono-tabular text-[#C9A96E]">ఎక్కువ బలం ఉన్న రంగం</div>
            <div className="text-lg font-bold text-[#EDE8E0] mt-1">{report.bestDomainTe}</div>
          </div>
          <div className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
            <div className="text-[11px] font-mono-tabular text-[#D47B7B]">జాగ్రత్త రంగం</div>
            <div className="text-lg font-bold text-[#EDE8E0] mt-1">{report.watchDomainTe}</div>
          </div>
          <div className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
            <div className="text-[11px] font-mono-tabular text-[#5BBFB5]">మొత్తం సారాంశం</div>
            <div className="text-lg font-bold text-[#EDE8E0] mt-1">{report.overallTe}</div>
          </div>
        </div>
      </section>

      {/* Upcoming Dasha Periods */}
      <section className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5" /> రాబోయే దశా కాలాలు (Upcoming Dasha Periods)
        </h3>
        <div className="space-y-3">
          {upcomingDashas.length > 0 ? (
            upcomingDashas.map((d, i) => (
              <div key={i} className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold text-[#EDE8E0]">
                      {d.lord} మహాదశా (Mahadasha: {d.sanskrit})
                    </div>
                    <div className="text-[11px] text-[#EDE8E0]/55 mt-0.5">
                      కాలవ్యవధి: {d.years} సంవత్సరాలు · ప్రారంభం: {d.startDate} · ముగింపు: {d.endDate}
                    </div>
                    {d.antardashas && d.antardashas.slice(0, 3).map((ad, j) => (
                      <div key={j} className="mt-2 pl-4 text-[11px] text-[#EDE8E0]/70 border-l border-white/10">
                        → {ad.lord} అంతర్దశ: {ad.startDate} → {ad.endDate}
                      </div>
                    ))}
                  </div>
                  <span className="text-[11px] font-mono-tabular font-bold text-[#C9A96E]">
                    {d.startDate}–{d.endDate}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <p className="text-[#EDE8E0]/50 text-center py-4">రాబోయే దశా కాలాలు ద్వారానే భవిష్యత్ 츨 అంచనా ఉంటుంది.</p>
          )}
        </div>
      </section>

      {/* Domain Trends */}
      <section className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" /> జీవిత రంగాల ట్రెండ్ (Life Domain Trends)
        </h3>
        <div className="space-y-3">
          {report.domains.map((domain, i) => (
            <div key={i} className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-bold text-[#EDE8E0]">{domain.titleTe}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                      Number(domain.scorePct) >= 70
                        ? 'bg-[#5BBFB5]/20 text-[#5BBFB5] border-[#5BBFB5]/40'
                        : Number(domain.scorePct) >= 50
                        ? 'bg-[#C9A96E]/20 text-[#C9A96E] border-[#C9A96E]/40'
                        : 'bg-[#D47B7B]/20 text-[#D47B7B] border-[#D47B7B]/40'
                    }`}>
                      {domain.scorePct}%
                    </span>
                  </div>
                  <div className="text-[11px] text-[#EDE8E0]/75 leading-relaxed">
                    {domain.subtitleTe}
                  </div>
                </div>
                <span className="text-[11px] font-mono-tabular font-bold text-[#C9A96E]">
                  {domain.verdictTe}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Remedy for Future */}
      <section className="bg-[#090C18]/50 border border-[#C9A96E]/35 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5" /> భవిష్యత్ మీద పరిహారం (Future Remedy)
        </h3>
        <p className="text-[#EDE8E0]/75 text-sm leading-relaxed italic">
          రాబోయే దశా కాలాలకు అనుకూలంగా, గ్రహ doppio를ించింది — తల్లిదండ్రులు, గురువు, దేవుళ్ళను అర్చించండి; దానం చేయండి;’ordreను పాటించండి.
        </p>
      </section>
    </div>
  );
};