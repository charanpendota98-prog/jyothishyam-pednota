/**
 * atRest.ts — డిస్క్‌లో నిల్వ చేసే డేటా (ప్రొఫైల్స్ · గ్రాహక పుస్తకం) **ఎన్‌క్రిప్షన్**.
 *
 * ఎందుకు: ల్యాప్‌టాప్ దొంగిలించబడినా, `data/profiles.json` కాపీ తీసుకున్నా —
 * కీ లేకుండా ఒక్క పేరు/పుట్టిన తేదీ కూడా చదవలేకపోవాలి.
 *
 * నిర్మాణం:
 *   • గుప్తలేఖనం: **AES-256-GCM** (గుప్తీకరణ + నిజమైనత తనిఖీ ఒకటే దశలో)
 *   • కీ: `JYOTHISHYA_DATA_KEY` (పర్యావరణ చరం) — లేకపోతే `<dataDir>/store.key`
 *     ఫైల్ (32 యాదృచ్ఛిక బైట్లు, అనుమతులు 0600; మొదటిసారి తమంతట తామే తయారవుతుంది)
 *   • కీ ఉత్పన్నం: scrypt (N=2^15, r=8, p=1) + ప్రతి ఫైలుకు కొత్త salt
 *   • పాత (ఎన్‌క్రిప్ట్ కాని) JSON ఇంకా చదవగలం — మొదటి రాయడంలోనే ఎన్‌క్రిప్ట్ అవుతుంది
 *
 * ఇది **బ్రౌజర్‌కు** సంబంధం లేని సర్వర్-వైపు చిన్న మాడ్యూల్; ప్రవర్తన మొత్తం
 * `scripts/verify-at-rest.ts` లో తనిఖీ అవుతుంది.
 */
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { chmodSync, existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const ALG = 'aes-256-gcm';
export const ENVELOPE_VERSION = 1 as const;
const KEY_BYTES = 32;
const SALT_BYTES = 16;
const IV_BYTES = 12;
const SCRYPT = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 } as const;

export interface Envelope {
  v: typeof ENVELOPE_VERSION;
  alg: typeof ALG;
  salt: string;
  iv: string;
  tag: string;
  data: string;
}

export const isEnvelope = (value: unknown): value is Envelope =>
  !!value &&
  typeof value === 'object' &&
  (value as Envelope).alg === ALG &&
  (value as Envelope).v === ENVELOPE_VERSION &&
  typeof (value as Envelope).salt === 'string' &&
  typeof (value as Envelope).iv === 'string' &&
  typeof (value as Envelope).tag === 'string' &&
  typeof (value as Envelope).data === 'string';

/** కీ ఫైల్: `<dataDir>/store.key` (లేకపోతే తయారు చేసి 0600 పెట్టు) */
export function loadOrCreateKeyFile(dataDir: string): Buffer {
  const keyPath = path.join(dataDir, 'store.key');
  if (existsSync(keyPath)) {
    const raw = readFileSync(keyPath);
    if (raw.length === KEY_BYTES) return raw;
    // తప్పు పొడవు = పాడైన కీ. కొత్తది తయారు చేయము (పాత డేటా తెరవలేము అవుతుంది)
    throw new Error(`store.key పొడవు తప్పు (${raw.length} బైట్లు, ${KEY_BYTES} కావాలి)`);
  }
  const key = randomBytes(KEY_BYTES);
  writeFileSync(keyPath, key, { mode: 0o600 });
  try {
    chmodSync(keyPath, 0o600);
  } catch {
    /* Windows లో chmod పరిమితం — ACL మీద ఆధారం */
  }
  return key;
}

/**
 * కీ మూలం: పర్యావరణ చరం మొదట, ఆ తర్వాత కీ ఫైల్.
 * పర్యావరణ చరం 32 బైట్ల hex (64 అక్షరాలు) లేదా ఏదైనా పాస్‌ఫ్రేజ్ కావచ్చు — రెండూ scrypt ద్వారా వెళ్తాయి.
 */
export function resolveKey(dataDir: string, env: NodeJS.ProcessEnv = process.env): Buffer {
  const fromEnv = env.JYOTHISHYA_DATA_KEY;
  if (fromEnv && fromEnv.trim().length >= 16) {
    if (/^[0-9a-fA-F]{64}$/.test(fromEnv.trim())) return Buffer.from(fromEnv.trim(), 'hex');
    return scryptSync(fromEnv.trim(), Buffer.from('jyotishyam-enc-v1'), KEY_BYTES, SCRYPT);
  }
  return loadOrCreateKeyFile(dataDir);
}

const derive = (key: Buffer, salt: Buffer): Buffer => scryptSync(key, salt, KEY_BYTES, SCRYPT);

/** ఏదైనా JSON-యోగ్యమైన విలువను ఎన్‌క్రిప్ట్ చేస్తుంది */
export function seal(value: unknown, key: Buffer): Envelope {
  const salt = randomBytes(SALT_BYTES);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ALG, derive(key, salt), iv);
  const plaintext = Buffer.from(JSON.stringify(value), 'utf8');
  const data = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return {
    v: ENVELOPE_VERSION,
    alg: ALG,
    salt: salt.toString('base64'),
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  };
}

/** ఎన్‌క్రిప్ట్ చేసిన లిఫాఫెను తెరుస్తుంది — కీ తప్పు/డేటా మార్చబడితే **లోపం** (మౌనంగా ఖాళీ కాదు) */
export function open<T = unknown>(envelope: Envelope, key: Buffer): T {
  const salt = Buffer.from(envelope.salt, 'base64');
  const iv = Buffer.from(envelope.iv, 'base64');
  const tag = Buffer.from(envelope.tag, 'base64');
  const decipher = createDecipheriv(ALG, derive(key, salt), iv);
  decipher.setAuthTag(tag);
  const plaintext = Buffer.concat([decipher.update(Buffer.from(envelope.data, 'base64')), decipher.final()]);
  return JSON.parse(plaintext.toString('utf8')) as T;
}

/**
 * ఫైల్ చదవడం: ఎన్‌క్రిప్టెడ్ లిఫాఫెనా, పాత సాదా JSON ా — రెండూ.
 * (పాత ఫైలు ఉన్నవారు ఏమీ చేయాల్సిన పని లేదు; తర్వాతి రాయడంలో ఎన్‌క్రిప్ట్ అవుతుంది.)
 */
export function readSealedFile<T>(filePath: string, key: Buffer): { value: T; encrypted: boolean } | null {
  if (!existsSync(filePath)) return null;
  const raw = readFileSync(filePath, 'utf8');
  const parsed = JSON.parse(raw) as unknown;
  if (isEnvelope(parsed)) return { value: open<T>(parsed, key), encrypted: true };
  return { value: parsed as T, encrypted: false };
}

/** ఎన్‌క్రిప్ట్ చేసి, అణు రీతిలో (tmp → rename) రాయడం */
export function writeSealedFile(filePath: string, value: unknown, key: Buffer): void {
  const tmp = `${filePath}.tmp`;
  writeFileSync(tmp, JSON.stringify(seal(value, key), null, 2), 'utf8');
  // rename అణు కార్యకలాపం — అర్ధంతరంగా ఆగినా పాత ఫైలు చెడిపోదు
  renameSync(tmp, filePath);
}
