/**
 * verify-machine-lock.ts — “దొంగిలించిన జిప్ వేరే ల్యాప్‌టాప్‌లో నడవకూడదు” నియమాన్ని పరీక్ష.
 *
 *   npx tsx scripts/verify-machine-lock.ts
 *
 * కవర్ చేసేది:
 *   • Ed25519 సంతకం: నిజమైన లైసెన్స్ ✓, మార్చిన లైసెన్స్ ✗, తప్పు కీ ✗
 *   • మెషీన్ కట్టుబాటు: వేరే machineId ✗, గడువు ముగిసినది ✗
 *   • డిస్క్ పరిశీలన: license.json / license-public.pem లేకపోతే ✗
 *   • సర్వర్ బూట్ గేట్: JYOTHISHYA_LOCK ఉన్నప్పుడు తనిఖీ జరుగుతుందా
 *   • ప్యాకేజీ స్క్రిప్ట్‌లు లాక్ ఆన్ చేస్తాయా; ప్రైవేట్ కీ git లో లేదా
 */
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {
  bootLockMessage,
  canonicalPayload,
  verifyLicenseFile,
  verifyLicenseOnDisk,
  type LicensePayload,
} from '../src/security/license.ts';
import { machineId, machineIdDisplay } from '../src/security/machineId.ts';

/** తిరస్కరణ కారణం (ఆమోదమైతే ఖాళీ). */
const reasonOf = (result: { ok: boolean; reason?: string }): string =>
  result.ok ? '' : (result.reason ?? '');

let pass = 0;
let fail = 0;
const check = (label: string, value: boolean, detail?: string) => {
  if (value) {
    pass += 1;
    return;
  }
  fail += 1;
  console.log(`  ✗ ${label}${detail ? `: ${detail}` : ''}`);
};

/* ── 1) పరీక్షా కీలు (ఇవి డిస్క్‌లో సేవ్ అవ్వవు) ─────────────────── */
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();
const { privateKey: otherPrivate, publicKey: otherPublic } = generateKeyPairSync('ed25519');
const otherPublicPem = otherPublic.export({ type: 'spki', format: 'pem' }).toString();

const FAKE_MACHINE = 'a'.repeat(32);
const OTHER_MACHINE = 'b'.repeat(32);

const basePayload: LicensePayload = {
  v: 1,
  machineId: FAKE_MACHINE,
  issuedTo: 'పరీక్ష — ల్యాప్‌టాప్',
  issuedAt: '2026-01-01',
  validUntil: '2035-12-31',
};
const signWith = (payload: LicensePayload, key = privateKey) =>
  sign(null, Buffer.from(canonicalPayload(payload), 'utf8'), key).toString('base64');
const goodLicense = { ...basePayload, sig: signWith(basePayload) };
const now = new Date('2026-12-22T10:00:00Z');

/* ── 2) సంతకం / మెషీన్ / గడువు ─────────────────────────────────── */
check('నిజమైన లైసెన్స్ ఆమోదం',
  verifyLicenseFile(goodLicense, { currentMachineId: FAKE_MACHINE, publicKeyPem: publicPem, now }).ok);

check('వేరే మెషీన్ → తిరస్కారం',
  reasonOf(verifyLicenseFile(goodLicense, { currentMachineId: OTHER_MACHINE, publicKeyPem: publicPem, now })) === 'WRONG_MACHINE');

check('గడువు ముగిసిన లైసెన్స్ → తిరస్కారం',
  reasonOf(verifyLicenseFile({ ...basePayload, validUntil: '2026-01-05', sig: signWith({ ...basePayload, validUntil: '2026-01-05' }) },
    { currentMachineId: FAKE_MACHINE, publicKeyPem: publicPem, now })) === 'EXPIRED');

check('లైసెన్స్ మార్చినవారు → సంతకం విఫలం',
  reasonOf(verifyLicenseFile({ ...goodLicense, issuedTo: 'మోసం' },
    { currentMachineId: FAKE_MACHINE, publicKeyPem: publicPem, now })) === 'BAD_SIGNATURE');

check('మెషీన్ ఐడీ మార్చినవారు → సంతకం విఫలం',
  reasonOf(verifyLicenseFile({ ...goodLicense, machineId: OTHER_MACHINE },
    { currentMachineId: OTHER_MACHINE, publicKeyPem: publicPem, now })) === 'BAD_SIGNATURE');

check('సంతకం లేని లైసెన్స్ → తిరస్కారం',
  reasonOf(verifyLicenseFile({ ...basePayload, sig: '' } as typeof goodLicense,
    { currentMachineId: FAKE_MACHINE, publicKeyPem: publicPem, now })) === 'NO_SIGNATURE');

check('తప్పు పబ్లిక్ కీ → తిరస్కారం',
  reasonOf(verifyLicenseFile(goodLicense, { currentMachineId: FAKE_MACHINE, publicKeyPem: otherPublicPem, now })) === 'BAD_SIGNATURE');

check('తప్పు వెర్షన్ → తిరస్కారం',
  reasonOf(verifyLicenseFile({ ...goodLicense, v: 2 }, { currentMachineId: FAKE_MACHINE, publicKeyPem: publicPem, now })) === 'BAD_VERSION');

