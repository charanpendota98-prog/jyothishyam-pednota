import React, { useMemo } from 'react';
import { CalendarClock } from 'lucide-react';
import type { CompleteChartResult } from '../engine/ephemeris.ts';
import {
  FAVOURABLE_RULE_NOTES,
  computeFavourablePeriods,
  displayDate,
  favourablePlanetName,
  qualifierText,
  significatorText,
  touchText,
  type FavourablePeriodsReport,
  type FavourablePurpose,
  type PeriodPhase,
} from '../engine/favourablePeriodsEngine.ts';
import { TELUGU_RASIS } from '../engine/rasiNames.ts';

const PHASE_TE: Record<PeriodPhase, string> = { past: 'గతం', current: 'ప్రస్తుతం', upcoming: 'రాబోయేది' };

function PhaseBadge({ phase }: { phase: PeriodPhase }) {
  const tone =
    phase === 'current'
      ? 'border-[#5BBFB5] text-[#5BBFB5]'
      : phase === 'upcoming'
        ? 'border-[#C9A96E]/50 text-[#C9A96E]'
        : 'border-white/15 text-[#EDE8E0]/40';
  return <span className={`inline-block rounded border px-1.5 py-0.5 text-[10px] ${tone}`}>{PHASE_TE[phase]}</span>;
}

const range = (start: string, end: string) => `${displayDate(start)} → ${displayDate(end)}`;
const ages = (from: number, to: number) => (from === to ? `${from}` : `${from}–${to}`);

function Head({ cols }: { cols: string[] }) {
  return (
    <thead>
      <tr className="border-b border-white/15 text-[#EDE8E0]/55">
        {cols.map((c) => (
          <th key={c} className="py-2 px-2 text-left font-semibold">{c}</th>
        ))}
      </tr>
    </thead>
  );
}

