import { STATE_DISTRICT_ATLAS } from './teluguJathakam.ts';
import { WORLD_CITIES } from './ephemeris.ts';

export interface PlaceOption {
  key: string;
  labelTe: string;
  labelEn: string;
  country: string;
  lat: number;
  lng: number;
  offset: number;
  zone: string;
  isIndia: boolean;
  search: string;
}

/** 'E.Godavari (Rajahmundry)' → 'E.Godavari · Rajahmundry'; 'Mumbai (Mumbai City)' → 'Mumbai'. */
function compactName(name: string): string {
  const m = name.match(/^(.*?)[\s]*\((.*?)\)\s*$/);
  if (!m) return name.trim();
  const base = m[1].trim();
  const extra = m[2].trim();
  if (!extra || !base) return base || extra || name.trim();
  if (extra.toLowerCase().includes(base.toLowerCase()) || base.toLowerCase().includes(extra.toLowerCase())) return base;
  return `${base} · ${extra}`;
}

export const places: PlaceOption[] = [
  ...STATE_DISTRICT_ATLAS.filter((state) => state.countryTe === 'భారతదేశం').flatMap((state) =>
    state.districts.map((p) => {
      const te = compactName(p.nameTe);
      const en = compactName(p.nameEn);
      return {
        key: `${state.id}-${p.id}`,
        labelTe: te === en ? te : `${te} (${en})`,
        labelEn: en,
        country: state.countryTe,
        lat: p.lat,
        lng: p.lng,
        offset: p.tzOffsetHours,
        zone: 'Asia/Kolkata',
        isIndia: true,
        search: `${p.nameTe} ${p.nameEn} ${state.nameTe}`.toLowerCase(),
      };
    })
  ),
  ...WORLD_CITIES.map((p) => ({
    key: `world-${p.id}`,
    labelTe: p.name,
    labelEn: p.name,
    country: p.country,
    lat: p.lat,
    lng: p.lng,
    offset: p.tzOffsetHours,
    zone: p.tzName,
    isIndia: /india/i.test(p.country),
    search: `${p.name} ${p.country}`.toLowerCase(),
  })),
];

export function placeLabel(p: PlaceOption, lang: 'te' | 'en'): string {
  return lang === 'te' ? p.labelTe : p.labelEn;
}

/** Hand-curated popular city chips with clean, short labels. */
const POPULAR_CHIP_SPECS: { labelTe: string; labelEn: string; find: string }[] = [
  { labelTe: 'హైదరాబాద్', labelEn: 'Hyderabad', find: 'hyderabad' },
  { labelTe: 'విజయవాడ', labelEn: 'Vijayawada', find: 'vijayawada' },
  { labelTe: 'వరంగల్', labelEn: 'Warangal', find: 'warangal' },
  { labelTe: 'విశాఖపట్నం', labelEn: 'Visakhapatnam', find: 'visakhapatnam' },
  { labelTe: 'తిరుపతి', labelEn: 'Tirupati', find: 'tirupati' },
  { labelTe: 'గుంటూరు', labelEn: 'Guntur', find: 'guntur' },
  { labelTe: 'కాకినాడ', labelEn: 'Kakinada', find: 'kakinada' },
  { labelTe: 'రాజమహేంద్రవరం', labelEn: 'Rajahmundry', find: 'rajahmundry' },
  { labelTe: 'నెల్లూరు', labelEn: 'Nellore', find: 'nellore' },
  { labelTe: 'కరీంనగర్', labelEn: 'Karimnagar', find: 'karimnagar' },
  { labelTe: 'నిజామాబాద్', labelEn: 'Nizamabad', find: 'nizamabad' },
  { labelTe: 'ఖమ్మం', labelEn: 'Khammam', find: 'khammam' },
  { labelTe: 'బెంగళూరు', labelEn: 'Bengaluru', find: 'bengaluru' },
  { labelTe: 'చెన్నై', labelEn: 'Chennai', find: 'chennai' },
  { labelTe: 'ముంబై', labelEn: 'Mumbai', find: 'mumbai' },
  { labelTe: 'న్యూఢిల్లీ', labelEn: 'New Delhi', find: 'delhi' },
];

export interface PopularChip {
  place: PlaceOption;
  labelTe: string;
  labelEn: string;
}

export const popularChips: PopularChip[] = POPULAR_CHIP_SPECS.map((c) => {
  const place = places.find((p) => p.search.includes(c.find));
  return place ? { place, labelTe: c.labelTe, labelEn: c.labelEn } : null;
}).filter((c): c is PopularChip => Boolean(c));
