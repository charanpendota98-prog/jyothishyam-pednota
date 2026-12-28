/**
 * verify-deploy-plan.ts — “ఎక్కడ నడపాలి” నిర్ణయం + డిప్లాయ్ భద్రత నిజంగా ఉన్నాయా?
 *
 *   npx tsx scripts/verify-deploy-plan.ts
 *
 * చూసేది:
 *   1. docker-compose.yml డిఫాల్ట్ bind = 127.0.0.1 (నెట్‌వర్క్‌కు మౌనంగా తెరవదు)
 *   2. .env.example లో JYOTHISHYA_BIND వివరణ
 *   3. నిర్ణయ పత్రంలో తప్పనిసరి విషయాలు (Oracle పరిమితులు, idle reclaim, Tailscale, age,
 *      rclone, restore drill, ఖర్చు, machine-lock, పాస్‌వర్డ్)
 *   4. ప్రమాదకర ఆదేశాలు పత్రంలో లేవు
 */
import { existsSync, readFileSync } from 'node:fs';

let pass = 0;
const fails: string[] = [];
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const compose = existsSync('docker-compose.yml') ? readFileSync('docker-compose.yml', 'utf8') : '';
const envExample = existsSync('.env.example') ? readFileSync('.env.example', 'utf8') : '';
const docPath = 'docs/DEPLOY-ORACLE-VS-LOCAL-PLAN.md';
const doc = existsSync(docPath) ? readFileSync(docPath, 'utf8') : '';

/* ── 1. compose భద్రత ──────────────────────────────────────────── */
check('compose ఉంది', compose.length > 0);
check(
  'compose: డిఫాల్ట్ bind లూప్‌బ్యాక్',
  /\$\{JYOTHISHYA_BIND:-127\.0\.0\.1\}:3000:3000/.test(compose),
  'డిఫాల్ట్ 127.0.0.1 కాదు — నెట్‌వర్క్‌కు తెరుచుకుంటుంది'
);
check('compose: healthcheck ఉంది', /healthcheck:/.test(compose));
check('compose: restart unless-stopped', /restart:\s*unless-stopped/.test(compose));
check('compose: data వాల్యూమ్', /jyothishyam-data:\/app\/data/.test(compose));
check('compose: లాగ్ పరిమితి', /max-size:/.test(compose));
check('compose: బయటికి 3000 ఖచ్చితంగా తెరవదు', !/"0\.0\.0\.0:3000:3000"/.test(compose));

/* ── 2. .env.example ───────────────────────────────────────────── */
check('.env.example ఉంది', envExample.length > 0);
check('.env.example: JYOTHISHYA_BIND', /^JYOTHISHYA_BIND=127\.0\.0\.1$/m.test(envExample));
check('.env.example: HOST డిఫాల్ట్ లూప్‌బ్యాక్', /^HOST=127\.0\.0\.1$/m.test(envExample) || /HOST=127\.0\.0\.1/.test(envExample));
check('.env.example: పాస్‌వర్డ్ ఐచ్ఛికం వివరించబడింది', /JYOTHISHYA_AUTH/.test(envExample));

/* ── 3. నిర్ణయ పత్రం ──────────────────────────────────────────── */
check('నిర్ణయ పత్రం ఉంది', doc.length > 2000, `${doc.length} అక్షరాలు`);
const must: Array<[string, RegExp]> = [
  ['నిర్ణయ పట్టిక', /ఎంపిక\s*\|\s*గోప్యత/],
  ['Oracle 2 OCPU · 12 GB', /2 OCPU/],
  ['10 TB ఎగ్రెస్', /10 TB/],
  ['idle reclaim (7 రోజులు)', /7 రోజుల/],
  ['నిష్క్రియ ఖాతా 30 రోజులు', /30 రోజుల/],
  ['Tailscale', /Tailscale/],
  ['age ఎన్‌క్రిప్షన్', /age-keygen|age -r/],
  ['rclone / Object Storage', /rclone/],
  ['restore drill', /పరీక్ష/],
  ['ఖర్చు పట్టిక (₹0)', /₹0/],
  ['machine-lock', /machine:id|machine-lock/],
  ['పాస్‌వర్డ్ (JYOTHISHYA_AUTH)', /JYOTHISHYA_AUTH/],
  ['ufw / ఫైర్‌వాల్', /ufw/],
  ['బడ్జెట్ హెచ్చరిక', /Budget|బడ్జెట్/],
  ['బ్యాకప్ 3-2-1', /3-2-1/],
  ['మూలాలు (లింకులు)', /https:\/\/docs\.oracle\.com/],
];
for (const [label, re] of must) check(`పత్రం: ${label}`, re.test(doc));

const forbidden: Array<[string, RegExp]> = [
  ['chmod 777', /chmod\s+777/],
  ['rm -rf /', /rm\s+-rf\s+\/\s/],
  ['PermitRootLogin yes', /PermitRootLogin\s+yes/],
  ['పాస్‌వర్డ్ SSH అనుమతి', /PasswordAuthentication\s+yes/],
  ['పబ్లిక్ 0.0.0.0 సిఫారసు (పోర్ట్)', /- "0\.0\.0\.0:3000:3000"/],
];
for (const [label, re] of forbidden) check(`పత్రం: ${label} లేదు`, !re.test(doc));

/* ── 4. లోకల్ మార్గం కూడా పత్రీకరించబడిందా ───────────────────── */
check('పత్రం: లోకల్ రన్‌బుక్', /npm run app/.test(doc));
check('పత్రం: PDF ముద్రణ లోకల్ అని స్పష్టం', /ముద్రణ/.test(doc));
check('లోకల్ లాంచ్ పత్రం ఉంది', existsSync('docs/LOCAL-LAUNCH.md'));

console.log(`\n${fails.length === 0 ? '✓' : '✗'} డిప్లాయ్ నిర్ణయం: ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
