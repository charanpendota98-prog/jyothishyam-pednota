// Environment must be loaded before any module body reads process.env.
import 'dotenv/config';
import { reviewSafetyText } from './src/agents/careSkills.ts';
import { readSealedFile, resolveKey, writeSealedFile } from './src/security/atRest.ts';
import express from 'express';
import compression from 'compression';
import type { NextFunction, Request, Response } from 'express';
import { createServer } from 'node:http';
import { createHash, timingSafeEqual } from 'node:crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  calculateChart,
  calculateSynastryComparison,
  type BirthInput,
  type ZodiacTradition,
} from './src/engine/ephemeris.ts';
import {
  retrieveClassicalPassagesForChart,
  buildCitedScholarlySynthesis,
  CLASSICAL_CORPUS,
} from './src/engine/classicalCorpus.ts';
import {
  TELUGU_RASIS,
  TELUGU_PLANETS,
  generateTeluguSampoornaJathakam,
} from './src/engine/teluguJathakam.ts';
import {
  computeDayPanchanga,
  getMonthCalendar,
  getYearOverview,
  upcomingFestivals,
  resolveHinduEra,
  type GeoContext,
  type RiseConvention,
} from './src/engine/hinduCalendarEngine.ts';
import type { SiderealMode } from './src/engine/astroCore.ts';
import { computeGocharaReport } from './src/engine/gocharaVedhaEngine.ts';
import { resolveLocalCivilTime } from './src/engine/localCivilTime.ts';
import { GRANTHAS, GRANTHA_DOMAINS } from './src/engine/classicalSources.ts';
import { agentRouter } from './src/agents/router.ts';
import { premiumRouter } from './src/premium/router.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/* ------------------------------------------------------------------ *
 *  Shared helpers — validation, dates, limits, security
 * ------------------------------------------------------------------ */

/**
 * Civil date "today" in a real timezone (default Asia/Kolkata).
 * `new Date().toISOString()` returns the UTC date, which is *yesterday* in
 * India between 00:00 and 05:30 IST — never use it as a default date here.
 */
export function todayISO(timeZone: string = 'Asia/Kolkata'): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

/** Minimal fixed-window in-memory rate limiter (per process). */
export function rateLimit(options: { windowMs: number; max: number; prefix: string }) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    if (hits.size > 10_000) {
      for (const [key, entry] of hits) if (entry.resetAt <= now) hits.delete(key);
    }
    const key = `${options.prefix}:${req.ip ?? 'unknown'}`;
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + options.windowMs };
      hits.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > options.max) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
      return res.status(429).json({ error: 'Too many requests; please retry shortly.' });
    }
    return next();
  };
}

/**
 * గణన-భారం ఉన్న చార్ట్/పంచాంగ మార్గాలకు ఒక ఉమ్మడి per-IP బడ్జెట్ (P1).
 * ఇది ప్రక్రియలో ఉండే సాధారణ పరిమితి మాత్రమే — distributed limiter లేదా
 * authentication boundary కాదు. రేట్ పరిమితి లేని భారీ మార్గం ఉండకూడదు.
 */
const calcRateLimit = rateLimit({
  windowMs: 60_000,
  max: Number(process.env.CALC_RATE_LIMIT_PER_MIN ?? 120),
  prefix: 'calc',
});
const ragRateLimit = rateLimit({
  windowMs: 60_000,
  max: Number(process.env.RAG_RATE_LIMIT_PER_MIN ?? 90),
  prefix: 'rag',
});

/**
 * ఫ్రేమ్ అనుమతి. డిఫాల్ట్: ఎవరూ embed చేయలేరు (`none` / DENY) — ఇదే సురక్షితం.
 * ప్రీవ్యూ/డెమో హోస్ట్ కోసం మాత్రమే `FRAME_ANCESTORS` ఇవ్వాలి, ఉదా:
 *   FRAME_ANCESTORS="https://*.e2b.app"
 * ఆ విలువ ఇచ్చినప్పుడు మాత్రమే ఫ్రేమ్ తెరుచుకుంటుంది — లేకపోతే మార్పు లేదు.
 */
const FRAME_ANCESTORS = (process.env.FRAME_ANCESTORS ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter((value) => value === "'self'" || /^https:\/\/[A-Za-z0-9.*:_-]+$/.test(value))
  .join(' ');

/** Baseline response headers for every request. */
function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  // CSP ఉన్నప్పుడు బ్రౌజర్లు X-Frame-Options ను పట్టించుకోవు; రెండూ ఒకే అర్థంలో ఉంచుతాం.
  if (!FRAME_ANCESTORS) res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  if (process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "base-uri 'self'",
        "object-src 'none'",
        `frame-ancestors ${FRAME_ANCESTORS || "'none'"}`,
        "form-action 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "connect-src 'self'",
        "manifest-src 'self'",
      ].join('; ')
    );
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
  next();
}

/** Unknown /api and /v1 GETs must be JSON 404s, never the SPA shell. */
function notFoundJson(req: Request, res: Response) {
  const target = (req.originalUrl ?? req.url).split('?')[0];
  res.status(404).json({ error: `Unknown endpoint: ${req.method} ${target}` });
}

/** Final JSON error handler — never leak internals, never HTML. */
function errorHandler(err: any, _req: Request, res: Response, next: NextFunction) {
  if (res.headersSent) return next(err);
  const status =
    err?.type === 'entity.parse.failed'
      ? 400
      : Number(err?.status ?? err?.statusCode) || 500;
  if (status >= 500) console.error('[server] unhandled error:', err);
  return res
    .status(status)
    .json({ error: status === 400 ? 'Invalid JSON body' : 'Internal server error' });
}

export const app = express();
// One trusted proxy hop (preview/Cloud Run) so per-IP limits see real clients.
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(securityHeaders);
/**
 * gzip/brotli-ish text compression. The Telugu book JS bundle is ~1.5 MB raw but
 * ~410 kB gzipped — on 3G/4G in India that is the difference between 1 s and 4 s.
 * JSON API responses benefit too. Already-compressed types (woff2, jpg, png) are
 * skipped by the library's default filter.
 */
app.use(
  compression({
    threshold: 1024,
    // SSE/streaming endpoints must not be buffered.
    filter: (req, res) => {
      const type = String(res.getHeader('Content-Type') ?? '');
      if (type.includes('text/event-stream')) return false;
      return compression.filter(req, res);
    },
  })
);

/**
 * ప్రైవేట్ యాక్సెస్ గేట్ (ఐచ్ఛికం) — `JYOTHISHYA_AUTH="user:password"` ఇచ్చినప్పుడు
 * యాప్ మొత్తానికీ (పేజీలు, PDF, API) బ్రౌజర్ పాస్‌వర్డ్ గోడ పడుతుంది.
 * ఇవ్వకపోతే ఏమీ మారదు (లోకల్‌లో నడిపేవారికి ఇబ్బంది ఉండకూడదు).
 */
const AUTH_CREDENTIAL = process.env.JYOTHISHYA_AUTH?.trim();
if (AUTH_CREDENTIAL) {
  const separator = AUTH_CREDENTIAL.indexOf(':');
  if (separator <= 0 || separator === AUTH_CREDENTIAL.length - 1) {
    console.error(
      '[server] JYOTHISHYA_AUTH తప్పు రూపంలో ఉంది — "user:password" అని ఇవ్వండి.'
    );
    process.exit(1);
  }
  const expectedUser = AUTH_CREDENTIAL.slice(0, separator);
  const expectedPass = AUTH_CREDENTIAL.slice(separator + 1);
  const digest = (value: string) => createHash('sha256').update(value, 'utf8').digest();
  const expectedUserDigest = digest(expectedUser);
  const expectedPassDigest = digest(expectedPass);
  app.use((req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? '';
    if (header.startsWith('Basic ')) {
      const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
      const sep = decoded.indexOf(':');
      if (sep > 0) {
        const userOk = timingSafeEqual(digest(decoded.slice(0, sep)), expectedUserDigest);
        const passOk = timingSafeEqual(digest(decoded.slice(sep + 1)), expectedPassDigest);
        if (userOk && passOk) return next();
      }
    }
    res.setHeader('WWW-Authenticate', 'Basic realm="Jyotishyam", charset="UTF-8"');
    return res.status(401).type('text/plain').send('Jyotishyam: authentication required');
  });
}

/**
 * machine-lock గేట్ (ఐచ్ఛికం, కానీ జిప్ పంపేటప్పుడు తప్పనిసరి) —
 * `JYOTHISHYA_LOCK=on` ఉన్నప్పుడు ఈ మెషీన్ కోసం సంతకం చేసిన `license.json` లేకపోతే
 * సర్వర్ మొదలవ్వదు. దొంగిలించిన జిప్ వేరే ల్యాప్‌టాప్‌లో పనిచేయకుండా ఇదే రక్షణ.
 * (లోకల్ డెవలప్‌లో ఇది ఆఫ్ — అందుకే స్పష్టంగా env ఇవ్వాలి.)
 */
