/**
 * verify-no-secrets.ts — రహస్యాలు git లోకి జారకుండా చూసే గేట్.
 *
 *   npx tsx scripts/verify-no-secrets.ts
 *
 * ఇది చూస్తుంది:
 *   1. git ట్రాక్ చేసే ఫైల్స్‌లో API కీ / టోకెన్ / ప్రైవేట్ కీ లాంటివి లేవు
 *   2. `.env` (నిజమైన సెట్టింగ్‌లు) ట్రాక్‌లో లేదు; `.env.example` మాత్రమే ఉంది
 *   3. క్లయింట్ డేటా (`data/`) ట్రాక్‌లో లేదు
 *   4. `.gitignore` లో `.env*` (అపవాదంతో) మరియు `data/` ఉన్నాయి
 *   5. బిల్డ్ ఫలితం (`dist/`), `node_modules/` ట్రాక్‌లో లేవు
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let pass = 0;
let fail = 0;
const ok = () => {
  pass += 1;
};
const bad = (label: string, why: string) => {
  fail += 1;
  console.log(`  ✗ ${label}: ${why}`);
};

const files = execFileSync('git', ['ls-files'], { encoding: 'utf8' })
  .split('\n')
  .map((f) => f.trim())
  .filter(Boolean);

/* ── 1) రహస్య నమూనాలు ─────────────────────────────────────────────── */
const SECRET_PATTERNS: Array<[string, RegExp]> = [
  ['Google API కీ', /AIza[0-9A-Za-z_-]{30,}/],
  ['OpenAI కీ', /\bsk-[A-Za-z0-9]{20,}\b/],
  ['GitHub టోకెన్', /\b(gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/],
  ['Slack టోకెన్', /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
  ['AWS కీ', /\bAKIA[0-9A-Z]{16}\b/],
  ['ప్రైవేట్ కీ', /-----BEGIN (RSA|OPENSSH|EC|PGP) PRIVATE KEY-----/],
  ['JWT టోకెన్', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
];

const TEXT_EXT = /\.(ts|tsx|js|jsx|mjs|cjs|json|md|yml|yaml|txt|css|html|sh|example|env)$/;
const offenders: string[] = [];
for (const file of files) {
  if (!TEXT_EXT.test(file)) continue;
  if (file === 'package-lock.json') continue; // హెచ్చరికల పర్వం; ఇది npm తయారు చేసేది
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const lineNo = (index: number) => text.slice(0, index).split('\n').length;
  for (const [label, pattern] of SECRET_PATTERNS) {
    const match = pattern.exec(text);
    if (match) offenders.push(`${file}:${lineNo(match.index)} — ${label}`);
  }
  // "KEY=నిజమైన వాల్యూ" లాంటివి (ఖాళీగా లేదా # తో ఉంటే మినహా)
  for (const m of text.matchAll(/^\s*(GEMINI_API_KEY|JYOTHISHYA_AUTH|JYOTHISHYA_DATA_KEY)\s*=\s*(\S+)/gm)) {
    const raw = m[2].trim().replace(/^['"]|['"]$/g, '');
    const userPart = raw.includes(':') ? raw.slice(raw.indexOf(':') + 1) : raw;
    const isPlaceholder =
      /^(change-me|your-|placeholder|example|dummy|xxx+)$/i.test(userPart) ||
      /[<>{}$]/.test(userPart) || // <...>, ${...}, {...}
      /your|example|placeholder|change-me|password|పాస్‌వర్డ్|మీ-/i.test(userPart);
    if (!isPlaceholder) {
      offenders.push(`${file}:${lineNo(m.index)} — ${m[1]} కు నిజమైన వాల్యూ రాసి ఉంది`);
    }
  }
}
if (offenders.length === 0) ok();
else bad('రహస్యాలు లేవు', offenders.slice(0, 5).join(' · '));

/* ── 2) .env ట్రాక్‌లో ఉందా ───────────────────────────────────────── */
const trackedEnv = files.filter((f) => /(^|\/)\.env($|\.)/.test(f) && !/\.env\.example$/.test(f));
if (trackedEnv.length === 0) ok();
else bad('.env ట్రాక్‌లో లేదు', trackedEnv.join(', '));

if (files.includes('.env.example')) ok();
else bad('.env.example ఉంది', 'ఉదాహరణ ఫైల్ కనిపించలేదు');

/* ── 3) క్లయింట్ డేటా / బిల్డ్ ట్రాక్‌లో ఉందా ───────────────────── */
const dataFiles = files.filter((f) => /^data\//.test(f));
if (dataFiles.length === 0) ok();
else bad('క్లయింట్ డేటా git లో లేదు', `${dataFiles.length} ఫైల్స్ (${dataFiles.slice(0, 3).join(', ')})`);

const buildFiles = files.filter((f) => /^(dist|node_modules|coverage)\//.test(f));
if (buildFiles.length === 0) ok();
else bad('బిల్డ్ ఫలితం git లో లేదు', buildFiles.slice(0, 3).join(', '));

/* ── 4) .gitignore నియమాలు ───────────────────────────────────────── */
const gitignore = readFileSync('.gitignore', 'utf8');
const has = (pattern: RegExp) => pattern.test(gitignore);
if (has(/^\.env\*/m) && has(/^!\.env\.example$/m)) ok();
else bad('.gitignore: .env* + !.env.example', 'నియమం లేదు');
if (has(/^data\/$/m) || has(/^data\/\*\*$/m)) ok();
else bad('.gitignore: data/', 'నియమం లేదు');

/* ── 5) గేట్ ఫలితం ────────────────────────────────────────────────── */
console.log(`\n${fail === 0 ? '✓' : '✗'} రహస్య రక్షణ: ${pass} పాస్ · ${fail} విఫలం (${files.length} ట్రాక్ చేసిన ఫైల్స్)`);
if (fail > 0) process.exit(1);
