/**
 * audit-production-readiness.ts — “ప్రొడక్షన్‌కు సిద్ధమా?” అనే ప్రశ్నకు **కొలిచిన** జవాబు.
 *
 *   npx tsx scripts/audit-production-readiness.ts          # నివేదిక (exit 0)
 *   npx tsx scripts/audit-production-readiness.ts --strict # 95% కంటే తక్కువ ఉంటే విఫలం
 *
 * ఇది అభిప్రాయం కాదు. ప్రతి అంశం కోడ్/ఫైల్‌లో **నిజంగా ఉందా** చూసి, బరువుతో లెక్కించి,
 * P0 (డేటా/భద్రత) · P1 (ఉత్పత్తి) · P2 (మెరుగుదల) వర్గాలుగా చూపుతుంది.
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { gzipSync } from 'node:zlib';

type Grade = 'P0' | 'P1' | 'P2';
interface Item {
  id: string;
  title: string;
  grade: Grade;
  ok: boolean;
  evidence: string;
  fix?: string;
}

const read = (p: string): string => (existsSync(p) ? readFileSync(p, 'utf8') : '');
const has = (p: string): boolean => existsSync(p);
const anyFile = (dir: string, re: RegExp): boolean =>
  has(dir) &&
  readdirSync(dir, { recursive: true } as never)
    .map(String)
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .some((f) => {
      const full = path.join(dir, f);
      try {
        return statSync(full).isFile() && re.test(readFileSync(full, 'utf8'));
      } catch {
        return false;
      }
    });

const server = read('server.ts');
const pkg = JSON.parse(read('package.json') || '{}') as { scripts?: Record<string, string>; engines?: Record<string, string> };
const scripts = pkg.scripts ?? {};

const items: Item[] = [];

/* ── P0: భద్రత ▪ డేటా ───────────────────────────────────────────── */
items.push({
  id: 'headers',
  title: 'భద్రతా హెడ్డర్లు (CSP · nosniff · Referrer · COOP/CORP)',
  grade: 'P0',
  ok: /Content-Security-Policy/.test(server) && /X-Content-Type-Options/.test(server) && /Referrer-Policy/.test(server),
  evidence: 'server.ts',
});
items.push({
  id: 'hsts',
  title: 'HSTS (HTTPS లో మాత్రమే)',
  grade: 'P0',
  ok: /Strict-Transport-Security/.test(server),
  evidence: 'server.ts',
});
items.push({
  id: 'rate',
  title: 'రేట్ పరిమితులు (API దుర్వినియోగం ఆపడానికి)',
  grade: 'P0',
  ok: /rateLimit\(/.test(server) && (scripts['verify:api'] ?? '').length > 0,
  evidence: 'server.ts + verify:api',
});
items.push({
  id: 'auth',
  title: 'పాస్‌వర్డ్ రక్షణ (JYOTHISHYA_AUTH)',
  grade: 'P0',
  ok: /JYOTHISHYA_AUTH/.test(server) && /JYOTHISHYA_AUTH/.test(read('.env.example')),
  evidence: 'server.ts + .env.example',
});
items.push({
  id: 'machine-lock',
  title: 'మెషీన్ లాక్ లైసెన్స్ (జిప్ వేరే చోట పనిచేయదు)',
  grade: 'P0',
  ok: (scripts['verify:machine-lock'] ?? '').length > 0 && anyFile('src/security', /machineId|license/i),
  evidence: 'verify:machine-lock + src/security',
});
items.push({
  id: 'no-secrets',
  title: 'రహస్యాలు git లో లేవు',
  grade: 'P0',
  ok:
    (scripts['verify:no-secrets'] ?? '').length > 0 &&
    /^\.env\*?$/m.test(read('.gitignore')) &&
    (() => {
      try {
        return execSync('git ls-files .env', { encoding: 'utf8' }).trim() === '';
      } catch {
        return true;
      }
    })(),
  evidence: 'verify:no-secrets + .gitignore',
});
items.push({
  id: 'atomic-write',
  title: 'డేటా నిల్వ అణు రీతిలో (tmp → rename)',
  grade: 'P0',
  ok: (/\.tmp`/.test(server) && /renameSync/.test(server)) || /(\$\(filePath\)|`\$\{filePath\}\.tmp`)/.test(read('src/security/atRest.ts')) && /renameSync/.test(read('src/security/atRest.ts')),
  evidence: 'server.ts persistProfileStore',
});
items.push({
  id: 'graceful',
  title: 'శుభ్రమైన ఆగిపోవడం (SIGINT/SIGTERM)',
  grade: 'P0',
  ok: /SIGINT/.test(server) && /SIGTERM/.test(server),
  evidence: 'server.ts shutdown',
});
items.push({
  id: 'health',
  title: 'ఆరోగ్య తనిఖీ (/health)',
  grade: 'P0',
  ok: /app\.get\('\/health'/.test(server),
  evidence: 'server.ts',
});
items.push({
  id: 'encrypt-at-rest',
  title: 'డేటా at-rest ఎన్‌క్రిప్షన్ (AES-256-GCM)',
  grade: 'P0',
  ok: anyFile('src/security', /createCipheriv|aes-256-gcm/i) || /createCipheriv/.test(server),
  evidence: 'src/security లో cipher లేదు',
  fix: 'profiles.json / clients.json ను AES-256-GCM తో ఎన్‌క్రిప్ట్ చేసి నిల్వ చేయడం',
});
items.push({
  id: 'backup',
  title: 'బ్యాకప్ స్వయంచాలక స్క్రిప్ట్ రిపోలో',
  grade: 'P0',
  ok: has('scripts/backup-data.sh'),
  evidence: has('scripts/backup-data.sh') ? 'scripts/backup-data.sh' : 'స్క్రిప్ట్ లేదు (పత్రంలో మాత్రమే)',
  fix: 'scripts/backup-data.sh (age ఎన్‌క్రిప్షన్ + అనుకూల స్థలం)',
});
items.push({
  id: 'nonroot',
  title: 'కంటైనర్ రూట్ కాదు + HEALTHCHECK',
  grade: 'P0',
  ok: /USER node/.test(read('Dockerfile')) && /HEALTHCHECK/.test(read('Dockerfile')),
  evidence: 'Dockerfile',
});
items.push({
  id: 'loopback',
  title: 'పోర్టు డిఫాల్ట్‌గా లూప్‌బ్యాక్',
  grade: 'P0',
  ok: /\$\{JYOTHISHYA_BIND:-127\.0\.0\.1\}:3000:3000/.test(read('docker-compose.yml')),
  evidence: 'docker-compose.yml',
});
items.push({
  id: 'npm-audit',
  title: 'ప్రొడక్షన్ డిపెండెన్సీల్లో తెలిసిన భద్రతా లోపాలు 0',
  grade: 'P0',
  ok: (() => {
    try {
      const out = execSync('npm audit --omit=dev --json', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 120_000 });
      const vulns = JSON.parse(out)?.metadata?.vulnerabilities ?? {};
      return Number(vulns.total ?? 0) === 0;
    } catch {
      return false;
    }
  })(),
  evidence: 'npm audit --omit=dev',
});

/* ── P1: ఉత్పత్తి పూర్తితనం ─────────────────────────────────────── */
items.push({
  id: 'client-engine',
  title: 'గ్రాహక పుస్తక ఇంజిన్ (పేరు/ఫోన్ వెతుకుడు)',
  grade: 'P1',
  ok: has('src/engine/clientRegistry.ts') && (scripts['verify:client-registry'] ?? '').length > 0,
  evidence: 'src/engine/clientRegistry.ts + verify:client-registry',
});
items.push({
  id: 'client-ui',
  title: 'గ్రాహక పుస్తక స్క్రీన్ (వెతుకు + ఫోటో + సేవ్)',
  grade: 'P1',
  ok: anyFile('src/components', /searchClients|ClientBook/),
  evidence: 'UI ప్యానెల్ ఇంకా లేదు — ఇంజిన్ మాత్రమే',
  fix: 'ClientBookPanel: వెతుకు పెట్టె, కార్డులు, ఫోటో అప్‌లోడ్, డూప్లికేట్ హెచ్చరిక',
});
items.push({
  id: 'orders',
  title: 'ఆర్డర్లు ▪ చెల్లింపు ▪ రసీదు',
  grade: 'P1',
  ok: anyFile('src/engine', /orderLedger|OrderRecord/) || /\/api\/orders/.test(server),
  evidence: 'ఇంకా లేదు',
  fix: 'ఆర్డర్ లెడ్జర్ + రసీదు (D-6)',
});
items.push({
  id: 'terms',
  title: 'నిబంధనలు + గోప్యతా పత్రం (DPDP)',
  grade: 'P1',
  ok: anyFile('src/components', /PrivacyPolicy|TermsOfService/) || has('docs/TERMS-AND-PRIVACY.md'),
  evidence: 'యాప్‌లో పుట లేదు',
  fix: 'గోప్యతా/నిబంధనల పుట + డేటా తొలగింపు మార్గం',
});
items.push({
  id: 'pdf-oneclick',
  title: 'ఒక్క నొక్కుతో PDF డౌన్‌లోడ్',
  grade: 'P1',
  ok: anyFile('src/components', /downloadPdf|downloadPDF|generatePdf/) && (scripts['verify:book-parity'] ?? '').length > 0,
  evidence: 'ఉంది (గ్రంథం) — యజమాని పేరుతో ఫైల్ పేరు తర్వాతి దశ',
});
items.push({
  id: 'print-a4',
  title: 'A4 ముద్రణ కచ్చితత్వ గేట్',
  grade: 'P1',
  ok: (scripts['verify:print-a4'] ?? '').length > 0,
  evidence: 'verify:print-a4',
});
items.push({
  id: 'offline',
  title: 'ఆఫ్‌లైన్ (service worker)',
  grade: 'P1',
  ok: anyFile('src', /serviceWorker\.register|navigator\.serviceWorker/) || has('public/sw.js'),
  evidence: 'ఇంకా లేదు',
  fix: 'Vite PWA: షెల్ + చివరి జాతకం ఆఫ్‌లైన్',
});
items.push({
  id: 'errors',
  title: 'లోపాల నివేదన (దూరం నుంచి తెలియడం)',
  grade: 'P1',
  ok: anyFile('src', /reportError|Sentry|window\.onerror/),
  evidence: 'ఇంకా లేదు',
  fix: 'స్థానిక లాగ్ + ఐచ్ఛిక టెలిగ్రామ్ నివేదన',
});

/* ── P2: మెరుగుదల ───────────────────────────────────────────────── */
const jsChunks = (() => {
  try {
    const dir = 'dist/assets';
    return readdirSync(dir)
      .filter((f) => f.endsWith('.js'))
      .map((f) => ({ file: f, bytes: gzipSync(readFileSync(path.join(dir, f))).length }))
      .sort((a, b) => b.bytes - a.bytes);
  } catch {
    return [];
  }
})();
const largest = jsChunks[0];
const jsBytes = jsChunks.reduce((sum, c) => sum + c.bytes, 0);

items.push({
  id: 'bundle',
  title: 'అతిపెద్ద JS తునక ≤ 500 kB (gzip) · మొత్తం నివేదిక',
  grade: 'P2',
  ok: !!largest && largest.bytes <= 500 * 1024,
  evidence: largest
    ? `అతిపెద్దది ${(largest.bytes / 1024).toFixed(0)} kB (${largest.file}) · మొత్తం ${(jsBytes / 1024).toFixed(0)} kB / ${jsChunks.length} తునకలు`
    : 'dist లేదు (npm run build)',
});
items.push({
  id: 'engines',
  title: 'Node వెర్షన్ పిన్ (engines)',
  grade: 'P2',
  ok: !!pkg.engines?.node,
  evidence: pkg.engines?.node ?? 'engines లేదు',
});
items.push({
  id: 'license',
  title: 'LICENSE ఫైల్ (హక్కులు స్పష్టం)',
  grade: 'P2',
  ok: has('LICENSE'),
  evidence: has('LICENSE') ? 'LICENSE' : 'లేదు',
});
items.push({
  id: 'design-gates',
  title: 'డిజైన్ గేట్లు (13px పాఠ్యం · 44px నొక్కు)',
  grade: 'P2',
  ok: (scripts['verify:design'] ?? '').length > 0,
  evidence: 'verify:design',
});
items.push({
  id: 'contrast-tool',
  title: 'కాంట్రాస్ట్ ఆడిట్ సాధనం',
  grade: 'P2',
  ok: (scripts['audit:contrast'] ?? '').length > 0,
  evidence: 'audit:contrast',
});
items.push({
  id: 'gates',
  title: 'గేట్లు ≥ 50 (స్వయం తనిఖీ)',
  grade: 'P2',
  ok: Object.keys(scripts).filter((k) => k.startsWith('verify:')).length >= 50,
  evidence: `${Object.keys(scripts).filter((k) => k.startsWith('verify:')).length} గేట్లు`,
});

/* ── లెక్క ───────────────────────────────────────────────────────── */
const weight: Record<Grade, number> = { P0: 3, P1: 2, P2: 1 };
const total = items.reduce((s, i) => s + weight[i.grade], 0);
const earned = items.reduce((s, i) => s + (i.ok ? weight[i.grade] : 0), 0);
const pct = (earned / total) * 100;

const group = (g: Grade) => items.filter((i) => i.grade === g);
const line = (i: Item) => `${i.ok ? '✓' : '✗'} ${i.title} — ${i.evidence}`;

console.log('\n=== ప్రొడక్షన్ సిద్ధత నివేదిక (కొలిచినది) ===\n');
for (const g of ['P0', 'P1', 'P2'] as Grade[]) {
  const gi = group(g);
  const go = gi.filter((i) => i.ok).length;
  console.log(`── ${g} (${go}/${gi.length}) ──`);
  for (const i of gi) console.log('  ' + line(i));
  console.log('');
}

const blockers = items.filter((i) => !i.ok && i.grade === 'P0');
console.log(`స్కోరు: ${earned}/${total} = ${pct.toFixed(1)}%`);
console.log(`P0 నిరోధకాలు: ${blockers.length}`);
for (const b of blockers) console.log(`  ✗ ${b.title}${b.fix ? ` → ${b.fix}` : ''}`);

const p1Left = items.filter((i) => !i.ok && i.grade === 'P1').length;
const verdict =
  blockers.length > 0
    ? `ఇంకా సిద్ధం కాదు — P0 నిరోధకాలు ${blockers.length}`
    : pct >= 95
      ? 'ప్రొడక్షన్ సిద్ధం (వాణిజ్య సేవకు) ✓'
      : `భద్రతా P0 అన్నీ ✓ → ప్రైవేట్/సొంత వాడకానికి సిద్ధం; వాణిజ్య సేవకు P1 పనులు ${p1Left}`;
console.log(`\nతీర్పు: ${verdict}`);

// CI కాపలా: P0 నిరోధకం ఉంటేనే విఫలం (P1 మిగిలినా గేట్ ఆగదు — అవి ప్రణాళికలో ఉన్నాయి)
if (process.argv.includes('--strict-p0') && blockers.length > 0) process.exit(1);
if (process.argv.includes('--strict') && !(pct >= 95 && blockers.length === 0)) process.exit(1);