const LOCK_ENABLED = /^(1|on|true|yes|required)$/i.test(process.env.JYOTHISHYA_LOCK?.trim() ?? '');
if (LOCK_ENABLED) {
  const { verifyLicenseOnDisk, bootLockMessage } = await import('./src/security/license.ts');
  const { machineId: readMachineId } = await import('./src/security/machineId.ts');
  const currentMachineId = readMachineId();
  const licenseResult = verifyLicenseOnDisk(__dirname, { currentMachineId });
  if (!licenseResult.ok) {
    console.error(bootLockMessage(licenseResult, currentMachineId));
    process.exit(1);
  }
  console.log(
    `[lock] ✓ లైసెన్స్ నిజం — ${licenseResult.license.issuedTo} · గడువు ${licenseResult.license.validUntil}`
  );
}

app.use(express.json({ limit: '2mb' }));
app.use('/api/agents', agentRouter);
app.use('/api/premium', premiumRouter);

/**
 * జెమినీ మోడల్ ఎంపిక — **ఊహించిన పేర్లు వాడకూడదు**.
 *
 * నియమం: ఇక్కడ ఉన్న ప్రతి పేరు Google API లో నిజంగా ఉన్నదై ఉండాలి. పేరు తప్పితే
 * ప్రతిసారి 404 వస్తుంది; అప్పుడు శాస్త్ర గణన (classical) మార్గానికి మారి, అది
 * యూజర్‌కి స్పష్టంగా చెప్పాలి (నిశ్శబ్ద ఫాల్‌బ్యాక్ కూడదు).
 *
 * `gemini-2.0-flash` తీసేశాం — 2026-06-01 నుంచి మూసివేయబడింది. `gemini-2.5-flash`
 * మాత్రమే ఇక్కడ నిర్ధారితం. కొత్త మోడల్ వచ్చినప్పుడు `GEMINI_MODEL` env ద్వారా
 * ఇవ్వండి (మోడల్ పేరు Google deprecation/models పేజీలో సరిచూసిన తర్వాత మాత్రమే).
 */
const GEMINI_MODELS: string[] = [
  process.env.GEMINI_MODEL,
  'gemini-2.5-flash',
].filter((m): m is string => Boolean(m && m.trim()));

/** మోడల్ ఒకటి పని చేయకపోతే తదుపరిది ప్రయత్నించి, పనిచేసిన దాన్ని గుర్తుపెట్టుకుంటాము. */
let workingModel: string | null = null;
async function generateWithFallback(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
): Promise<{ text: string; model: string }> {
  const order = workingModel
    ? [workingModel, ...GEMINI_MODELS.filter((m) => m !== workingModel)]
    : GEMINI_MODELS;
  let lastErr: unknown = null;
  for (const model of order) {
    try {
      const response = await ai.models.generateContent({ ...params, model });
      workingModel = model;
      return { text: response.text ?? '', model };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr ?? new Error('No Gemini model available');
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

/* ------------------------------------------------------------------ *
 *  వాడుకరి ప్రొఫైల్‌లు — డిస్క్‌లో నిల్వ (సర్వర్ రీస్టార్ట్ అయినా పోకుండా)
 * ------------------------------------------------------------------ */
const PROFILE_STORE_DIR = process.env.JYOTHISHYA_DATA_DIR || path.join(__dirname, 'data');
const PROFILE_STORE_FILE = path.join(PROFILE_STORE_DIR, 'profiles.json');

/**
 * Profile storage is partitioned per browser session. A single shared list
 * would expose every visitor's birth details to every other visitor, so each
 * `X-Profile-Session` id gets its own array. The v1 on-disk format (one flat
 * array) is preserved under an unreachable `legacy` key instead of being
 * published as public seeds.
 */
interface ProfileStore {
  version: 2;
  sessions: Record<string, BirthInput[]>;
}

/**
 * డేటా కీ (AES-256-GCM) — మొదటిసారి వాడినప్పుడు మాత్రమే లోడ్/సృష్టి.
 * `JYOTHISHYA_DATA_KEY` ఇస్తే అది; లేకపోతే `<dataDir>/store.key` (0600).
 */
let dataKeyCache: Buffer | null = null;
function dataKey(): Buffer {
  if (!dataKeyCache) dataKeyCache = resolveKey(PROFILE_STORE_DIR);
  return dataKeyCache;
}

function loadProfileStore(): ProfileStore {
  try {
    type StoredProfiles = BirthInput[] | { version?: number; sessions?: Record<string, BirthInput[]> };
    const sealed = readSealedFile<StoredProfiles>(PROFILE_STORE_FILE, dataKey());
    if (!sealed) return { version: 2, sessions: {} };
    const parsed = sealed.value;
    if (!sealed.encrypted) {
      // పాత సాదా ఫైలు — వెంటనే ఎన్‌క్రిప్ట్ చేసి రాసేస్తాము (ఇక సాదాగా ఉండదు)
      console.warn('[profiles] పాత సాదా నిల్వ కనబడింది — ఇప్పుడు ఎన్‌క్రిప్ట్ చేస్తున్నాం');
      setTimeout(() => {
        try {
          if (parsed && typeof parsed === 'object') writeSealedFile(PROFILE_STORE_FILE, parsed, dataKey());
        } catch (err) {
          console.warn('[profiles] ఎన్‌క్రిప్షన్ అప్‌గ్రేడ్ విఫలం:', err);
        }
      }, 0);
    }
    if (Array.isArray(parsed)) {
      const legacy = parsed.filter((p: any) => p && typeof p.name === 'string') as BirthInput[];
      return legacy.length ? { version: 2, sessions: { legacy } } : { version: 2, sessions: {} };
    }
    if (parsed && typeof parsed === 'object' && parsed.sessions && typeof parsed.sessions === 'object') {
      return { version: 2, sessions: parsed.sessions };
    }
  } catch (err) {
    console.warn('[profiles] నిల్వ చదవలేకపోయాం:', err);
  }
  return { version: 2, sessions: {} };
}

function persistProfileStore(store: ProfileStore) {
  try {
    fs.mkdirSync(PROFILE_STORE_DIR, { recursive: true });
    // డిస్క్‌లో ఎప్పుడూ ఎన్‌క్రిప్టెడ్ (AES-256-GCM) + అణు రీతి (tmp → rename)
    writeSealedFile(PROFILE_STORE_FILE, store, dataKey());
  } catch (err) {
    console.warn('[profiles] నిల్వ చేయలేకపోయాం:', err);
  }
}

// Pre-populated Astrologer Workspace Client Profiles (Telugu & International)
/**
 * ఉదాహరణ (DEMO) ప్రొఫైల్స్ — **పూర్తిగా కల్పితం**.
 *
 * ఈ రిపోజిటరీ పబ్లిక్; ఇక్కడ ఏ నిజమైన వ్యక్తి పేరు, పుట్టిన తేదీ, సమయం ఉండకూడదు.
 * (గతంలో ఒక నిజమైన జాతకం సీడ్‌గా ఉండేది — git history లో అది ఇంకా ఉంది;
 *  క్లోన్ చేసిన వారు పాత కమిట్‌లు చూడగలరు.) ఈ డేటా ఎవరి జాతకమూ కాదు.
 * Demo profiles are entirely fictitious: no real person's birth details.
 */
const SEED_PROFILES: BirthInput[] = [
  {
    id: 'demo-1',
    name: 'ఉదాహరణ జాతకం 1 — రాము కుమార్ (Demo 1)',
    date: '1990-01-01',
    time: '12:00',
    lat: 17.385,
    lng: 78.4867,
    tzOffsetHours: 5.5,
    city: 'హైదరాబాద్ (Hyderabad)',
    country: 'తెలంగాణ, భారతదేశం',
    ayanamsa: 'lahiri',
    houseSystem: 'whole_sign',
    notes: 'కల్పిత ఉదాహరణ ప్రొఫైల్ — మీ సొంత జన్మ వివరాలు ఇవ్వండి.',
  },
  {
    id: 'demo-2',
    name: 'ఉదాహరణ జాతకం 2 — సీతా లక్ష్మి (Demo 2)',
    date: '1985-06-15',
    time: '06:30',
    lat: 16.5062,
    lng: 80.648,
    tzOffsetHours: 5.5,
    city: 'విజయవాడ (Vijayawada)',
    country: 'ఆంధ్రప్రదేశ్, భారతదేశం',
    ayanamsa: 'lahiri',
    houseSystem: 'whole_sign',
    notes: 'కల్పిత ఉదాహరణ ప్రొఫైల్ — ఉదయం జననం.',
  },
  {
    id: 'demo-3',
    name: 'ఉదాహరణ జాతకం 3 — వెంకట్ రావు (Demo 3)',
    date: '1978-11-20',
    time: '20:45',
    lat: 17.6868,
    lng: 83.2185,
    tzOffsetHours: 5.5,
    city: 'విశాఖపట్నం (Visakhapatnam)',
    country: 'ఆంధ్రప్రదేశ్, భారతదేశం',
    ayanamsa: 'lahiri',
    houseSystem: 'whole_sign',
    notes: 'కల్పిత ఉదాహరణ ప్రొఫైల్ — రాత్రి జననం.',
  },
  {
    id: 'demo-4',
    name: 'ఉదాహరణ జాతకం 4 — అనన్య (Demo 4)',
    date: '2001-03-08',
    time: '09:15',
    lat: 13.6288,
    lng: 79.4192,
    tzOffsetHours: 5.5,
    city: 'తిరుపతి (Tirupati)',
    country: 'ఆంధ్రప్రదేశ్, భారతదేశం',
    ayanamsa: 'lahiri',
    houseSystem: 'whole_sign',
    notes: 'కల్పిత ఉదాహరణ ప్రొఫైల్ — 2000ల తర్వాత జననం.',
  },
];

const profileStore: ProfileStore = loadProfileStore();

/* ==================================================================== *
 *  Panchanga / calendar / gochara / sources API
 *
 *  All of these are pure functions of (date, lat, lng, tz, ayanamsa), so the
 *  endpoints validate their inputs strictly and answer deterministically.
 * ==================================================================== */

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
function isValidISODate(value: string): boolean {
  if (!ISO_DATE_RE.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}


/** Resolve an IANA zone at a local civil time; iterative offset handles DST. */
function resolveIanaOffsetHours(timeZone: string, date: string, time = '12:00', preferredOffsetHours?: number): number {
  return resolveLocalCivilTime(date, time, timeZone, preferredOffsetHours).offsetHours;
}

/**
 * Birth-input contract for /api routes: a real calendar date and an HH:mm[:ss]
 * local time. Validating here returns a clean 400 instead of letting
 * astronomy-engine throw mid-request (which printed raw Trace stacks).
 */
function birthInputError(value: unknown, label = 'input'): string | null {
  if (!value || typeof value !== 'object') return `${label} with birth details is required`;
  const record = value as Record<string, unknown>;
  const date = String(record.date ?? '');
  const time = String(record.time ?? '');
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!dateMatch) return `${label}.date must be a YYYY-MM-DD date`;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return `${label}.date must be a real calendar date`;
  }
  if (!/^([01]?\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)) {
    return `${label}.time must be HH:mm or HH:mm:ss`;
  }
  // పేరు — ఐచ్ఛికం, కానీ 120 అక్షరాలకు మించకూడదు (ముద్రణలో పుట చిరగకుండా).
  if (record.name !== undefined && record.name !== null && String(record.name).length > 120) {
    return `${label}.name must be 120 characters or fewer`;
  }
  // అక్షాంశం/రేఖాంశం — ఇవి లేకుండా కుండలి లెక్కించలేం; పరిధి బయట ఉంటే
  // ephemeris లోపల దిగువ లైబ్రరీ (astronomy-engine) క్రాష్ అవుతుంది — ఇక్కడే ఆపడం.
  const lat = Number(record.lat);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return `${label}.lat must be a number between -90 and 90`;
  }
  const lng = Number(record.lng);
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    return `${label}.lng must be a number between -180 and 180`;
  }
  if (record.tzOffsetHours !== undefined && record.tzOffsetHours !== null && String(record.tzOffsetHours) !== '') {
    const offset = Number(record.tzOffsetHours);
    if (!Number.isFinite(offset) || offset < -12 || offset > 14) {
      return `${label}.tzOffsetHours must be between -12 and 14`;
    }
  }
  const AYANAMSAS = ['lahiri', 'sayana', 'raman', 'kp', 'fagan_bradley', 'yukteshwar', 'true_citra', 'pushya'];
  if (record.ayanamsa !== undefined && record.ayanamsa !== null && String(record.ayanamsa) !== '') {
    if (!AYANAMSAS.includes(String(record.ayanamsa).toLowerCase())) {
      return `${label}.ayanamsa must be one of: ${AYANAMSAS.join(', ')}`;
    }
  }
  const HOUSE_SYSTEMS = ['whole_sign', 'equal', 'placidus', 'sripati'];
  if (record.houseSystem !== undefined && record.houseSystem !== null && String(record.houseSystem) !== '') {
    if (!HOUSE_SYSTEMS.includes(String(record.houseSystem).toLowerCase())) {
      return `${label}.houseSystem must be one of: ${HOUSE_SYSTEMS.join(', ')}`;
    }
  }
  return null;
}

