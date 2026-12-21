import React from 'react';
import type { PremiumConsultation, DomainBrief } from '../premium/consultationEngine.ts';
import { chainText, planetName, signName, toneText, nakshatraName, changedFactors } from '../premium/presentation.ts';
import { ConsultationChart } from './ConsultationChart.tsx';

export const CONSULTATION_PDF_PAGES = 5;
export const CONSULTATION_PAGE_TITLES = ['Consultation overview', 'Career and relationships', 'Learning and home', 'Monthly observations', 'Time sensitivity and methodology'];

export function PremiumConsultationDocument({ report }: { report: PremiumConsultation }) {
  const lang = report.lang;
  const t = (en: string, te: string) => lang === 'te' ? te : en;
  const c = report.chart;
  const moon = c.planets.find((p) => p.id === 'Moon')!;
  function page(number: number, title: string, children: React.ReactNode) {
    return <article className="premium-paper-page" data-premium-page={number} key={number}>
      <header className="premium-paper-masthead"><span>JYOTHISHYAM</span><span>{t('PRIVATE CONSULTATION', 'వ్యక్తిగత సంప్రదింపు నివేదిక')}</span></header>
      <div className="premium-paper-kicker">{String(number).padStart(2, '0')} / {t('CONSULTATION BRIEFING', 'సంప్రదింపు సంక్షిప్త నివేదిక')}</div>
      <h1>{title}</h1>
      <div className="premium-paper-content">{children}</div>
      <footer className="premium-paper-footer"><span>{c.input.name} · {report.asOf} · v{report.version}</span><span>{number} / {CONSULTATION_PDF_PAGES}</span></footer>
    </article>;
  }
  function domainCard(domain: DomainBrief) {
    return <section className="premium-paper-domain" key={domain.id}>
      <div className="premium-paper-domain-title"><h2>{domain.name[lang]}</h2><span>{toneText(domain.balance, lang)}</span></div>
      <p>{domain.summary[lang]}</p>
      <div className="premium-paper-facts">{t('Houses', 'భావాలు')}: {domain.houses.join(', ')} · {planetName(domain.lord, lang)} · {domain.varga}: {signName(domain.vargaSign, lang)}</div>
      {domain.evidenceIds.map((id) => { const e = report.evidence.find((e) => e.id === id)!; return <div className="premium-paper-evidence" key={id}><strong>{e.label[lang]}</strong><p>{e.detail[lang]}</p><small>{e.id} · {e.source}</small></div>; })}
    </section>;
  }
  return <div className="premium-paper-document" lang={lang}>
    {page(1, t('Your chart. In perspective.', 'మీ జాతకం. ఒక సమగ్ర దృక్కోణం.'), <>
      <div className="premium-paper-identity"><h2>{c.input.name}</h2><p>{c.input.date} · {c.input.time} · {c.input.city}</p><p>{t('Birth UTC', 'జన్మ UTC')}: {c.utcIso} · {c.input.timezone ?? `UTC ${c.input.tzOffsetHours >= 0 ? '+' : ''}${c.input.tzOffsetHours}`}</p></div>
      <div className="premium-paper-triptych">{(['D1', 'D9', 'D10'] as const).map((division) => <ConsultationChart key={division} chart={c} division={division} lang={lang} />)}</div>
      <div className="premium-paper-facts">{t('Ascendant', 'లగ్నం')}: {signName(c.ascendant.signIndex, lang)} · {t('Moon', 'చంద్రుడు')}: {signName(moon.d1Sign, lang)} · {nakshatraName(moon.nakshatra, lang)}, {t('pada', 'పాదం')} {moon.pada}</div>
      <h2>{t('At the selected analysis instant', 'ఎంచుకున్న విశ్లేషణ సమయానికి')}</h2><p><strong>{chainText(report.chain, lang)}</strong></p><p>{report.referenceUtcIso} · {t('Mahadasha / Antardasha / Pratyantardasha', 'మహాదశ / అంతర్దశ / ప్రత్యంతర్దశ')}</p>
      <div className="premium-paper-domain-grid">{report.domains.map((domain) => <div key={domain.id}><strong>{domain.name[lang]}</strong><p>{toneText(domain.balance, lang)}</p></div>)}</div>
      <h2>{t('Reading guide', 'పఠన సూచిక')}</h2><ol><li>02 · {t('Career & relationships: facts and interpretation', 'వృత్తి & సంబంధాలు: ఆధారాలు, వ్యాఖ్యానం')}</li><li>03 · {t('Learning & home: facts and interpretation', 'విద్య & గృహం: ఆధారాలు, వ్యాఖ్యానం')}</li><li>04 · {t('Monthly dasha / transit observations', 'నెలవారీ దశ / గోచార పరిశీలనలు')}</li><li>05 · {t('Birth-time sensitivity, settings and limits', 'జన్మసమయ సున్నితత్వం, గణన పద్ధతి, పరిమితులు')}</li></ol>
      <p className="premium-paper-note">{t('This five-page consultation briefing complements the full Jathakam Book; it does not replace it. Indicator labels are rule summaries, not event probabilities.', 'ఈ ఐదు పుటల సంక్షిప్త సంప్రదింపు నివేదిక పూర్తి జాతక మహాగ్రంథానికి అదనం; దానికి ప్రత్యామ్నాయం కాదు. సూచికలు నియమాల సారాంశాలు మాత్రమే; సంఘటనల సంభావ్యత శాతాలు కావు.')}</p>
    </>)}
    {page(2, t('Work & connection', 'వృత్తి & సంబంధాలు'), <>{report.domains.slice(0, 2).map(domainCard)}</>)}
    {page(3, t('Growth & foundations', 'విద్య & గృహ పునాదులు'), <>{report.domains.slice(2, 4).map(domainCard)}</>)}
    {page(4, t('Your year, one observation at a time', 'ఏడాది కాలరేఖ — నెలవారీ పరిశీలనలు'), <>
      <p>{t('Each row describes only its sample instant at 12:00 UTC. The interval column groups the briefing; it does not certify conditions throughout the interval.', 'ప్రతి వరుస 12:00 UTC నాటి ఒక నమూనా సమయానికి మాత్రమే. ఇచ్చిన కాల విభాగం నివేదిక క్రమం కోసం; ఆ కాలమంతా ఇదే స్థితి ఉంటుందని ధృవీకరణ కాదు.')}</p>
      <table><thead><tr><th>{t('Sample date', 'నమూనా తేదీ')}</th><th>{t('Running periods', 'దశా క్రమం')}</th><th>{t('Jupiter / Saturn from Moon', 'చంద్రుని నుంచి గురు / శని')}</th><th>{t('Good / blocked / caution', 'అనుకూల / వేధ / జాగ్రత్త')}</th></tr></thead><tbody>{report.timeline.map((month) => <tr key={month.sampleISO}><td>{month.intervalStart}</td><td>{chainText(month.chain, lang)}</td><td>{month.transits.find((p) => p.id === 'Jupiter')!.houseFromMoon} / {month.transits.find((p) => p.id === 'Saturn')!.houseFromMoon}</td><td>{month.good} / {month.blocked} / {month.caution}</td></tr>)}</tbody></table>
      <h2>{t('How to read the counts', 'ఈ సంఖ్యలను ఎలా చదవాలి')}</h2><p>{t('The nine traditional grahas are classified using classical favourable houses from the natal Moon and paired vedha houses. Counts always sum to nine. Sun/Saturn and Moon/Mercury do not obstruct one another.', 'నవగ్రహాలకు జన్మ చంద్రుని నుంచి అనుకూల స్థానాలు, సంబంధిత వేధ స్థానాల నియమాలు వాడబడ్డాయి. మూడు సంఖ్యల మొత్తం తొమ్మిది. సూర్య–శని, చంద్ర–బుధ జంటలు పరస్పరం వేధించవు.')}</p>
      <p>{t('Saturn at the first observation', 'మొదటి పరిశీలనలో శని')}: {report.timeline[0].sadeSatiPhase ? `${t('Sade Sati phase', 'ఏలినాటి శని దశ')} ${report.timeline[0].sadeSatiPhase}` : report.timeline[0].ashtamaShani ? t('Eighth from natal Moon', 'జన్మ చంద్రుని నుంచి ఎనిమిదవ స్థానం') : t('Not in the 12th, 1st, 2nd or 8th from natal Moon', 'జన్మ చంద్రుని నుంచి 12, 1, 2 లేదా 8 స్థానాల్లో లేదు')}.</p>
      <p className="premium-paper-note">{t('A dasha link is a traditional contextual association, not proof of an event. Absence of a period means no covered active dasha; the first period is never substituted.', 'దశా సంబంధం సాంప్రదాయ సందర్భ సంబంధం మాత్రమే; సంఘటనకు రుజువు కాదు. దశ లేనప్పుడు గణన పరిధిలో ప్రస్తుత దశ లేదు; మొదటి దశను ప్రత్యామ్నాయంగా చూపలేదు.')}</p>
    </>)}
    {page(5, t('Precision, sensitivity & limits', 'సమయ సున్నితత్వం & పరిమితులు'), <>
      <p>{t('Actual birth instants were shifted by −5, −1, 0, +1 and +5 minutes, preserving timezone transitions. These are samples, not rectification.', 'నిజమైన జన్మ UTC క్షణానికి −5, −1, 0, +1, +5 నిమిషాల మార్పులతో, timezone మార్పులను కాపాడుతూ పరిశీలించాం. ఇవి నమూనాలు మాత్రమే; జన్మసమయ శుద్ధి కాదు.')}</p>
      <table><thead><tr><th>± min</th><th>{t('Local time / offset', 'స్థానిక సమయం / offset')}</th><th>D1 / D9 / D10 {t('Lagna', 'లగ్నం')}</th><th>{t('Moon / changes', 'చంద్రుడు / మార్పులు')}</th></tr></thead><tbody>{report.sensitivity.map((sample) => <tr key={sample.deltaMinutes}><td>{sample.deltaMinutes > 0 ? '+' : ''}{sample.deltaMinutes}</td><td>{sample.localDate}<br />{sample.localTime} / {sample.offsetHours}</td><td>{[sample.lagna, sample.d9Lagna, sample.d10Lagna].map((index) => signName(index, lang)).join(' / ')}</td><td>{nakshatraName(sample.moonNakshatra, lang)} · {sample.moonPada}<br />{changedFactors(sample.changed, lang) || '—'}</td></tr>)}</tbody></table>
      <div className="premium-paper-facts">{c.input.ayanamsa} · {c.input.houseSystem} · {c.calculationMethod} · {c.nodeSphuta.convention} node · {t('Analysis', 'విశ్లేషణ')}: {report.referenceUtcIso}</div>
      <h2>{t('Internal checks', 'అంతర్గత తనిఖీలు')}: {report.checks.filter((c) => c.ok).length}/{report.checks.length}</h2>
      <div className="premium-paper-checks">{report.checks.map((check) => <div key={check.id}>✓ {lang === 'te' ? check.nameTe : check.name}</div>)}</div>
      <h2>{t('Responsible interpretation', 'బాధ్యతాయుత పరిశీలన')}</h2>{report.warnings.map((warning, i) => <p className="premium-paper-warning" key={i}>• {warning[lang]}</p>)}
      <p className="premium-paper-note">{t('The same immutable consultation result supplies the screen, JSON and PDF. Integrity checks validate internal representation, not independent source editions or prediction accuracy. Generated', 'తెర, JSON, PDFలకు ఒకే consultation ఫలితం వాడబడింది. తనిఖీలు అంతర్గత గణన సమగ్రతకు మాత్రమే; మూల గ్రంథ సంచికలు లేదా భవిష్యవాణి ఖచ్చితత్వానికి కాదు. రూపొందించిన సమయం')}: {report.generatedAt}</p>
    </>)}
  </div>;
}
