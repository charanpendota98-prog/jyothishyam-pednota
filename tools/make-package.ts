/**
 * tools/make-package.ts — ఒక ల్యాప్‌టాప్ కోసం సిద్ధమైన “లాక్ చేసిన” ప్యాకేజీ తయారు చేయడం.
 *
 *   npm run build
 *   npm run package:laptop -- --to "చరణ్ — ల్యాప్‌టాప్ 1" --machine JY-XXXX --out release/laptop1
 *
 * ఏమి చేస్తుంది:
 *   1. `dist/` (బిల్డ్ అయిన యాప్) + `server.ts` + `src/` + `public/` + package ఫైల్స్ కాపీ
 *   2. ఆ ల్యాప్‌టాప్ machineId కోసం సంతకం చేసిన **license.json** + **license-public.pem**
 *   3. డబుల్-క్లిక్ స్టార్ట్ స్క్రిప్ట్‌లు (Windows / Mac) — అవి `JYOTHISHYA_LOCK=on` పెడతాయి
 *   4. తెలుగు README + తదుపరి ఆదేశాలు (npm ci, 7z ఎన్‌క్రిప్షన్)
 *
 * ఫలితం: ఆ ల్యాప్‌టాప్‌లో మాత్రమే నడిచే ఫోల్డర్. ఎవరైనా కాపీ చేసినా వేరే మెషీన్‌లో
 * “⛔ ఈ యాప్ ఈ కంప్యూటర్‌లో నడవదు” అని ఆగిపోతుంది.
 */
import { createPrivateKey, sign } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { canonicalPayload, type LicensePayload } from '../src/security/license.ts';
import { machineId } from '../src/security/machineId.ts';

const arg = (name: string): string | undefined => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
};

const to = (arg('to') ?? '').trim();
if (!to) {
  console.error('\n⛔ --to "పేరు — ల్యాప్‌టాప్ 1" తప్పనిసరి.\n');
  process.exit(1);
}

const machineArg = (arg('machine') ?? '').trim().toLowerCase().replace(/^jy-/, '');
const targetMachine = machineArg === '' || machineArg === 'this' ? machineId() : machineArg;
if (!/^[0-9a-f]{32}$/.test(targetMachine)) {
  console.error('\n⛔ --machine 32 హెక్స్ అక్షరాలు ఉండాలి (ఉదా. JY-3F9C…) లేదా “this”.\n');
  process.exit(1);
}

if (!existsSync('dist/index.html')) {
  console.error('\n⛔ dist/ లేదు — ముందు “npm run build” నడపండి.\n');
  process.exit(1);
}

const keyDir = process.env.JYOTHISHYA_KEY_DIR || path.join(os.homedir(), '.jyothishyam-license');
const privatePath = path.join(keyDir, 'private.pem');
const publicPath = path.join(keyDir, 'public.pem');
if (!existsSync(privatePath) || !existsSync(publicPath)) {
  console.error(`\n⛔ కీలు లేవు (${keyDir}). ముందు “npm run license:keygen”.\n`);
  process.exit(1);
}

const authCredential = (arg('password') ?? '').trim();
if (authCredential && !/^[^:]+:.+$/.test(authCredential)) {
  console.error('\n⛔ --password "user:pass" రూపంలో ఇవ్వండి (ఉదా. --password "pandit:…")\n');
  process.exit(1);
}

