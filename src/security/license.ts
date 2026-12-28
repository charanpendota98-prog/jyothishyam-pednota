/**
 * license.ts — machine-lock లైసెన్స్ నిర్ధారణ (ఆఫ్‌లైన్, Ed25519 సంతకం).
 *
 * నియమం: `JYOTHISHYA_LOCK=on` ఉన్నప్పుడు, ఈ మెషీన్ కోసం మన ప్రైవేట్ కీతో సంతకం చేసిన
 * `license.json` లేకపోతే **సర్వర్ మొదలవ్వదు**. దొంగిలించిన జిప్ వేరే ల్యాప్‌టాప్‌లో
 * నడపాలంటే ఆ మెషీన్ machineId కోసం మా సంతకం కావాలి — అది మా దగ్గరే ఉంటుంది.
 *
 * లైసెన్స్ ఫైల్ రూపం:
 * {
 *   "v": 1,
 *   "machineId": "…32 hex…",
 *   "issuedTo": "చరణ్ — ల్యాప్‌టాప్ 1",
 *   "issuedAt": "2026-12-22",
 *   "validUntil": "2030-12-22",
 *   "sig": "base64(Ed25519 signature of canonical payload)"
 * }
 *
 * పబ్లిక్ కీ ఫైల్: `license-public.pem` (యాప్ ఫోల్డర్ లోనే; ఇది రహస్యం కాదు).
 * ప్రైవేట్ కీ **ఎప్పటికీ** యాప్/జిప్/git లో ఉండకూడదు.
 */
import { createPublicKey, verify as cryptoVerify } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface LicensePayload {
  v: number;
  machineId: string;
  issuedTo: string;
  issuedAt: string;
  validUntil: string;
}

export interface LicenseFile extends LicensePayload {
  sig: string;
}

export type LicenseCheck =
  | { ok: true; license: LicensePayload }
  | { ok: false; reason: string; detailTe: string };

/** సంతకం చేసే ముందు స్థిరమైన JSON (కీల క్రమం మారకుండా). */
export function canonicalPayload(p: LicensePayload): string {
  return JSON.stringify({
    v: p.v,
    machineId: p.machineId,
    issuedTo: p.issuedTo,
    issuedAt: p.issuedAt,
    validUntil: p.validUntil,
  });
}

/** ISO తేదీ (YYYY-MM-DD) ఈ రోజు కంటే పాతదా? */
function expired(validUntil: string, now: Date): boolean {
  const end = new Date(`${validUntil}T23:59:59.999Z`);
  return Number.isNaN(end.getTime()) || end.getTime() < now.getTime();
}

export interface VerifyOptions {
  /** ఈ మెషీన్ machineId — పంపకపోతే లెక్కిస్తుంది. */
  currentMachineId?: string;
  now?: Date;
  /** పబ్లిక్ కీ PEM (పరీక్షల్లో ఇంజెక్ట్ చేయడానికి). */
  publicKeyPem?: string;
}

/**
 * లైసెన్స్ నిజమా అని పరిశీలించు: సంతకం → మెషీన్ → గడువు.
 * ఏదైనా తప్పితే ఖచ్చితమైన కారణం + తెలుగు వివరణ ఇస్తుంది.
 */