/** Query/body number that treats an empty string as "not provided". */
function bodyNumber(value: unknown): number | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value === 'string' && value.trim() === '') return undefined;
  return Number(value); // NaN propagates so the finite check below rejects it
}

export function parseGeo(
  body: any,
  localDate?: string,
  localTime = '12:00'
): { geo: GeoContext; mode: SiderealMode; timezone?: string } {
  // `Number('') === 0` — an empty ?lat= must fall back to the default, not the
  // Gulf of Guinea. Non-numeric strings still become NaN and are rejected.
  const lat = bodyNumber(body?.lat) ?? 17.385;
  const lng = bodyNumber(body?.lng ?? body?.lon) ?? 78.4867;
  const timezoneCandidate = body?.timezone ?? (typeof body?.tz === 'string' && !Number.isFinite(Number(body.tz)) ? body.tz : undefined);
  const timezone = typeof timezoneCandidate === 'string' && timezoneCandidate.length ? timezoneCandidate : undefined;
  const dateForZone =
    localDate ??
    (typeof body?.date === 'string' && body.date.trim() !== '' ? body.date : todayISO());
  const explicitOffset = bodyNumber(body?.tzOffsetHours) ?? bodyNumber(body?.tz);
  const tzOffsetHours = explicitOffset !== undefined
    ? Number(explicitOffset)
    : timezone
      ? resolveIanaOffsetHours(timezone, dateForZone, localTime)
      : 5.5;
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) throw new Error('lat must be between -90 and 90');
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) throw new Error('lng must be between -180 and 180');
  if (!Number.isFinite(tzOffsetHours) || tzOffsetHours < -12 || tzOffsetHours > 14)
    throw new Error('tzOffsetHours must be between -12 and 14');
  const allowed = ['lahiri', 'sayana', 'raman', 'kp', 'fagan_bradley', 'yukteshwar', 'true_citra', 'pushya'] as const;
  const modeRaw = String(body?.ayanamsa ?? body?.ayanamsha ?? 'lahiri').toLowerCase();
  if (!(allowed as readonly string[]).includes(modeRaw)) throw new Error(`Unsupported ayanamsha: ${modeRaw}`);
  const mode = modeRaw as (typeof allowed)[number];
  return {
    geo: { lat, lng, tzOffsetHours, placeName: String(body?.placeName ?? body?.city ?? '') || '—' },
    mode: mode as (typeof allowed)[number],
    timezone,
  };
}

