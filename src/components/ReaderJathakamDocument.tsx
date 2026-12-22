import React from 'react';
import { readerGroups, type ReaderReport } from '../reports/readerReport.ts';
import { ReaderAntars, ReaderBirth, ReaderCharts, ReaderCurrentPeriod, ReaderFavourable, ReaderGuidance, ReaderHouseCard, ReaderSpecialFactors, ReaderStrength, ReaderYogas } from './ReaderReportContent.tsx';

export function readerDocumentPages(r: ReaderReport) {
  const t = (en: string, te: string) => r.lang === 'te' ? te : en;
  return [
    { key: 'birth', title: t('Your complete horoscope', 'మీ పూర్తి జాతకం'), content: <ReaderBirth report={r} /> },
    { key: 'charts', title: t('Charts & planetary placements', 'చక్రాలు & గ్రహ స్థానాలు'), content: <ReaderCharts report={r} /> },
    ...readerGroups(r.houses, 3).map((houses, i) => ({ key: `houses-${i}`, title: t(`House reading ${houses[0].number}–${houses.at(-1)!.number}`, `${houses[0].number}–${houses.at(-1)!.number} భావాల పరిశీలన`), content: <>{houses.map((house) => <ReaderHouseCard key={house.number} house={house} lang={r.lang} anchor={false} />)}</> })),
    { key: 'strength', title: t('Planetary strengths', 'గ్రహ బలాలు'), content: <ReaderStrength report={r} /> },
    ...(r.chart.vedicYogas.length ? readerGroups(r.chart.vedicYogas.map((_y, i) => i), 7) : [[]]).map((indices, i) => ({ key: `yogas-${i}`, title: t('Yogas in this chart', 'ఈ జాతకంలోని యోగాలు'), content: <ReaderYogas report={r} indices={indices} /> })),
    { key: 'special', title: t('Special factors & active period', 'ప్రత్యేక అంశాలు & ప్రస్తుత దశ'), content: <><ReaderSpecialFactors report={r} /><ReaderCurrentPeriod report={r} /></> },
    ...readerGroups(r.chart.dashas, 2).map((periods, i) => ({ key: `periods-${i}`, title: t('Dasha & Antardasha calendar', 'దశలు & అంతర్దశల కాలపట్టిక'), content: <>{periods.map((period, j) => <ReaderAntars key={`${period.lord}-${j}`} period={period} lang={r.lang} />)}</> })),
    ...readerGroups(r.favourable.purposes.map((p) => p.id), 2).map((ids, i) => ({ key: `favourable-${i}`, title: t(i ? 'Supportive periods: business & house' : 'Supportive periods: career & marriage', i ? 'అనుకూల కాలాలు: వ్యాపారం & గృహం' : 'అనుకూల కాలాలు: వృత్తి & వివాహం'), content: <ReaderFavourable report={r} purposes={ids} rows={4} /> })),
    { key: 'notes', title: t('Reading notes', 'గమనించాల్సిన విషయాలు'), content: <ReaderGuidance report={r} /> },
  ];
}
export function ReaderJathakamDocument({ report: r }: { report: ReaderReport }) {
  const pages = readerDocumentPages(r);
  return <div className="reader-document" lang={r.lang}>{pages.map((page, i) => <article className="reader-paper" data-reader-page={i + 1} data-page-key={page.key} key={page.key}><header><span>JYOTHISHYAM</span><span>{r.lang === 'te' ? 'పూర్తి జాతకం' : 'Complete horoscope'}</span></header><h1>{page.title}</h1><div className="reader-paper-content">{page.content}</div><footer><span>{r.chart.input.name} · {r.asOf}</span><span>{i + 1} / {pages.length}</span></footer></article>)}</div>;
}
