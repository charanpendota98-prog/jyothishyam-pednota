/**
 * tools/license/issue.ts — ఒక నిర్దిష్ట ల్యాప్‌టాప్ కోసం license.json తయారు చేయడం.
 *
 *   npm run license:issue -- --to "చరణ్ — ల్యాప్‌టాప్ 1" --machine this --days 3650
 *   npm run license:issue -- --to "సీత — ల్యాప్‌టాప్ 2" --machine 3f9c… --out ./release/laptop2
 *
 * ఎక్కడ తయారు చేయాలి: **మా ఆఫీస్ ల్యాప్‌టాప్‌లో** (ప్రైవేట్ కీ ఉన్న చోట).
 * `--machine this` = ఈ మెషీన్ ఐడీ; ఇతర ల్యాప్‌టాప్ కోసం ఆ ల్యాప్‌టాప్‌లో
 * `npm run machine:id` నడిపి వచ్చిన ఐడీ ఇవ్వండి.
 */
import { createPrivateKey, sign } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { canonicalPayload, type LicensePayload } from '../../src/security/license.ts';
import { machineId } from '../../src/security/machineId.ts';

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

const keyDir = process.env.JYOTHISHYA_KEY_DIR || path.join(os.homedir(), '.jyothishyam-license');
const privatePath = path.join(keyDir, 'private.pem');
const publicPath = path.join(keyDir, 'public.pem');

if (!existsSync(privatePath)) {
  console.error(`\n⛔ ప్రైవేట్ కీ లేదు: ${privatePath}\n   ముందు “npm run license:keygen” నడపండి.\n`);
  process.exit(1);
}

const to = (arg('to') ?? '').trim();
if (!to) {
  console.error('\n⛔ --to "పేరు — ల్యాప్‌టాప్" తప్పనిసరి.\n');
  process.exit(1);
}

const machineArg = (arg('machine') ?? 'this').trim();
const targetMachine = machineArg === 'this' ? machineId() : machineArg.toLowerCase().replace(/^jy-/, '');
if (!/^[0-9a-f]{32}$/.test(targetMachine)) {
  console.error('\n⛔ --machine 32 హెక్స్ అక్షరాలు ఉండాలి (లేదా “this”).\n');
  process.exit(1);
}

const days = Number(arg('days') ?? 3650);
if (!Number.isFinite(days) || days <= 0) {
  console.error('\n⛔ --days ధన సంఖ్య ఉండాలి (ఉదా. 3650).\n');
  process.exit(1);
}

const today = new Date();
const validUntil = new Date(today.getTime() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const payload: LicensePayload = {
  v: 1,
  machineId: targetMachine,
  issuedTo: to,
  issuedAt: today.toISOString().slice(0, 10),
  validUntil,
};

const privateKey = createPrivateKey(readFileSync(privatePath, 'utf8'));
const signature = sign(null, Buffer.from(canonicalPayload(payload), 'utf8'), privateKey).toString('base64');

const outDir = path.resolve(arg('out') ?? '.');
mkdirSync(outDir, { recursive: true });
const licensePath = path.join(outDir, 'license.json');
writeFileSync(licensePath, `${JSON.stringify({ ...payload, sig: signature }, null, 2)}\n`, 'utf8');

// పబ్లిక్ కీ కూడా పక్కనే పెడతాము — జిప్‌లో ఇది కావాలి.
if (existsSync(publicPath)) {
  writeFileSync(path.join(outDir, 'license-public.pem'), readFileSync(publicPath, 'utf8'), 'utf8');
}

console.log(`
✓ లైసెన్స్ తయారైంది
  ఎవరికి      : ${to}
  మెషీన్ ఐడీ  : JY-${targetMachine.toUpperCase()}
  గడువు       : ${validUntil}
  ఫైల్        : ${licensePath}
  పబ్లిక్ కీ  : ${path.join(outDir, 'license-public.pem')}

ఈ రెండు ఫైళ్లను ఆ ల్యాప్‌టాప్‌కు వెళ్లే జిప్ ఫోల్డర్‌లో పెట్టండి.
(ప్రైవేట్ కీ ${privatePath} — ఎక్కడా పంపకండి.)
`);