check('machineId రూపం తప్పు → తిరస్కారం',
  reasonOf(verifyLicenseFile({ ...goodLicense, machineId: 'XYZ' }, { currentMachineId: 'XYZ', publicKeyPem: publicPem, now })) === 'BAD_MACHINE_FIELD');

check('పబ్లిక్ కీ ఇవ్వకపోతే → తిరస్కారం',
  reasonOf(verifyLicenseFile(goodLicense, { currentMachineId: FAKE_MACHINE, now })) === 'NO_PUBLIC_KEY');

/* ── 3) డిస్క్ నుంచి చదవడం ──────────────────────────────────────── */
const dir = mkdtempSync(path.join(os.tmpdir(), 'jy-lock-'));
const withLicense = path.join(dir, 'with-license');
mkdirSync(withLicense);
writeFileSync(path.join(withLicense, 'license.json'), JSON.stringify(goodLicense));
writeFileSync(path.join(withLicense, 'license-public.pem'), publicPem);
check('డిస్క్ లైసెన్స్ ఆమోదం',
  verifyLicenseOnDisk(withLicense, { currentMachineId: FAKE_MACHINE, now }).ok);

const noLicense = path.join(dir, 'no-license');
mkdirSync(noLicense);
writeFileSync(path.join(noLicense, 'license-public.pem'), publicPem);
check('license.json లేకపోతే → NO_LICENSE',
  reasonOf(verifyLicenseOnDisk(noLicense, { currentMachineId: FAKE_MACHINE, now })) === 'NO_LICENSE');

const noKey = path.join(dir, 'no-key');
mkdirSync(noKey);
writeFileSync(path.join(noKey, 'license.json'), JSON.stringify(goodLicense));
check('license-public.pem లేకపోతే → NO_PUBLIC_KEY',
  reasonOf(verifyLicenseOnDisk(noKey, { currentMachineId: FAKE_MACHINE, now })) === 'NO_PUBLIC_KEY');

const badJson = path.join(dir, 'bad-json');
mkdirSync(badJson);
writeFileSync(path.join(badJson, 'license.json'), '{ తప్పు json');
writeFileSync(path.join(badJson, 'license-public.pem'), publicPem);
check('తప్పు JSON → BAD_JSON',
  reasonOf(verifyLicenseOnDisk(badJson, { currentMachineId: FAKE_MACHINE, now })) === 'BAD_JSON');

/* ── 4) మెషీన్ ఐడీ స్థిరత్వం ─────────────────────────────────────── */
const first = machineId();
check('machineId స్థిరం (రెండుసార్లు ఒకటే)', first === machineId(), `${first} vs ${machineId()}`);
check('machineId 32 హెక్స్', /^[0-9a-f]{32}$/.test(first), first);
check('machineIdDisplay “JY-” తో', machineIdDisplay().startsWith('JY-'), machineIdDisplay());

/* ── 5) సర్వర్ బూట్ గేట్ + ప్యాకేజీ స్క్రిప్ట్ ─────────────────────── */
const server = readFileSync('server.ts', 'utf8');
check('server.ts లో JYOTHISHYA_LOCK గేట్ ఉంది',
  /JYOTHISHYA_LOCK/.test(server) && /verifyLicenseOnDisk/.test(server));
check('గేట్ విఫలమైతే ప్రక్రియ ఆగిపోతుంది',
  /verifyLicenseOnDisk[\s\S]{0,400}?process\.exit\(1\)/.test(server));

const packager = readFileSync('tools/make-package.ts', 'utf8');
check('ప్యాకేజ్ స్క్రిప్ట్ JYOTHISHYA_LOCK=on పెడుతుంది',
  /JYOTHISHYA_LOCK=on/.test(packager));
check('ప్యాకేజ్‌లో license.json + public key చేరుతాయి',
  /license\.json/.test(packager) && /license-public\.pem/.test(packager));
check('ప్యాకేజ్ localhost కే కట్టుబడి ఉంటుంది (HOST=127.0.0.1)',
  /HOST=127\.0\.0\.1/.test(packager));

const keygen = readFileSync('tools/license/keygen.ts', 'utf8');
check('keygen ప్రైవేట్ కీని ఇంటి ఫోల్డర్‌లోనే పెడుతుంది (git లో కాదు)',
  /jyothishyam-license/.test(keygen) && /os\.homedir\(\)/.test(keygen));

const tracked = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n');
check('git లో ఏ ప్రైవేట్ కీ ఫైలూ లేదు',
  tracked.every((f) => !/\.(pem|key)$/i.test(f) && !/private.*key/i.test(f)),
  tracked.filter((f) => /\.(pem|key)$/i.test(f)).join(', '));

const lockMsg = bootLockMessage({ ok: false, reason: 'WRONG_MACHINE', detailTe: 'వేరే కంప్యూటర్' }, first);
check('లాక్ సందేశంలో మెషీన్ ఐడీ + పరిష్కారం ఉంది',
  lockMsg.includes(`JY-${first.toUpperCase()}`) && lockMsg.includes('license:issue'));

/* ── 6) ఫలితం ────────────────────────────────────────────────────── */
console.log(`\n${fail === 0 ? '✓' : '✗'} మెషీన్ లాక్: ${pass} పాస్ · ${fail} విఫలం (Ed25519 · ఈ మెషీన్ JY-${first.toUpperCase()})`);
if (fail > 0) process.exit(1);
