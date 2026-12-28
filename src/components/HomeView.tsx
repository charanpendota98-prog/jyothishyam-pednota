import { JATHAKAM_PDF_PAGES } from './ClassicalJathakaPdfDocument.tsx';
import { useMemo, useState } from 'react';
import BirthTimeInput from './BirthTimeInput';
import {
  Sparkles,
  Search,
  CalendarDays,
  Clock,
  MapPin,
  BookOpen,
  Compass,
  Layers,
  Crown,
  Star,
  Heart,
  Building2,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Languages,
  FileDown,
  UserRound,
  PenLine,
  Plus,
} from 'lucide-react';
import { places, popularChips, placeLabel, type PlaceOption } from '../engine/placeOptions.ts';
import type { BirthInput } from '../engine/ephemeris.ts';
import type { AppLanguage } from '../engine/teluguJathakam.ts';

/**
 * App-like home screen. The whole product promise lives here:
 * whoever walks in with a question, they hand us date + time + place
 * and we hand back their jathakam — in one click from the top card.
 */
export interface HomeViewProps {
  lang: AppLanguage;
  birthInput: BirthInput;
  savedProfiles: BirthInput[];
  /** Applies these birth details and opens the horoscope book immediately. */
  onQuickGenerate: (input: BirthInput) => void;
  /** Opens the full 3-step birth-details wizard. */
  onOpenWizard: () => void;
  /** Loads a saved profile and opens its horoscope. */
  onLoadProfile: (p: BirthInput) => void;
  /** Jump to any workspace by id. */
  onNavigate: (id: string) => void;
}

interface ToolTile {
  id: string;
  labelTe: string;
  labelEn: string;
  descTe: string;
  descEn: string;
  icon: React.ReactNode;
}

const QUICK_TOOLS: ToolTile[] = [
  {
    id: 'jathaka_book',
    labelTe: 'సంపూర్ణ జాతక గ్రంథం',
    labelEn: 'Complete Jathaka Grantha',
    descTe: `${JATHAKAM_PDF_PAGES} పుటల పుస్తకం · PDF`,
    descEn: 'Read like a book',
    icon: <BookOpen className="h-6 w-6" />,
  },
  {
    id: 'studio',
    labelTe: 'కుండలి స్టూడియో',
    labelEn: 'Chart Studio',
    descTe: 'చక్రాలు + గ్రహాలు',
    descEn: 'Charts + planets',
    icon: <Compass className="h-6 w-6" />,
  },
  {
    id: 'hindu_calendar',
    labelTe: 'పంచాంగం',
    labelEn: 'Panchangam',
    descTe: 'ఈరోజు శుభాలు',
    descEn: 'Today at a glance',
    icon: <Calendar className="h-6 w-6" />,
  },
  {
    id: 'marriage',
    labelTe: 'వివాహ మిలన్',
    labelEn: 'Marriage Match',
    descTe: '36 గుణాల పోలిక',
    descEn: 'Guna milan',
    icon: <Heart className="h-6 w-6" />,
  },
  {
    id: 'varshaphala',
    labelTe: 'వర్షఫలం',
    labelEn: 'Varshaphala',
    descTe: 'ఏడాది ఫలితాలు',
    descEn: 'Year ahead',
    icon: <Star className="h-6 w-6" />,
  },
  {
    id: 'dasha_vargas',
    labelTe: 'దశలు',
    labelEn: 'Dashas',
    descTe: 'మహాదశ–అంతర్దశలు',
    descEn: 'Life periods',
    icon: <Layers className="h-6 w-6" />,
  },
  {
    id: 'vastu',
    labelTe: 'వాస్తు',
    labelEn: 'Vastu',
    descTe: 'ఇల్లు + స్థలం',
    descEn: 'Home + plot',
    icon: <Building2 className="h-6 w-6" />,
  },
  {
    id: 'premium',
    labelTe: 'ప్రీమియం',
    labelEn: 'Premium',
    descTe: 'నిపుణ సంప్రదింపు',
    descEn: 'Expert guidance',
    icon: <Crown className="h-6 w-6" />,
  },
];