/** Full panchanga for one civil day. `GET /api/panchanga?date=2026-10-22&lat=..&lng=..&tz=5.5` */
app.get('/api/panchanga', calcRateLimit, (req, res) => {
  try {
    const date = String(req.query.date ?? '').trim();
    if (!isValidISODate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
    const { geo, mode } = parseGeo(req.query, date);
    const riseParam = String(req.query.rise ?? 'hindu');
    const allowedRise: RiseConvention[] = ['hindu', 'upper-limb', 'centre-refraction', 'app'];
    if (!allowedRise.includes(riseParam as RiseConvention)) throw new Error(`Unsupported rise convention: ${riseParam}`);
    const riseConvention = riseParam as RiseConvention;
    const day = computeDayPanchanga(date, { ...geo, placeName: String(req.query.placeName ?? geo.placeName) }, {
      siderealMode: mode,
      riseConvention,
    });
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(day);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute panchanga' });
  }
});

/** Same input, POST body (for long place names / clients that avoid query strings). */
app.post('/api/panchanga', calcRateLimit, (req, res) => {
  try {
    const date = String(req.body?.date ?? '').trim();
    if (!isValidISODate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
    const { geo, mode } = parseGeo(req.body, date);
    const rise = String(req.body?.rise ?? 'hindu');
    const allowedRise: RiseConvention[] = ['hindu', 'upper-limb', 'centre-refraction', 'app'];
    if (!allowedRise.includes(rise as RiseConvention)) throw new Error(`Unsupported rise convention: ${rise}`);
    res.json(computeDayPanchanga(date, geo, { siderealMode: mode, riseConvention: rise as RiseConvention }));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute panchanga' });
  }
});

/** Month grid. `GET /api/calendar/month?year=2026&month=10` */
app.get('/api/calendar/month', calcRateLimit, (req, res) => {
  try {
    const year = Number(req.query.year);
    const month = Number(req.query.month);
    if (!Number.isInteger(year) || year < 1900 || year > 2200) return res.status(400).json({ error: 'year out of range' });
    if (!Number.isInteger(month) || month < 1 || month > 12) return res.status(400).json({ error: 'month must be 1-12' });
    // Anchor the IANA offset at the middle of the requested month so DST is
    // resolved for the period being rendered, not for "today".
    const monthAnchor = `${year}-${String(month).padStart(2, '0')}-15`;
    const { geo, mode } = parseGeo(req.query, monthAnchor);
    res.json({
      year,
      month,
      days: getMonthCalendar(year, month, geo, { siderealMode: mode }),
    });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute month' });
  }
});

/** Year overview: months, sankrantis, eclipses, festivals, era. */
app.get('/api/calendar/year', calcRateLimit, (req, res) => {
  try {
    const year = Number(req.query.year);
    if (!Number.isInteger(year) || year < 1900 || year > 2200) return res.status(400).json({ error: 'year out of range' });
    const { geo, mode } = parseGeo(req.query, `${year}-07-01`);
    res.json(getYearOverview(year, geo, { siderealMode: mode }));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute year' });
  }
});

/** Upcoming festivals. `GET /api/festivals/upcoming?from=2026-10-22&count=12` */
app.get('/api/festivals/upcoming', calcRateLimit, (req, res) => {
  try {
    const from = String(req.query.from ?? todayISO());
    if (!isValidISODate(from)) return res.status(400).json({ error: 'from must be YYYY-MM-DD' });
    const count = Math.min(60, Math.max(1, Number(req.query.count ?? 12) || 12));
    const { geo, mode } = parseGeo(req.query, from);
    res.json({ from, count, festivals: upcomingFestivals(from, geo, { siderealMode: mode, count }) });
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to list festivals' });
  }
});

/**
 * Gochara (transits from the natal Moon).
 * Accepts either a full birth `input` (moon sign derived) or an explicit
 * `moonSignIndex` (0 = Mesha) + `moonNakshatraIndex`.
 */
app.post('/api/gochara', calcRateLimit, (req, res) => {
  try {
    const body = req.body ?? {};
    let moonSignIndex: number;
    let moonNakIndex: number;
    let tz = Number(body.tzOffsetHours ?? 5.5);
    if (!Number.isFinite(tz) || tz < -14 || tz > 14)
      throw new Error('tzOffsetHours must be between -14 and 14');
    const modeRaw = String(body.ayanamsa ?? body.ayanamsha ?? 'lahiri').toLowerCase();
    const allowedAyanamsa = ['lahiri', 'sayana', 'raman', 'kp', 'fagan_bradley', 'yukteshwar', 'true_citra', 'pushya'];
    if (!allowedAyanamsa.includes(modeRaw))
      throw new Error(`Unsupported ayanamsha: ${modeRaw}`);
    let mode: SiderealMode = modeRaw as SiderealMode;

    if (body.input) {
      const chart = calculateChart(body.input as BirthInput, body.tradition ?? 'vedic');
      const moon = chart.planets.find((p) => p.id === 'Moon');
      if (!moon) throw new Error('Moon position unavailable');
      moonSignIndex = moon.signIndex;
      moonNakIndex = Math.floor(moon.siderealLon / (360 / 27));
      const inputTz = Number(body.input.tzOffsetHours ?? tz);
      if (!Number.isFinite(inputTz) || inputTz < -14 || inputTz > 14)
        throw new Error('input.tzOffsetHours must be between -14 and 14');
      tz = inputTz;
      mode = String(body.input.ayanamsa ?? mode).toLowerCase() as SiderealMode;
      if (!allowedAyanamsa.includes(mode)) throw new Error(`Unsupported ayanamsha: ${mode}`);
    } else {
      moonSignIndex = Number(body.moonSignIndex);
      moonNakIndex = Number(body.moonNakshatraIndex ?? 0);
      if (!Number.isInteger(moonSignIndex) || moonSignIndex < 0 || moonSignIndex > 11)
        throw new Error('moonSignIndex must be 0-11 (0 = Mesha)');
      if (!Number.isInteger(moonNakIndex) || moonNakIndex < 0 || moonNakIndex > 26)
        throw new Error('moonNakshatraIndex must be 0-26');
    }

    const asOfISO = String(body.asOfISO ?? todayISO());
    if (!isValidISODate(asOfISO)) throw new Error('asOfISO must be YYYY-MM-DD');
    const report = computeGocharaReport(moonSignIndex, moonNakIndex, {
      asOfISO,
      tzOffsetHours: tz,
      siderealMode: mode,
    });
    res.json(report);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute gochara' });
  }
});

/** Era / samvatsara for a date (Shaka, Vikram, Kali, samvatsara name). */
app.get('/api/era', (req, res) => {
  try {
    const date = String(req.query.date ?? '').trim();
    if (!isValidISODate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
    const { geo, mode } = parseGeo(req.query, date);
    res.json(resolveHinduEra(date, geo, mode));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to resolve era' });
  }
});

/** Liveness probe for orchestrators, uptime monitors and the live preview. */
function healthHandler(_req: Request, res: Response) {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ status: 'ok', uptimeSeconds: Math.round(process.uptime()) });
}
app.get('/health', healthHandler);
app.get('/api/health', healthHandler);

app.get('/robots.txt', (_req, res) => {
  const base = (process.env.APP_URL ?? '').replace(/\/+$/, '');
  res
    .type('text/plain')
    .send(`User-agent: *\nAllow: /\n${base ? `Sitemap: ${base}/sitemap.xml\n` : ''}`);
});

app.get('/sitemap.xml', (_req, res) => {
  const base = (process.env.APP_URL ?? '').replace(/\/+$/, '');
  if (!base) {
    return res.status(404).type('text/plain').send('APP_URL is not configured');
  }
  return res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      `  <url>\n` +
      `    <loc>${base}/</loc>\n` +
      `    <lastmod>${todayISO()}</lastmod>\n` +
      `    <changefreq>daily</changefreq>\n` +
      `    <priority>1.0</priority>\n` +
      `  </url>\n` +
      `</urlset>\n`
  );
});

/** Classical source registry — the bibliography every calculation cites. */
app.get('/api/sources', (req, res) => {
  const domain = String(req.query.domain ?? '').trim();
  const list = domain ? GRANTHAS.filter((g) => g.domain === domain) : GRANTHAS;
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.json({ count: list.length, domains: GRANTHA_DOMAINS, granthas: list });
});

// 1. Calculate Natal / Divisional Chart API
app.post('/api/chart/calculate', calcRateLimit, (req, res) => {
  try {
    const { input, tradition = 'vedic' } = req.body as {
      input: BirthInput;
      tradition?: ZodiacTradition;
    };
    const inputError = birthInputError(input);
    if (inputError) return res.status(400).json({ error: inputError });
    const chart = calculateChart(input, tradition);
    res.json(chart);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to calculate chart' });
  }
});

// 2. Calculate Synastry & Ashta Koota API
app.post('/api/chart/synastry', calcRateLimit, (req, res) => {
  try {
    const { inputA, inputB, tradition = 'vedic' } = req.body as {
      inputA: BirthInput;
      inputB: BirthInput;
      tradition?: ZodiacTradition;
    };
    const errorA = birthInputError(inputA, 'inputA');
    const errorB = birthInputError(inputB, 'inputB');
    if (errorA || errorB) {
      return res.status(400).json({ error: errorA ?? errorB });
    }
    const result = calculateSynastryComparison(inputA, inputB, tradition);
    res.json(result);
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute synastry' });
  }
});

// Versioned public API contract. Calculations remain stateless: birth inputs are
// processed in memory and are not persisted by these endpoints.
function v1Response(data: unknown, settings: Record<string, unknown>, warnings: string[] = []) {
  return { apiVersion: '1.0', settings, data, warnings };
}

