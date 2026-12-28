/**
 * clientRegistry.ts — పండితుల “గ్రాహక పుస్తకం” (client book) ఇంజిన్.
 *
 * ఉద్దేశం: ఒక యజమాని ఒకసారి వచ్చి జాతకం ఇప్పించుకున్నాడా — ఆ పేరు/ఫోన్/ఫోటో
 * ఇక్కడ ఒకసారి నిల్వ చేస్తే, మళ్లీ ఎప్పుడు కావాలన్నా **పేరు లేదా ఫోన్ నంబర్
 * టైప్ చేసి వెతకగలగాలి**, మళ్లీ వివరాలు టైప్ చేయకుండా. ఫోటో ముద్రణలో
 * మొదటి పుటపై వస్తుంది.
 *
 * ఇది **స్వచ్ఛమైన ఇంజిన్** — బ్రౌజర్/సర్వర్ తెలియదు, ఫైల్ చదవదు. దీని
 * ప్రవర్తన మొత్తం `scripts/verify-client-registry.ts` లో తనిఖీ అవుతుంది.
 */

export interface ClientRecord {
  id: string;
  /** యజమాని పేరు (అక్షరాల మధ్య ఖాళీలు కుదించి) */
  name: string;
  /** సాధారణీకరించిన ఫోన్ — భారతదేశానికి 10 అంకెలు; తెలియకపోతే '' */
  phone: string;
  /** వాడుకరి టైప్ చేసినట్టుగానే (చూపడానికి) */
  rawPhone: string;
  /** గ్రామం / ఊరు */
  village: string;
  /** యజమాని ఫోటో — data:image/(png|jpeg|webp);base64,… (గరిష్ఠం 400 KB) */
  photoDataUrl?: string;
  notes?: string;
  tags: string[];
  /** ISO తేదీ-సమయం */
  createdAt: string;
  updatedAt: string;
  /** ఎన్నిసార్లు వచ్చారు (జాతకం తయారు చేసిన సంఖ్య) */
  visits: number;
}

export const MAX_PHOTO_BYTES = 400 * 1024;
export const MAX_CLIENTS = 500;
export const CLIENT_NAME_MAX = 120;
export const CLIENT_PHONE_MAX = 20;
export const CLIENT_VILLAGE_MAX = 120;
export const CLIENT_NOTES_MAX = 2000;
export const CLIENT_TAGS_MAX = 12;

/* ── అంకెలు: తెలుగు/దేవనాగరి → లాటిన్ ──────────────────────────────── */
const TELUGU_DIGITS = '౦౧౨౩౪౫౬౭౮౯';
const DEVANAGARI_DIGITS = '०१२३४५६७८९';

export function toLatinDigits(input: string): string {
  let out = '';
  for (const ch of input) {
    const t = TELUGU_DIGITS.indexOf(ch);
    if (t >= 0) {
      out += String(t);
      continue;
    }
    const d = DEVANAGARI_DIGITS.indexOf(ch);
    if (d >= 0) {
      out += String(d);
      continue;
    }
    out += ch;
  }
  return out;
}

/* ── ఫోన్ నంబర్ ────────────────────────────────────────────────────── */
/**
 * భారతీయ ఫోన్‌ను 10 అంకెలకు కుదిస్తుంది.
 *  +91 98765 43210 · 098765-43210 · 9876543210 · ౯౮౭౬౫౪౩౨౧౦ → 9876543210
 *  సరికాకపోతే null (తప్పు నంబర్ నిల్వ చేయము).
 */
export function normalizePhone(raw: string | undefined | null): string | null {
  if (typeof raw !== 'string') return null;
  const digits = toLatinDigits(raw).replace(/\D+/g, '');
  const hadCountryCode = /^\s*(\+|00)/.test(raw);
  let d = digits;
  if (d.startsWith('0091')) d = d.slice(4);
  else if (d.startsWith('91') && d.length > 10) d = d.slice(2);
  if (d.startsWith('0') && d.length > 10) d = d.slice(1);
  if (d.length === 10 && /^[6-9]\d{9}$/.test(d)) return d;
  // దేశ కోడ్ ఇచ్చినప్పుడు మాత్రమే భారతేతర నంబర్లు (NRI యజమానులు) అంగీకారం.
  // కోడ్ లేకుండా 8–9 అంకెలు ఉంటే అది కత్తిరించిన భారతీయ నంబర్ — తిరస్కరిస్తాము.
  if (hadCountryCode && d.length >= 8 && d.length <= 15) return d;
  if (d.length === 10) return d; // 10 అంకెలు (6-9 తో మొదలుకాకపోయినా — ఉదా. 5…)
  return null;
}