const days = Number(arg('days') ?? 3650);
const today = new Date();
const payload: LicensePayload = {
  v: 1,
  machineId: targetMachine,
  issuedTo: to,
  issuedAt: today.toISOString().slice(0, 10),
  validUntil: new Date(today.getTime() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
};
const signature = sign(
  null,
  Buffer.from(canonicalPayload(payload), 'utf8'),
  createPrivateKey(readFileSync(privatePath, 'utf8'))
).toString('base64');

const slug = to.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').toLowerCase() || 'laptop';
const outDir = path.resolve(arg('out') ?? path.join('release', slug));
if (existsSync(outDir) && !process.argv.includes('--force')) {
  console.error(`\n⛔ ${outDir} ఇప్పటికే ఉంది — “--force” ఇవ్వండి (లేదా వేరే --out).\n`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

/* ── 1) యాప్ ఫైల్స్ ───────────────────────────────────────────────── */
for (const entry of ['dist', 'src', 'public']) {
  cpSync(entry, path.join(outDir, entry), { recursive: true });
}
for (const file of ['server.ts', 'package.json', 'package-lock.json', 'index.html', 'vite.config.ts', 'tsconfig.json']) {
  if (existsSync(file)) cpSync(file, path.join(outDir, file));
}

/* ── 2) లైసెన్స్ ──────────────────────────────────────────────────── */
writeFileSync(
  path.join(outDir, 'license.json'),
  `${JSON.stringify({ ...payload, sig: signature }, null, 2)}\n`,
  'utf8'
);
cpSync(publicPath, path.join(outDir, 'license-public.pem'));

/* ── 3) డబుల్-క్లిక్ స్టార్ట్ స్క్రిప్ట్‌లు ────────────────────────── */
writeFileSync(
  path.join(outDir, 'START-WINDOWS.bat'),
  [
    '@echo off',
    'chcp 65001 >nul',
    'cd /d "%~dp0"',
    'title జ్యోతిష్యం (లోకల్)',
    'where node >nul 2>nul || (echo Node.js ఇన్‌స్టాల్ చేయండి: https://nodejs.org & pause & exit /b 1)',
    'if not exist node_modules ( npm ci --omit=dev || (echo npm ci విఫలమైంది & pause & exit /b 1) )',
    'set JYOTHISHYA_LOCK=on',
    ...(authCredential ? [`set "JYOTHISHYA_AUTH=${authCredential}"`] : []),
    'set HOST=127.0.0.1',
    'set PORT=3000',
    'start "" cmd /c "timeout /t 4 >nul & start "" http://127.0.0.1:3000"',
    'echo జ్యోతిష్యం నడుస్తోంది: http://127.0.0.1:3000 (ఈ విండో మూసేస్తే ఆగిపోతుంది)',
    'node server.ts',
    'pause',
    '',
  ].join('\r\n'),
  'utf8'
);

writeFileSync(
  path.join(outDir, 'START-MAC-LINUX.command'),
  [
    '#!/bin/bash',
    'cd "$(dirname "$0")" || exit 1',
    'command -v node >/dev/null 2>&1 || { echo "Node.js ఇన్‌స్టాల్ చేయండి: https://nodejs.org"; read -r -p "Enter…"; exit 1; }',
    '[ -d node_modules ] || npm ci --omit=dev || { echo "npm ci విఫలమైంది"; read -r -p "Enter…"; exit 1; }',
    `export JYOTHISHYA_LOCK=on HOST=127.0.0.1 PORT=3000${authCredential ? ` JYOTHISHYA_AUTH='${authCredential}'` : ''}`,
    '( sleep 4; open http://127.0.0.1:3000 2>/dev/null || xdg-open http://127.0.0.1:3000 2>/dev/null ) >/dev/null 2>&1 &',
    'echo "జ్యోతిష్యం నడుస్తోంది: http://127.0.0.1:3000 (ఈ టెర్మినల్ మూసేస్తే ఆగిపోతుంది)"',
    'node server.ts',
    '',
  ].join('\n'),
  'utf8'
);

/* ── 4) README ─────────────────────────────────────────────────────── */
writeFileSync(
  path.join(outDir, 'README-తెలుగు.md'),
  `# జ్యోతిష్యం — ఈ ల్యాప్‌టాప్ కోసం మాత్రమే (machine-locked)

- **ఎవరికి:** ${to}
- **మెషీన్:** JY-${targetMachine.toUpperCase()}
- **గడువు:** ${payload.validUntil}
- **లైసెన్స్:** license.json (ఈ మెషీన్ కోసం సంతకం చేసినది)
- **యాప్ పాస్‌వర్డ్:** ${authCredential ? 'ఉంది (START స్క్రిప్ట్‌లో పొందుపరచబడింది — బ్రౌజర్ అడుగుతుంది)' : 'లేదు (కావాలంటే --password తో మళ్లీ ప్యాకేజ్ చేయండి)'}

## ఎలా నడపాలి
1. **Node.js 22.18 లేదా కొత్తది** ఇన్‌స్టాల్ చేయండి → https://nodejs.org (LTS)
2. Windows: **START-WINDOWS.bat** డబుల్-క్లిక్ · Mac: **START-MAC-LINUX.command** డబుల్-క్లిక్
   (Mac లో మొదటిసారి: ఫైల్ మీద రైట్-క్లిక్ → Open)
3. బ్రౌజర్ స్వయంగా తెరుచుకుంటుంది → \`http://127.0.0.1:3000\`
4. మొదటిసారి మాత్రమే ఇంటర్నెట్ కావాలి (\`npm ci\` ప్యాకేజీల కోసం). ఆ తర్వాత పూర్తి ఆఫ్‌లైన్.

## ముఖ్య నియమాలు (భద్రత)
- ఈ ఫోల్డర్‌ను **ఎవరికీ పంపకండి, కాపీ చేయించకండి**. కాపీ చేసినా వేరే ల్యాప్‌టాప్‌లో
  “⛔ ఈ యాప్ ఈ కంప్యూటర్‌లో నడవదు” అని ఆగిపోతుంది — లైసెన్స్ ఈ మెషీన్‌కే.
- \`license.json\` మార్చడం/కాపీ చేయడం ప్రయోజనం లేదు (Ed25519 సంతకం పరిశీలిస్తుంది).
- జాతకాల డేటా \`data/profiles.json\` లో ఈ ల్యాప్‌టాప్‌లోనే ఉంటుంది.
- ల్యాప్‌టాప్ డిస్క్ ఎన్‌క్రిప్షన్ (BitLocker/FileVault) ఆన్ చేయండి.
- క్లయింట్‌కు ఇచ్చేది **PDF మాత్రమే** — ఈ ఫోల్డర్ కాదు.
`
);

try {
  const { chmodSync } = await import('node:fs');
  chmodSync(path.join(outDir, 'START-MAC-LINUX.command'), 0o755);
} catch {
  /* Windows లో పనికిరాదు */
}

console.log(`
✓ ప్యాకేజీ సిద్ధం: ${outDir}
  ఎవరికి     : ${to}
  మెషీన్ ఐడీ : JY-${targetMachine.toUpperCase()}
  గడువు      : ${payload.validUntil}

తర్వాతి అడుగులు:
  1) ఆ ల్యాప్‌టాప్‌లో: START-WINDOWS.bat (లేదా START-MAC-LINUX.command) డబుల్-క్లిక్
  2) ఇంటర్నెట్‌లో పంపాలంటే — AES-256 పాస్‌వర్డ్ జిప్:
     7z a -t7z -mhe=on -p"<పాస్‌వర్డ్>" ${path.basename(outDir)}.7z ${path.basename(outDir)}
     పాస్‌వర్డ్‌ను జిప్‌తో పాటు పంపకండి (ఫోన్ కాల్/వాట్సాప్‌లో విడిగా).
`);
