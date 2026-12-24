/**
 * AdvancedVisualizations.tsx — బెస్ట్ ఫోrevర్ సాఫ్ట్‌వేర్ layers.
 *
 * PDF లో కనిపించు advanced visuals (colours, cones, paintings, vision forecast) ni
 * website lo live interactive ga andaru chesthundi.
 *
 * Layers:
 * 1. Dasha Cone — Mahadasha → Antardasha → Pratyantardasha nested cone (funnel) with planet colours.
 * 2. Graha Color Mandala — Navagraha positions in a colour-coded wheel (rasi-wise).
 * 3. Yoga Paintings — Detected yogas as artistic SVG paintings (Raja/Dhana/Mahapurusha).
 * 4. Vision Forecast — Long-term vision timeline with coloured dasha bands + gochara overlays.
 */

import React, { useMemo, useState } from 'react';
import {
  Clock,
  Flame,
  Award,
  Sparkles,
  BarChart3,
  Layers,
  Compass,
  ShieldCheck,
  HeartHandshake,
  TrendingUp,
  Target,
  Eye,
} from 'lucide-react';
import type { CompleteChartResult, PlanetPosition, MahadashaPeriod } from '../engine/ephemeris.ts';
import { TELUGU_PLANETS, TELUGU_RASIS, type AppLanguage } from '../engine/teluguJathakam.ts';

/* ------------------------------------------------------------------ */
/*  Planet colours — DashaVargaView PALLETTE ni andaru use chesthundi */
/* ------------------------------------------------------------------ */
const PLANET_COLOR: Record<string, { bg: string; border: string; accent: string }> = {
  Sun: { bg: 'bg-[#E07A5F]', border: 'border-[#E07A5F]', accent: 'text-[#E07A5F]' },
  Moon: { bg: 'bg-[#8ECAE6]', border: 'border-[#8ECAE6]', accent: 'text-[#8ECAE6]' },
  Mars: { bg: 'bg-[#D47B7B]', border: 'border-[#D47B7B]', accent: 'text-[#D47B7B]' },
  Mercury: { bg: 'bg-[#5BBFB5]', border: 'border-[#5BBFB5]', accent: 'text-[#5BBFB5]' },
  Jupiter: { bg: 'bg-[#C9A96E]', border: 'border-[#C9A96E]', accent: 'text-[#C9A96E]' },
  Venus: { bg: 'bg-[#E5989B]', border: 'border-[#E5989B]', accent: 'text-[#E5989B]' },
  Saturn: { bg: 'bg-[#7F8CAA]', border: 'border-[#7F8CAA]', accent: 'text-[#98A6C4]' },
  Rahu: { bg: 'bg-[#9B8FD4]', border: 'border-[#9B8FD4]', accent: 'text-[#9B8FD4]' },
  Ketu: { bg: 'bg-[#E0A96D]', border: 'border-[#E0A96D]', accent: 'text-[#E0A96D]' },
};

const planetTe = (id: string) => TELUGU_PLANETS[id]?.nameTe ?? id;
const rasiOf = (i: number) => TELUGU_RASIS[i]?.nameTe.split(' ')[0] ?? '—';

const t = (en: string, te: string, lang: AppLanguage) => (lang === 'te' ? te : en);

/* ------------------------------------------------------------------ */
/*  1. DASHA CONE — nested funnel visual                              */
/* ------------------------------------------------------------------ */
interface DashaConeProps {
  chart: CompleteChartResult;
  lang?: AppLanguage;
}

