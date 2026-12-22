import type { ReactNode } from 'react';
import {
  Layers,
  Award,
  Scale,
  CheckCircle2,
  Sparkles,
  BookOpen,
  Calendar,
  Compass,
  ShieldAlert,
  HeartHandshake,
  BarChart3,
  Clock,
  ShieldCheck,
  Flame,
} from 'lucide-react';

/**
 * జాతక మహాగ్రంథ అధ్యాయాల జాబితా — ఒకే మూలం.
 * యాప్ నావిగేషన్, పుస్తక శీర్షిక, తనిఖీలు అన్నీ ఇక్కడి నుండి సంఖ్య తీసుకుంటాయి,
 * కాబట్టి "21 అధ్యాయాలు" వంటి తప్పుడు సంఖ్యలు మళ్లీ రావు.
 *
 * Lives in its own tiny module so App.tsx can show the chapter count without
 * statically importing the 4,600-line book view (which stays code-split).
 */
export type JathakamChapter =
  | 'all'
  | 'pandita_vicharam'
  | 'sampradaya_samanyaya'
  | 'sampoorna_jeevita_charitra'
  | 'sookshma_nadi_kp'
  | 'siddhanta_verifications'
  | 'siddhanta_appendices'
  | 'panchanga_kundali'
  | 'avakahada_ghata'
  | 'yoga_vichara'
  | 'life_domains_deep'
  | 'shodashavarga_jaimini'
  | 'shadbala_ashtakavarga'
  | 'grantha_research'
  | 'life_pillars'
  | 'dwadasha_bhava'
  | 'dasha_kalachakram'
  | 'phala_vivechana'
  | 'dosha_parihara'
  | 'upaya_pariharas'
  | 'tajika_varshaphala'
  | 'favourable_periods'
  | 'upagrahas'
  | 'transit_forecast'
  | 'advanced_visualizations'
  | 'pramana_pattika';

export const JATHAKAM_CHAPTERS: { id: JathakamChapter; labelTe: string; icon: ReactNode }[] = [
  { id: 'all', labelTe: 'సంపూర్ణ మహాగ్రంథం (అన్ని అధ్యాయాలు)', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'pandita_vicharam', labelTe: 'పండిత విచారణ — జాతకం అసలు ఏమిటి? (స్తంభాలు · బలం · భావాలు · నేరుగా సమాధానాలు)', icon: <Award className="w-3.5 h-3.5" /> },
  { id: 'sampradaya_samanyaya', labelTe: 'పండిత విచారణ–2. సప్త-సంప్రదాయ సమన్వయం (పారాశరీ · అష్టకవర్గ · జైమిని · వింశోత్తరి · కేపీ · చరదశ · తాజిక)', icon: <Scale className="w-3.5 h-3.5" /> },
  { id: 'pramana_pattika', labelTe: 'పండిత విచారణ–3. గణన పద్ధతి — ప్రతి అంకె వెనుక సూత్రం & గ్రంథ ప్రమాణం', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  { id: 'sampoorna_jeevita_charitra', labelTe: '0. సంపూర్ణ జీవిత చరిత్ర (0–100 సం. 7 పర్వాలు & నవగ్రహ ఫలితాలు)', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'sookshma_nadi_kp', labelTe: '0A. 100% కుండలి సూక్ష్మ నాడి, భావాధిపతి, KP సబ్-లార్డ్ & 18 మూల గ్రంథాలు', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'tajika_varshaphala', labelTe: '0B. తాజిక వర్షఫలం & 12-నెలల దినచర్య ఫలితాలు (Varshaphala & 12-Month)', icon: <Calendar className="w-3.5 h-3.5" /> },
  { id: 'panchanga_kundali', labelTe: '1. పంచాంగం, ఇష్టఘడియలు & నవగ్రహాలు', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'upagrahas', labelTe: 'ఉపగ్రహాలు (Dhumadi · Gulikadi groups — దుండుభ, గులిక, చాయా గ్రహాలు)', icon: <ShieldAlert className="w-3.5 h-3.5" /> },
  { id: 'avakahada_ghata', labelTe: '1A. అవకహడ, ఘాత చక్రం & నామాక్షరం', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'yoga_vichara', labelTe: '1B. యోగ విచారణ — రాజ, ధన & మహాపురుష యోగాలు', icon: <Award className="w-3.5 h-3.5" /> },
  { id: 'life_domains_deep', labelTe: '1C. వివాహం · ఉద్యోగం · చదువు · ఆరోగ్యం — లోతైన విశ్లేషణ', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
  { id: 'siddhanta_verifications', labelTe: '2. గణిత తనిఖీ, భావ చలిత, పంచధా మైత్రి & అవస్థలు', icon: <CheckCircle2 className="w-3.5 h-3.5" /> },
  { id: 'siddhanta_appendices', labelTe: '3. మాందీ-ఉపగ్రహాలు, ఇష్ట-కష్ట ఫల, భావ బల & శోధన పిండ', icon: <Award className="w-3.5 h-3.5" /> },
  { id: 'shodashavarga_jaimini', labelTe: '4. షోడశవర్గ & జైమిని కారకులు', icon: <Award className="w-3.5 h-3.5" /> },
  { id: 'shadbala_ashtakavarga', labelTe: '5. షడ్బల, అష్టకవర్గ & తారాబలం', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { id: 'grantha_research', labelTe: '6. 12 ప్రాచీన గ్రంథాల పరిశోధన', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'life_pillars', labelTe: '7. జీవిత 6 ప్రధాన రంగాలు', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'dwadasha_bhava', labelTe: '8. ద్వాదశ భావ ఫలితాలు (1–12)', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'dasha_kalachakram', labelTe: '9. 120 సం. దశా-భుక్తి కాలచక్రం', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'transit_forecast', labelTe: 'గోచార ఫలం (Transit Forecast — దశా × గోచార సమన్వయం)', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'phala_vivechana', labelTe: '9A. సాముదాయిక అష్టకవర్గ ఫలం, 81 భుక్తి ఫలాలు & గ్రహ సహాయక సూచిక', icon: <BarChart3 className="w-3.5 h-3.5" /> },
  { id: 'dosha_parihara', labelTe: '10. దోష పరీక్ష (కుజ/కాలసర్ప/శని)', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
  { id: 'upaya_pariharas', labelTe: '11. ఉపాయములు & పరిహారాలు (Upaya & Pariharas)', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'favourable_periods', labelTe: 'అనుకూల కాలాలు (ఉద్యోకం · వివాహం · వ్యాపారం · గృహప్రవేశం)', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'advanced_visualizations', labelTe: 'అdvanced Visualisations — దశా కోన్ · గ్రహ రంగు మందలం · యోగ చిత్రాలు · దృష్టి ఫలితాలు', icon: <Layers className="w-3.5 h-3.5" /> },
];

/** నిజమైన అధ్యాయాల సంఖ్య ('అన్నీ' అనే ఎంపికను లెక్కించము) */
export const JATHAKAM_SECTION_COUNT = JATHAKAM_CHAPTERS.length - 1;
