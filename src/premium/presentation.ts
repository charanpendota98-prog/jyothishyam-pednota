import { ZODIAC_SIGNS } from '../engine/ephemeris.ts';
import { TELUGU_PLANETS, TELUGU_NAKSHATRAS } from '../engine/teluguJathakam.ts';
import { TELUGU_RASIS } from '../engine/rasiNames.ts';
import type { IndicatorTone, PeriodChain } from './consultationEngine.ts';

export const signName = (index: number, lang: 'te' | 'en') => lang === 'te' ? TELUGU_RASIS[index]?.nameTe ?? '—' : ZODIAC_SIGNS[index]?.name ?? '—';
export const planetName = (id: string | null | undefined, lang: 'te' | 'en') => !id ? '—' : lang === 'te' ? TELUGU_PLANETS[id]?.nameTe ?? id : id;
export const chainText = (chain: PeriodChain | null, lang: 'te' | 'en') => chain ? [chain.maha, chain.antar, chain.pratyantar].map((id) => planetName(id, lang)).join(' / ') : lang === 'te' ? 'దశ అందుబాటులో లేదు' : 'Period unavailable';
export const toneText = (tone: IndicatorTone, lang: 'te' | 'en') => ({ supportive: { en: 'Supportive indicators', te: 'అనుకూల సూచనలు' }, mixed: { en: 'Mixed indicators', te: 'మిశ్రమ సూచనలు' }, caution: { en: 'Review with care', te: 'జాగ్రత్త పరిశీలన' }, neutral: { en: 'Context needed', te: 'సందర్భం అవసరం' } })[tone][lang];

export const nakshatraName = (name: string, lang: 'te' | 'en') => lang === 'te' ? TELUGU_NAKSHATRAS.find((n) => n.nameEn === name)?.nameTe ?? name : name;
export const changedFactors = (items: string[], lang: 'te' | 'en') => items.map((item) => lang === 'te' ? ({ 'D1 Lagna': 'D1 లగ్నం', 'D9 Lagna': 'D9 లగ్నం', 'D10 Lagna': 'D10 లగ్నం', 'Moon nakshatra/pada': 'చంద్ర నక్షత్రం/పాదం' })[item] ?? item : item).join(', ');