export function verifyLicenseFile(
  license: LicenseFile,
  options: VerifyOptions = {}
): LicenseCheck {
  const now = options.now ?? new Date();
  const currentMachineId = options.currentMachineId ?? '__unset__';

  if (!license || license.v !== 1) {
    return { ok: false, reason: 'BAD_VERSION', detailTe: 'లైసెన్స్ రూపం గుర్తించబడలేదు (v=1 ఉండాలి).' };
  }
  if (!/^[0-9a-f]{32}$/.test(license.machineId ?? '')) {
    return { ok: false, reason: 'BAD_MACHINE_FIELD', detailTe: 'లైసెన్స్‌లో machineId తప్పుగా ఉంది.' };
  }
  if (!license.sig) {
    return { ok: false, reason: 'NO_SIGNATURE', detailTe: 'లైసెన్స్‌కు సంతకం లేదు.' };
  }

  const publicKeyPem = options.publicKeyPem;
  if (!publicKeyPem) {
    return { ok: false, reason: 'NO_PUBLIC_KEY', detailTe: 'license-public.pem కనిపించలేదు.' };
  }

  let signatureValid = false;
  try {
    const key = createPublicKey(publicKeyPem);
    signatureValid = cryptoVerify(
      null,
      Buffer.from(canonicalPayload(license), 'utf8'),
      key,
      Buffer.from(license.sig, 'base64')
    );
  } catch {
    return { ok: false, reason: 'BAD_PUBLIC_KEY', detailTe: 'license-public.pem చెల్లనిది.' };
  }
  if (!signatureValid) {
    return { ok: false, reason: 'BAD_SIGNATURE', detailTe: 'సంతకం సరిపోలలేదు — లైసెన్స్ మార్చబడింది.' };
  }

  if (license.machineId !== currentMachineId) {
    return {
      ok: false,
      reason: 'WRONG_MACHINE',
      detailTe: 'ఈ లైసెన్స్ వేరే కంప్యూటర్ కోసం తయారైంది — ఈ ల్యాప్‌టాప్‌లో నడవదు.',
    };
  }

  if (expired(license.validUntil, now)) {
    return { ok: false, reason: 'EXPIRED', detailTe: `లైసెన్స్ గడువు ${license.validUntil} తో ముగిసింది.` };
  }

  return { ok: true, license };
}

/** డిస్క్ నుంచి license.json + license-public.pem చదివి నిర్ధారించు. */
export function verifyLicenseOnDisk(
  appDir: string,
  options: VerifyOptions = {}
): LicenseCheck & { paths?: { license: string; publicKey: string } } {
  const licensePath = path.join(appDir, 'license.json');
  const keyPath = path.join(appDir, 'license-public.pem');

  if (!existsSync(licensePath)) {
    return { ok: false, reason: 'NO_LICENSE', detailTe: `license.json లేదు (${licensePath}).` };
  }
  if (!existsSync(keyPath)) {
    return { ok: false, reason: 'NO_PUBLIC_KEY', detailTe: `license-public.pem లేదు (${keyPath}).` };
  }
  let license: LicenseFile;
  try {
    license = JSON.parse(readFileSync(licensePath, 'utf8')) as LicenseFile;
  } catch {
    return { ok: false, reason: 'BAD_JSON', detailTe: 'license.json చదవలేకపోయాం (JSON తప్పు).' };
  }
  const result = verifyLicenseFile(license, { ...options, publicKeyPem: readFileSync(keyPath, 'utf8') });
  return { ...result, paths: { license: licensePath, publicKey: keyPath } };
}

/** సర్వర్ బూట్‌లో పిలవబడే గేట్: అనుమతి ఉంటే సందేశం, లేకపోతే బయటకు పంపే టెక్స్ట్. */
export function bootLockMessage(result: LicenseCheck, machineIdValue: string): string {
  return [
    '',
    '⛔ ఈ యాప్ ఈ కంప్యూటర్‌లో నడవదు (machine-lock).',
    '',
    `   కారణం: ${result.ok ? '' : result.detailTe}`,
    `   ఈ మెషీన్ ఐడీ: JY-${machineIdValue.toUpperCase()}`,
    '',
    '   పరిష్కారం: ఈ ఐడీని మా ఆఫీస్ ల్యాప్‌టాప్‌కు పంపండి → అక్కడ',
    '     npm run license:issue -- --to "పేరు — ల్యాప్‌టాప్" --machine <మెషీన్ ఐడీ>',
    '   తయారైన license.json ను ఈ ఫోల్డర్‌లో పెట్టి మళ్లీ ప్రారంభించండి.',
    '',
    '(దొంగిలించిన జిప్ ఇతర ల్యాప్‌టాప్‌లో నడవకుండా ఇది ఉద్దేశపూర్వకంగానే ఉంది.)',
    '',
  ].join('\n');
}
