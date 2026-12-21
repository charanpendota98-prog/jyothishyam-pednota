import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, Bot, Check, Download, FileText, Fingerprint, Layers, Loader2, Orbit, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';
import type { BirthInput, ZodiacTradition } from '../engine/ephemeris.ts';
import type { AppLanguage } from '../engine/teluguJathakam.ts';
import type { DomainId, PremiumConsultation } from '../premium/consultationEngine.ts';
import { chainText, planetName, signName, toneText, nakshatraName, changedFactors } from '../premium/presentation.ts';
import { ConsultationChart } from './ConsultationChart.tsx';
import { PremiumConsultationDocument, CONSULTATION_PDF_PAGES } from './PremiumConsultationDocument.tsx';

type View = 'overview' | 'timeline' | 'sensitivity' | 'evidence';
interface Props { input: BirthInput; tradition: ZodiacTradition; lang: AppLanguage; onOpenBook: () => void; onOpenAgents: () => void; onEditProfile: () => void }
export function PremiumConsultationView({ input, tradition, lang, onOpenBook, onOpenAgents, onEditProfile }: Props) {
  const t = (en: string, te: string) => lang === 'te' ? te : en;
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [report, setReport] = useState<PremiumConsultation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [view, setView] = useState<View>('overview');
  const [domain, setDomain] = useState<DomainId>('career');
  const [month, setMonth] = useState(0);
  const [preview, setPreview] = useState(false);
  const [pdf, setPdf] = useState<{ page: number; total: number } | null>(null);
  const [scale, setScale] = useState<2 | 3>(2);
  const request = useRef<AbortController | null>(null);
  const exportAbort = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const paper = useRef<HTMLDivElement>(null);
  const fingerprint = JSON.stringify({ input, tradition, lang, asOf });
  useEffect(() => {
    sequence.current++; request.current?.abort(); exportAbort.current?.abort();
    setReport(null); setError(''); setBusy(false); setPdf(null); setPreview(false); setMonth(0);
    return () => { sequence.current++; request.current?.abort(); exportAbort.current?.abort(); };
  }, [fingerprint]);

  async function generate() {
    request.current?.abort();
    const abort = new AbortController(); request.current = abort;
    const ticket = ++sequence.current;
    setBusy(true); setReport(null); setError(''); setPreview(false);
    const timer = window.setTimeout(() => abort.abort(), 60_000);
    try {
      const response = await fetch('/api/premium/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: abort.signal, body: JSON.stringify({ input, tradition, asOf, lang }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? t('Could not prepare the consultation.', 'సంప్రదింపు నివేదిక సిద్ధం చేయలేకపోయాం.'));
      if (ticket === sequence.current) { setReport(data); setView('overview'); setMonth(0); }
    } catch (e) {
      if (ticket === sequence.current) setError(abort.signal.aborted ? t('The request timed out. Please retry.', 'అభ్యర్థన సమయం మించిపోయింది. మళ్లీ ప్రయత్నించండి.') : e instanceof Error ? e.message : t('Server unavailable. Please retry.', 'సర్వర్ అందుబాటులో లేదు. మళ్లీ ప్రయత్నించండి.'));
    } finally { window.clearTimeout(timer); if (ticket === sequence.current) setBusy(false); }
  }
  function cancelRequest() { sequence.current++; request.current?.abort(); setBusy(false); }
  async function downloadPdf() {
    if (!report || !paper.current || pdf) return;
    const ticket = sequence.current;
    const abort = new AbortController(); exportAbort.current = abort;
    setError(''); setPdf({ page: 0, total: CONSULTATION_PDF_PAGES });
    try {
      const { exportPremiumConsultationPdf } = await import('../utils/premiumPdfExporter.ts');
      await exportPremiumConsultationPdf(paper.current, report, (page, total) => { if (ticket === sequence.current) setPdf({ page, total }); }, abort.signal, scale);
    } catch (e) {
      if (ticket === sequence.current && !abort.signal.aborted) setError(e instanceof Error ? e.message : t('PDF export failed. You can retry or export JSON.', 'PDF ఎగుమతి విఫలమైంది. మళ్లీ ప్రయత్నించండి లేదా JSON ఎగుమతి చేయండి.'));
    } finally { if (ticket === sequence.current) setPdf(null); }
  }
  function downloadJson() {
    if (!report) return;
    const url = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `jyothishyam-consultation-${report.asOf}-${report.lang}.json`; a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const selected = report?.domains.find((d) => d.id === domain) ?? report?.domains[0];
  const snapshot = report?.timeline[month];
  const moon = report?.chart.planets.find((p) => p.id === 'Moon');
  const tabs: { id: View; name: string; icon: React.ReactNode }[] = [
    { id: 'overview', name: t('Consultation', 'సంప్రదింపు'), icon: <Layers /> },
    { id: 'timeline', name: t('12-month lens', '12 నెలల దృక్కోణం'), icon: <Orbit /> },
    { id: 'sensitivity', name: t('Time sensitivity', 'సమయ సున్నితత్వం'), icon: <Fingerprint /> },
    { id: 'evidence', name: t('Evidence & checks', 'ఆధారాలు & తనిఖీలు'), icon: <ShieldCheck /> },
  ];
  return <div className="premium-workspace">
    <section className="premium-hero">
      <div className="premium-hero-copy"><div className="premium-eyebrow"><span /> JYOTHISHYAM / CONSULTATION EDITION</div>
        <h1>{t('A clearer view of your chart.', 'మీ జాతకానికి మరింత స్పష్టమైన దృక్కోణం.')}</h1>
        <p>{t('Natal promise. Period context. Transit perspective. A personal briefing with the evidence kept in view.', 'జన్మస్థితులు. దశా సందర్భం. గోచార దృక్కోణం. ప్రతి పరిశీలన వెనుక ఆధారాలను చూపించే వ్యక్తిగత నివేదిక.')}</p>
        <div className="premium-hero-tags"><span><Check />{t('One calculation record', 'ఒకే గణన ఫలితం')}</span><span><Check />{t('Self-hosted Telugu fonts', 'స్థానిక తెలుగు ఫాంట్లు')}</span><span><Check />{t('No AI key required', 'AI key అవసరం లేదు')}</span></div>
      </div>
      <div className="premium-orbit" aria-hidden="true"><svg viewBox="0 0 240 240"><circle cx="120" cy="120" r="105" /><circle cx="120" cy="120" r="81" /><circle cx="120" cy="120" r="52" /><path d="M15 120h210M120 15v210M46 46l148 148M46 194L194 46" /><circle cx="120" cy="15" r="5" /><circle cx="201" cy="120" r="4" /><circle cx="83" cy="157" r="3" /><text x="120" y="117" textAnchor="middle">J</text><text x="120" y="140" textAnchor="middle">CONSULTATION</text></svg></div>
    </section>

    <section className="premium-controls">
      <div className="premium-profile"><span className="premium-profile-monogram">{input.name.trim().slice(0, 1) || 'J'}</span><div><span className="premium-eyebrow">{t('ACTIVE BIRTH PROFILE', 'ఎంచుకున్న జన్మ వివరాలు')}</span><h2>{input.name}</h2><p>{input.date} · {input.time} · {input.city}</p><button className="premium-edit-profile" disabled={Boolean(pdf)} onClick={onEditProfile}>{t('Edit birth details', 'జన్మ వివరాలు సవరించండి')} →</button></div></div>
      <form onSubmit={(e) => { e.preventDefault(); if (!busy && !pdf && tradition === 'vedic') void generate(); }}>
        <label htmlFor="premium-asof">{t('Analysis date · 12:00 UTC', 'విశ్లేషణ తేదీ · 12:00 UTC')}<input id="premium-asof" type="date" min="1800-01-01" max="2200-12-31" value={asOf} required disabled={Boolean(pdf)} onChange={(e) => setAsOf(e.target.value)} /></label>
        <button type="submit" className="premium-button primary" disabled={busy || Boolean(pdf) || tradition !== 'vedic'}>{busy ? <Loader2 className="animate-spin" /> : report ? <RefreshCw /> : <Sparkles />}{busy ? t('Preparing…', 'సిద్ధమవుతోంది…') : report ? t('Refresh briefing', 'నివేదిక నవీకరణ') : t('Prepare consultation', 'నివేదిక సిద్ధం చేయండి')}</button>
        {busy && <button type="button" className="premium-button subtle" onClick={cancelRequest}><X />{t('Cancel request', 'అభ్యర్థన రద్దు')}</button>}
      </form>
    </section>
    {tradition !== 'vedic' && <p className="premium-notice" role="alert">{t('Choose Vedic in the workspace for this consultation. Your selected tradition will never be silently changed.', 'ఈ సంప్రదింపు కోసం workspaceలో వైదిక సంప్రదాయాన్ని ఎంచుకోండి. మీరు ఎంచుకున్న సంప్రదాయాన్ని నిశ్శబ్దంగా మార్చము.')}</p>}
    {error && <p className="premium-error" role="alert">{error}</p>}
    {busy && <div className="premium-loading" role="status"><Loader2 className="animate-spin" /><div><strong>{t('Building your consultation record', 'మీ సంప్రదింపు నివేదిక సిద్ధమవుతోంది')}</strong><p>{t('Calculating natal context, monthly observations and five birth-time samples. No external AI calls.', 'జన్మస్థితులు, నెలవారీ పరిశీలనలు, ఐదు జన్మసమయ నమూనాలు గణించబడుతున్నాయి. బాహ్య AI కాల్స్ లేవు.')}</p></div></div>}

    {!report && !busy && <section className="premium-empty"><div className="premium-empty-icon"><Orbit /></div><h2>{t('Depth, with a visible method.', 'లోతైన పరిశీలన. స్పష్టమైన గణన పద్ధతి.')}</h2><p>{t('Prepare a consultation for the selected profile. Get three charts, four focused domains, a monthly observation calendar and a five-page exportable briefing.', 'ఎంచుకున్న జాతకానికి మూడు చక్రాలు, నాలుగు ప్రధాన రంగాలు, నెలవారీ పరిశీలన కాలరేఖ, ఎగుమతి చేయగల ఐదు పుటల సంక్షిప్త నివేదిక సిద్ధం చేయండి.')}</p><div className="premium-empty-features">{[[Layers, t('D1 · D9 · D10', 'రాశి · నవాంశ · దశాంశ')], [Orbit, t('Dasha × transit context', 'దశ × గోచార సందర్భం')], [Fingerprint, t('±1 / ±5 minute samples', '±1 / ±5 నిమిషాల నమూనాలు')], [FileText, t('5-page A4 consultation PDF', '5 పుటల A4 సంప్రదింపు PDF')]].map(([Icon, label]) => { const ItemIcon = Icon as typeof Layers; return <span key={label as string}><ItemIcon />{label as string}</span>; })}</div><p className="premium-fineprint">{t('An original Jyothishyam workflow, not an Astro-Vision product or a claim of superiority. Predictions are not guaranteed.', 'ఇది Jyothishyam స్వంత workflow. Astro-Vision ఉత్పత్తి కాదు; దానికంటే మెరుగైనదన్న హామీ కాదు. ఫలితాలకు ఖచ్చితత్వ హామీ లేదు.')}</p></section>}

    {report && <>
      <div className="premium-result-bar"><div><span className="premium-status"><span />{report.status === 'ready' ? t('Briefing prepared', 'నివేదిక సిద్ధమైంది') : t('Limited date coverage', 'తేదీ పరిధి పరిమితం')}</span><p>{report.asOf} · 12:00 UTC · {report.chart.input.ayanamsa} · {report.chart.input.houseSystem}</p></div><div className="premium-export-actions"><label className="sr-only" htmlFor="premium-pdf-scale">PDF quality</label><select id="premium-pdf-scale" value={scale} onChange={(e) => setScale(Number(e.target.value) as 2 | 3)} disabled={Boolean(pdf)}><option value={2}>{t('Screen PDF', 'స్క్రీన్ PDF')}</option><option value={3}>{t('Print PDF', 'ప్రింట్ PDF')}</option></select><button className="premium-button primary" disabled={Boolean(pdf)} onClick={() => void downloadPdf()}>{pdf ? <Loader2 className="animate-spin" /> : <Download />}{pdf ? `${pdf.page}/${pdf.total}` : t('Download PDF', 'PDF డౌన్‌లోడ్')}</button><button className="premium-button" onClick={downloadJson}><FileText />JSON</button></div></div>
      {pdf && <p role="status" className="premium-fineprint">{t('Rendering the same report to PDF. Please keep this consultation open.', 'ఇదే నివేదిక PDFగా రూపొందుతోంది. ఈ సంప్రదింపు తెరిచి ఉంచండి.')} {pdf.page}/{pdf.total}</p>}
      <div className="premium-kpis">{[[t('Ascendant', 'లగ్నం'), signName(report.chart.ascendant.signIndex, lang)], [t('Moon · nakshatra', 'చంద్రుడు · నక్షత్రం'), `${signName(moon!.d1Sign, lang)} · ${nakshatraName(moon!.nakshatra, lang)}`], [t('Running periods', 'నడుస్తున్న దశలు'), chainText(report.chain, lang)], [t('Internal integrity', 'అంతర్గత సమగ్రత'), `${report.checks.filter((c) => c.ok).length}/${report.checks.length} ${t('checks', 'తనిఖీలు')}`]].map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
      <div className="premium-tabs" role="tablist" aria-label={t('Consultation views', 'సంప్రదింపు విభాగాలు')} onKeyDown={(e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        const index = tabs.findIndex((tab) => tab.id === view);
        const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
        setView(tabs[next].id); document.getElementById(`premium-tab-${tabs[next].id}`)?.focus();
      }}>{tabs.map((tab) => <button role="tab" id={`premium-tab-${tab.id}`} aria-selected={view === tab.id} tabIndex={view === tab.id ? 0 : -1} aria-controls={`premium-panel-${tab.id}`} key={tab.id} onClick={() => setView(tab.id)}>{tab.icon}{tab.name}</button>)}</div>
      <section role="tabpanel" id={`premium-panel-${view}`} aria-labelledby={`premium-tab-${view}`} className="premium-panel">
        {view === 'overview' && <>
          <div className="premium-section-heading"><div><span className="premium-eyebrow">01 / NATAL PERSPECTIVE</span><h2>{t('Three charts. One birth record.', 'మూడు చక్రాలు. ఒకే జన్మ వివరాలు.')}</h2></div><span className="premium-mini-label">D1 / D9 / D10</span></div>
          <div className="premium-chart-grid">{(['D1', 'D9', 'D10'] as const).map((division) => <ConsultationChart key={division} chart={report.chart} division={division} lang={lang} />)}</div>
          <div className="premium-section-heading"><div><span className="premium-eyebrow">02 / LIFE DOMAIN BRIEFING</span><h2>{t('Read the indicators together.', 'సూచనలను కలిపి పరిశీలించండి.')}</h2></div></div>
          <div className="premium-domain-grid">{report.domains.map((d) => <button key={d.id} className={domain === d.id ? 'is-selected' : ''} aria-pressed={domain === d.id} onClick={() => setDomain(d.id)}><span className={`premium-tone ${d.balance}`}>{toneText(d.balance, lang)}</span><h3>{d.name[lang]}</h3><p>{t('House lord', 'భావాధిపతి')}: {planetName(d.lord, lang)} · H{d.natalHouse}</p><span>{t('Lord in', 'అధిపతి')} {d.varga} · {signName(d.vargaSign, lang)}</span><ArrowRight /></button>)}</div>
          {selected && <div className="premium-domain-detail"><div><h3>{selected.name[lang]}</h3><p>{selected.summary[lang]}</p><span className="premium-mini-label">{t('Relevant houses', 'సంబంధిత భావాలు')}: {selected.houses.join(' · ')}</span></div><div className="premium-factor-grid">{selected.evidenceIds.map((id) => { const e = report.evidence.find((e) => e.id === id)!; return <article key={id}><span className={`premium-indicator ${e.tone}`} /><h4>{e.label[lang]}</h4><p>{e.detail[lang]}</p><small>{e.id}</small></article>; })}</div></div>}
        </>}
        {view === 'timeline' && <>
          <div className="premium-section-heading"><div><span className="premium-eyebrow">03 / PERIOD × TRANSIT</span><h2>{t('A twelve-month observation lens.', 'పన్నెండు నెలల పరిశీలన దృక్కోణం.')}</h2></div><span className="premium-mini-label">{report.timeline.length} {t('samples', 'నమూనాలు')}</span></div>
          <p className="premium-explainer">{t('Each row is a single 12:00 UTC observation, not a continuous monthly forecast. Select a row to inspect its nine grahas and vedha conditions. Counts are not probabilities.', 'ప్రతి వరుస 12:00 UTC నాటి ఒక పరిశీలన మాత్రమే; నెలంతా వర్తించే ఫలితం కాదు. నవగ్రహాలు, వేధ పరిస్థితుల కోసం వరుసను ఎంచుకోండి. సంఖ్యలు సంభావ్యత శాతాలు కావు.')}</p>
          <div className="premium-table-scroll"><table className="premium-table"><thead><tr><th>{t('Sample date', 'నమూనా తేదీ')}</th><th>{t('Period chain', 'దశా క్రమం')}</th><th>{t('Nine-graha balance', 'నవగ్రహ సూచనలు')}</th><th>{t('Jupiter / Saturn', 'గురు / శని')}</th></tr></thead><tbody>{report.timeline.map((row, i) => <tr key={row.sampleISO} className={month === i ? 'is-selected' : ''}><td><button aria-pressed={month === i} onClick={() => setMonth(i)}>{row.intervalStart}<ArrowRight /></button></td><td>{chainText(row.chain, lang)}</td><td><div className="premium-stack" aria-label={`${row.good} good, ${row.blocked} blocked, ${row.caution} caution`}><span style={{ width: `${row.good / 9 * 100}%` }} /><span style={{ width: `${row.blocked / 9 * 100}%` }} /><span style={{ width: `${row.caution / 9 * 100}%` }} /></div><small>{row.good} / {row.blocked} / {row.caution}</small></td><td>H{row.transits.find((p) => p.id === 'Jupiter')!.houseFromMoon} / H{row.transits.find((p) => p.id === 'Saturn')!.houseFromMoon}</td></tr>)}</tbody></table></div>
          <p className="premium-fineprint">{t('Balance legend: supportive / vedha-blocked / cautionary traditional houses. Always nine observations.', 'సూచిక క్రమం: అనుకూల / వేధతో అడ్డుపడిన / జాగ్రత్త స్థానాలు. మొత్తం తొమ్మిది గ్రహ పరిశీలనలు.')}</p>
          {snapshot && <div className="premium-snapshot"><h3>{snapshot.intervalStart} · {t('Transit evidence', 'గోచార ఆధారాలు')}</h3><p>{snapshot.sadeSatiPhase ? `${t('Sade Sati phase', 'ఏలినాటి శని దశ')}: ${snapshot.sadeSatiPhase}` : snapshot.ashtamaShani ? t('Saturn: eighth from natal Moon', 'శని: జన్మ చంద్రుని నుంచి ఎనిమిదవ స్థానం') : t('Saturn is not in the 12th, 1st, 2nd or 8th from natal Moon at this sample instant.', 'ఈ నమూనా క్షణంలో శని జన్మ చంద్రుని నుంచి 12, 1, 2 లేదా 8 స్థానాల్లో లేడు.')}</p><div className="premium-transit-grid">{snapshot.transits.map((p) => <div key={p.id}><strong>{planetName(p.id, lang)}</strong><span>{signName(p.signIndex, lang)} · H{p.houseFromMoon}</span><small>{p.verdict === 'good' ? t('Supportive house', 'అనుకూల స్థానం') : p.verdict === 'blocked' ? `${t('Vedha by', 'వేధ')}: ${p.blockedBy.map((id) => planetName(id, lang)).join(', ')}` : t('Cautionary house', 'జాగ్రత్త స్థానం')}</small></div>)}</div></div>}
        </>}
        {view === 'sensitivity' && <>
          <div className="premium-section-heading"><div><span className="premium-eyebrow">04 / BIRTH-TIME SENSITIVITY</span><h2>{t('What changes when the clock shifts?', 'జన్మసమయం మారితే ఏమి మారుతుంది?')}</h2></div><Fingerprint /></div>
          <p className="premium-explainer">{t('Five sampled instants: −5, −1, 0, +1, +5 minutes. Actual UTC instants are shifted and converted back through your recorded timezone, including DST. This is not birth-time rectification.', 'ఐదు నమూనా సమయాలు: −5, −1, 0, +1, +5 నిమిషాలు. నిజమైన UTC క్షణాలను మార్చి, నమోదైన timezone, DST నియమాలతో స్థానిక సమయానికి మారుస్తాం. ఇది జన్మసమయ శుద్ధి కాదు.')}</p>
          <div className="premium-notice">{report.sensitivityChanged ? t('At least one displayed factor changes across the samples. Time-sensitive interpretations need additional care.', 'నమూనాల మధ్య కనీసం ఒక అంశం మారుతోంది. సమయానికి సున్నితమైన వ్యాఖ్యానాల్లో అదనపు జాగ్రత్త అవసరం.') : t('No differences in the displayed factors across these five samples. Intermediate instants were not exhaustively checked.', 'ఈ ఐదు నమూనాల్లో చూపిన అంశాలు మారలేదు. మధ్యలోని అన్ని క్షణాలు పరిశీలించలేదు.')}</div>
          <div className="premium-table-scroll"><table className="premium-table"><thead><tr><th>± min</th><th>{t('Civil time / UTC offset', 'స్థానిక సమయం / UTC offset')}</th><th>D1 / D9 / D10</th><th>{t('Moon nakshatra / pada', 'చంద్ర నక్షత్రం / పాదం')}</th><th>{t('Changed factors', 'మారిన అంశాలు')}</th></tr></thead><tbody>{report.sensitivity.map((s) => <tr key={s.deltaMinutes} className={s.deltaMinutes === 0 ? 'is-selected' : ''}><td><strong>{s.deltaMinutes > 0 ? '+' : ''}{s.deltaMinutes}</strong></td><td>{s.localDate}<br />{s.localTime} · {s.offsetHours >= 0 ? '+' : ''}{s.offsetHours}</td><td>{[s.lagna, s.d9Lagna, s.d10Lagna].map((sign) => signName(sign, lang)).join(' / ')}</td><td>{nakshatraName(s.moonNakshatra, lang)} · {s.moonPada}</td><td>{changedFactors(s.changed, lang) || t('No displayed changes', 'చూపిన అంశాల్లో మార్పు లేదు')}</td></tr>)}</tbody></table></div>
        </>}
        {view === 'evidence' && <>
          <div className="premium-section-heading"><div><span className="premium-eyebrow">05 / METHOD & EVIDENCE</span><h2>{t('Nothing hidden behind a verdict.', 'ప్రతి పరిశీలన వెనుక ఆధారం.')}</h2></div><ShieldCheck /></div>
          <dl className="premium-settings-grid">{[
            [t('Calculation method / nodes', 'గణన పద్ధతి / ఛాయాగ్రహాలు'), `${report.chart.calculationMethod} / ${report.chart.nodeSphuta.convention}`],
            [t('Ayanamsa / houses', 'అయనాంశ / భావ పద్ధతి'), `${report.chart.input.ayanamsa} / ${report.chart.input.houseSystem}`],
            [t('Birth timezone / resolved offset', 'జన్మ timezone / నిర్ధారిత offset'), `${report.chart.input.timezone ?? t('Fixed offset', 'స్థిర offset')} / ${report.chart.input.tzOffsetHours}`],
            [t('Recorded birth UTC', 'నమోదైన జన్మ UTC'), report.chart.utcIso],
            [t('Observer latitude / longitude', 'పరిశీలన అక్షాంశం / రేఖాంశం'), `${report.chart.input.lat} / ${report.chart.input.lng}`],
            [t('Analysis instant / report version', 'విశ్లేషణ సమయం / నివేదిక version'), `${report.referenceUtcIso} / ${report.version}`],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <div className="premium-check-grid">{report.checks.map((c) => <div key={c.id}><Check />{lang === 'te' ? c.nameTe : c.name}</div>)}</div><p className="premium-fineprint">{t('Checks assess internal representation and arithmetic, not the predictive validity of astrology.', 'ఈ తనిఖీలు అంతర్గత స్థానాలు, గణితానికి మాత్రమే; జ్యోతిష్య భవిష్యవాణుల ధృవీకరణ కాదు.')}</p>
          <div className="premium-evidence-grid">{report.evidence.map((e) => <article key={e.id}><span className={`premium-tone ${e.tone}`}>{e.label[lang]}</span><p>{e.detail[lang]}</p><small>{e.id}<br />{e.source}</small></article>)}</div>
        </>}
      </section>
      <section className="premium-limits"><h3><ShieldCheck />{t('Interpretation with boundaries', 'పరిమితులతో కూడిన పరిశీలన')}</h3><ul>{report.warnings.map((w, i) => <li key={i}>{w[lang]}</li>)}</ul></section>
      <div className="premium-reading-links"><button onClick={onOpenBook} disabled={Boolean(pdf)}><BookOpen /><span><strong>{t('Continue to the complete Jathakam Book', 'పూర్తి జాతక మహాగ్రంథం తెరవండి')}</strong><small>{t('All existing chapters and full-book PDF options', 'అన్ని అధ్యాయాలు, పూర్తి పుస్తక PDF ఎంపికలు')}</small></span><ArrowRight /></button><button onClick={onOpenAgents} disabled={Boolean(pdf)}><Bot /><span><strong>{t('Open the agent council', 'ఏజెంట్ మండలి తెరవండి')}</strong><small>{t('Skills, execution trace and core-report audit', 'Skills, అమలు దశలు, మూల పాఠ్య తనిఖీ')}</small></span><ArrowRight /></button></div>
      <button className="premium-button" aria-expanded={preview} onClick={() => setPreview(!preview)}><FileText />{preview ? t('Hide PDF preview', 'PDF ప్రివ్యూ మూసివేయండి') : t('Preview the five-page briefing', 'ఐదు పుటల నివేదిక ప్రివ్యూ చూడండి')}</button>
      {preview && <div className="premium-preview-scroll" aria-label={t('Consultation PDF preview', 'సంప్రదింపు PDF ప్రివ్యూ')}><PremiumConsultationDocument report={report} /></div>}
      <div className="premium-export-stage" aria-hidden="true" ref={paper}><PremiumConsultationDocument report={report} /></div>
    </>}
    <p className="premium-fineprint premium-privacy">{t('Private by design: this feature does not store consultation runs or call external AI providers. Downloaded PDF/JSON files contain personal birth information.', 'ఈ feature సంప్రదింపు ఫలితాలను నిల్వ చేయదు; బాహ్య AI సేవలకు పంపదు. డౌన్‌లోడ్ చేసిన PDF/JSONలో వ్యక్తిగత జన్మ సమాచారం ఉంటుంది.')}</p>
  </div>;
}