function greetingTe(): string {
  const h = new Date().getHours();
  if (h < 12) return 'శుభోదయం';
  if (h < 17) return 'శుభ మధ్యాహ్నం';
  if (h < 20) return 'శుభ సాయంత్రం';
  return 'శుభ రాత్రి';
}

export function HomeView({
  lang,
  birthInput,
  savedProfiles,
  onQuickGenerate,
  onOpenWizard,
  onLoadProfile,
  onNavigate,
}: HomeViewProps) {
  const t = (en: string, te: string) => (lang === 'te' ? te : en);

  const [name, setName] = useState(birthInput.name);
  const [date, setDate] = useState(birthInput.date);
  const [time, setTime] = useState(birthInput.time.slice(0, 5));
  const initialPlaceKey = useMemo(() => {
    const byLabel = places.find((p) => placeLabel(p, lang) === birthInput.city);
    return byLabel?.key ?? popularChips[0]?.place.key ?? places[0].key;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [placeKey, setPlaceKey] = useState(initialPlaceKey);
  const [profileQuery, setProfileQuery] = useState('');

  const selectedPlace: PlaceOption = useMemo(
    () => places.find((p) => p.key === placeKey) ?? popularChips[0]?.place ?? places[0],
    [placeKey],
  );

  const canGenerate = Boolean(date && time && selectedPlace);

  function handleGenerate() {
    if (!canGenerate) return;
    onQuickGenerate({
      ...birthInput,
      id: undefined,
      name: name.trim() || t('Guest Horoscope', 'అతిథి జాతకం'),
      gender: undefined,
      date,
      time,
      city: placeLabel(selectedPlace, lang),
      country: selectedPlace.country,
      lat: selectedPlace.lat,
      lng: selectedPlace.lng,
      timezone: selectedPlace.zone,
      tzOffsetHours: selectedPlace.offset,
      notes: undefined,
    });
  }

  const filteredProfiles = savedProfiles.filter((p) => {
    const q = profileQuery.trim().toLocaleLowerCase();
    return !q || `${p.name} ${p.city} ${p.date}`.toLocaleLowerCase().includes(q);
  });

  return (
    <div className="home-wrap">
      {/* ── Hero ─────────────────────────────────────────── */}
      <header className="home-hero">
        <p className="home-hero-eyebrow">{t('JYOTHISHYAM · YOUR VEDIC ASTROLOGY COMPANION', 'JYOTHISHYAM · తెలుగు జ్యోతిష వేదిక')}</p>
        <h1 className="home-hero-title">
          <span className="home-hero-greeting">{lang === 'te' ? `${greetingTe()}!` : 'Welcome!'}</span>
          {' '}
          <span className="gradient-text-animated">
            {t(`Give date · time · place — get the complete ${JATHAKAM_PDF_PAGES}-page grantha`, `తేదీ · సమయం · స్థలం ఇవ్వండి — సంపూర్ణ జాతక గ్రంథం (${JATHAKAM_PDF_PAGES} పుటలు) తయారు!`)}
          </span>
        </h1>
        <p className="home-hero-sub">
          {t(
            'Whoever walks in with any question — hand us their birth date, time and place. We prepare the complete jathakam: charts, planets, dashas, yogas and phalithalu.',
            `ఎవరైనా ఏ సమస్యతో వచ్చినా — వారి పుట్టిన తేదీ, సమయం, స్థలం ఇస్తే చాలు. కుండలి, గ్రహాలు, దశలు, యోగాలు, ఫలితాలతో కూడిన సంపూర్ణ జాతక గ్రంథం (${JATHAKAM_PDF_PAGES} పుటలు, A4 PDF) మేము సిద్ధం చేస్తాం.`,
          )}
        </p>
        <div className="home-trust-row">
          <span className="home-trust-chip"><ShieldCheck className="h-4 w-4" /> {t('100% classical calculation', '100% సాంప్రదాయ గణనం')}</span>
          <span className="home-trust-chip"><MapPin className="h-4 w-4" /> {t('98+ cities', '98+ నగరాలు')}</span>
          <span className="home-trust-chip"><Languages className="h-4 w-4" /> {t('Telugu + English', 'తెలుగు + English')}</span>
          <span className="home-trust-chip"><FileDown className="h-4 w-4" /> {t('PDF book', 'PDF పుస్తకం')}</span>
        </div>
      </header>

      {/* ── Quick start: the core flow, right at the top ─── */}
      <section className="home-quick-card" aria-label={t('Quick birth details', 'త్వరిత జన్మ వివరాలు')}>
        <div className="home-section-head">
          <div>
            <h2>
              <Sparkles className="home-head-icon home-head-icon--gold" />
              {t('Start right here', 'ఇక్కడే మొదలుపెట్టండి')}
            </h2>
            <p>{t('Enter the details and open the jathakam instantly.', 'వివరాలు ఇచ్చి వెంటనే జాతకం తెరవండి.')}</p>
          </div>
          <button type="button" className="home-mini-link" onClick={onOpenWizard}>
            <PenLine className="h-4 w-4" />
            {t('Full form', 'పూర్తి ఫారం')}
          </button>
        </div>

        <div className="home-quick-grid">
          <label className="home-field">
            <span><UserRound className="h-4 w-4" /> {t('Name (optional)', 'పేరు (ఐచ్ఛికం)')}</span>
            <input
              className="birth-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('e.g. Ramu Kumar', 'ఉదా: రాము కుమార్')}
            />
          </label>
          <label className="home-field">
            <span><CalendarDays className="h-4 w-4" /> {t('Birth date', 'పుట్టిన తేదీ')}</span>
            <input className="birth-input" type="date" required value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="home-field">
            <span><Clock className="h-4 w-4" /> {t('Birth time', 'పుట్టిన సమయం')}</span>
            <BirthTimeInput value={time} onChange={setTime} lang={lang} hideLabel />
          </div>
          <label className="home-field">
            <span><MapPin className="h-4 w-4" /> {t('Birth place', 'జన్మ స్థలం')}</span>
            <select className="birth-input" value={placeKey} onChange={(e) => setPlaceKey(e.target.value)}>
              {places.map((p) => (
                <option key={p.key} value={p.key}>
                  {placeLabel(p, lang)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="home-chips-row" role="group" aria-label={t('Popular cities', 'ప్రసిద్ధ నగరాలు')}>
          <span className="home-chips-label">{t('Popular:', 'ప్రసిద్ధి:')}</span>
          {popularChips.slice(0, 10).map((chip) => (
            <button
              key={chip.place.key}
              type="button"
              className={`birth-chip ${placeKey === chip.place.key ? 'is-selected' : ''}`}
              onClick={() => setPlaceKey(chip.place.key)}
            >
              {lang === 'te' ? chip.labelTe : chip.labelEn}
            </button>
          ))}
        </div>

        <div className="home-quick-actions">
          <button type="button" className="gold-btn home-generate-btn premium-shine" disabled={!canGenerate} onClick={handleGenerate}>
            <Sparkles className="h-6 w-6" />
            <span>
              <strong>{t('Generate Jathakam', 'జాతకం తీయండి')}</strong>
              <small>{t('Open with these details →', 'ఈ వివరాలతో కొత్త జాతకం →')}</small>
            </span>
            <ArrowRight className="h-5 w-5" />
          </button>
          <button type="button" className="ghost-btn" onClick={onOpenWizard}>
            <PenLine className="h-5 w-5" />
            {t('Details & corrections', 'వివరాలు & సవరణలు')}
          </button>
        </div>
        <p className="home-quick-note">
          {t(
            'Tip: this button opens the jathakam with these details. To SAVE a profile for later, use the full form → Save.',
            'గమనిక: ఈ బటన్ ఈ వివరాలతో జాతకం తెరుస్తుంది. తర్వాత కోసం ప్రొఫైల్ సేవ్ చేయాలంటే పూర్తి ఫారం → సేవ్ వాడండి.',
          )}
        </p>
      </section>

      {/* ── Saved profiles: search or load ───────────────── */}
      <section className="home-block" aria-label={t('Saved profiles', 'సేవ్ చేసిన ప్రొఫైల్స్')}>
        <div className="home-section-head">
          <div>
            <h2>
              <UserRound className="home-head-icon home-head-icon--teal" />
              {t('Saved jathakams', 'సేవ్ చేసిన జాతకాలు')}
            </h2>
            <p>{t('Search, tap, and the horoscope opens with those details.', 'వెతికి, తాకితే — ఆ వివరాలతో జాతకం తెరుస్తుంది.')}</p>
          </div>
          <button type="button" className="home-mini-link" onClick={onOpenWizard}>
            <Plus className="h-4 w-4" />
            {t('New profile', 'కొత్త ప్రొఫైల్')}
          </button>
        </div>

        <label className="home-profile-search">
          <Search className="h-4 w-4" />
          <input
            value={profileQuery}
            onChange={(e) => setProfileQuery(e.target.value)}
            placeholder={t('Search by name, place, date…', 'పేరు, స్థలం, తేదీతో వెతకండి…')}
          />
        </label>

        <div className="home-profile-grid">
          {filteredProfiles.map((p) => (
            <button key={p.id ?? p.name} type="button" className="home-profile-chip" onClick={() => onLoadProfile(p)}>
              <span className="home-profile-avatar">{p.name.trim().charAt(0) || '?'}</span>
              <span className="home-profile-text">
                <strong>{p.name.split('(')[0].trim()}</strong>
                <small>{p.date} · {p.city.split('(')[0].trim()}</small>
              </span>
              <ArrowRight className="home-profile-arrow h-4 w-4" />
            </button>
          ))}
          {filteredProfiles.length === 0 && (
            <p className="home-empty">{t('No matching saved jathakam. Try another word — or create a new profile.', 'సరిపోలే జాతకం లేదు. వేరే పదంతో వెతకండి — లేదా కొత్త ప్రొఫైల్ సృష్టించండి.')}</p>
          )}
        </div>
      </section>

      {/* ── All tools: big icon tiles ────────────────────── */}
      <section className="home-block" aria-label={t('All tools', 'అన్ని సాధనాలు')}>
        <div className="home-section-head">
          <div>
            <h2>
              <Layers className="home-head-icon home-head-icon--violet" />
              {t('All tools', 'అన్ని సాధనాలు')}
            </h2>
            <p>{t('Each workspace opens separately — explore freely.', 'ప్రతి విభాగం ప్రత్యేకంగా తెరుస్తుంది — స్వేచ్ఛగా చూడండి.')}</p>
          </div>
        </div>
        <div className="home-tools-grid">
          {QUICK_TOOLS.map((tool, i) => (
            <button key={tool.id} type="button" className="home-tool-card" onClick={() => onNavigate(tool.id)}>
              <span className={`tool-tile tool-tile--${(i % 4) + 1}`}>{tool.icon}</span>
              <span className="home-tool-text">
                <strong>{lang === 'te' ? tool.labelTe : tool.labelEn}</strong>
                <small>{lang === 'te' ? tool.descTe : tool.descEn}</small>
              </span>
              <ArrowRight className="home-tool-arrow h-4 w-4" />
            </button>
          ))}
        </div>
      </section>

      {/* ── How it works ─────────────────────────────────── */}
      <section className="home-block" aria-label={t('How it works', 'ఎలా పనిచేస్తుంది')}>
        <div className="home-section-head">
          <div>
            <h2>
              <Compass className="home-head-icon home-head-icon--rose" />
              {t('How it works', 'ఎలా పనిచేస్తుంది?')}
            </h2>
            <p>{t('Three simple steps — that is the whole journey.', 'మూడు సులభమైన అంచెలు — అంతే.')}</p>
          </div>
        </div>
        <div className="home-steps">
          <div className="home-step">
            <span className="home-step-num">1</span>
            <PenLine className="home-step-icon h-6 w-6" />
            <strong>{t('Give the details', 'వివరాలు ఇవ్వండి')}</strong>
            <small>{t('Birth date, time and place — from the top card or the full form.', 'పుట్టిన తేదీ, సమయం, స్థలం — పై కార్డు నుంచి లేదా పూర్తి ఫారం నుంచి.')}</small>
          </div>
          <div className="home-step">
            <span className="home-step-num">2</span>
            <Sparkles className="home-step-icon h-6 w-6" />
            <strong>{t('Precise calculation', 'ఖచ్చితమైన గణన')}</strong>
            <small>{t('Lahiri ayanamsa, traditional panchang — computed instantly.', 'లహిరి అయనాంశం, సాంప్రదాయ పంచాంగం — వెంటనే గణన.')}</small>
          </div>
          <div className="home-step">
            <span className="home-step-num">3</span>
            <BookOpen className="home-step-icon h-6 w-6" />
            <strong>{t('Read the jathakam', 'జాతకం చదవండి')}</strong>
            <small>{t('Book-style report: charts, dashas, yogas, phalithalu — and PDF.', 'పుస్తకంలా నివేదిక: చక్రాలు, దశలు, యోగాలు, ఫలితాలు — PDF తో సహా.')}</small>
          </div>
        </div>
      </section>

      {/* ── Why us ───────────────────────────────────────── */}
      <section className="home-features" aria-label={t('Why Jyotishyam', 'ఎందుకు Jyotishyam')}>
        <div className="home-feature">
          <ShieldCheck className="h-6 w-6" />
          <strong>{t('Classical & trustworthy', 'సాంప్రదాయ & నమ్మదగినది')}</strong>
          <small>{t('Every reading follows traditional rules. Calculations verified against Swiss Ephemeris golden fixtures (30 epochs, ≤0.03°).', 'ప్రతి ఫలితం సాంప్రదాయ నియమాల ప్రకారం. గణనలు Swiss Ephemeris ప్రమాణాలతో ధృవీకృతం (30 యుగాలు, ≤0.03°).')}</small>
        </div>
        <div className="home-feature">
          <Languages className="h-6 w-6" />
          <strong>{t('Telugu first', 'తెలుగు ముందు')}</strong>
          <small>{t('Full interface and reports in Telugu and English.', 'పూర్తి ఇంటర్‌ఫేస్ మరియు నివేదికలు తెలుగు, ఇంగ్లీషులో.')}</small>
        </div>
        <div className="home-feature">
          <FileDown className="h-6 w-6" />
          <strong>{t('Print & PDF ready', 'ప్రింట్ & PDF సిద్ధం')}</strong>
          <small>{t('Take the jathakam away as a beautiful book.', 'జాతకాన్ని అందమైన పుస్తకంగా తీసుకెళ్లండి.')}</small>
        </div>
        <div className="home-feature">
          <UserRound className="h-6 w-6" />
          <strong>{t('Family profiles', 'కుటుంబ ప్రొఫైల్స్')}</strong>
          <small>{t('Save everyone — switch between jathakams in one tap.', 'అందరినీ సేవ్ చేయండి — ఒక క్లిక్‌లో మార్చండి.')}</small>
        </div>
      </section>
    </div>
  );
}

export default HomeView;