function PurposeBlock({ purpose }: { purpose: FavourablePurpose }) {
  const open = purpose.convergences.filter((c) => c.phase !== 'past');
  const pastCount = purpose.convergences.length - open.length;
  return (
    <div className="space-y-4 border-t border-white/10 pt-5" data-favourable-purpose={purpose.id}>
      <div>
        <h3 className="text-lg font-bold text-[#C9A96E]">
          {purpose.titleTe} <span className="text-xs font-normal text-[#EDE8E0]/50">{purpose.titleEn} · వయస్సు {purpose.ageFrom}–{purpose.ageTo}</span>
        </h3>
        <p className="mt-1 text-[12px] leading-relaxed text-[#EDE8E0]/75">
          <strong className="text-[#5BBFB5]">కార్యసాధక గ్రహాలు:</strong>{' '}
          {purpose.significators.map((s) => significatorText(s, purpose.id, 'te')).join(' · ')}
        </p>
      </div>

      <div>
        <h4 className="text-[13px] font-bold text-[#EDE8E0]">
          దశ + గురు గోచార సంగమ కాలాలు (ప్రస్తుతం & రాబోయేవి: {open.length}{pastCount ? ` · గతించినవి: ${pastCount}` : ''})
        </h4>
        {open.length ? (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-[11.5px]">
              <Head cols={['కాలం', 'వయస్సు', 'దశ – భుక్తి', 'కార్యసాధకుడు', 'గురు (చంద్రుని నుంచి)', 'భావ స్పర్శ', 'స్థితి']} />
              <tbody>
                {open.map((c) => (
                  <tr key={`${c.startDate}-${c.maha}-${c.antar}`} className="border-b border-white/5">
                    <td className="py-1.5 px-2 font-mono-tabular whitespace-nowrap">{range(c.startDate, c.endDate)}</td>
                    <td className="py-1.5 px-2">{ages(c.ageFrom, c.ageTo)}</td>
                    <td className="py-1.5 px-2">{favourablePlanetName(c.maha, 'te')} – {favourablePlanetName(c.antar, 'te')}</td>
                    <td className="py-1.5 px-2">{qualifierText(c, 'te')}</td>
                    <td className="py-1.5 px-2">{c.houseFromMoon}వ ({TELUGU_RASIS[c.signIndex].nameTe})</td>
                    <td className="py-1.5 px-2">{touchText(c.touches, 'te')}</td>
                    <td className="py-1.5 px-2"><PhaseBadge phase={c.phase} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-1 text-[12px] text-[#EDE8E0]/60">ఈ వయస్సు పరిధిలో ఇకపై దశ-గోచార సంగమం లేదు; కింది దశ-భుక్తి పట్టిక చూడండి. ఇది ప్రతికూల తీర్పు కాదు.</p>
        )}
      </div>

      <div>
        <h4 className="text-[13px] font-bold text-[#EDE8E0]">అనుకూల దశ-భుక్తులు ({purpose.dashaRows.length})</h4>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-[11.5px]">
            <Head cols={['దశ', 'భుక్తి', 'ప్రారంభం → ముగింపు', 'వయస్సు', 'కార్యసాధకుడు', 'స్థితి']} />
            <tbody>
              {purpose.dashaRows.map((r) => (
                <tr key={`${r.maha}-${r.antar}-${r.startDate}`} className={`border-b border-white/5 ${r.phase === 'past' ? 'text-[#EDE8E0]/45' : ''}`}>
                  <td className="py-1.5 px-2">{favourablePlanetName(r.maha, 'te')}</td>
                  <td className="py-1.5 px-2">{favourablePlanetName(r.antar, 'te')}</td>
                  <td className="py-1.5 px-2 font-mono-tabular whitespace-nowrap">{range(r.startDate, r.endDate)}</td>
                  <td className="py-1.5 px-2">{ages(r.ageFrom, r.ageTo)}</td>
                  <td className="py-1.5 px-2">{qualifierText(r, 'te')}</td>
                  <td className="py-1.5 px-2"><PhaseBadge phase={r.phase} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/** ఒకే గురు గోచార పట్టిక — ప్రతి విషయానికి భావ స్పర్శ కాలమ్. */
function JupiterTable({ report }: { report: FavourablePeriodsReport }) {
  const byStart = new Map<string, { start: string; end: string; houseFromMoon: number; signIndex: number; ageFrom: number; ageTo: number; phase: PeriodPhase }>();
  for (const p of report.purposes) {
    for (const w of p.jupiterWindows) {
      byStart.set(w.startDate, { start: w.startDate, end: w.endDate, houseFromMoon: w.houseFromMoon, signIndex: w.signIndex, ageFrom: w.ageFrom, ageTo: w.ageTo, phase: w.phase });
    }
  }
  const rows = [...byStart.values()].sort((a, b) => a.start.localeCompare(b.start));
  return (
    <div className="border-t border-white/10 pt-5">
      <h3 className="text-lg font-bold text-[#C9A96E]">గురు గోచార అనుకూల కాలాలు ({rows.length})</h3>
      <p className="mt-1 text-[12px] text-[#EDE8E0]/60">జన్మ చంద్ర రాశి ({TELUGU_RASIS[report.moonSignIndex].nameTe}) నుంచి 2, 5, 7, 9, 11 స్థానాలలో గురు సంచారం. ప్రతి కాలమ్‌లో ఆ విషయపు భావాన్ని గురువు తాకుతున్నాడో చూపాము.</p>
      <div className="mt-2 overflow-x-auto">
        <table className="w-full text-[11.5px]">
          <Head cols={['కాలం', 'వయస్సు', 'గురు రాశి', ...report.purposes.map((p) => p.titleTe.split(' ')[0]), 'స్థితి']} />
          <tbody>
            {rows.map((row) => (
              <tr key={row.start} className={`border-b border-white/5 ${row.phase === 'past' ? 'text-[#EDE8E0]/45' : ''}`}>
                <td className="py-1.5 px-2 font-mono-tabular whitespace-nowrap">{range(row.start, row.end)}</td>
                <td className="py-1.5 px-2">{ages(row.ageFrom, row.ageTo)}</td>
                <td className="py-1.5 px-2">{TELUGU_RASIS[row.signIndex].nameTe} ({row.houseFromMoon}వ)</td>
                {report.purposes.map((p) => {
                  const w = p.jupiterWindows.find((x) => x.startDate === row.start);
                  return <td key={p.id} className="py-1.5 px-2">{w ? touchText(w.touches, 'te') : '·'}</td>;
                })}
                <td className="py-1.5 px-2"><PhaseBadge phase={row.phase} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function FavourablePeriodsChapter({ chart }: { chart: CompleteChartResult }) {
  const report = useMemo(() => computeFavourablePeriods(chart), [chart]);
  return (
    <div className="bg-[#0F1326] border border-white/15 rounded-lg p-5 md:p-7 space-y-6 print-page-break" data-chapter="favourable_periods">
      <div className="border-b border-white/10 pb-4">
        <div className="text-xs uppercase tracking-widest text-[#C9A96E] font-semibold flex items-center gap-2">
          <CalendarClock className="w-4 h-4" /> అధ్యాయం 12 · అనుకూల కాలాలు (Favourable Periods)
        </div>
        <h2 className="text-xl md:text-2xl font-bold text-[#EDE8E0] mt-1">
          వృత్తి, వివాహం, వ్యాపారం, గృహ నిర్మాణం — దశ-భుక్తి & గురు గోచార అనుకూల కాలాలు
        </h2>
        <ul className="mt-3 list-disc pl-5 space-y-1 text-[11.5px] leading-relaxed text-[#EDE8E0]/65">
          {FAVOURABLE_RULE_NOTES.te.map((note) => <li key={note}>{note}</li>)}
        </ul>
      </div>
      {report.purposes.map((p) => <PurposeBlock key={p.id} purpose={p} />)}
      <JupiterTable report={report} />
    </div>
  );
}