export const DashaCone: React.FC<DashaConeProps> = ({ chart, lang = 'te' }) => {
  const dashas: MahadashaPeriod[] = chart.dashas ?? [];
  const current = dashas.find((d) => d.isCurrent);
  const runningAntar = current?.antardashas.find((a) => a.isCurrent);
  const runningPraty = runningAntar?.pratyantardashas.find((p) => p.isCurrent);

  const coneLevels = [
    {
      label: t('Mahadasha', 'మహాదశ', lang),
      radius: 170,
      color: current ? PLANET_COLOR[current?.lord ?? 'Sun'] : PLANET_COLOR['Sun'],
    },
    {
      label: t('Antardasha', 'భుక్తి', lang),
      radius: 120,
      color: runningAntar ? PLANET_COLOR[runningAntar.lord] : PLANET_COLOR['Moon'],
    },
    {
      label: t('Pratyantardasha', 'ప్ర్త్యంతర్దశ', lang),
      radius: 70,
      color: runningPraty ? PLANET_COLOR[runningPraty.lord] : PLANET_COLOR['Mars'],
    },
  ];

  return (
    <div className="bg-[#0C1120] border border-[#C9A96E]/40 rounded-2xl p-6 md:p-8 shadow-xl print-avoid-break">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-[#C9A96E] font-semibold flex items-center gap-2">
            <Target className="w-4 h-4 text-[#C9A96E]" />
            {t('Dasha Cone', 'దశా కోన్', lang)}
          </div>
          <h3 className="text-lg font-bold text-[#EDE8E0] mt-0.5">
            {t('Dashā–Bhukti–Pratyantardasha Vision Cone', 'దశా-భుక్తి-ప్ర్త్యంతర్దశ కోన్ దర్శిని', lang)}
          </h3>
        </div>
        <div className={`flex items-center gap-2 ${current ? PLANET_COLOR[current.lord].accent : ''}`}>
          <span className="text-[10px] font-bold uppercase tracking-wider opacity-70">
            {t('Current running', 'నడిచే', lang)}
          </span>
          <span className="text-sm font-bold">{current ? planetTe(current.lord) : '—'}</span>
          {runningAntar && (
            <span className="text-[10px] text-[#EDE8E0]/60">→ {planetTe(runningAntar.lord)}</span>
          )}
          {runningPraty && (
            <span className="text-[10px] text-[#EDE8E0]/50">→ {planetTe(runningPraty.lord)}</span>
          )}
        </div>
      </div>

      <div className="flex flex-col items-center justify-center min-h-[320px]">
        <svg
          width="340"
          height="340"
          viewBox="0 0 340 340"
          className="w-full max-w-[340px] h-auto"
        >
          {coneLevels.map((level, i) => {
            const r = level.radius;
            const opacity = i === 0 ? 0.15 : i === 1 ? 0.25 : 0.35;
            return (
              <circle
                key={level.label}
                cx={170}
                cy={210}
                r={r}
                fill={level.color.bg.replace('bg-', '')}
                fillOpacity={opacity}
                stroke={level.color.border.replace('border-', '')}
                strokeWidth={2}
                strokeOpacity={0.6}
              />
            );
          })}
          <circle cx={170} cy={210} r={10} fill="#C9A96E" fillOpacity={0.9} />
          {coneLevels.map((level, i) => {
            const angle = (-90 + i * 40) * (Math.PI / 180);
            const rx = 170 + (level.radius + 30) * Math.cos(angle);
            const ry = 210 + (level.radius + 30) * Math.sin(angle);
            return (
              <text
                key={level.label}
                x={rx}
                y={ry}
                fontSize="10"
                fontWeight="700"
                fill={level.color.accent.replace('text-', '')}
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {level.label}
              </text>
            );
          })}
          <circle cx={170} cy={210} r={4} fill="#5BBFB5" fillOpacity={1}>
            <animate attributeName="r" values="3;5;3" dur="2s" repeatCount="indefinite" />
            <animate attributeName="fill-opacity" values="0.6;1;0.6" dur="2s" repeatCount="indefinite" />
          </circle>
        </svg>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {coneLevels.map((level) => {
            const colorHex = level.color.accent.replace('text-', '');
            const mLabel = level.label === t('Mahadasha', 'మహాదశ', lang) ? current?.lord : '';
            const aLabel = level.label === t('Antardasha', 'భుక్తి', lang) && runningAntar ? `(${runningAntar.startDate} → ${runningAntar.endDate})` : '';
            const pLabel = level.label === t('Pratyantardasha', 'ప్ర్త్యంతర్దశ', lang) && runningPraty ? `(${runningPraty.startDate} → ${runningPraty.endDate})` : '';
            return (
              <div key={level.label} className="flex items-center gap-2 px-2 py-1 rounded bg-[#090C18] border border-white/10">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colorHex }} />
                <span className={level.color.accent.replace('text-', 'font-bold text-xs')}>{level.label}</span>
                <span className="ml-auto text-[#EDE8E0]/60">{mLabel}{aLabel}{pLabel}</span>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-[10px] text-[#EDE8E0]/60 text-center leading-relaxed">
        {t(
          'Colour-coded nested cones show which graha is ruling at each level. Outer = Mahadasha, middle = Antardasha, inner = Pratyantardasha. Glowing centre = running period.',
          'రంగు కోన్ ద్వారా గ్రహం పాలిస్తుందని చూపిస్తుంది. బయటి వైపు = మహాదశ, మధ్య = భుక్తి, లోపల = ప్ర్త్యంతర్దశ. వెలిగే కేంద్రం = నడిచే కాలం.',
          lang,
        )}
      </p>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  2. GRAHA COLOR MANDALA — rasi-wise colour wheel                   */
/* ------------------------------------------------------------------ */
interface GrahaMandalaProps {
  chart: CompleteChartResult;
  lang?: AppLanguage;
}

export const GrahaColorMandala: React.FC<GrahaMandalaProps> = ({ chart, lang = 'te' }) => {
  const planets: PlanetPosition[] = chart.planets ?? [];
  const asc = chart.ascendant.signIndex;
  const cx = 180;
  const cy = 180;
  const rOuter = 150;
  const rPlanet = 110;

  const rasiSegments = Array.from({ length: 12 }, (_, i) => {
    const signIdx = (asc + i) % 12;
    const startAngle = (-90 + i * 30) * (Math.PI / 180);
    const endAngle = (-90 + (i + 1) * 30) * (Math.PI / 180);
    const largeArc = 1;
    const x1 = cx + rOuter * Math.cos(startAngle);
    const y1 = cy + rOuter * Math.sin(startAngle);
    const x2 = cx + rOuter * Math.cos(endAngle);
    const y2 = cy + rOuter * Math.sin(endAngle);
    return (
      <path
        key={i}
        d={`M ${cx} ${cy} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 ${largeArc} 1 ${x2} ${y2} Z`}
        fill={`hsl(${i * 30}, 60%, 12%)`}
        stroke="hsl(var(--border))"
        strokeWidth="1"
      />
    );
  });

  const planetDots = planets.map((p) => {
    const sign = p.signIndex ?? 0;
    const relSign = ((sign - asc + 12) % 12);
    const angle = (-90 + relSign * 30 + p.degreeInSign * 1) * (Math.PI / 180);
    const r = rPlanet - 8;
    const color = PLANET_COLOR[p.id] ?? PLANET_COLOR['Sun'];
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    return (
      <g key={p.id} className="cursor-pointer" style={{ transition: 'all 0.2s' }}>
        <circle
          cx={x}
          cy={y}
          r={7}
          fill={color.bg.replace('bg-', '')}
          stroke="#fff"
          strokeWidth="2"
          filter="drop-shadow(0 0 6px rgba(0,0,0,0.5))"
        />
        <text x={x} y={y + 22} fontSize="9" textAnchor="middle" fill="#EDE8E0" fontWeight="700">
          {p.id.slice(0, 2)}
        </text>
      </g>
    );
  });

  return (
    <div className="bg-[#0C1120] border border-[#C9A96E]/40 rounded-2xl p-6 md:p-8 shadow-xl print-avoid-break">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-[#C9A96E] font-semibold flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#C9A96E]" />
            {t('Graha Color Mandala', 'గ్రహ రంగు మందలం', lang)}
          </div>
          <h3 className="text-lg font-bold text-[#EDE8E0] mt-0.5">
            {t('Colour-coded planetary positions by rāśi', 'రాశుల వారీ గ్రహ రంగు మందలం', lang)}
          </h3>
        </div>
        <span className="text-[10px] text-[#EDE8E0]/60 bg-[#090C18] px-2 py-1 rounded border border-white/10">
          {planets.length} గ్రహాలు / {planets.length} planets
        </span>
      </div>

      <div className="flex flex-col items-center justify-center min-h-[360px]">
        <svg width="380" height="380" viewBox="0 0 380 380" className="w-full max-w-[380px] h-auto">
          <circle cx={180} cy={180} r={170} fill="none" stroke="#C9A96E" strokeWidth="2" strokeOpacity="0.3" />
          {rasiSegments}
          {Array.from({ length: 12 }, (_, i) => {
            const signIdx = (asc + i) % 12;
            const angle = (-90 + i * 30 + 15) * (Math.PI / 180);
            const x = 180 + 140 * Math.cos(angle);
            const y = 180 + 140 * Math.sin(angle);
            return (
              <text
                key={i}
                x={x}
                y={y}
                fontSize="11"
                textAnchor="middle"
                dominantBaseline="middle"
                fill="#EDE8E0"
                fontWeight="600"
                opacity={0.8}
              >
                {rasiOf(signIdx)}
              </text>
            );
          })}
          {planetDots}
          <circle cx={180} cy={180} r={6} fill="#EDE8E0" fillOpacity={0.4} />
        </svg>

        <div className="mt-4 w-full max-w-xs">
          <div className="text-[10px] text-[#EDE8E0]/50 uppercase tracking-wider mb-2">
            {t('Planet → Colour key', 'గ్రహం → రంగు కీ', lang)}
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            {Object.entries(PLANET_COLOR).map(([id, c]) => {
              const p = planets.find((x) => x.id === id);
              return (
                <div key={id} className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full" style={{ backgroundColor: c.accent.replace('text-', '') }} />
                  <span className={c.accent.replace('text-', 'font-bold text-[10px]')}>{planetTe(id)}</span>
                  <span className="ml-auto text-[#EDE8E0]/50 text-[9px]">{rasiOf(p?.signIndex ?? 0)}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <p className="mt-3 text-[10px] text-[#EDE8E0]/60 text-center leading-relaxed">
        {t(
          'Each graha is painted in its classical colour and placed in its rāśi relative to the ascendant. Inner dot = planet; outer ring = zodiac signs.',
          'ప్రతి గ్రహం దాని శాస్త్రీయ రంగుతో చిత్రించబడింది. లోపల చుక్క = గ్రహం, బయటి వలయం = రాశుల చక్రం.',
          lang,
        )}
      </p>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  3. YOGA PAINTINGS — artistic SVG representations                  */
/* ------------------------------------------------------------------ */
interface YogaPaintingProps {
  chart: CompleteChartResult;
  lang?: AppLanguage;
}

export const YogaPaintings: React.FC<YogaPaintingProps> = ({ chart, lang = 'te' }) => {
  const yogas: { name: string; sanskrit: string; category: string; planets: string[]; summary: string; strength: string }[] =
    (chart as any).yogas ?? [];

  if (!yogas || yogas.length === 0) {
    return (
      <div className="bg-[#0C1120] border border-[#C9A96E]/30 rounded-xl p-6 text-center">
        <Award className="w-8 h-8 text-[#C9A96E]/30 mx-auto mb-3" />
        <p className="text-[11px] text-[#EDE8E0]/60">
          {t('No classical yogas detected for painting.', 'ఏ యోగాలు గుర్తించబడలేదు.', lang)}
        </p>
      </div>
    );
  }

  return (
    <div className="bg-[#0C1120] border border-[#C9A96E]/40 rounded-2xl p-6 md:p-8 shadow-xl print-avoid-break">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-[#C9A96E] font-semibold flex items-center gap-2">
            <Award className="w-4 h-4 text-[#C9A96E]" />
            {t('Yoga Paintings', 'యోగ చిత్రాలు', lang)}
          </div>
          <h3 className="text-lg font-bold text-[#EDE8E0] mt-0.5">
            {t('Artistic SVG paintings of detected yogas', 'గుర్తించబడిన యోగాల కళాత్మక SVG చిత్రాలు', lang)}
          </h3>
        </div>
        <span className="text-[10px] bg-[#C9A96E]/15 text-[#C9A96E] px-2 py-1 rounded border border-[#C9A96E]/30">
          {yogas.length} yogas
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {yogas.slice(0, 6).map((yoga, i) => {
          let color = '#8ECAE6';
          if (yoga.category === 'Raja Yoga') color = '#C9A96E';
          else if (yoga.category === 'Dhana Yoga') color = '#5BBFB5';
          else if (yoga.category === 'Mahapurusha') color = '#E07A5F';

          const glyph = yoga.category === 'Raja Yoga' ? 'రాజ' : yoga.category === 'Dhana Yoga' ? 'ధన' : 'మహా';

          return (
            <div key={i} className="bg-[#090C18]/50 border border-white/10 rounded-xl p-4">
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-[#C9A96E] font-semibold mb-1">
                    {yoga.sanskrit}
                  </div>
                  <h4 className="text-sm font-bold text-[#EDE8E0]">{yoga.name}</h4>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded text-[#EDE8E0] border border-white/20 bg-white/10">
                    {yoga.category}
                  </span>
                </div>
                <div className="w-10 h-10 rounded-full bg-white/10 border border-white/20" />
              </div>

              <div className="w-full h-24 bg-[#050810] rounded-lg border border-white/5 flex items-center justify-center mb-3 relative overflow-hidden">
                <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  <circle cx={50} cy={50} r={40} fill={color} fillOpacity={0.15} />
                  <circle cx={50} cy={50} r={25} fill={color} fillOpacity={0.08} />
                  {yoga.planets.slice(0, 4).map((p, j) => {
                    const angle = (j / Math.max(yoga.planets.length, 1)) * 2 * Math.PI - Math.PI / 2;
                    const px = 50 + 28 * Math.cos(angle);
                    const py = 50 + 28 * Math.sin(angle);
                    return (
                      <circle key={j} cx={px} cy={py} r={4} fill={color} stroke="#fff" strokeWidth="1.5" />
                    );
                  })}
                  <text x={50} y={54} textAnchor="middle" fontSize="14" fill={color} fontWeight="700" opacity={0.9}>
                    {glyph}
                  </text>
                </svg>
              </div>

              <p className="text-[10px] text-[#EDE8E0]/75 leading-relaxed mb-2">{yoga.summary}</p>
              <div className="flex gap-1 text-[9px]">
                {yoga.planets.map((p) => (
                  <span key={p} className="px-1.5 py-0.5 rounded bg-[#090C18] border border-white/10 text-[#EDE8E0]/70">
                    {planetTe(p)}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-[10px] text-[#EDE8E0]/60 text-center leading-relaxed">
        {t(
          'Each yoga is rendered as an artistic painting: central glyph = yoga family, surrounding dots = participating grahas, colour = yoga category.',
          'ప్రతి యోగం ఒక కళాత్మక చిత్రం: కేంద్ర చిహ్నం = యోగ కుటుంబం, చుట్టూ ఉన్న గ్రహాలు = పాల్గొనేవారు, రంగు = యోగ రకం.',
          lang,
        )}
      </p>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/*  4. VISION FORECAST — long-term coloured timeline                  */
/* ------------------------------------------------------------------ */
interface VisionForecastProps {
  chart: CompleteChartResult;
  lang?: AppLanguage;
}

export const VisionForecast: React.FC<VisionForecastProps> = ({ chart, lang = 'te' }) => {
  const dashas: MahadashaPeriod[] = chart.dashas ?? [];
  const now = Date.now();
  const upcoming = dashas.filter((d) => new Date(d.endDate).getTime() > now).slice(0, 6);

  return (
    <div className="bg-[#0C1120] border border-[#C9A96E]/40 rounded-2xl p-6 md:p-8 shadow-xl print-avoid-break">
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
        <div>
          <div className="text-xs uppercase tracking-widest text-[#C9A96E] font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#C9A96E]" />
            {t('Vision Forecast', 'ఐక్య దృష్టి ఫలితాలు', lang)}
          </div>
          <h3 className="text-lg font-bold text-[#EDE8E0] mt-0.5">
            {t('Long-term dasha vision timeline', 'దీర్ఘకాల దశా దృష్టి కాలపరిమితి', lang)}
          </h3>
        </div>
        <Eye className="w-5 h-5 text-[#EDE8E0]/40" />
      </div>

      <div className="relative">
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          {/* SVG లక్షణాల్లో calc() చెల్లదు — నిలువు రేఖను 8%..92% మధ్య వదిలే దృశ్యం */}
          <line
            x1="10"
            y1="8"
            x2="10"
            y2="92"
            stroke="#334155"
            strokeWidth="2"
            strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-4">
          {upcoming.map((d, i) => {
            const isRunning = d.isCurrent;
            const color = PLANET_COLOR[d.lord] ?? PLANET_COLOR['Sun'];
            const progress = isRunning ? 60 : (i / upcoming.length) * 100;
            return (
              <div key={d.lord} className="flex flex-col items-start gap-2">
                <div className="flex items-start gap-2">
                  <div
                    className={`w-2.5 h-2.5 rounded-full ${isRunning ? 'bg-[#C9A96E] animate-pulse' : 'bg-[#EDE8E0]/40'}`}
                  />
                  <span className="text-[10px] font-bold uppercase tracking-wider opacity-60">
                    {d.startDate.slice(0, 7)}
                  </span>
                </div>
                <div className={`px-2.5 py-1.5 rounded-lg ${color.bg} border ${color.border} text-xs font-bold`}>
                  {planetTe(d.lord)}
                </div>
                <span className="text-[10px] text-[#EDE8E0]/70">
                  {d.years} సం · {d.endDate.slice(0, 7)}
                </span>
                <div className="w-full h-1 bg-[#1A1E2C] rounded-full mt-1 overflow-hidden">
                  <div className={`${color.bg.replace('bg-', '')}`} style={{ width: `${Math.min(progress, 100)}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-4 text-[10px] text-[#EDE8E0]/60 text-center leading-relaxed">
        {t(
          'Coloured bands show the sequence of upcoming mahadashas. Glowing dot = currently running. Progress bar = position within the vision horizon.',
          'రంగు బానాలు రాబోయే మహాదశల క్రమాన్ని చూపిస్తాయి. వెలిగే బల్లు = నడిచేది. ప，’రోగ్రెస్ బార్ = దృష్టి రేఖ లో స్థానం.',
          lang,
        )}
      </p>
    </div>
  );
};
