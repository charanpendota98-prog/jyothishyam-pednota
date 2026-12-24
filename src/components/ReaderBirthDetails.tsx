import { resolveLocalCivilTime } from '../engine/localCivilTime.ts';
import BirthTimeInput from './BirthTimeInput';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AYANAMSA_METADATA,
  type BirthInput,
  type ZodiacTradition,
} from '../engine/ephemeris.ts';
import { places, popularChips, placeLabel, type PlaceOption } from '../engine/placeOptions.ts';
import { parseAgentRequest } from '../agents/validation.ts';
import {
  User,
  CalendarDays,
  Clock,
  MapPin,
  Search,
  Save,
  Sparkles,
  X,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertCircle,
  Settings2,
  Users,
  FileText,
  LocateFixed,
  Mars,
  Venus,
} from 'lucide-react';


interface Props {
  input: BirthInput;
  tradition: ZodiacTradition;
  lang: 'te' | 'en';
  onApply: (input: BirthInput, tradition: ZodiacTradition) => void;
  onCancel: () => void;
  savedProfiles?: BirthInput[];
  onSave?: (input: BirthInput) => void;
  onDelete?: (id?: string) => void;
  onLoadProfile?: (profile: BirthInput) => void;
}

export function ReaderBirthDetails({
  input,
  tradition,
  lang,
  onApply,
  onCancel,
  savedProfiles = [],
  onSave,
  onDelete,
  onLoadProfile,
}: Props) {
  const t = (en: string, te: string) => (lang === 'te' ? te : en);
  const [draft, setDraft] = useState(input);
  const [mode, setMode] = useState(tradition);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [offsetConfirmed, setOffsetConfirmed] = useState(false);
  const [placeQuery, setPlaceQuery] = useState('');
  const [profileQuery, setProfileQuery] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showCustomLocation, setShowCustomLocation] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const placeSearchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(input);
    setMode(tradition);
    setError('');
    setSuccess('');
  }, [input, tradition]);

  useEffect(() => setOffsetConfirmed(false), [draft.date, draft.time, draft.timezone, draft.tzOffsetHours]);

  const filteredPlaces = useMemo(() => {
    const q = placeQuery.trim().toLowerCase();
    if (!q) return [];
    return places
      .filter((p) => p.search.includes(q))
      .sort((a, b) => {
        const aStart = a.search.startsWith(q) ? 0 : 1;
        const bStart = b.search.startsWith(q) ? 0 : 1;
        if (aStart !== bStart) return aStart - bStart;
        if (a.isIndia !== b.isIndia) return a.isIndia ? -1 : 1;
        return 0;
      })
      .slice(0, 20);
  }, [placeQuery]);

  const filteredProfiles = useMemo(() => {
    const q = profileQuery.trim().toLowerCase();
    if (!q) return savedProfiles;
    return savedProfiles.filter((p) =>
      `${p.name} ${p.city} ${p.date}`.toLowerCase().includes(q)
    );
  }, [savedProfiles, profileQuery]);

  const isValid = Boolean(draft.name.trim() && draft.date && draft.time && draft.city.trim());
  const labelOf = (p: PlaceOption) => placeLabel(p, lang);
  const step1Done = Boolean(draft.name.trim() && draft.date && draft.time);
  const step2Done = Boolean(draft.city.trim());
  const progressPct = Math.round(((step1Done ? 1 : 0) + (step2Done ? 1 : 0)) / 3 * 100);
  const missingLabels = [
    !draft.name.trim() ? t('name', 'పేరు') : '',
    !draft.date ? t('birth date', 'పుట్టిన తేదీ') : '',
    !draft.time ? t('birth time', 'పుట్టిన సమయం') : '',
    !draft.city.trim() ? t('birth place', 'జన్మ స్థలం') : '',
  ].filter(Boolean);

  function applyPlace(p: PlaceOption, labelOverride?: string) {
    const label = labelOverride ?? labelOf(p);
    setDraft({
      ...draft,
      city: label,
      country: p.country,
      lat: p.lat,
      lng: p.lng,
      timezone: p.zone,
      tzOffsetHours: p.offset,
    });
    setPlaceQuery('');
    setSuccess(t(`${label} selected`, `${label} ఎంచుకోబడింది`));
    setTimeout(() => setSuccess(''), 2500);
    document.getElementById('birth-step-2-anchor')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handleSave() {
    setError('');
    try {
      const parsed = parseAgentRequest({ input: draft, tradition: mode, lang });
      const record: BirthInput = {
        ...draft,
        ...parsed.input,
        timezone: parsed.input.timezone,
        id: draft.id && !draft.id.startsWith('profile-') && savedProfiles.some((s) => s.id === draft.id)
          ? draft.id
          : `profile-${Date.now()}`,
      };
      if (onSave) onSave(record);
      setSuccess(t('✓ Saved! You can find it in Search below.', '✓ సేవ్ అయింది! కింద Search లో కనిపిస్తుంది.'));
      setTimeout(() => setSuccess(''), 3000);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Please check the details.', 'వివరాలు సరిచూడండి.'));
    }
  }

  function handleSearchFocus() {
    searchRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      const el = searchRef.current?.querySelector('input');
      el?.focus();
    }, 400);
  }

  function handlePlaceSearchFocus() {
    placeSearchRef.current?.focus();
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const parsed = parseAgentRequest({ input: draft, tradition: mode, lang });
      if (
        parsed.input.timezone &&
        resolveLocalCivilTime(
          parsed.input.date,
          parsed.input.time,
          parsed.input.timezone,
          parsed.input.tzOffsetHours
        ).candidates.length > 1 &&
        !offsetConfirmed
      ) {
        throw new Error(
          t(
            'This clock time occurs twice on this date. Open Step 3 (Advanced) and tick the UTC-offset confirmation box.',
            'ఈ తేదీన ఈ గడియార సమయం రెండుసార్లు వస్తుంది. దశ 3 (Advanced) తెరిచి, UTC offset ధృవీకరణ పెట్టెలో గుర్తు పెట్టండి.'
          )
        );
      }
      onApply({ ...draft, ...parsed.input, timezone: parsed.input.timezone }, parsed.tradition);
    } catch (e) {
      setError(e instanceof Error ? e.message : t('Please check the details.', 'వివరాలు సరిచూడండి.'));
    }
  }

  function loadProfile(p: BirthInput) {
    setDraft(p);
    if (onLoadProfile) onLoadProfile(p);
    setSuccess(t(`✓ Loaded: ${p.name}`, `✓ లోడ్ అయింది: ${p.name}`));
    setTimeout(() => setSuccess(''), 2500);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="reader-workspace birth-wizard" lang={lang}>
      {/* ── Header ─────────────────────────────────────────────── */}
      <header className="birth-hero">
        <div className="birth-hero-icon">
          <User className="w-8 h-8" />
        </div>
        <div className="birth-hero-text">
          <span className="reader-eyebrow">JYOTHISHYAM · BIRTH DETAILS</span>
          <h1 className="gradient-text-animated">{t('Birth Details', 'జన్మ వివరముల నమోదు')}</h1>
          <p>
            {t(
              'Fill 3 easy steps. Then press one big button at the bottom — Save, Search, or Open Horoscope.',
              '3 సులభ దశలు నింపండి. కింద పెద్ద బటన్ నొక్కండి — సేవ్, సెర్చ్, లేదా జాతకం చూడండి.'
            )}
          </p>
          <div className="birth-steps-dots">
            <button
              type="button"
              className={`birth-step-dot ${step1Done ? 'is-done' : 'is-active'}`}
              onClick={() => document.getElementById('birth-step-1')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {step1Done ? '✓' : '1'} · {t('Person', 'వ్యక్తి')}
            </button>
            <button
              type="button"
              className={`birth-step-dot ${step2Done ? 'is-done' : step1Done ? 'is-active' : ''}`}
              onClick={() => document.getElementById('birth-step-2')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              {step2Done ? '✓' : '2'} · {t('Place', 'స్థలం')}
            </button>
            <button
              type="button"
              className="birth-step-dot"
              onClick={() => document.getElementById('birth-step-3')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            >
              3 · {t('Confirm', 'ధృవీకరణ')}
            </button>
          </div>
          <div className="birth-progress" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="birth-progress-track">
              <div className="birth-progress-fill" style={{ width: `${Math.max(8, progressPct)}%` }} />
            </div>
            <span className="birth-progress-text">
              {progressPct === 100
                ? t('100% ready — press the gold button', '100% సిద్ధం — బంగారు బటన్ నొక్కండి')
                : `${progressPct}% ${t('ready', 'సిద్ధం')}`}
            </span>
          </div>
        </div>
      </header>

      {/* ── Saved profiles SEARCH (separate, clear) ────────────── */}
      <section ref={searchRef} className="birth-card birth-search-card" aria-label={t('Search saved horoscopes', 'సేవ్ చేసిన జాతకాలు వెతకండి')}>
        <div className="birth-card-head">
          <span className="birth-card-icon birth-card-icon--teal">
            <Search className="w-6 h-6" />
          </span>
          <div>
            <h2>{t('Search Saved Horoscopes', 'సేవ్ చేసిన జాతకాలు వెతకండి')}</h2>
            <p>{t('Type a name or city to find a saved jathakam. Tap to load it.', 'పేరు లేదా నగరం టైప్ చేయండి. నొక్కితే లోడ్ అవుతుంది.')}</p>
          </div>
          <span className="birth-count-badge">{savedProfiles.length}</span>
        </div>
        <label className="birth-search-input">
          <Search className="w-5 h-5 shrink-0" />
          <input
            value={profileQuery}
            onChange={(e) => setProfileQuery(e.target.value)}
            placeholder={t('Search by name, city, date…', 'పేరు, నగరం, తేదీతో వెతకండి…')}
            aria-label={t('Search saved profiles', 'సేవ్ చేసిన ప్రొఫైల్స్ వెతకండి')}
          />
          {profileQuery && (
            <button type="button" onClick={() => setProfileQuery('')} aria-label={t('Clear', 'తొలగించు')} className="birth-clear-btn">
              <X className="w-4 h-4" />
            </button>
          )}
        </label>
        {filteredProfiles.length > 0 ? (
          <ul className="birth-profile-list">
            {filteredProfiles.slice(0, 8).map((p) => (
              <li key={p.id || p.name} className="birth-profile-item">
                <button type="button" onClick={() => loadProfile(p)} className="birth-profile-main">
                  <span className="birth-profile-avatar">{(p.name || '?').trim().charAt(0)}</span>
                  <span className="birth-profile-meta">
                    <strong>{p.name}</strong>
                    <small>
                      {p.date} · {p.time} · {p.city}
                    </small>
                  </span>
                </button>
                {onDelete && p.id && (
                  <button
                    type="button"
                    onClick={() => onDelete(p.id)}
                    className="birth-delete-btn"
                    aria-label={t('Delete', 'తొలగించు')}
                    title={t('Delete', 'తొలగించు')}
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="birth-empty">
            {t('No saved horoscope found. Fill the form below and press Save.', 'సేవ్ చేసిన జాతకం కనిపించలేదు. కింద ఫారం నింపి Save నొక్కండి.')}
          </p>
        )}
      </section>

      <form onSubmit={submit} className="birth-form">
        {/* ── Step 1: Person ───────────────────────────────────── */}
        <section id="birth-step-1" className="birth-card" aria-label={t('Step 1: Person details', 'దశ 1: వ్యక్తి వివరాలు')}>
          <div className="birth-card-head">
            <span className="birth-card-icon birth-card-icon--gold">
              <User className="w-6 h-6" />
            </span>
            <div>
              <h2>{t('Step 1 · Person Details', 'దశ 1 · వ్యక్తి వివరాలు')}</h2>
              <p>{t('Name, gender, birth date & time', 'పేరు, లింగం, పుట్టిన తేదీ & సమయం')}</p>
            </div>
            <span className="birth-step-num">1</span>
          </div>

          <label className="birth-field">
            <span className="birth-label">
              <FileText className="w-4 h-4" /> {t('Full Name', 'పూర్తి పేరు')} *
            </span>
            <input
              required
              maxLength={120}
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              placeholder={t('e.g. Charan Pendota', 'ఉదా. చరణ్ పెందోట')}
              className="birth-input"
            />
          </label>

          <div className="birth-field">
            <span className="birth-label">
              <Users className="w-4 h-4" /> {t('Gender', 'లింగం')}
            </span>
            <div className="birth-gender-grid">
              <button
                type="button"
                onClick={() => setDraft({ ...draft, gender: 'male' })}
                className={`birth-gender-card ${draft.gender !== 'female' ? 'is-active birth-gender-card--male' : ''}`}
                aria-pressed={draft.gender !== 'female'}
              >
                <span className="birth-gender-icon birth-gender-icon--male"><Mars className="w-8 h-8" /></span>
                <strong>{t('Male', 'పురుషుడు')}</strong>
                <small>{t('Boy / Man', 'అబ్బాయి')}</small>
              </button>
              <button
                type="button"
                onClick={() => setDraft({ ...draft, gender: 'female' })}
                className={`birth-gender-card ${draft.gender === 'female' ? 'is-active birth-gender-card--female' : ''}`}
                aria-pressed={draft.gender === 'female'}
              >
                <span className="birth-gender-icon birth-gender-icon--female"><Venus className="w-8 h-8" /></span>
                <strong>{t('Female', 'స్త్రీ')}</strong>
                <small>{t('Girl / Woman', 'అమ్మాయి')}</small>
              </button>
            </div>
          </div>

          <div className="birth-form-pair">
            <label className="birth-field">
              <span className="birth-label">
                <CalendarDays className="w-4 h-4" /> {t('Birth Date', 'పుట్టిన తేదీ')} *
              </span>
              <input
                required
                type="date"
                min="1800-01-01"
                max="2200-12-31"
                value={draft.date}
                onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                className="birth-input"
              />
            </label>
            <div className="birth-field">
              <span className="birth-label">
                <Clock className="w-4 h-4" /> {t('Birth Time', 'పుట్టిన సమయం')} *
              </span>
              <BirthTimeInput
                withSeconds
                hideLabel
                lang={lang}
                value={draft.time.length === 5 ? `${draft.time}:00` : draft.time}
                onChange={(next) => setDraft({ ...draft, time: next })}
                inputClassName="birth-input"
              />
              <small className="birth-hint">
                {t('Hour : minute : second · choose AM (morning) or PM (evening)', 'గంట : నిమిషం : సెకను · ఉదయం (AM) లేదా సాయంత్రం (PM) ఎంచుకోండి')}
              </small>
            </div>
          </div>
        </section>

        {/* ── Step 2: Place ────────────────────────────────────── */}
        <section id="birth-step-2" className="birth-card" aria-label={t('Step 2: Birth place', 'దశ 2: జన్మ స్థలం')}>
          <div className="birth-card-head">
            <span className="birth-card-icon birth-card-icon--teal">
              <MapPin className="w-6 h-6" />
            </span>
            <div>
              <h2>{t('Step 2 · Birth Place', 'దశ 2 · జన్మ స్థలం')}</h2>
              <p>{t('Search your city or district. Coordinates set automatically.', 'మీ నగరం / జిల్లా వెతకండి. అక్షాంశాలు ఆటోమేటిక్‌గా వస్తాయి.')}</p>
            </div>
            <span className="birth-step-num">2</span>
          </div>

          <label className="birth-search-input birth-search-input--place">
            <Search className="w-5 h-5 shrink-0" />
            <input
              ref={placeSearchRef}
              value={placeQuery}
              onChange={(e) => setPlaceQuery(e.target.value)}
              placeholder={t('Type city name… e.g. Hyderabad, Vijayawada, Warangal', 'నగరం పేరు టైప్ చేయండి… ఉదా. హైదరాబాద్, విజయవాడ')}
              aria-label={t('Search birth place', 'జన్మ స్థలం వెతకండి')}
            />
            {placeQuery && (
              <button type="button" onClick={() => setPlaceQuery('')} aria-label={t('Clear', 'తొలగించు')} className="birth-clear-btn">
                <X className="w-4 h-4" />
              </button>
            )}
          </label>

          {!placeQuery.trim() ? (
            <div>
              <p className="birth-hint" style={{ marginBottom: 10 }}>
                {t('Popular places — tap one, or type above to search:', 'ప్రసిద్ధ స్థలాలు — నొక్కండి, లేదా పైన టైప్ చేసి వెతకండి:')}
              </p>
              <div className="birth-chips">
                {popularChips.map((c) => (
                  <button
                    key={c.place.key}
                    type="button"
                    onClick={() => applyPlace(c.place, lang === 'te' ? c.labelTe : c.labelEn)}
                    className="birth-chip"
                  >
                    <MapPin className="w-4 h-4 shrink-0" /> {lang === 'te' ? c.labelTe : c.labelEn}
                  </button>
                ))}
              </div>
            </div>
          ) : filteredPlaces.length > 0 ? (
            <ul className="birth-place-list" aria-label={t('Matching places', 'సరిపోయే స్థలాలు')}>
              {filteredPlaces.map((p) => {
                const selected = Math.abs(Number(draft.lat) - p.lat) < 0.001 && Math.abs(Number(draft.lng) - p.lng) < 0.001;
                return (
                  <li key={p.key}>
                    <button
                      type="button"
                      onClick={() => applyPlace(p)}
                      className={`birth-place-item ${selected ? 'is-selected' : ''}`}
                      aria-pressed={selected}
                    >
                      <MapPin className="w-5 h-5 shrink-0" />
                      <span className="birth-place-meta">
                        <strong>{labelOf(p)}</strong>
                        <small>
                          {p.country} · {p.lat.toFixed(2)}°, {p.lng.toFixed(2)}°
                        </small>
                      </span>
                      <CheckCircle2 className="w-5 h-5 shrink-0 birth-place-check" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="birth-empty">
              {t('No place matched. Try a bigger city nearby, or open Custom location below.', 'స్థలం దొరకలేదు. సమీపంలోని పెద్ద నగరం ప్రయత్నించండి, లేదా కింద Custom location తెరవండి.')}
            </p>
          )}

          <div id="birth-step-2-anchor" className="birth-selected-place" role="status">
            <LocateFixed className="w-6 h-6 shrink-0" />
            <div>
              <strong>{draft.city}</strong>
              <small>
                {draft.country} · {Number(draft.lat).toFixed(4)}°N, {Number(draft.lng).toFixed(4)}°E · UTC {draft.tzOffsetHours >= 0 ? '+' : ''}
                {draft.tzOffsetHours}
                {draft.timezone ? ` · ${draft.timezone}` : ''}
              </small>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomLocation((v) => !v)}
            className="birth-toggle-btn"
            aria-expanded={showCustomLocation}
          >
            {showCustomLocation ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
            {t('Custom location (lat / lng / timezone)', 'కస్టమ్ స్థలం (అక్షాంశం / రేఖాంశం / timezone)')}
          </button>

          {showCustomLocation && (
            <div className="birth-custom-grid">
              <label className="birth-field">
                <span className="birth-label">{t('Place name', 'స్థలం పేరు')}</span>
                <input required value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} className="birth-input" />
              </label>
              <label className="birth-field">
                <span className="birth-label">{t('IANA timezone', 'IANA timezone')}</span>
                <input value={draft.timezone ?? ''} onChange={(e) => setDraft({ ...draft, timezone: e.target.value || undefined })} placeholder="Asia/Kolkata" className="birth-input" />
              </label>
              <label className="birth-field">
                <span className="birth-label">{t('Latitude', 'అక్షాంశం')}</span>
                <input required type="number" step="any" min="-90" max="90" value={draft.lat} onChange={(e) => setDraft({ ...draft, lat: Number(e.target.value) })} className="birth-input" />
              </label>
              <label className="birth-field">
                <span className="birth-label">{t('Longitude', 'రేఖాంశం')}</span>
                <input required type="number" step="any" min="-180" max="180" value={draft.lng} onChange={(e) => setDraft({ ...draft, lng: Number(e.target.value) })} className="birth-input" />
              </label>
              <label className="birth-field">
                <span className="birth-label">{t('UTC offset (hours)', 'UTC offset (గంటలు)')}</span>
                <input required type="number" step="any" min="-14" max="14" value={draft.tzOffsetHours} onChange={(e) => setDraft({ ...draft, tzOffsetHours: Number(e.target.value) })} className="birth-input" />
              </label>
            </div>
          )}
        </section>

        {/* ── Step 3: Advanced (collapsible) ─────────────────── */}
        <section id="birth-step-3" className="birth-card" aria-label={t('Step 3: Calculation settings', 'దశ 3: గణన అమరికలు')}>
          <button type="button" onClick={() => setShowAdvanced((v) => !v)} className="birth-advanced-head" aria-expanded={showAdvanced}>
            <span className="birth-card-icon birth-card-icon--violet">
              <Settings2 className="w-6 h-6" />
            </span>
            <span className="birth-advanced-text">
              <strong>{t('Step 3 · Calculation Settings (Advanced)', 'దశ 3 · గణన అమరికలు (Advanced)')}</strong>
              <small>{t('Optional — defaults are correct for most Telugu horoscopes.', 'ఐచ్ఛికం — చాలా జాతకాలకు default సరైనదే.')}</small>
            </span>
            {showAdvanced ? <ChevronUp className="w-6 h-6 shrink-0" /> : <ChevronDown className="w-6 h-6 shrink-0" />}
          </button>
          {showAdvanced && (
            <div className="birth-advanced-body">
              <div className="birth-form-pair">
                <label className="birth-field">
                  <span className="birth-label">{t('Tradition', 'పద్ధతి')}</span>
                  <select aria-label={t('Tradition', 'పద్ధతి')} value={mode} onChange={(e) => setMode(e.target.value as ZodiacTradition)} className="birth-input">
                    <option value="vedic">{t('Vedic · Telugu horoscope', 'వైదిక · తెలుగు జాతకం')}</option>
                    <option value="western">Western</option>
                    <option value="hybrid">Hybrid</option>
                  </select>
                </label>
                <label className="birth-field">
                  <span className="birth-label">{t('Ayanamsa', 'అయనాంశం')}</span>
                  <select value={draft.ayanamsa} onChange={(e) => setDraft({ ...draft, ayanamsa: e.target.value as BirthInput['ayanamsa'] })} className="birth-input">
                    {Object.entries(AYANAMSA_METADATA).map(([k, meta]) => (
                      <option key={k} value={k}>
                        {meta.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="birth-field">
                  <span className="birth-label">{t('House system', 'భావ గణన')}</span>
                  <select value={draft.houseSystem} onChange={(e) => setDraft({ ...draft, houseSystem: e.target.value as BirthInput['houseSystem'] })} className="birth-input">
                    <option value="whole_sign">{t('Whole sign (రాశి = భావం)', 'రాశి = భావం (Whole sign)')}</option>
                    <option value="sripati">{t('Sripati', 'శ్రీపతి')}</option>
                    <option value="placidus">Placidus</option>
                    <option value="equal">{t('Equal house', 'సమ భావ')}</option>
                    <option value="porphyry">Porphyry</option>
                    <option value="koch">Koch</option>
                  </select>
                </label>
                <label className="birth-field">
                  <span className="birth-label">{t('Calculation method', 'గణన కేంద్రం')}</span>
                  <select value={draft.calculationMethod ?? 'geocentric'} onChange={(e) => setDraft({ ...draft, calculationMethod: e.target.value as BirthInput['calculationMethod'] })} className="birth-input">
                    <option value="geocentric">{t('Geocentric (standard)', 'భూకేంద్రం (standard)')}</option>
                    <option value="topocentric">{t('Topocentric', 'స్థానిక కేంద్రం')}</option>
                  </select>
                </label>
              </div>
              <label className="birth-check">
                <input type="checkbox" checked={offsetConfirmed} onChange={(e) => setOffsetConfirmed(e.target.checked)} />
                <span>{t('I verified this UTC offset against the birth record (required for a repeated DST time).', 'ఈ UTC offset ను జన్మ రికార్డుతో సరిచూశాను (DSTలో పునరావృతమయ్యే సమయానికి అవసరం).')}</span>
              </label>
            </div>
          )}
        </section>

        {/* ── Live summary ─────────────────────────────────────── */}
        <section className="birth-summary" aria-label={t('Summary', 'సారాంశం')}>
          <Sparkles className="w-6 h-6 shrink-0" />
          <div>
            <strong>
              {draft.name || t('—', '—')} · {draft.date || '—'} · {draft.time || '—'}
            </strong>
            <small>
              {draft.city} · {draft.country} · {t('Press the gold button below to open the horoscope.', 'జాతకం తెరవడానికి కింద బంగారు బటన్ నొక్కండి.')}
            </small>
          </div>
        </section>

        {error && (
          <p role="alert" className="birth-alert birth-alert--error">
            <AlertCircle className="w-5 h-5 shrink-0" /> {error}
          </p>
        )}
        {success && (
          <p role="status" className="birth-alert birth-alert--success">
            <CheckCircle2 className="w-5 h-5 shrink-0" /> {success}
          </p>
        )}

        {/* ── Sticky action bar: Save / Search / Open ─────────── */}
        <div className="birth-action-bar">
          <button type="button" onClick={handleSave} disabled={!isValid} className="birth-action-btn birth-action-btn--save">
            <Save className="w-6 h-6" />
            <span>
              <strong>{t('Save', 'సేవ్')}</strong>
              <small>{t('Save jathakam', 'జాతకం సేవ్')}</small>
            </span>
          </button>
          <button type="button" onClick={handleSearchFocus} className="birth-action-btn birth-action-btn--search">
            <Search className="w-6 h-6" />
            <span>
              <strong>{t('Search', 'వెతకండి')}</strong>
              <small>{t('Find saved', 'సేవ్ వెతకండి')}</small>
            </span>
          </button>
          <button type="submit" disabled={!isValid} className="birth-action-btn birth-action-btn--primary">
            <Sparkles className="w-6 h-6" />
            <span>
              <strong>{t('Open Horoscope', 'జాతకం చూడండి')}</strong>
              <small>{t('Apply new data & open', 'ఈ కొత్త వివరాలతో →')}</small>
            </span>
          </button>
          <button type="button" onClick={onCancel} className="birth-action-btn birth-action-btn--cancel">
            <X className="w-6 h-6" />
            <span>
              <strong>{t('Cancel', 'రద్దు')}</strong>
              <small>{t('Back', 'వెనుకకు')}</small>
            </span>
          </button>
        </div>
        <p className={`birth-action-hint ${missingLabels.length ? 'birth-action-hint--warn' : ''}`}>
          {missingLabels.length
            ? `${t('Still needed', 'ఇంకా నింపాలి')}: ${missingLabels.join(' · ')}`
            : t('✓ All set! Press the gold button — Open Horoscope.', '✓ అంతా సిద్ధం! బంగారు బటన్ నొక్కండి — జాతకం చూడండి.')}
        </p>
      </form>
    </div>
  );
}