/** వెతకడానికి ఫోన్ రూపాలు: పూర్తి · చివరి 6 · చివరి 4 */
export function phoneVariants(phone: string): string[] {
  if (!phone) return [];
  const out = new Set<string>([phone]);
  if (phone.length > 6) out.add(phone.slice(-6));
  if (phone.length > 4) out.add(phone.slice(-4));
  return [...out];
}

/* ── వెతుకుడు ──────────────────────────────────────────────────────── */
export type MatchField = 'phone' | 'name' | 'village' | 'tag';

export interface ClientHit {
  client: ClientRecord;
  /** ఏ అంశంపై పోలిక జరిగింది */
  matchedOn: MatchField;
  /** ఎంత బలమైన పోలిక (ఎక్కువ = ముందు) */
  rank: number;
}

const squash = (s: string): string =>
  toLatinDigits(s).toLowerCase().replace(/[\s.,'’\-_/]+/g, '');

/**
 * పేరు · ఫోన్ · గ్రామం · ట్యాగ్‌తో వెతుకుతుంది.
 * ఖాళీ ప్రశ్నకు ఇటీవల వచ్చినవారు (updatedAt అవరోహణ).
 */
export function searchClients(clients: ClientRecord[], query: string, limit = 20): ClientHit[] {
  const q = toLatinDigits(query ?? '').trim();

  // ఖాళీ ప్రశ్న = ఇటీవల వచ్చినవారి జాబితా (పండితుడు ఎప్పుడూ ఏదో చూడాలి)
  if (!q) {
    return sortClients(clients)
      .slice(0, Math.max(1, limit))
      .map((client) => ({ client, matchedOn: 'name' as MatchField, rank: 0 }));
  }

  const rawDigits = q.replace(/\D+/g, '');
  // +91 98765 43210 → 919876543210 · 098765… → 09876543210 — సరిపోయే రూపాలన్నీ ప్రయత్నించు
  const digitForms = new Set<string>();
  if (rawDigits) {
    digitForms.add(rawDigits);
    if (rawDigits.length > 10) digitForms.add(rawDigits.slice(-10));
    const noZero = rawDigits.replace(/^0+/, '');
    if (noZero && noZero !== rawDigits) digitForms.add(noZero);
  }
  const digitsList = [...digitForms].filter((d) => d.length >= 3);
  const qs = squash(q);
  const hits: ClientHit[] = [];

  for (const client of clients) {
    const nameS = squash(client.name);
    const villageS = squash(client.village ?? '');
    const tagS = (client.tags ?? []).map(squash);

    let best: ClientHit | null = null;
    const consider = (field: MatchField, rank: number) => {
      if (!best || rank > best.rank) best = { client, matchedOn: field, rank };
    };

    if (client.phone) {
      for (const digits of digitsList) {
        if (client.phone === digits) { consider('phone', 1000); break; }
        if (digits.length >= 6 && client.phone.endsWith(digits)) { consider('phone', 900); break; }
        if (digits.length >= 4 && client.phone.endsWith(digits)) { consider('phone', 700); break; }
        if (client.phone.startsWith(digits)) consider('phone', 600);
      }
    }

    if (qs.length > 0) {
      if (nameS === qs) consider('name', 800);
      else if (nameS.startsWith(qs)) consider('name', 650);
      else if (nameS.includes(qs)) consider('name', 500);
      if (villageS && villageS === qs) consider('village', 450);
      else if (villageS && villageS.includes(qs)) consider('village', 350);
      if (tagS.some((t) => t === qs)) consider('tag', 300);
      else if (tagS.some((t) => t.includes(qs))) consider('tag', 250);
    }

    if (best) hits.push(best);
  }

  hits.sort((a, b) => b.rank - a.rank || b.client.updatedAt.localeCompare(a.client.updatedAt));
  return hits.slice(0, Math.max(1, limit));
}

/* ── డూప్లికేట్ గుర్తింపు ─────────────────────────────────────────── */
export interface DuplicateReport {
  duplicate: boolean;
  reason: 'same_phone' | 'same_name_village' | null;
  existing?: ClientRecord;
}

/**
 * ఇదే ఫోన్ ఉన్నవారు, లేదా ఇదే పేరు + ఇదే గ్రామం ఉన్నవారు ఉంటే “ఇదే యజమాని” అని చెబుతుంది.
 * (ఫోన్ లేకపోయినా పేరు+గ్రామం సరిపోతే మళ్లీ నమోదు చేయకూడదు.)
 */
export function findDuplicate(
  clients: ClientRecord[],
  input: { name: string; phone?: string; village?: string },
  ignoreId?: string
): DuplicateReport {
  const phone = normalizePhone(input.phone);
  const nameS = squash(input.name ?? '');
  const villageS = squash(input.village ?? '');

  for (const c of clients) {
    if (ignoreId && c.id === ignoreId) continue;
    if (phone && c.phone === phone) return { duplicate: true, reason: 'same_phone', existing: c };
  }
  if (nameS && villageS) {
    for (const c of clients) {
      if (ignoreId && c.id === ignoreId) continue;
      if (squash(c.name) === nameS && squash(c.village ?? '') === villageS) {
        return { duplicate: true, reason: 'same_name_village', existing: c };
      }
    }
  }
  return { duplicate: false, reason: null };
}

/* ── ఫోటో ──────────────────────────────────────────────────────────── */
export interface PhotoCheck {
  ok: boolean;
  bytes: number;
  error?: 'not_data_url' | 'unsupported_type' | 'too_large' | 'empty';
}

const PHOTO_RE = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/;

/**
 * ఫోటో ధ్రువీకరణ. SVG **నిషేధం** (స్క్రిప్ట్ దాడి), 400 KB పరిమితి.
 */
export function validatePhoto(dataUrl: string | undefined | null): PhotoCheck {
  if (!dataUrl) return { ok: false, bytes: 0, error: 'empty' };
  if (!dataUrl.startsWith('data:')) return { ok: false, bytes: 0, error: 'not_data_url' };
  const m = PHOTO_RE.exec(dataUrl);
  if (!m) return { ok: false, bytes: 0, error: 'unsupported_type' };
  const base64 = m[2];
  const bytes = Math.floor((base64.length * 3) / 4) - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0);
  if (bytes > MAX_PHOTO_BYTES) return { ok: false, bytes, error: 'too_large' };
  if (bytes < 40) return { ok: false, bytes, error: 'empty' };
  return { ok: true, bytes };
}

/* ── నమోదు / నవీకరణ ───────────────────────────────────────────────── */
export interface ClientDraft {
  name: string;
  phone?: string;
  village?: string;
  photoDataUrl?: string;
  notes?: string;
  tags?: string[];
}

export interface UpsertResult {
  ok: boolean;
  clients: ClientRecord[];
  client?: ClientRecord;
  duplicate?: DuplicateReport;
  error?: string;
}

const clean = (s: string | undefined, max: number): string =>
  (s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/**
 * కొత్త గ్రాహకుడిని చేర్చు, లేదా ఉన్నవారిని నవీకరించు.
 * · ఇదే ఫోన్ ఉన్నవారు ఉంటే డూప్లికేట్ చేయము — ఉన్న రికార్డునే నవీకరిస్తాము (force ఇస్తే తప్ప)
 * · ఫోటో తప్పు రకం/పెద్దది అయితే మొత్తం నమోదు తిరస్కరణ (సగం డేటా నిల్వ చేయము)
 */
export function upsertClient(
  clients: ClientRecord[],
  draft: ClientDraft,
  options: { now?: string; id?: string; force?: boolean } = {}
): UpsertResult {
  const now = options.now ?? new Date().toISOString();
  const name = clean(draft.name, CLIENT_NAME_MAX);
  if (!name) return { ok: false, clients, error: 'name_required' };

  const rawPhone = clean(draft.phone, CLIENT_PHONE_MAX);
  let phone = '';
  if (rawPhone) {
    const normalized = normalizePhone(rawPhone);
    if (!normalized) return { ok: false, clients, error: 'invalid_phone' };
    phone = normalized;
  }

  const village = clean(draft.village, CLIENT_VILLAGE_MAX);
  const notes = draft.notes ? clean(draft.notes, CLIENT_NOTES_MAX) : undefined;

  let photoDataUrl: string | undefined;
  if (draft.photoDataUrl) {
    const check = validatePhoto(draft.photoDataUrl);
    if (!check.ok) return { ok: false, clients, error: `photo_${check.error}` };
    photoDataUrl = draft.photoDataUrl;
  }

  const tags = [...new Set((draft.tags ?? []).map((t) => clean(t, 40)).filter(Boolean))].slice(0, CLIENT_TAGS_MAX);

  const dup = findDuplicate(clients, { name, phone, village }, options.id);
  if (!options.force && dup.duplicate) {
    return { ok: false, clients, duplicate: dup, error: `duplicate_${dup.reason}` };
  }

  const existingIdx = options.id ? clients.findIndex((c) => c.id === options.id) : -1;
  if (existingIdx >= 0) {
    const prev = clients[existingIdx];
    const updated: ClientRecord = {
      ...prev,
      name,
      phone: phone || prev.phone,
      rawPhone: rawPhone || prev.rawPhone,
      village: village || prev.village,
      photoDataUrl: photoDataUrl ?? prev.photoDataUrl,
      notes: notes ?? prev.notes,
      tags: tags.length ? tags : prev.tags,
      updatedAt: now,
    };
    const next = [...clients];
    next[existingIdx] = updated;
    return { ok: true, clients: next, client: updated };
  }

  if (clients.length >= MAX_CLIENTS) {
    return { ok: false, clients, error: 'limit_reached' };
  }

  const id = options.id ?? `client-${now.replace(/\D/g, '').slice(0, 14)}-${Math.random().toString(36).slice(2, 8)}`;
  const client: ClientRecord = {
    id,
    name,
    phone,
    rawPhone,
    village,
    photoDataUrl,
    notes,
    tags,
    createdAt: now,
    updatedAt: now,
    visits: 1,
  };
  return { ok: true, clients: [client, ...clients], client };
}

/** జాతకం/ప్లాన్ తయారు చేసిన ప్రతిసారీ లెక్క పెరుగుతుంది */
export function recordVisit(clients: ClientRecord[], id: string, now = new Date().toISOString()): ClientRecord[] {
  return clients.map((c) => (c.id === id ? { ...c, visits: c.visits + 1, updatedAt: now } : c));
}

/** ఇటీవల వచ్చినవారు ముందు */
export function sortClients(clients: ClientRecord[]): ClientRecord[] {
  return [...clients].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.name.localeCompare(b.name));
}

/* ── ముద్రణకు మొదటి పుట వివరాలు ─────────────────────────────────── */
export interface ClientCardLine {
  label: string;
  value: string;
}

/**
 * ముద్రిత జాతకం **మొదటి పుట**పై వచ్చే యజమాని వివరాల పంక్తులు (తెలుగు).
 * ఫోటో ఉంటే `photo` కూడా ఇస్తుంది — పుటలో పేరు పక్కన వేయడానికి.
 */
export function clientCard(client: ClientRecord): { lines: ClientCardLine[]; photo?: string } {
  const lines: ClientCardLine[] = [{ label: 'యజమాని', value: client.name }];
  if (client.rawPhone || client.phone) lines.push({ label: 'ఫోన్', value: client.rawPhone || client.phone });
  if (client.village) lines.push({ label: 'గ్రామం', value: client.village });
  if (client.visits > 0) lines.push({ label: 'సందర్శనలు', value: String(client.visits) });
  return { lines, photo: client.photoDataUrl };
}

/** PDF ఫైల్ పేరు: `Charan_2026-12-22_Jathakam.pdf` (తెలుగు అక్షరాలు ఫైల్ పేరుకు సురక్షితం కావు) */
export function pdfFileName(client: ClientRecord, kind: 'Jathakam' | 'Vastu' | 'Prashna', isoDate: string): string {
  const ascii = (client.name || 'Client')
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, 40) || 'Client';
  return `${ascii}_${isoDate}_${kind}.pdf`;
}

/* ── భద్రత: బయటికి పంపే ముందు ────────────────────────────────────── */
/**
 * API ప్రతిస్పందనలో ఇచ్చే రూపం. సర్వర్ సెషన్ ఐడి, ఇంటర్నల్ పథాలు ఎప్పుడూ బయటికి పోకూడదు.
 * (ఫోటో స్థానిక యంత్రంలోనే ఉంటుంది — ఇది ముద్రణకే.)
 */
export function toApiClient(client: ClientRecord): Omit<ClientRecord, never> {
  return {
    id: client.id,
    name: client.name,
    phone: client.phone,
    rawPhone: client.rawPhone,
    village: client.village,
    photoDataUrl: client.photoDataUrl,
    notes: client.notes,
    tags: [...client.tags],
    createdAt: client.createdAt,
    updatedAt: client.updatedAt,
    visits: client.visits,
  };
}
