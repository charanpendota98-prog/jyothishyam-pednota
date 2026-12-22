/**
 * FavourablePeriodsPrintPage.tsx — ముద్రణ గ్రంథంలో "అనుకూల కాలాలు" పుట
 * ---------------------------------------------------------------------------
 * ఎగుమతి ప్రతి పుటనూ ఒకే A4 లో పట్టేలా కుదిస్తుంది, కాబట్టి ప్రతి విషయానికి
 * రాబోయే కొన్ని కాలాలే; పూర్తి పట్టిక తెరపై "సంపూర్ణ జాతకం" అధ్యాయంలో ఉంటుంది.
 */
import React from 'react';
import {
  FAVOURABLE_RULE_NOTES,
  favourablePlanetName,
  qualifierText,
  significatorText,
  touchText,
  type FavourablePeriodsReport,
} from '../engine/favourablePeriodsEngine.ts';
import { TELUGU_RASIS } from '../engine/rasiNames.ts';

const ROWS = 6;

export const FavourablePeriodsPrintPage: React.FC<{
  report: FavourablePeriodsReport;
  id: string;
  header: React.ReactNode;
}> = ({ report, id, header }) => (
  <section id={id} className="classical-grantha-page print-page-break bg-[#FFFEFA] border-[3px] border-double border-[#7A1818] p-5 sm:p-7 shadow-xl">
    {header}

    <div className="border border-[#8B6914] bg-[#FBF6E9] p-2 mb-2 text-[9px] leading-relaxed text-justify">
      <strong className="text-[#7A1818]">ఈ పుట ఏమి ఇస్తుంది: </strong>
      నడిచే దశ-భుక్తి, గోచార గురువు రెండూ సాంప్రదాయంగా అనుకూలంగా ఉండే రాబోయే కాలాలు —
      వృత్తి, వివాహం, వ్యాపారం, గృహ యోగం విడివిడిగా. “వయస్సు” ఆ కాలం ప్రారంభ సమయానిది.
    </div>

    {report.purposes.map((p) => {
      const windows = p.convergences.filter((c) => c.phase !== 'past').slice(0, ROWS);
      const periods = windows.length ? [] : p.dashaRows.filter((d) => d.phase !== 'past').slice(0, ROWS);
      return (
        <div key={p.id} data-purpose={p.id} className="mb-2">
          <div className="text-[10.5px] font-bold text-[#7A1818] border-b border-[#8B6914]/60">{p.titleTe} (వయస్సు {p.ageFrom}–{p.ageTo})</div>
          <div className="text-[8.5px] leading-snug text-[#5C3A21] mb-0.5">
            సంబంధిత గ్రహాలు: {p.significators.map((s) => significatorText(s, p.id, 'te')).join(' · ')}
          </div>
          {windows.length || periods.length ? (
            <table className="w-full border-collapse border border-[#8B6914] text-[8px] leading-tight">
              <thead>
                <tr className="bg-[#FBF0D9] text-[#7A1818]">
                  {['ఎప్పటి నుంచి – వరకు', 'వయస్సు', 'దశ – భుక్తి', windows.length ? 'గురు గోచారం (చంద్రుని నుంచి)' : 'కార్యసాధకుడు'].map((h) => (
                    <th key={h} className="border border-[#8B6914] px-1 py-0.5 text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {windows.map((c) => (
                  <tr key={`${c.startDate}-${c.antar}`} className={c.phase === 'current' ? 'bg-[#FBF6E9] font-semibold' : undefined}>
                    <td className="border border-[#8B6914] px-1 py-0.5 font-mono whitespace-nowrap">{c.startDate} — {c.endDate}</td>
                    <td className="border border-[#8B6914] px-1 py-0.5 text-center">{c.ageFrom}</td>
                    <td className="border border-[#8B6914] px-1 py-0.5">{favourablePlanetName(c.maha, 'te')} – {favourablePlanetName(c.antar, 'te')}</td>
                    <td className="border border-[#8B6914] px-1 py-0.5">{TELUGU_RASIS[c.signIndex].nameTe} ({c.houseFromMoon}){c.touches.length ? ` · ${touchText(c.touches, 'te')}` : ''}</td>
                  </tr>
                ))}
                {periods.map((d) => (
                  <tr key={`${d.startDate}-${d.antar}`} className={d.phase === 'current' ? 'bg-[#FBF6E9] font-semibold' : undefined}>
                    <td className="border border-[#8B6914] px-1 py-0.5 font-mono whitespace-nowrap">{d.startDate} — {d.endDate}</td>
                    <td className="border border-[#8B6914] px-1 py-0.5 text-center">{d.ageFrom}</td>
                    <td className="border border-[#8B6914] px-1 py-0.5">{favourablePlanetName(d.maha, 'te')} – {favourablePlanetName(d.antar, 'te')}</td>
                    <td className="border border-[#8B6914] px-1 py-0.5">{qualifierText(d, 'te')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-[8.5px]">ఈ వయస్సు పరిధిలో ఇకపై అనుకూల భుక్తి లేదు. ఇది ప్రతికూల తీర్పు కాదు.</div>
          )}
        </div>
      );
    })}

    <div className="border-t border-[#8B6914] pt-1 text-[8px] leading-snug text-[#5C3A21]">
      {FAVOURABLE_RULE_NOTES.te.map((n) => <div key={n.slice(0, 24)}>• {n}</div>)}
    </div>
  </section>
);
