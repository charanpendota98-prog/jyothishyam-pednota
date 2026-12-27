import BirthTimeInput from './BirthTimeInput';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Download, Loader2, Pencil, RefreshCw, Sparkles, X } from 'lucide-react';
import { places, popularChips, placeLabel } from '../engine/placeOptions.ts';
import type { BirthInput, ZodiacTradition } from '../engine/ephemeris.ts';
import type { AppLanguage } from '../engine/teluguJathakam.ts';
import { buildReaderReport, READER_CHAPTERS } from '../reports/readerReport.ts';
import { planetName } from '../premium/presentation.ts';
import { ReaderJathakamDocument } from './ReaderJathakamDocument.tsx';
import { ReaderAntars, ReaderBirth, ReaderCharts, ReaderCurrentPeriod, ReaderGuidance, ReaderHouseCard, ReaderSpecialFactors, ReaderStrength, ReaderYogas } from './ReaderReportContent.tsx';

interface Props { input: BirthInput; tradition: ZodiacTradition; lang: AppLanguage; onLang: (lang: AppLanguage) => void; onEdit: () => void; onUpdate: (input: BirthInput) => void; externalPdfTrigger?: number; onPdfTriggerHandled: () => void; onFullBookPdf?: () => void }
export function ReaderJathakamView({ input, tradition, lang, onLang, onEdit, onUpdate, externalPdfTrigger = 0, onPdfTriggerHandled, onFullBookPdf }: Props) {
  const t = (en: string, te: string) => lang === 'te' ? te : en;
  const [asOf, setAsOf] = useState(() => new Date().toISOString().slice(0, 10));
  const [antarIndex, setAntarIndex] = useState('-1');
  const [fontSize, setFontSize] = useState('normal');
  const [exporting, setExporting] = useState<{ page: number; total: number } | null>(null);
  const [exportError, setExportError] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [qName, setQName] = useState(input.name);
  const [qDate, setQDate] = useState(input.date);
  const [qTime, setQTime] = useState(input.time);
  const [qPlaceKey, setQPlaceKey] = useState('keep');
  const [qError, setQError] = useState('');
  const [qDone, setQDone] = useState(false);
  useEffect(() => {
    setQName(input.name); setQDate(input.date); setQTime(input.time); setQPlaceKey('keep'); setQError('');
  }, [input]);
  function quickApply() {
    setQError('');
    if (!qName.trim() || !qDate || !qTime) {
      setQError(t('Please fill name, birth date and birth time.', 'పేరు, పుట్టిన తేదీ, పుట్టిన సమయం నింపండి.'));
      return;
    }
    let next: BirthInput = { ...input, name: qName.trim(), date: qDate, time: qTime };
    if (qPlaceKey.startsWith('chip-')) {
      const c = popularChips[Number(qPlaceKey.slice(5))];
      if (c) next = { ...next, city: lang === 'te' ? c.labelTe : c.labelEn, country: c.place.country, lat: c.place.lat, lng: c.place.lng, timezone: c.place.zone, tzOffsetHours: c.place.offset };
    } else if (qPlaceKey.startsWith('place-')) {
      const p = places.find((x) => x.key === qPlaceKey.slice(6));
      if (p) next = { ...next, city: placeLabel(p, lang), country: p.country, lat: p.lat, lng: p.lng, timezone: p.zone, tzOffsetHours: p.offset };
    }
    onUpdate(next);
    setQuickOpen(false);
    setQDone(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => setQDone(false), 5000);
  }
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
    <header className="reader-cover"><div><span className="reader-eyebrow">JYOTHISHYAM</span><h1>{t('Simple reading · summary horoscope', 'సులభ పఠనం · సంక్షిప్త జాతకం')}</h1><p>{t('One personal report. A clear reading, from birth details to periods.', 'జన్మ వివరాల నుంచి దశల వరకు—ఒకే క్రమంలో, సులభంగా చదివే వ్యక్తిగత జాతకం.')}</p><p className="reader-cover-note">{t('This page is the easy reading. The complete book — all 46 pages, all chapters — downloads with the big button above.', 'ఇది సులభ పఠనం. పూర్తి పుస్తకం — అన్ని 46 పుటలు, అన్ని అధ్యాయాలు — పైన పెద్ద బటన్‌తో డౌన్‌లోడ్ అవుతుంది.')}</p><strong className="reader-native">{input.name}</strong></div><div className="reader-cover-actions"><button className="reader-button primary" onClick={() => onFullBookPdf?.()} disabled={!report}>{<Download />}{t('Full horoscope book PDF · 46 pages', 'పూర్తి జాతక గ్రంథం PDF · 46 పుటలు')}</button><button className="reader-button" onClick={() => void download()} disabled={!report || Boolean(exporting)}>{exporting ? <Loader2 className="animate-spin" /> : <Download />}{exporting ? `${exporting.page}/${exporting.total || '…'}` : t('Short summary PDF', 'సంక్షిప్త నివేదిక PDF')}</button><button className="reader-button accent" onClick={onEdit}><Pencil />{t('Edit birth details', '✏️ పుట్టిన వివరాలు మార్చుకోండి')}</button></div></header>
    <div className="reader-toolbar"><div className="reader-language" aria-label={t('Report language', 'జాతకం భాష')}><button aria-pressed={lang === 'te'} onClick={() => onLang('te')}>తెలుగు</button><button aria-pressed={lang === 'en'} onClick={() => onLang('en')}>English</button></div><label>{t('Period analysis date · 12:00 UTC', 'దశల పరిశీలన తేదీ · 12:00 UTC')}<input type="date" aria-label={t('Period analysis date', 'దశల పరిశీలన తేదీ')} min="1800-01-01" max="2200-12-31" value={asOf} onChange={(e) => setAsOf(e.target.value)} /></label><label>{t('Text size', 'అక్షర పరిమాణం')}<select aria-label={t('Text size', 'అక్షర పరిమాణం')} value={fontSize} onChange={(e) => setFontSize(e.target.value)}><option value="normal">{t('Normal', 'సాధారణం')}</option><option value="large">{t('Large', 'పెద్దవి')}</option></select></label></div>
    <section className="reader-quick" aria-label={t('Update birth details', 'జన్మ వివరాలు మార్చుకోండి')}>
      <div className="reader-quick-bar">
        <div className="reader-quick-current">
          <strong>{input.name || '—'}</strong>
          <small>{input.date} · {input.time} · {input.city}</small>
        </div>
        <div className="reader-quick-actions">
          <button type="button" className="reader-button primary" aria-expanded={quickOpen} onClick={() => { setQuickOpen((v) => !v); setQDone(false); }}>
            <RefreshCw />{quickOpen ? t('Close', 'మూసివేయండి') : t('New details → new jathakam', 'కొత్త వివరాలతో జాతకం')}
          </button>
          <button type="button" className="reader-button accent" onClick={onEdit}>
            <Pencil />{t('Full form', 'పూర్తి ఫారం')}
          </button>
        </div>
      </div>
      {quickOpen && (
        <div className="reader-quick-form">
          <p className="reader-quick-help">{t('Change the details below and press the big button — the whole book updates immediately.', 'కింది వివరాలు మార్చి, పెద్ద బటన్ నొక్కండి — మొత్తం జాతకం వెంటనే మారుతుంది.')}</p>
          <div className="reader-quick-pair">
            <label className="birth-field">
              <span className="birth-label">{t('Full name', 'పూర్తి పేరు')} *</span>
              <input className="birth-input" maxLength={120} value={qName} onChange={(e) => setQName(e.target.value)} placeholder={t('Name', 'పేరు')} />
            </label>
            <label className="birth-field">
              <span className="birth-label">{t('Birth place', 'జన్మ స్థలం')}</span>
              <select className="birth-input" value={qPlaceKey} onChange={(e) => setQPlaceKey(e.target.value)}>
                <option value="keep">{t('Keep current place', 'ప్రస్తుత స్థలం ఉంచండి')} — {input.city}</option>
                <optgroup label={t('Popular cities', 'ప్రసిద్ధ నగరాలు')}>
                  {popularChips.map((c, i) => <option key={c.place.key} value={`chip-${i}`}>{lang === 'te' ? c.labelTe : c.labelEn}</option>)}
                </optgroup>
                <optgroup label={t('All places', 'అన్ని స్థలాలు')}>
                  {places.map((p) => <option key={p.key} value={`place-${p.key}`}>{placeLabel(p, lang)}</option>)}
                </optgroup>
              </select>
            </label>
          </div>
          <div className="reader-quick-pair">
            <label className="birth-field">
              <span className="birth-label">{t('Birth date', 'పుట్టిన తేదీ')} *</span>
              <input className="birth-input" type="date" min="1800-01-01" max="2200-12-31" value={qDate} onChange={(e) => setQDate(e.target.value)} />
            </label>
            <label className="birth-field">
              <span className="birth-label">{t('Birth time', 'పుట్టిన సమయం')} *</span>
              <BirthTimeInput withSeconds hideLabel lang={lang} value={qTime} onChange={setQTime} inputClassName="birth-input" />
            </label>
          </div>
          {qError && <p role="alert" className="birth-alert birth-alert--error">{qError}</p>}
          <button type="button" className="reader-button primary reader-quick-apply" onClick={quickApply}>
            <Sparkles />{t('Take jathakam with these new details', 'ఈ కొత్త వివరాలతో జాతకం తీయండి')}
          </button>
        </div>
      )}
      {qDone && <p role="status" className="birth-alert birth-alert--success">{t('✓ Jathakam updated with the new details — the book below is refreshed.', '✓ కొత్త వివరాలతో జాతకం అప్‌డేట్ అయింది — కింది పుస్తకం కొత్తదే!')}</p>}
    </section>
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
      {section('guidance', <ReaderGuidance report={report} />)}
      <div ref={stage} className="reader-export-stage" aria-hidden="true"><ReaderJathakamDocument report={report} /></div>
    </>}
  </div>;
}
