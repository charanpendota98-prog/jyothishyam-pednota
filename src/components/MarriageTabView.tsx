import React, { useMemo } from 'react';
import { computeJeevitaVistara, type DomainWindow } from '../engine/jeevitaVistaraEngine.ts';
import type { CompleteChartResult, ZodiacTradition } from '../engine/ephemeris.ts';
import { TELUGU_PLANETS, TELUGU_RASIS, type AppLanguage } from '../engine/teluguJathakam.ts';
import { BookOpen, Heart, Sparkles, Clock, ShieldCheck, AlertTriangle } from 'lucide-react';

interface MarriageTabViewProps {
  chart: CompleteChartResult;
  lang?: AppLanguage;
}

const DOMAIN_LABELS: Record<string, { te: string; en: string }> = {
  marriage: { te: 'వివాహ జీవితం', en: 'Marriage & Married Life' },
};

export const MarriageTabView: React.FC<MarriageTabViewProps> = ({
  chart,
  lang = 'te',
}) => {
  const report = useMemo(() => computeJeevitaVistara(chart), [chart]);
  const marriageDomain = report.domains.find((d) => d.id === 'marriage');

  if (!marriageDomain) {
    return (
      <div className="py-12 text-center text-[#EDE8E0]/50">
        <p>వివాహ విశ్లేషణ అందుబాటులో లేదు.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-[#0F1326] border border-[#C9A96E]/35 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-[#C9A96E] mb-2">
              <Heart className="w-4 h-4" />
             వివాహ జీవిత విశ్లేషణ (Marriage Analysis)
            </div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[#F4F0E8]">
              {marriageDomain.titleTe}
            </h1>
            <p className="text-[#EDE8E0]/60 mt-1">{marriageDomain.subtitleTe}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-full border font-mono-tabular text-xs font-bold border-white/10 ${
              Number(marriageDomain.scorePct) >= 70
                ? 'bg-[#5BBFB5]/20 text-[#5BBFB5] border-[#5BBFB5]/40'
                : Number(marriageDomain.scorePct) >= 50
                ? 'bg-[#C9A96E]/20 text-[#C9A96E] border-[#C9A96E]/40'
                : 'bg-[#D47B7B]/20 text-[#D47B7B] border-[#D47B7B]/40'
            }`}>
              {marriageDomain.scorePct}%
            </span>
            <span className="font-bold text-[#EDE8E0]">{marriageDomain.verdictTe}</span>
          </div>
        </div>
      </section>

      {/* Shastra Foundation */}
      <section className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <BookOpen className="w-3.5 h-3.5" /> శాస్త్ర ఆధారం (Shastra Foundation)
        </h3>
        <p className="text-[#EDE8E0]/75 text-sm leading-relaxed">
          {marriageDomain.foundationTe}
        </p>
      </section>

      {/* Detailed Analysis */}
      <section className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5" /> లోతైన విశ్లేషణ (Detailed Analysis)
        </h3>
        <div className="space-y-4">
          {marriageDomain.analysis.map((item, i) => (
            <div key={i} className="p-4 bg-[#0F1326] border border-white/5 rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#5BBFB5]">
                  {i + 1}. {item.headingTe}
                </span>
              </div>
              <p className="text-[#EDE8E0]/75 text-sm leading-relaxed">{item.bodyTe}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Strengths & Cautions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="bg-[#090C18]/50 border border-[#5BBFB5]/35 rounded-xl p-5">
          <h3 className="text-xs font-bold text-[#5BBFB5] mb-3 flex items-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5" /> బలాలు (Strengths)
          </h3>
          <ul className="space-y-2 text-[#EDE8E0]/75 text-sm">
            {marriageDomain.strengthsTe.map((s, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#5BBFB5] font-bold">✓</span>
                {s}
              </li>
            ))}
          </ul>
        </section>
        <section className="bg-[#090C18]/50 border border-[#D47B7B]/35 rounded-xl p-5">
          <h3 className="text-xs font-bold text-[#D47B7B] mb-3 flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5" /> జాగ్రత్తలు (Cautions)
          </h3>
          <ul className="space-y-2 text-[#EDE8E0]/75 text-sm">
            {marriageDomain.cautionsTe.map((c, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#D47B7B] font-bold">⚠</span>
                {c}
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Timing / Dasha Windows */}
      <section className="bg-[#090C18]/50 border border-white/10 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <Clock className="w-3.5 h-3.5" /> కాల ఫలం - దశా వారీగా (Timing by Dasha Periods)
        </h3>
        <div className="space-y-3">
          {marriageDomain.timing.map((w, i) => (
            <div key={i} className="p-3.5 bg-[#0F1326] border border-white/5 rounded-lg">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-[#EDE8E0]">{w.periodTe}</div>
                  <div className="text-[11px] text-[#EDE8E0]/55 mt-0.5">{w.noteTe}</div>
                </div>
                <span className="text-[11px] font-mono-tabular font-bold text-[#C9A96E]">
                  {w.yearsTe}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Remedy */}
      <section className="bg-[#090C18]/50 border border-[#C9A96E]/35 rounded-xl p-5">
        <h3 className="text-xs font-bold text-[#C9A96E] mb-3 flex items-center gap-2">
          <ShieldCheck className="w-3.5 h-3.5" /> పరిహారం / ఉపాయం (Remedy)
        </h3>
        <p className="text-[#EDE8E0]/75 text-sm leading-relaxed italic">
          {marriageDomain.remedyTe}
        </p>
      </section>
    </div>
  );
};