function normalizeV1BirthInput(input: any): BirthInput {
  if (!input || typeof input !== 'object') throw new Error('birth input is required');
  const datetime = String(input.datetime_local ?? '');
  const [datetimeDate, datetimeTime] = datetime.includes('T') ? datetime.split('T') : ['', ''];
  const date = String(input.date ?? datetimeDate ?? '');
  const rawTime = String(input.time ?? datetimeTime ?? '');
  const time = rawTime.slice(0, 8);
  const zone = typeof input.timezone === 'string' ? input.timezone : typeof input.tz === 'string' && !Number.isFinite(Number(input.tz)) ? input.tz : undefined;
  const tzOffsetHours = zone
    ? resolveIanaOffsetHours(zone, date, time, Number.isFinite(Number(input.tzOffsetHours)) ? Number(input.tzOffsetHours) : undefined)
    : Number(input.tzOffsetHours ?? (Number.isFinite(Number(input.tz)) ? input.tz : 5.5));
  const rawSettings = input.settings ?? {};
  const methodRaw = String(rawSettings.calculation_method ?? input.calculationMethod ?? 'geocentric').toLowerCase();
  if (methodRaw !== 'geocentric' && methodRaw !== 'topocentric') {
    throw new Error('settings.calculation_method must be geocentric or topocentric');
  }
  const ayanamshaRaw = String(rawSettings.ayanamsha ?? input.ayanamsa ?? 'lahiri').toLowerCase();
  const ayanamshaAliases: Record<string, BirthInput['ayanamsa']> = {
    lahiri: 'lahiri', krishnamurti: 'kp', kp: 'kp', raman: 'raman',
    fagan_bradley: 'fagan_bradley', yukteshwar: 'yukteshwar', true_citra: 'true_citra', pushya: 'pushya',
  };
  const ayanamsa = ayanamshaAliases[ayanamshaRaw];
  if (!ayanamsa) throw new Error(`Unsupported ayanamsha: ${ayanamshaRaw}`);
  const nodeRaw = String(rawSettings.node_type ?? rawSettings.node ?? input.nodeConvention ?? 'mean').toLowerCase();
  const nodeAliases: Record<string, 'mean' | 'true'> = {
    mean: 'mean', mean_node: 'mean', true: 'true', true_node: 'true', 'true-node': 'true',
  };
  const nodeConvention = nodeAliases[nodeRaw];
  if (!nodeConvention) throw new Error(`Unsupported node_type: ${nodeRaw}`);
  const houseRaw = String(rawSettings.house_system ?? input.houseSystem ?? 'whole_sign').toLowerCase();
  const allowedHouseSystems = ['placidus', 'whole_sign', 'equal', 'porphyry', 'koch', 'sripati'];
  if (!allowedHouseSystems.includes(houseRaw)) throw new Error(`Unsupported house_system: ${houseRaw}`);
  return {
    ...input,
    calculationMethod: methodRaw as BirthInput['calculationMethod'],
    name: String(input.name ?? 'Chart'),
    date,
    time,
    lat: Number(input.lat),
    lng: Number(input.lng ?? input.lon),
    tzOffsetHours,
    timezone: zone,
    city: String(input.city ?? input.placeName ?? '—'),
    country: String(input.country ?? ''),
    ayanamsa,
    houseSystem: houseRaw as BirthInput['houseSystem'],
    nodeConvention: nodeConvention as BirthInput['nodeConvention'],
  } as BirthInput;
}

function normalizeV1Tradition(value: unknown): ZodiacTradition {
  const tradition = String(value ?? 'vedic');
  if (tradition !== 'vedic' && tradition !== 'western' && tradition !== 'hybrid') {
    throw new Error('tradition must be vedic, western, or hybrid');
  }
  return tradition;
}

function v1Settings(input: any = {}, extra: Record<string, unknown> = {}) {
  const settings = input.settings ?? {};
  return {
    ayanamsha: settings.ayanamsha ?? input.ayanamsa ?? 'lahiri',
    nodeType: settings.node_type ?? settings.node ?? input.nodeConvention ?? 'mean',
    houseSystem: settings.house_system ?? input.houseSystem ?? 'whole_sign',
    sunriseConvention: settings.sunrise_convention ?? input.riseConvention ?? 'hindu',
    monthSystem: settings.month_system ?? input.monthSystem ?? 'amanta',
    timezone: input.timezone ?? input.tz ?? input.tzOffsetHours ?? null,
    ...extra,
  };
}

/** GET /v1/panchang?date=YYYY-MM-DD&lat=&lng=&tz= */
app.get('/v1/panchang', calcRateLimit, (req, res) => {
  try {
    const date = String(req.query.date ?? '').trim();
    if (!isValidISODate(date)) return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
    const { geo, mode, timezone } = parseGeo(req.query, date);
    const rise = String(req.query.rise ?? 'hindu');
    const allowedRiseConventions: RiseConvention[] = ['hindu', 'upper-limb', 'centre-refraction', 'app'];
    if (!allowedRiseConventions.includes(rise as RiseConvention)) throw new Error(`Unsupported rise convention: ${rise}`);
    const riseConvention = rise as RiseConvention;
    const data = computeDayPanchanga(date, geo, { siderealMode: mode, riseConvention });
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(v1Response(data, v1Settings(req.query, {
      ayanamsha: mode,
      sunriseConvention: riseConvention,
      timezone: timezone ?? geo.tzOffsetHours,
      timezoneOffsetHours: geo.tzOffsetHours,
      latitude: geo.lat,
      longitude: geo.lng,
      civilDate: date,
    }), timezone ? ['A single fixed UTC offset is applied for this civil date; unusual DST transitions within the local day are not modeled dynamically.'] : []));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute panchang' });
  }
});

/** GET /v1/panchang/month?year=&month=&lat=&lng=&tz= */
app.get('/v1/panchang/month', calcRateLimit, (req, res) => {
  try {
    const year = Number(req.query.year);
    const month = Number(req.query.month);
    if (!Number.isInteger(year) || year < 1900 || year > 2200) return res.status(400).json({ error: 'year out of range' });
    if (!Number.isInteger(month) || month < 1 || month > 12) return res.status(400).json({ error: 'month must be 1-12' });
    const monthAnchor = `${year}-${String(month).padStart(2, '0')}-15`;
    const { geo, mode, timezone } = parseGeo(req.query, monthAnchor);
    const data = getMonthCalendar(year, month, geo, { siderealMode: mode });
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json(v1Response(data, v1Settings(req.query, {
      ayanamsha: mode,
      timezone: timezone ?? geo.tzOffsetHours,
      timezoneOffsetHours: geo.tzOffsetHours,
      latitude: geo.lat,
      longitude: geo.lng,
      year,
      month,
    }), timezone ? ['A single UTC offset anchored at the 15th of the month is used; DST transitions within the month need zone-aware event-time handling.'] : []));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute month calendar' });
  }
});

/** GET /v1/festivals?year=&lat=&lng=&tz= */
app.get('/v1/festivals', calcRateLimit, (req, res) => {
  try {
    const year = Number(req.query.year);
    if (!Number.isInteger(year) || year < 1900 || year > 2200) return res.status(400).json({ error: 'year out of range' });
    const tradition = String(req.query.tradition ?? 'drik').toLowerCase();
    if (tradition !== 'drik') return res.status(400).json({ error: 'Only Drik festival observance is currently implemented in v1' });
    const { geo, mode, timezone } = parseGeo(req.query, `${year}-07-01`);
    const data = getYearOverview(year, geo, { siderealMode: mode });
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(v1Response(data, v1Settings(req.query, {
      ayanamsha: mode,
      timezone: timezone ?? geo.tzOffsetHours,
      timezoneOffsetHours: geo.tzOffsetHours,
      latitude: geo.lat,
      longitude: geo.lng,
      year,
      tradition,
    }), timezone ? ['A single UTC offset anchored at mid-year is used for this annual overview; dates spanning DST may differ by one civil hour.'] : []));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute festival calendar' });
  }
});

/** GET /v1/eclipses?year=&lat=&lon=&timezone= */
app.get('/v1/eclipses', calcRateLimit, (req, res) => {
  try {
    const year = Number(req.query.year);
    if (!Number.isInteger(year) || year < 1900 || year > 2200) return res.status(400).json({ error: 'year out of range' });
    const { geo, mode, timezone } = parseGeo(req.query, `${year}-07-01`);
    const overview = getYearOverview(year, geo, { siderealMode: mode });
    const data = { year, events: overview.eclipses };
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.json(v1Response(data, v1Settings(req.query, {
      ayanamsha: mode,
      timezone: timezone ?? geo.tzOffsetHours,
      timezoneOffsetHours: geo.tzOffsetHours,
      latitude: geo.lat,
      longitude: geo.lng,
      year,
      locationVisibility: 'at-maximum-only',
    }), timezone ? ['A single UTC offset anchored at mid-year is used; DST changes within the year are not modeled dynamically. Local eclipse contact times and tradition-specific Sutak windows are not yet calculated.'] : ['Local eclipse contact times and tradition-specific Sutak windows are not yet calculated.']));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to calculate eclipses' });
  }
});

