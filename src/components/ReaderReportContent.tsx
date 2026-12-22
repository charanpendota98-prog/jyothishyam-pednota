import React from 'react';
import { AYANAMSA_METADATA, type MahadashaPeriod } from '../engine/ephemeris.ts';
import type { ReaderHouse, ReaderReport } from '../reports/readerReport.ts';
import { planetName, signName } from '../premium/presentation.ts';
import { ConsultationChart } from './ConsultationChart.tsx';
import { qualifierText, significatorText, touchText, type FavourablePurposeId } from '../engine/favourablePeriodsEngine.ts';

export function ReaderBirth({ report: r }: { report: ReaderReport }) {
  const t = (en: string, te: string) => r.lang === 'te' ? te : en;
  const c = r.chart; const core = r.core;
  const pairs = [
    [t('Name', 'పేరు'), c.input.name], [t('Birth date', 'జన్మ తేదీ'), c.input.date],
    [t('Recorded local time', 'నమోదైన స్థానిక సమయం'), c.input.time], [t('Birthplace', 'జన్మ స్థలం'), c.input.city],
    [t('Lagna', 'లగ్నం'), signName(c.ascendant.signIndex, r.lang)],
    [t('Moon sign', 'జన్మ రాశి'), signName(c.planets.find((p) => p.id === 'Moon')!.d1Sign, r.lang)],
    [t('Nakshatra / pada', 'నక్షత్రం / పాదం'), r.lang === 'te' ? `${core.janmaNakshatramTe} / ${core.janmaPadam}` : `${c.planets.find((p) => p.id === 'Moon')!.nakshatra} / ${core.janmaPadam}`],
    [t('Naming syllable', 'నామాక్షరం'), core.namaAksharamTe],
  ];
  return <><dl className="reader-facts">{pairs.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><h3>{t('Birth Panchanga', 'జన్మ పంచాంగం')}</h3><dl className="reader-facts compact">{[
    [t('Weekday', 'వారం'), r.lang === 'te' ? core.vasaramTe.split(' (')[0] : c.panchanga.vara.name],
    [t('Tithi / fortnight', 'తిథి / పక్షం'), r.lang === 'te' ? `${core.tithiTe.split(' (')[0]} / ${core.pakshamTe.split(' (')[0]}` : `${c.panchanga.tithi.name} / ${c.panchanga.tithi.paksha.split(' (')[0]}`],
    [t('Yoga', 'యోగం'), r.lang === 'te' ? core.yogamTe.split(' (')[0] : c.panchanga.yoga.name],
    [t('Karana', 'కరణం'), r.lang === 'te' ? core.karanamTe.split(' (')[0] : c.panchanga.karana.name],
  ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></>;
}
export function ReaderCharts({ report: r }: { report: ReaderReport }) {
  return <><div className="reader-chart-grid">{(['D1', 'D9', 'D10'] as const).map((division) => <ConsultationChart key={division} chart={r.chart} division={division} lang={r.lang} />)}</div><p className="reader-caption">{r.lang === 'te' ? 'D1: జన్మ రాశి చక్రం · D9: నవాంశం · D10: దశాంశం. భావ సంఖ్యలను కింది గ్రహ పట్టికలో చూడండి.' : 'D1: birth chart · D9: Navamsa · D10: Dasamsa. Computed house numbers appear in the table below.'}</p><div className="reader-table-wrap"><table><caption>{r.lang === 'te' ? 'నవగ్రహ స్థానాలు' : 'Nine planetary placements'}</caption><thead><tr>{(r.lang === 'te' ? ['గ్రహం', 'రాశి', 'అంశం', 'భావం', 'నక్షత్రం / పాదం'] : ['Graha', 'Sign', 'Degree', 'House', 'Nakshatra / pada']).map((title) => <th key={title} scope="col">{title}</th>)}</tr></thead><tbody>{r.core.navagrahaDeepTable.filter((p) => ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'].includes(p.id)).map((p) => <tr key={p.id}><th scope="row">{planetName(p.id, r.lang)}{p.isRetrograde ? ' ℞' : ''}</th><td>{signName(r.chart.planets.find((q) => q.id === p.id)!.d1Sign, r.lang)}</td><td>{p.dms}</td><td>{p.house}</td><td>{r.lang === 'te' ? p.nakshatraTe : r.chart.planets.find((q) => q.id === p.id)!.nakshatra} / {p.pada}</td></tr>)}</tbody></table></div><p className="reader-caption">{r.lang === 'te' ? '℞ గుర్తు వక్రగతిని సూచిస్తుంది. ఇది ఒక్కటే శుభం లేదా అశుభం నిర్ణయించదు.' : '℞ marks retrograde motion; it does not by itself establish a good or bad outcome.'}</p></>;
}
export function ReaderHouseCard({ house, lang, anchor = true }: { house: ReaderHouse; anchor?: boolean; lang: 'en' | 'te' }) {
  return <article className="reader-house" id={anchor ? `reader-house-${house.number}` : undefined}><span className="reader-house-number">{String(house.number).padStart(2, '0')}</span><div><h3>{house.title}</h3><p className="reader-placement">{house.facts}</p><p>{house.reading}</p><p className="reader-practical"><strong>{lang === 'te' ? 'మీరు చేయగలది: ' : 'Practical perspective: '}</strong>{house.practical}</p></div></article>;
}
export function ReaderStrength({ report: r }: { report: ReaderReport }) {
  return <><p>{r.lang === 'te' ? 'ఈ పట్టిక గ్రహ బలాన్ని సాంప్రదాయ కనిష్ఠంతో పోలుస్తుంది. ఇది విజయం, ధనం లేదా ఆరోగ్యానికి శాతం కాదు.' : 'This compares planetary strength with traditional minima. It is not a probability of success, wealth or health.'}</p><div className="reader-table-wrap"><table><thead><tr>{(r.lang === 'te' ? ['గ్రహం', 'బలం (రూపాలు)', 'కనిష్ఠం', 'పోలిక'] : ['Graha', 'Strength (rupas)', 'Minimum', 'Comparison']).map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead><tbody>{r.chart.shadbala.map((row) => <tr key={row.planet}><th scope="row">{planetName(row.planet, r.lang)}</th><td>{row.totalRupas.toFixed(2)}</td><td>{row.requiredRupas.toFixed(2)}</td><td>{row.ratio.toFixed(3)}×</td></tr>)}</tbody></table></div><p className="reader-caption">{r.lang === 'te' ? '1.000× అంటే సాంప్రదాయ కనిష్ఠానికి సమానం. గ్రహ బలాన్ని భావాధిపత్యం, స్థానాలు, దశలతో కలిపి చదవాలి.' : '1.000× equals the traditional minimum. Read strengths with lordship, placements and periods.'}</p></>;
}
export function ReaderYogas({ report: r, indices }: { report: ReaderReport; indices?: number[] }) {
  const yogas = indices ? indices.map((i) => r.chart.vedicYogas[i]) : r.chart.vedicYogas;
  return <><p>{r.lang === 'te' ? 'క్రిందివి గణనలో గుర్తించిన గ్రహ కలయికలు. యోగం పేరు ఒక్కటే ఉద్యోగం, సంపద లేదా ఇతర ఫలితం తప్పకుండా వస్తుందని చెప్పదు.' : 'These are configurations detected in the chart. A yoga name alone cannot guarantee employment, wealth or another event.'}</p>{yogas.length ? <ul className="reader-patterns">{yogas.map((y, i) => <li key={`${y.name}-${i}`}><strong>{y.sanskrit || y.name}</strong><span>{y.planets.map((id) => planetName(id, r.lang)).join(' · ')}</span></li>)}</ul> : <p>{r.lang === 'te' ? 'ఈ గణనలో యోగం గుర్తించబడలేదు. దీనిని ప్రతికూల తీర్పుగా తీసుకోకండి.' : 'No yoga was detected by these rules; this is not an adverse verdict.'}</p>}</>;
}
export function ReaderSpecialFactors({ report: r }: { report: ReaderReport }) {
  return <><h3>{r.lang === 'te' ? 'ప్రత్యేక స్థితుల పరిశీలన' : 'Special chart factors'}</h3><div className="reader-special-factors">{r.core.doshaParikshana.map((item) => <div key={item.nameTe}><strong>{r.lang === 'te' ? item.nameTe.split(' (')[0] : item.nameTe.match(/\(([^)]+)\)/)?.[1] ?? item.nameTe}</strong><p>{item.isPresent === null ? r.lang === 'te' ? 'జన్మ శని స్థితి మాత్రమే; ప్రస్తుత గోచార శని పరీక్ష కాదు.' : 'Natal Saturn context only; current transit Saturn was not assessed.' : item.isPresent ? r.lang === 'te' ? 'గణనలో ఈ సాంప్రదాయ నియమం గుర్తించబడింది. దీన్ని హాని లేదా వైఫల్య హామీగా భావించవద్దు.' : 'This traditional condition was detected; it does not establish harm or failure.' : r.lang === 'te' ? 'వాడిన నియమాల ప్రకారం ఈ స్థితి గుర్తించబడలేదు.' : 'This condition was not detected by the evaluated rules.'}</p></div>)}</div></>;
}
export function ReaderCurrentPeriod({ report: r }: { report: ReaderReport }) {
  return <div className="reader-running"><span>{r.lang === 'te' ? `${r.asOf} · 12:00 UTC నాటికి` : `At ${r.asOf} · 12:00 UTC`}</span><strong>{r.running ? [r.running.maha, r.running.antar, r.running.prat].map((id) => planetName(id, r.lang)).join(' / ') : r.lang === 'te' ? 'ప్రస్తుత దశ అందుబాటులో లేదు' : 'No covered active period'}</strong><p>{r.lang === 'te' ? 'క్రమం: మహాదశ / అంతర్దశ / ప్రత్యంతర్దశ. ఇవి కాల విభాగాలు మాత్రమే; సంఘటనలకు హామీ కాదు.' : 'Order: Mahadasha / Antardasha / Pratyantardasha. These are period divisions, not promised events.'}</p></div>;
}
export function ReaderAntars({ period: p, lang }: { period: MahadashaPeriod; lang: 'en' | 'te' }) {
  return <div className="reader-antar"><h3>{planetName(p.lord, lang)} · {p.startDate} — {p.endDate}</h3><div className="reader-table-wrap"><table><thead><tr>{(lang === 'te' ? ['అంతర్దశ', 'ప్రారంభం', 'ముగింపు'] : ['Subperiod', 'Start', 'End']).map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead><tbody>{p.antardashas.map((a, i) => <tr key={`${a.lord}-${i}`} data-current={a.isCurrent || undefined}><th scope="row">{planetName(a.lord, lang)}{a.isCurrent ? lang === 'te' ? ' · ప్రస్తుతం' : ' · active' : ''}</th><td>{a.startDate}</td><td>{a.endDate}</td></tr>)}</tbody></table></div></div>;
}
export function ReaderGuidance({ report: r }: { report: ReaderReport }) {
  const c = r.chart;
  return <><ul className="reader-notes">{r.notes.map((note) => <li key={note}>{note}</li>)}</ul><h3>{r.lang === 'te' ? 'ఈ జాతకానికి వాడిన వివరాలు' : 'Recorded calculation details'}</h3><dl className="reader-facts compact">{[
    [r.lang === 'te' ? 'జన్మ UTC' : 'Birth UTC', c.utcIso],
    ['Timezone / UTC offset', `${c.input.timezone ?? (r.lang === 'te' ? 'స్థిర offset' : 'Fixed offset')} / ${c.input.tzOffsetHours}`],
    [r.lang === 'te' ? 'అయనాంశ' : 'Ayanamsa', AYANAMSA_METADATA[c.input.ayanamsa].name],
    [r.lang === 'te' ? 'భావ పద్ధతి' : 'House system', c.input.houseSystem === 'whole_sign' ? r.lang === 'te' ? 'రాశికి ఒక భావం (whole sign)' : 'Whole sign' : c.input.houseSystem],
    [r.lang === 'te' ? 'గ్రహ గణన / ఛాయాగ్రహాలు' : 'Calculation / nodes', `${c.calculationMethod} / ${c.nodeSphuta.convention}`],
    [r.lang === 'te' ? 'జన్మ అక్షాంశం / రేఖాంశం' : 'Birth latitude / longitude', `${c.input.lat} / ${c.input.lng}`],
  ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></>;
}

/** అనుకూల కాలాలు — రాబోయే దశ-గోచార సంగమం; సంఘటన హామీ కాదు. */
export function ReaderFavourable({ report: r, purposes, rows = 5 }: { report: ReaderReport; purposes?: FavourablePurposeId[]; rows?: number }) {
  const t = (en: string, te: string) => r.lang === 'te' ? te : en;
  const list = r.favourable.purposes.filter((p) => !purposes || purposes.includes(p.id));
  return <>
    <p>{t('For each topic: upcoming times when the running subperiod and Jupiter’s transit are both traditionally supportive.', 'ప్రతి విషయానికి: నడిచే దశ-భుక్తి, గురు గోచారం రెండూ సాంప్రదాయంగా అనుకూలంగా ఉండే రాబోయే కాలాలు.')}</p>
    {list.map((p) => {
      const convergences = p.convergences.filter((c) => c.phase !== 'past').slice(0, rows);
      const periods = convergences.length ? [] : p.dashaRows.filter((d) => d.phase !== 'past').slice(0, rows);
      return <div className="reader-favourable" key={p.id} data-purpose={p.id}>
        <h3>{r.lang === 'te' ? p.titleTe : p.titleEn}</h3>
        <p className="reader-caption">{t(`Ages ${p.ageFrom}–${p.ageTo} · Relevant planets: `, `వయస్సు ${p.ageFrom}–${p.ageTo} · సంబంధిత గ్రహాలు: `)}{p.significators.map((s) => significatorText(s, p.id, r.lang)).join(' · ')}</p>
        {convergences.length > 0 && <div className="reader-table-wrap"><table><thead><tr>{[t('From – to', 'ఎప్పటి నుంచి – వరకు'), t('Age', 'వయస్సు'), t('Dasha – bhukti', 'దశ – భుక్తి'), t('Jupiter transit', 'గురు గోచారం')].map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead><tbody>{convergences.map((c) => <tr key={`${c.startDate}-${c.antar}`} data-current={c.phase === 'current' || undefined}><th scope="row">{c.startDate} — {c.endDate}</th><td>{c.ageFrom}</td><td>{planetName(c.maha, r.lang)} – {planetName(c.antar, r.lang)}</td><td>{t(`${signName(c.signIndex, r.lang)}, ${c.houseFromMoon} from Moon`, `${signName(c.signIndex, r.lang)} (చంద్రుని నుంచి ${c.houseFromMoon})`)}{c.touches.length ? ` · ${touchText(c.touches, r.lang)}` : ''}</td></tr>)}</tbody></table></div>}
        {!convergences.length && periods.length > 0 && <><p className="reader-caption">{t('No upcoming overlap with Jupiter’s transit in this age range; supportive subperiods are listed instead.', 'ఈ వయస్సు పరిధిలో గురు గోచారంతో కలిసే రాబోయే కాలం లేదు; అనుకూల భుక్తులు చూపుతున్నాం.')}</p><div className="reader-table-wrap"><table><thead><tr>{[t('From – to', 'ఎప్పటి నుంచి – వరకు'), t('Age', 'వయస్సు'), t('Dasha – bhukti', 'దశ – భుక్తి'), t('Significator', 'కార్యసాధకుడు')].map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead><tbody>{periods.map((d) => <tr key={`${d.startDate}-${d.antar}`} data-current={d.phase === 'current' || undefined}><th scope="row">{d.startDate} — {d.endDate}</th><td>{d.ageFrom}</td><td>{planetName(d.maha, r.lang)} – {planetName(d.antar, r.lang)}</td><td>{qualifierText(d, r.lang)}</td></tr>)}</tbody></table></div></>}
        {!convergences.length && !periods.length && <p>{t('No further supportive subperiod falls inside this age range. This is not an adverse verdict.', 'ఈ వయస్సు పరిధిలో ఇకపై అనుకూల భుక్తి లేదు. ఇది ప్రతికూల తీర్పు కాదు.')}</p>}
      </div>;
    })}
    <p className="reader-caption">{t('These are traditionally supportive periods, not a promise of a job, marriage, profit or house, and not a wedding or event date. Age shown is at the start of each period.', 'ఇవి సాంప్రదాయ అనుకూల కాలాలు మాత్రమే — ఉద్యోగం, వివాహం, లాభం లేదా గృహం తప్పక కలుగుతాయనే హామీ కాదు; సంఘటన తేదీ కాదు. వయస్సు ఆ కాలం ప్రారంభ సమయానిది.')}</p>
  </>;
}
