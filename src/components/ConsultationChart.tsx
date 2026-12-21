import React from 'react';
import type { CompleteChartResult } from '../engine/ephemeris.ts';
import { TELUGU_PLANETS } from '../engine/teluguJathakam.ts';
import { signName } from '../premium/presentation.ts';

export function ConsultationChart({ chart, division, lang }: { chart: CompleteChartResult; division: 'D1' | 'D9' | 'D10'; lang: 'te' | 'en' }) {
  const key = division === 'D1' ? 'd1Sign' : division === 'D9' ? 'd9Sign' : 'd10Sign';
  const lagna = division === 'D1' ? chart.ascendant.signIndex : chart.ascendant[key as 'd9Sign' | 'd10Sign'];
  const layout = [11, 0, 1, 2, 10, null, null, 3, 9, null, null, 4, 8, 7, 6, 5];
  const planets = chart.planets.filter((p) => ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'].includes(p.id));
  return <div className="consultation-chart" role="img" aria-label={`${division} ${lang === 'te' ? 'దక్షిణ భారత చక్రం' : 'South Indian chart'}`}>
    {layout.map((sign, i) => sign === null ? null : <div key={sign} className={`consultation-chart-cell ${sign === lagna ? 'is-lagna' : ''}`} style={{ gridColumn: i % 4 + 1, gridRow: Math.floor(i / 4) + 1 }}>
      <span className="consultation-chart-sign">{signName(sign, lang).split(' ')[0]}</span>
      <div>{sign === lagna && <b className="consultation-chart-lagna">{lang === 'te' ? 'ల' : 'As'}</b>}{planets.filter((p) => p[key] === sign).map((p) => <span key={p.id} title={p.id}>{lang === 'te' ? TELUGU_PLANETS[p.id]?.shortTe ?? p.id.slice(0, 2) : p.id.slice(0, 2)}{p.isRetrograde ? 'ᴿ' : ''}</span>)}</div>
    </div>)}
    <div className="consultation-chart-center"><strong>{division}</strong><span>{division === 'D1' ? lang === 'te' ? 'రాశి' : 'Rasi' : division === 'D9' ? lang === 'te' ? 'నవాంశ' : 'Navamsa' : lang === 'te' ? 'దశాంశ' : 'Dasamsa'}</span><small>{signName(lagna, lang)}</small></div>
  </div>;
}