/** POST /v1/chart — accepts {input, tradition}; no birth details are stored. */
app.post('/v1/chart', calcRateLimit, (req, res) => {
  try {
    const input = (req.body?.input ?? req.body) as BirthInput | undefined;
    const dateTime = String((input as any)?.datetime_local ?? '');
    const dateValue = String((input as any)?.date ?? dateTime.split('T')[0] ?? '');
    const timeValue = String((input as any)?.time ?? dateTime.split('T')[1] ?? '');
    if (!input || !isValidISODate(dateValue) || !/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(timeValue)) {
      return res.status(400).json({ error: 'input must include date/time or datetime_local as local YYYY-MM-DDTHH:mm[:ss]' });
    }
    const normalizedInput = normalizeV1BirthInput(input);
    const tradition = normalizeV1Tradition(req.body?.tradition);
    const chart = calculateChart(normalizedInput, tradition);
    const warnings = Number(dateValue.slice(0, 4)) < 1947 && !(input as any).timezone
      ? ['Historical local-time rules can differ from modern civil time; verify and supply an explicit UTC offset when the birth record is old or uncertain.']
      : [];
    res.json(v1Response(chart, v1Settings(input, {
      tradition,
      latitude: normalizedInput.lat,
      longitude: normalizedInput.lng,
      timezoneOffsetHours: normalizedInput.tzOffsetHours,
      calculationMethod: normalizedInput.calculationMethod ?? 'geocentric',
    }), warnings));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to calculate chart' });
  }
});

/** POST /v1/match — full chart comparison and Ashtakoota result. */
app.post('/v1/match', (req, res) => {
  try {
    const { inputA, inputB } = req.body ?? {};
    if (!inputA || !inputB) return res.status(400).json({ error: 'inputA and inputB are required' });
    // Same date/time presence contract as POST /v1/chart.
    const hasLocalDateTime = (value: any): boolean => {
      const datetime = String(value?.datetime_local ?? '');
      const dateValue = String(value?.date ?? datetime.split('T')[0] ?? '');
      const timeValue = String(value?.time ?? datetime.split('T')[1] ?? '');
      return (
        isValidISODate(dateValue) &&
        /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(timeValue)
      );
    };
    if (!hasLocalDateTime(inputA) || !hasLocalDateTime(inputB)) {
      return res.status(400).json({
        error:
          'inputA and inputB must include date/time or datetime_local as local YYYY-MM-DDTHH:mm[:ss]',
      });
    }
    const tradition = normalizeV1Tradition(req.body?.tradition);
    const normalizedA = normalizeV1BirthInput(inputA);
    const normalizedB = normalizeV1BirthInput(inputB);
    const data = calculateSynastryComparison(normalizedA, normalizedB, tradition);
    res.json(v1Response(data, v1Settings(inputA, { tradition })));
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'Failed to compute matching' });
  }
});

// 3. Classical Text RAG Search API
app.post('/api/rag/search', ragRateLimit, (req, res) => {
  try {
    const { input, tradition = 'vedic', query = '' } = req.body as {
      input?: BirthInput;
      tradition?: ZodiacTradition;
      query?: string;
    };
    if (input) {
      const chart = calculateChart(input, tradition);
      const passages = retrieveClassicalPassagesForChart(chart, query);
      res.json({ passages });
    } else {
      const q = query.toLowerCase();
      const passages = CLASSICAL_CORPUS.filter(
        (p) =>
          !q ||
          p.translation.toLowerCase().includes(q) ||
          p.source.toLowerCase().includes(q) ||
          p.tags.some((t) => t.toLowerCase().includes(q))
      );
      res.json({ passages });
    }
  } catch (err: any) {
    res.status(400).json({ error: err?.message || 'RAG search failed' });
  }
});

// 4. Server-Side Gemini AI Structured Interpretation Endpoint (Supports Telugu & English)
/** Shared per-IP budget for the two Gemini-backed endpoints (cost + abuse control). */
const aiRateLimit = rateLimit({
  windowMs: 60_000,
  max: Number(process.env.AI_RATE_LIMIT_PER_MIN ?? 12),
  prefix: 'ai',
});

app.post('/api/ai/interpret', aiRateLimit, async (req, res) => {
  const {
    input,
    inputB,
    tradition = 'vedic',
    focus = 'natal',
    lang = 'te',
  } = req.body as {
    input: BirthInput;
    inputB?: BirthInput;
    tradition?: ZodiacTradition;
    focus?: 'natal' | 'dasha' | 'panchanga' | 'synastry';
    lang?: 'te' | 'en';
  };
  const inputError = birthInputError(input) ?? (inputB !== undefined ? birthInputError(inputB, 'inputB') : null);
  if (inputError) return res.status(400).json({ error: inputError });

  try {
    const chart = calculateChart(input, tradition);
    const synastryData =
      focus === 'synastry' && inputB
        ? calculateSynastryComparison(input, inputB, tradition)
        : undefined;
    const passages = retrieveClassicalPassagesForChart(chart, focus);
    const teJathakam = generateTeluguSampoornaJathakam(chart);

    const teBaseline = {
      title: `సంపూర్ణ జ్యోతిష్య శాస్త్ర విశ్లేషణ: ${chart.input.name}`,
      executiveSummary: `జన్మ లగ్నం: ${teJathakam.janmaLagnamTe} (అధిపతి: ${teJathakam.janmaLagnaAdhipatiTe}) · జన్మ రాశి: ${teJathakam.janmaRasiTe} · జన్మ నక్షత్రం: ${teJathakam.janmaNakshatramTe} (${teJathakam.janmaPadam}వ పాదం, నామ అక్షరం: "${teJathakam.namaAksharamTe}"). ${teJathakam.currentDashaPhalamTe.mahadashaTe} — ${teJathakam.currentDashaPhalamTe.antardashaTe}.`,
      sections: [
        {
          heading: '01. లగ్న బలం, ఆత్మకారకత్వం & స్వభావ విశ్లేషణ',
          citation: 'బృహత్ పరాశర హోరా శాస్త్రం (BPHS) అధ్యాయం 3 & 24',
          body: `${teJathakam.dwadashaBhavaPhalitalu[0].predictionTe} అంతేకాక, మీ అదృష్ట రత్నం ${teJathakam.adrushtaVivaralu.ratnamTe}, ఆరాధ్య దైవం ${teJathakam.adrushtaVivaralu.ishtaDevataTe}.`,
        },
        {
          heading: '02. రాజ్య-కర్మ-ఉద్యోగ (10వ భావం) & భాగ్య (9వ భావం) ఫలితాలు',
          citation: 'ఫలదీపిక అధ్యాయం 6 · సారావళి అధ్యాయం 34',
          body: `${teJathakam.dwadashaBhavaPhalitalu[9].predictionTe} ${teJathakam.dwadashaBhavaPhalitalu[8].predictionTe}`,
        },
        {
          heading: '03. ప్రస్తుత వింశోత్తరి మహాదశ - అంతర్దశ & శాంతి పరిహారములు',
          citation: 'బృహత్ పరాశర హోరా శాస్త్రం అధ్యాయం 46–47',
          body: `${teJathakam.currentDashaPhalamTe.phalamTe} ${teJathakam.currentDashaPhalamTe.pariharamTe}`,
        },
      ],
    };

    const baseline = lang === 'te' ? teBaseline : buildCitedScholarlySynthesis(chart, focus, synastryData);

    const ai = getGenAIClient();
    if (!ai) {
      return res.json({
        report: baseline,
        passages,
        engineMode: 'classical-rag-synthesis',
        // నిశ్శబ్ద ఫాల్‌బ్యాక్ కాదు — UI ఈ కారణాన్ని యూజర్‌కి చూపిస్తుంది.
        aiFallbackReason: 'no-api-key',
      });
    }

    const planetSummary = chart.planets
      .slice(0, 9)
      .map(
        (p) =>
          `${p.name} (${TELUGU_PLANETS[p.id]?.nameTe ?? p.sanskrit}): ${TELUGU_RASIS[p.signIndex].nameTe} ${p.formattedDMS}, House ${p.house}, Nakshatra ${p.nakshatra} Pada ${p.pada}, Dignity ${p.dignity}`
      )
      .join('\n');

    const activeMaha = chart.dashas.find((d) => d.isCurrent) ?? chart.dashas[0];
    const activeAntar = activeMaha.antardashas.find((a) => a.isCurrent) ?? activeMaha.antardashas[0];

    const promptText = `You are a master Vedic Jyotish Siddhanti and classical astrologer fluent in authentic scholarly Telugu (తెలుగు జ్యోతిష్య శాస్త్ర భాష).
Analyze the following calculated birth chart and produce a deeply detailed, authoritative report in ${lang === 'te' ? 'PURE TELUGU (తెలుగు భాషలో)' : 'English'} grounded in Brihat Parashara Hora Shastra (బృహత్ పరాశర హోరా శాస్త్రం), Phaladeepika (ఫలదీపిక), and Saravali (సారావళి).

Subject: ${chart.input.name} (${chart.input.city}, ${chart.input.country})
Ascendant (జన్మ లగ్నం): ${TELUGU_RASIS[chart.ascendant.signIndex].nameTe} (${chart.ascendant.signName}) ${chart.ascendant.formattedDMS}, Nakshatra ${chart.ascendant.nakshatra} Pada ${chart.ascendant.pada}
Focus Topic: ${focus.toUpperCase()}
Active Vimshottari Dasha: ${activeMaha.lord} Mahadasha / ${activeAntar.lord} Antardasha (${activeAntar.startDate} to ${activeAntar.endDate})
Detected Yogas: ${chart.vedicYogas.map((y) => `${y.name} (${y.citation})`).join('; ') || 'Kendra/Trikona Lord alignments'}

Planetary Positions:
${planetSummary}`;

    const { text: rawJson, model } = await generateWithFallback(ai, {
      contents: promptText,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            executiveSummary: { type: Type.STRING },
            sections: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  heading: { type: Type.STRING },
                  citation: { type: Type.STRING },
                  body: { type: Type.STRING },
                },
                required: ['heading', 'citation', 'body'],
              },
            },
          },
          required: ['title', 'executiveSummary', 'sections'],
        },
      },
    });

    const rawText = rawJson.trim();
    if (rawText) {
      const parsed = JSON.parse(rawText);
      return res.json({
        report: parsed,
        passages,
        engineMode: 'gemini-rag-synthesis',
        model,
      });
    }

    return res.json({
      report: baseline,
      passages,
      engineMode: 'classical-rag-synthesis',
      aiFallbackReason: 'empty-model-response',
    });
  } catch (err: any) {
    // The primary calculation already failed once (invalid input) or a later
    // step threw. Recompute defensively inside its own try/catch so a bad
    // request can never reject this async handler (Express 4 would crash the
    // process with an unhandled rejection).
    try {
      const chart = calculateChart(input, tradition);
      const teJathakam = generateTeluguSampoornaJathakam(chart);
      const passages = retrieveClassicalPassagesForChart(chart, focus);
      return res.json({
        report: {
          title: `సంపూర్ణ జ్యోతిష్య శాస్త్ర విశ్లేషణ: ${chart.input.name}`,
          executiveSummary: `జన్మ లగ్నం: ${teJathakam.janmaLagnamTe} · జన్మ రాశి: ${teJathakam.janmaRasiTe} · జన్మ నక్షత్రం: ${teJathakam.janmaNakshatramTe} (${teJathakam.janmaPadam}వ పాదం).`,
          sections: [
            {
              heading: '01. లగ్న & రాశి స్వభావ విశ్లేషణ',
              citation: 'బృహత్ పరాశర హోరా శాస్త్రం అధ్యాయం 24',
              body: teJathakam.dwadashaBhavaPhalitalu[0].predictionTe,
            },
            {
              heading: '02. ఉద్యోగ & భాగ్య స్థాన ఫలితాలు',
              citation: 'ఫలదీపిక అధ్యాయం 6',
              body: teJathakam.dwadashaBhavaPhalitalu[9].predictionTe,
            },
            {
              heading: '03. ప్రస్తుత దశా-అంతర్దశ ఫలితాలు',
              citation: 'బృహత్ పరాశర హోరా శాస్త్రం అధ్యాయం 46',
              body: teJathakam.currentDashaPhalamTe.phalamTe,
            },
          ],
        },
        passages,
        engineMode: 'classical-rag-synthesis',
        aiFallbackReason: 'model-error',
        notice: err?.message,
      });
    } catch (fallbackErr: any) {
      return res
        .status(400)
        .json({ error: fallbackErr?.message || 'Invalid birth details for interpretation' });
    }
  }
});

