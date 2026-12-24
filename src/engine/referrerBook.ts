/**
 * referrerBook.ts — రిఫరర్ / పండిట్ బ్రాండింగ్ (co-branded jathakam book).
 *
 * ఈ జాతక గ్రంథాన్ని ఎవరు రిఫర్ చేశారో (మా పంతులు గారు / జ్యోతిష మార్గదర్శి)
 * వారి పేరు, ఫోటో, ఫోన్ నంబర్, కథ భద్రపరచుకునే వ్యవస్థ. ఎంచుకున్న పండిట్ ఉంటే:
 *   • ప్రతి పుట అడుగున ఒక లైను ముద్ర: చిన్న ఫోటో · పేరు · ఫోన్
 *   • మొదటి పుటలో పెద్ద ఫోటోతో పరిచయం & వారి కథ
 * అతను/ఆమె ఈ పుస్తకాన్ని తమ పుస్తకంగానే ఇవ్వగలరు — ఇద్దరికీ లాభం.
 *
 * డిజైన్: ఈ ఫైల్ పూర్తిగా శుద్ధం (pure) — storage ని బయటి నుంచి ఇస్తారు.
 * PDF కాంపోనెంట్లు లోపల browser API లు వాడవు; ఫోటో కేవలం data-URL స్ట్రింగ్.
 */

export interface ReferrerBrand {
  /** పూర్తి పేరు (ఉదా. శ్రీ వేంకటరమణ శాస్త్రి) */
  name: string;
  /** ఫోన్ నంబర్ — పుస్తకంలో ముద్రించబడుతుంది */
  phone: string;
  /** బిరుదా / హోదా (ఉదా. జ్యోతిష పండితులు, వాస్తు శాస్త్రవేత్త) */
  titleTe?: string;
  /** ఊరు / కేంద్రం (ఉదా. కామారెడ్డి, తెలంగాణ) */
  placeTe?: string;
  /** పండిట్ గారి కథ — మొదటి పుటలో ముద్రించబడుతుంది */
  storyTe?: string;
  /** ఫోటో — చిన్న data-URL (JPEG/PNG base64), దిగువ ముద్రకు & మొదటి పుటకు */
  photoDataUrl?: string;
}

export interface StoredReferrer extends ReferrerBrand {
  id: string;
  createdAt: string; // ISO
}

/** ముద్ర పొడవు పరిమితులు — పుస్తక లేఅవుట్ ఎప్పుడూ చెక్కుచెదరకుండా. */
export const REFERRER_LIMITS = {
  name: 60,
  phone: 24,
  titleTe: 60,
  placeTe: 60,
  storyTe: 1200,
  /** ఫోటో data-URL గరిష్ఠ పొడవు (≈ 120 KB) — localStorage & PDF రెండింటికీ సురక్షితం. */
  photoDataUrl: 160_000,
} as const;

export const REFERRER_STORE_KEY = 'jp_referrer_profiles_v1';
export const ACTIVE_REFERRER_KEY = 'jp_active_referrer_v1';

const clip = (v: unknown, max: number): string =>
  typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';

/**
 * శుద్ధీకరించి ధృవీకరించిన బ్రాండ్‌ను ఇస్తుంది; పేరు ఖాళీ అయితే null.
 * ఫోన్‌లో అంకెలు ఉండాలి (కనీసం 6).
 */
export function sanitizeReferrer(input: Partial<ReferrerBrand> | null | undefined): ReferrerBrand | null {
  if (!input) return null;
  const name = clip(input.name, REFERRER_LIMITS.name);
  const phone = clip(input.phone, REFERRER_LIMITS.phone);
  if (!name) return null;
  if (!/\d{6,}/.test(phone.replace(/\D/g, '')) && phone.replace(/\D/g, '').length < 6) return null;
  const brand: ReferrerBrand = { name, phone };
  const titleTe = clip(input.titleTe, REFERRER_LIMITS.titleTe);
  if (titleTe) brand.titleTe = titleTe;
  const placeTe = clip(input.placeTe, REFERRER_LIMITS.placeTe);
  if (placeTe) brand.placeTe = placeTe;
  const storyTe = typeof input.storyTe === 'string' ? input.storyTe.trim().slice(0, REFERRER_LIMITS.storyTe) : '';
  if (storyTe) brand.storyTe = storyTe;
  const photo = typeof input.photoDataUrl === 'string' ? input.photoDataUrl : '';
  if (/^data:image\/(?:png|jpe?g|webp);base64,/.test(photo) && photo.length <= REFERRER_LIMITS.photoDataUrl) {
    brand.photoDataUrl = photo;
  }
  return brand;
}

/** ప్రతి పుట అడుగున ముద్రించే ఒకే లైను. */
export function referrerFooterLine(brand: ReferrerBrand): string {
  const parts = [`ఈ జాతకం అందించినవారు: ${brand.titleTe ? `${brand.titleTe} ` : ''}${brand.name}`];
  if (brand.phone) parts.push(`ఫోన్: ${brand.phone}`);
  if (brand.placeTe) parts.push(brand.placeTe);
  return parts.join(' · ');
}

/** మొదటి పుట పరిచయ శీర్షిక. */
export function referrerIntroHeading(brand: ReferrerBrand): string {
  return `ఈ జాతక గ్రంథ సమర్పణ — ${brand.titleTe ? `${brand.titleTe} ` : ''}${brand.name}`;
}

type ReadableStorage = Pick<Storage, 'getItem'>;
type WritableStorage = Pick<Storage, 'setItem'>;

export function loadStoredReferrers(storage: ReadableStorage | null | undefined): StoredReferrer[] {
  try {
    const raw = storage?.getItem(REFERRER_STORE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: StoredReferrer[] = [];
    for (const item of parsed) {
      if (typeof item !== 'object' || item === null) continue;
      const rec = item as Partial<StoredReferrer>;
      const brand = sanitizeReferrer(rec);
      if (!brand || typeof rec.id !== 'string' || !rec.id) continue;
      out.push({ ...brand, id: rec.id, createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : '' });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveStoredReferrers(storage: WritableStorage | null | undefined, list: StoredReferrer[]): boolean {
  try {
    storage?.setItem(REFERRER_STORE_KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveReferrerId(storage: ReadableStorage | null | undefined): string | null {
  try {
    return storage?.getItem(ACTIVE_REFERRER_KEY) ?? null;
  } catch {
    return null;
  }
}

export function saveActiveReferrerId(storage: WritableStorage | null | undefined, id: string | null): void {
  try {
    storage?.setItem(ACTIVE_REFERRER_KEY, id ?? '');
  } catch {
    // storage నిషేధితం — ముద్ర లేకుండా కొనసాగుతుంది
  }
}

/** ఎంచుకున్న సక్రియ పండిట్ — జాబితాలో లేకపోతే null. */
export function activeReferrerOf(list: StoredReferrer[], activeId: string | null): StoredReferrer | null {
  if (!activeId) return null;
  return list.find((r) => r.id === activeId) ?? null;
}

/** కొత్త id — browser/Node రెండింటిలోనూ పనిచేస్తుంది. */
export function newReferrerId(): string {
  const rand = Math.floor(Math.random() * 1e9).toString(36);
  return `ref-${Date.now().toString(36)}-${rand}`;
}
