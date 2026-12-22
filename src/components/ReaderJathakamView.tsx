import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Download, Loader2, Pencil, X } from 'lucide-react';
import type { BirthInput, ZodiacTradition } from '../engine/ephemeris.ts';
import type { AppLanguage } from '../engine/teluguJathakam.ts';
import { buildReaderReport, READER_CHAPTERS } from '../reports/readerReport.ts';
import { planetName } from '../premium/presentation.ts';
import { ReaderJathakamDocument } from './ReaderJathakamDocument.tsx';
import { ReaderAntars, ReaderBirth, ReaderCharts, ReaderCurrentPeriod, ReaderFavourable, ReaderGuidance, ReaderHouseCard, ReaderSpecialFactors, ReaderStrength, ReaderYogas } from './ReaderReportContent.tsx';

interface Props { input: BirthInput; tradition: ZodiacTradition; lang: AppLanguage; onLang: (lang: AppLanguage) => void; onEdit: () => void; externalPdfTrigger?: number; onPdfTriggerHandled: () => void }
export function ReaderJathakamView({ input, tradition, lang, onLang, onEdit, externalPdfTrigger = 0, onPdfTriggerHandled }: Props) {
  const t = (en: string, te: string) => lang === 'te' ? te : en;
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [antarIndex, setAntarIndex] = useState('-1');
  const [fontSize, setFontSize] = useState('normal');
  const [exporting, setExporting] = useState<{ page: number; total: number } | null>(null);
  const [exportError, setExportError] = useState('');
  const stage = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);
  const fingerprint = JSON.stringify({ input, tradition, lang, asOf });
  const result = useMemo(() => {
    try { return { report: buildReaderReport({ input, tradition, lang, asOf }), error: '' }; }
    catch (error) { return { report: null, error: error instanceof Error ? error.message : 'Unable to prepare the report.' }; }
  }, [fingerprint]);
  const report = result.report;
  useEffect(() => {
    abort.current?.abort(); setExporting(null); setExportError('');
    setAntarIndex(report ? String(report.chart.dashas.findIndex((p) => p.isCurrent)) : '-1');
    return () => abort.current?.abort();
  }, [fingerprint]);
  async function download() {
    if (!report || !stage.current || exporting) return;
    const controller = new AbortController(); abort.current = controller;
    setExportError(''); setExporting({ page: 0, total: 0 });
    try {
      const { exportReaderPdf } = await import('../utils/readerPdfExporter.ts');
      if (!stage.current) return;
      await exportReaderPdf(stage.current, report, (page, total) => { if (!controller.signal.aborted) setExporting({ page, total }); }, controller.signal);
    } catch (error) { if (!controller.signal.aborted) setExportError(error instanceof Error ? error.message : t('PDF export failed.', 'PDF రూపొందించలేకపోయాం.')); }
    finally { if (abort.current === controller) setExporting(null); }
  }
  useEffect(() => {
    if (externalPdfTrigger <= 0) return;
    onPdfTriggerHandled();
    if (report) void download();
  }, [externalPdfTrigger]);
  function jump(id: string) { document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  function section(id: string, content: React.ReactNode) {
    const meta = READER_CHAPTERS.find((c) => c.id === id)!;
    return <section id={`reader-section-${id}`} className="reader-section" aria-labelledby={`reader-heading-${id}`}><div className="reader-section-heading"><span>{String(READER_CHAPTERS.indexOf(meta) + 1).padStart(2, '0')}</span><h2 id={`reader-heading-${id}`}>{meta[lang]}</h2></div>{content}</section>;
  }
  return <div className={`reader-workspace ${fontSize === 'large' ? 'reader-large' : ''}`} lang={lang}>
    <header className="reader-cover"><div><span className="reader-eyebrow">JYOTHISHYAM</span><h1>{t('Your complete horoscope', 'మీ పూర్తి జాతకం')}</h1><p>{t('One personal report. A clear reading, from birth details to periods.', 'జన్మ వివరాల నుంచి దశల వరకు—ఒకే క్రమంలో, సులభంగా చదివే వ్యక్తిగత జాతకం.')}</p><strong className="reader-native">{input.name}</strong></div><div className="reader-cover-actions"><button className="reader-button primary" onClick={() => void download()} disabled={!report || Boolean(exporting)}>{exporting ? <Loader2 className="animate-spin" /> : <Download />}{exporting ? `${exporting.page}/${exporting.total || '…'}` : t('Download complete PDF', 'పూర్తి జాతకం PDF')}</button><button className="reader-button" onClick={onEdit}><Pencil />{t('Edit birth details', 'జన్మ వివరాలు సవరించండి')}</button></div></header>
    <div className="reader-toolbar"><div className="reader-language" aria-label={t('Report language', 'జాతకం భాష')}><button aria-pressed={lang === 'te'} onClick={() => onLang('te')}>తెలుగు</button><button aria-pressed={lang === 'en'} onClick={() => onLang('en')}>English</button></div><label>{t('Period analysis date · 12:00 UTC', 'దశల పరిశీలన తేదీ · 12:00 UTC')}<input type="date" aria-label={t('Period analysis date', 'దశల పరిశీలన తేదీ')} min="1800-01-01" max="2200-12-31" value={asOf} onChange={(e) => setAsOf(e.target.value)} /></label><label>{t('Text size', 'అక్షర పరిమాణం')}<select aria-label={t('Text size', 'అక్షర పరిమాణం')} value={fontSize} onChange={(e) => setFontSize(e.target.value)}><option value="normal">{t('Normal', 'సాధారణం')}</option><option value="large">{t('Large', 'పెద్దవి')}</option></select></label></div>
    {(result.error || exportError) && <p className="reader-error" role="alert">{result.error || exportError}</p>}
    {exporting && <div className="reader-export-status" role="status">{t('Preparing every report section. Keep this page open.', 'జాతకంలోని అన్ని విభాగాలతో PDF సిద్ధమవుతోంది. ఈ తెర తెరిచి ఉంచండి.')} {exporting.page}/{exporting.total || '…'}<button onClick={() => { abort.current?.abort(); setExporting(null); }} className="reader-button"><X />{t('Cancel', 'రద్దు')}</button></div>}
    {report && <>
      <nav className="reader-contents" aria-label={t('Horoscope contents', 'జాతక విషయ సూచిక')}>{READER_CHAPTERS.map((chapter, i) => <button key={chapter.id} onClick={() => jump(`reader-section-${chapter.id}`)}><span>{i + 1}</span>{chapter[lang]}</button>)}</nav>
      <p className="reader-start-note">{t('Read in order, or jump to a topic. Calculation facts, traditional interpretation and practical guidance are separated below.', 'వరుసగా చదవండి లేదా కావాల్సిన అంశానికి నేరుగా వెళ్లండి. గణించిన స్థానాలు, సాంప్రదాయ వ్యాఖ్యానం, సాధారణ సూచనలను విడిగా చూపాం.')}</p>
      {section('birth', <ReaderBirth report={report} />)}
      {section('charts', <ReaderCharts report={report} />)}
      {section('houses', <><p>{t('Twelve houses, one reading each. An empty house is not a negative result.', 'పన్నెండు భావాలకు ఒక్కో స్పష్టమైన పరిశీలన. భావంలో గ్రహాలు లేకపోవడం ప్రతికూల ఫలితం కాదు.')}</p><div className="reader-topic-links">{[[10, t('Career', 'వృత్తి')], [7, t('Partnership', 'వివాహం')], [5, t('Learning', 'చదువు')], [2, t('Family', 'కుటుంబం')]].map(([number, label]) => <button key={number} onClick={() => jump(`reader-house-${number}`)}>{label}<ArrowRight /></button>)}</div>{report.houses.map((house) => <ReaderHouseCard key={house.number} house={house} lang={lang} />)}</>)}
      {section('strength', <ReaderStrength report={report} />)}
      {section('patterns', <><ReaderYogas report={report} /><ReaderSpecialFactors report={report} /></>)}
      {section('periods', <><ReaderCurrentPeriod report={report} /><div className="reader-table-wrap"><table><caption>{t('Full calculated Mahadasha cycle', 'గణించిన పూర్తి మహాదశల క్రమం')}</caption><thead><tr>{(lang === 'te' ? ['మహాదశ', 'ప్రారంభం', 'ముగింపు'] : ['Mahadasha', 'Start', 'End']).map((s) => <th key={s} scope="col">{s}</th>)}</tr></thead><tbody>{report.chart.dashas.map((p, i) => <tr key={`${p.lord}-${i}`} data-current={p.isCurrent || undefined}><th scope="row">{planetName(p.lord, lang)}{p.isCurrent ? t(' · active', ' · ప్రస్తుతం') : ''}</th><td>{p.startDate}</td><td>{p.endDate}</td></tr>)}</tbody></table></div><label className="reader-antar-picker">{t('Choose a Mahadasha to read its subperiods', 'అంతర్దశలు చూడటానికి మహాదశ ఎంచుకోండి')}<select value={antarIndex} onChange={(e) => setAntarIndex(e.target.value)}><option value="-1">{t('Select a period', 'మహాదశ ఎంచుకోండి')}</option>{report.chart.dashas.map((p, i) => <option value={i} key={`${p.lord}-${i}`}>{planetName(p.lord, lang)} · {p.startDate} — {p.endDate}</option>)}</select></label>{report.chart.dashas[Number(antarIndex)] && <ReaderAntars period={report.chart.dashas[Number(antarIndex)]} lang={lang} />}<p className="reader-caption">{t('The PDF includes every listed Mahadasha and all its calculated subperiods, not just the selected table.', 'PDFలో ఎంచుకున్న పట్టిక మాత్రమే కాదు—పైనున్న ప్రతి మహాదశ, దాని గణించిన అన్ని అంతర్దశలూ ఉంటాయి.')}</p></>)}
      {section('favourable', <ReaderFavourable report={report} />)}
      {section('guidance', <ReaderGuidance report={report} />)}
      <div ref={stage} className="reader-export-stage" aria-hidden="true"><ReaderJathakamDocument report={report} /></div>
    </>}
  </div>;
}