// 5. Ask-the-Astrologer Interactive Consultation Chat API (Supports Telugu)
app.post('/api/ai/chat', aiRateLimit, async (req, res) => {
  const { input, tradition = 'vedic', question } = req.body as {
    input: BirthInput;
    tradition?: ZodiacTradition;
    question: string;
  };
  const inputError = birthInputError(input);
  if (inputError) return res.status(400).json({ error: inputError });
  if (typeof question !== 'string' || !question.trim() || question.length > 4000) {
    return res.status(400).json({ error: 'question must be a non-empty string of at most 4000 characters' });
  }

  try {
    const chart = calculateChart(input, tradition);
    const teJathakam = generateTeluguSampoornaJathakam(chart);
    const passages = retrieveClassicalPassagesForChart(chart, question);
    const ai = getGenAIClient();

    if (!ai) {
      const fallbackReply = `${chart.input.name} గారి జాతక పరిశీలన ప్రకారం (జన్మ లగ్నం: ${teJathakam.janmaLagnamTe}, జన్మ రాశి: ${teJathakam.janmaRasiTe}, జన్మ నక్షత్రం: ${teJathakam.janmaNakshatramTe} ${teJathakam.janmaPadam}వ పాదం):

1. **ప్రస్తుత దశా కాల ఫలితం**: ${teJathakam.currentDashaPhalamTe.phalamTe}
2. **ఉద్యోగ & కర్మ స్థాన బలం (10వ భావం)**: ${teJathakam.dwadashaBhavaPhalitalu[9].predictionTe}
3. **శాంతి & ఉపాసనా పరిహారం**: ${teJathakam.currentDashaPhalamTe.pariharamTe}`;

      return res.json({
        answer: fallbackReply,
        citations: passages.slice(0, 3).map((p) => p.reference),
        engineMode: 'classical-rag-synthesis',
        aiFallbackReason: 'no-api-key',
      });
    }

    const planetLines = chart.planets
      .slice(0, 9)
      .map(
        (p) =>
          `${p.name} (${TELUGU_PLANETS[p.id]?.nameTe ?? ''}): ${TELUGU_RASIS[p.signIndex].nameTe} ${p.formattedDMS} (House ${p.house}, ${p.nakshatra} Pada ${p.pada}, ${p.dignity})`
      )
      .join('; ');

    const { text: answerText, model: answerModel } = await generateWithFallback(ai, {
      contents: `Chart of ${chart.input.name}:
Ascendant (లగ్నం): ${teJathakam.janmaLagnamTe} (${chart.ascendant.formattedDMS})
Janma Rasi (జన్మ రాశి): ${teJathakam.janmaRasiTe}, Nakshatra: ${teJathakam.janmaNakshatramTe} Pada ${teJathakam.janmaPadam}
Planets: ${planetLines}
Current Dasha: ${teJathakam.currentDashaPhalamTe.mahadashaTe} / ${teJathakam.currentDashaPhalamTe.antardashaTe} (${teJathakam.currentDashaPhalamTe.periodRange})

User Question: ${question}

Respond in clear, scholarly TELUGU (తెలుగు భాషలో) citing specific Rasis, Bhavas, Nakshatras, Dashas, and classical texts (బృహత్ పరాశర హోరా శాస్త్రం / ఫలదీపిక) from the chart above.`,
    });

    // ఆధార సమీక్షకుడి భద్రతా తనిఖీ: AI రాసిన వచనంలో భయ భాష/గ్యారంటీ ఉంటే
    // సురక్షిత మాటకు మార్చి, ఏమి మార్చామో క్లయింట్‌కు చెబుతాము.
    const safety = reviewSafetyText(answerText || teJathakam.currentDashaPhalamTe.phalamTe, 'te');
    return res.json({
      answer: safety.saferText,
      safety: { ok: safety.ok, flagged: safety.flagged.map((f) => ({ phrase: f.phrase, severity: f.severity, safer: f.safer })) },
      citations: passages.slice(0, 3).map((p) => p.reference),
      model: answerModel,
      engineMode: 'gemini-rag-synthesis',
    });
  } catch {
    // Defensive fallback: if chart calculation itself failed, answer with a
    // validation error instead of re-throwing inside the catch (which would
    // reject the async handler and crash the process).
    try {
      const chart = calculateChart(input, tradition);
      const teJathakam = generateTeluguSampoornaJathakam(chart);
      return res.json({
        answer: `${teJathakam.currentDashaPhalamTe.phalamTe}\n\nపరిహారం: ${teJathakam.currentDashaPhalamTe.pariharamTe}`,
        citations: ['బృహత్ పరాశర హోరా శాస్త్రం అధ్యాయం 46'],
        engineMode: 'classical-rag-synthesis',
        aiFallbackReason: 'model-error',
      });
    } catch (fallbackErr: any) {
      return res
        .status(400)
        .json({ error: fallbackErr?.message || 'Invalid birth details for consultation' });
    }
  }
});

// 6. Client Profiles CRUD API — scoped per browser session.
// Birth details are private: one visitor must never read, overwrite or delete
// another visitor's saved profiles. The browser sends a random
// `X-Profile-Session` id; the server returns the public demo seeds plus that
// session's own profiles, and writes require a valid session id.
const PROFILE_SESSION_HEADER = 'x-profile-session';
const PROFILE_SESSION_RE = /^[A-Za-z0-9_-]{8,64}$/;
const MAX_PROFILES_PER_SESSION = Number(process.env.MAX_PROFILES_PER_SESSION ?? 200);
const profileWriteLimit = rateLimit({
  windowMs: 60_000,
  max: Number(process.env.PROFILE_WRITE_LIMIT_PER_MIN ?? 60),
  prefix: 'profile-write',
});
const ALLOWED_AYANAMSA = new Set(['lahiri', 'kp', 'raman', 'fagan_bradley', 'yukteshwar', 'true_citra', 'pushya']);
const ALLOWED_HOUSE_SYSTEMS = new Set(['placidus', 'whole_sign', 'equal', 'porphyry', 'koch', 'sripati']);
const ALLOWED_CALC_METHODS = new Set(['geocentric', 'topocentric']);
const ALLOWED_NODE_CONVENTIONS = new Set(['mean', 'true']);
const SEED_PROFILE_IDS = new Set(SEED_PROFILES.map((p) => p.id));

