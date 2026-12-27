/**
 * తేదీ ప్రదర్శన ఒకే విధంగా — **రోజు-నెల-సంవత్సరం (DD-MM-YYYY)**.
 *
 * లోపల లెక్కలకు, డేటాబేస్‌కు, పోలికలకు ISO (YYYY-MM-DD) రూపమే ఉంచుతాం —
 * అది మార్చితే క్రమం/పోలికలు విరుగుతాయి. కానీ **వాడుకరికి కనిపించే చోట**
 * (పుస్తకం, పఠన నివేదిక, తెరపై పట్టికలు) ఎప్పుడూ DD-MM-YYYY.
 *
 * ఉదా. `1998-08-06` → `06-08-1998` · `2001-02-16 → 2101-02-17` → `16-02-2001 → 17-02-2101`
 */

/** ISO తేదీ గుర్తింపు (సంవత్సరం 4 అంకెలు; చుట్టూ అంకెలు ఉండకూడదు). */
const ISO_DATE_RE = /(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g;

/** ఒక ISO తేదీ → DD-MM-YYYY. తేదీ కానిది ఇచ్చినా మార్పు లేకుండా తిరిగి ఇస్తుంది. */
export function toDisplayDate(isoDate: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate ?? '');
  if (!m) return isoDate;
  return `${m[3]}-${m[2]}-${m[1]}`;
}

/** వాక్యం మధ్యలో ఉన్న ప్రతి ISO తేదీని DD-MM-YYYY కి మారుస్తుంది. */
export function formatDatesTe(text: string): string {
  if (!text || text.indexOf('-') === -1) return text;
  if (!/\d{4}-\d{2}-\d{2}/.test(text)) return text;
  return text.replace(ISO_DATE_RE, (_m, y: string, mo: string, d: string) => `${d}-${mo}-${y}`);
}

/** DD-MM-YYYY రూపం చెల్లుబాటు అవుతుందా (నిజమైన రోజు/నెల/సంవత్సరం). */
export function isValidDisplayDate(value: string): boolean {
  const m = /^(\d{2})-(\d{2})-(\d{4})$/.exec(value ?? '');
  if (!m) return false;
  const day = Number(m[1]);
  const month = Number(m[2]);
  const year = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return false;
  const dim = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= dim && year >= 1800 && year <= 2299;
}

/**
 * నిర్మాణం (object/array) లోపల ఉన్న అన్ని స్ట్రింగ్‌లలో తేదీలను మార్చి, కొత్త నిర్మాణం ఇస్తుంది.
 * (పఠన నివేదిక లాంటి డేటా ఒకే చోట నుంచి తయారయ్యే చోట ఉపయోగం.)
 */
export function formatDatesDeep<T>(value: T, depth = 0): T {
  if (typeof value === 'string') return formatDatesTe(value) as unknown as T;
  if (depth > 8 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => formatDatesDeep(v, depth + 1)) as unknown as T;
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return value;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = formatDatesDeep(v, depth + 1);
  return out as T;
}