function profileSessionId(req: Request): string | null {
  const raw = req.header(PROFILE_SESSION_HEADER) ?? '';
  return PROFILE_SESSION_RE.test(raw) ? raw : null;
}

function publicProfilesFor(req: Request): BirthInput[] {
  const sid = profileSessionId(req);
  const own = (sid ? profileStore.sessions[sid] : undefined) ?? [];
  const ownIds = new Set(own.map((p) => p.id));
  // A session that saved over a demo seed shows its own copy instead.
  return [...SEED_PROFILES.filter((seed) => !ownIds.has(seed.id)), ...own];
}

function sanitizeProfile(raw: any, id: string): BirthInput | null {
  if (!raw || typeof raw !== 'object') return null;
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const date = typeof raw.date === 'string' ? raw.date : '';
  const time = typeof raw.time === 'string' ? raw.time : '';
  const city = typeof raw.city === 'string' ? raw.city.slice(0, 120) : '—';
  const country = typeof raw.country === 'string' ? raw.country.slice(0, 120) : '';
  const notes = typeof raw.notes === 'string' ? raw.notes.slice(0, 2000) : undefined;
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  const tzOffsetHours = Number(raw.tzOffsetHours);
  if (!name || name.length > 120) return null;
  if (!isValidISODate(date)) return null;
  if (!/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)) return null;
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) return null;
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) return null;
  if (!Number.isFinite(tzOffsetHours) || tzOffsetHours < -14 || tzOffsetHours > 14) return null;
  const ayanamsa = String(raw.ayanamsa ?? 'lahiri');
  const houseSystem = String(raw.houseSystem ?? 'whole_sign');
  if (!ALLOWED_AYANAMSA.has(ayanamsa)) return null;
  if (!ALLOWED_HOUSE_SYSTEMS.has(houseSystem)) return null;
  const calculationMethod = String(raw.calculationMethod ?? 'geocentric');
  if (!ALLOWED_CALC_METHODS.has(calculationMethod)) return null;
  const nodeConvention = String(raw.nodeConvention ?? 'mean');
  if (!ALLOWED_NODE_CONVENTIONS.has(nodeConvention)) return null;
  const profile: BirthInput = {
    id,
    name,
    date,
    time,
    lat,
    lng,
    tzOffsetHours,
    city,
    country,
    ayanamsa: ayanamsa as BirthInput['ayanamsa'],
    houseSystem: houseSystem as BirthInput['houseSystem'],
    calculationMethod: calculationMethod as BirthInput['calculationMethod'],
    nodeConvention: nodeConvention as BirthInput['nodeConvention'],
  };
  if (typeof raw.timezone === 'string' && raw.timezone.length <= 64) profile.timezone = raw.timezone;
  if (raw.gender === 'male' || raw.gender === 'female') profile.gender = raw.gender;
  if (notes) profile.notes = notes;
  return profile;
}

app.get('/api/profiles', (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.json({ profiles: publicProfilesFor(req) });
});

app.post('/api/profiles', profileWriteLimit, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const sid = profileSessionId(req);
  if (!sid) {
    return res
      .status(403)
      .json({ error: `Missing or invalid ${PROFILE_SESSION_HEADER} header` });
  }
  const incoming = req.body as any;
  const requestedId =
    typeof incoming?.id === 'string' && PROFILE_SESSION_RE.test(incoming.id)
      ? incoming.id
      : `profile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const record = sanitizeProfile(incoming, requestedId);
  if (!record) {
    return res.status(400).json({
      error:
        'Invalid profile: name (1-120 chars), date, time, lat, lng, tzOffsetHours and supported ayanamsa/houseSystem are required',
    });
  }
  const list = profileStore.sessions[sid] ?? [];
  profileStore.sessions[sid] = list;
  const existingIdx = list.findIndex((p) => p.id === record.id);
  if (existingIdx >= 0) {
    list[existingIdx] = record;
  } else {
    if (list.length >= MAX_PROFILES_PER_SESSION) {
      return res
        .status(409)
        .json({ error: `Profile limit of ${MAX_PROFILES_PER_SESSION} reached for this session` });
    }
    list.unshift(record);
  }
  persistProfileStore(profileStore);
  return res.json({ profile: record, profiles: publicProfilesFor(req) });
});

app.delete('/api/profiles/:id', profileWriteLimit, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const sid = profileSessionId(req);
  if (!sid) {
    return res
      .status(403)
      .json({ error: `Missing or invalid ${PROFILE_SESSION_HEADER} header` });
  }
  const list = profileStore.sessions[sid] ?? [];
  const idx = list.findIndex((p) => p.id === req.params.id);
  if (idx < 0) {
    // Demo seeds are read-only; a seed that this session saved over lives in
    // the session list and deletes normally from there.
    return res.status(404).json({
      error: SEED_PROFILE_IDS.has(req.params.id)
        ? 'Demo profiles are read-only'
        : 'Profile not found in this session',
    });
  }
  list.splice(idx, 1);
  persistProfileStore(profileStore);
  return res.json({ profiles: publicProfilesFor(req) });
});

// Unknown /api and /v1 paths must answer JSON 404 — the SPA fallback below
// would otherwise return index.html with status 200 for API typos.
app.use('/api', notFoundJson);
app.use('/v1', notFoundJson);
// Body-parser and route errors → JSON (startServer registers this again after
// the static/SPA middleware so their errors are covered too).
app.use(errorHandler);

export async function startServer() {
  const PORT = Number(process.env.PORT ?? 3000);
  // ప్రైవేట్ డిఫాల్ట్: dev మరియు production — రెండూ ఈ కంప్యూటర్ నుంచి మాత్రమే
  // (127.0.0.1) తెరుచుకుంటాయి. Dev server బయటికి తెరిచి ఉంటే (0.0.0.0) అదే నెట్‌వర్క్‌లో
  // ఉన్న ఎవరైనా కోడ్ నడిపించగలరు — vite dev server RCE హెచ్చరిక (GHSA) అందుకే.
  // నెట్‌వర్క్/ప్రివ్యూకి తెరవాలంటే స్పష్టంగా HOST=0.0.0.0 ఇవ్వండి.
  const HOST = process.env.HOST?.trim() || '127.0.0.1';
  const httpServer = createServer(app);
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Share the app's HTTP server: no competing listener on Vite's default
        // WebSocket port, and the browser connects through the same preview origin.
        ws: { server: httpServer },
        // Allow the sandbox preview proxy host (and any host in dev) so the
        // live preview can reach the Vite middleware.
        allowedHosts: true,
        host: '0.0.0.0',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    if (!fs.existsSync(path.join(distPath, 'index.html'))) {
      console.error(
        '[server] dist/index.html not found — run `npm run build` before starting in production mode.'
      );
      process.exit(1);
    }
    // Vite emits content-hashed filenames → safe to cache for a year, immutable.
    // Everything else (index.html, manifest, icons) must revalidate so a deploy
    // is visible immediately.
    app.use(
      express.static(distPath, {
        index: false,
        etag: true,
        lastModified: true,
        setHeaders: (res, filePath) => {
          if (/[\\/]assets[\\/]/.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
          }
        },
      })
    );
    // SPA fallback for page routes; /api and /v1 already answered 404 above.
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  app.use(errorHandler);

  await new Promise<void>((resolve, reject) => {
    const onError = (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`[server] port ${PORT} is already in use — set PORT to another value.`);
      }
      reject(err);
    };
    httpServer.once('error', onError);
    httpServer.listen(PORT, HOST, () => {
      httpServer.off('error', onError);
      resolve();
    });
  });
  console.log(
    `Jyotishyam server running on http://${HOST}:${PORT} (${
      process.env.NODE_ENV === 'production' ? 'production' : 'development'
    } mode${AUTH_CREDENTIAL ? ', password protected' : ''})`
  );

  const shutdown = (signal: string) => {
    console.log(`${signal} received — shutting down.`);
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
  return httpServer;
}

/** Start only when executed directly, so tests can import the app safely. */
function isMainModule(): boolean {
  const entry = process.argv[1];
  if (!entry) return false;
  try {
    return fs.realpathSync(entry) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainModule()) {
  startServer().catch((err) => {
    console.error('[server] failed to start:', err);
    process.exit(1);
  });
}
