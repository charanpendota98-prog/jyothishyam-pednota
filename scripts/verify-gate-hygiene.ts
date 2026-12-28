/**
 * verify-gate-hygiene.ts — గేట్లు తమ వెనుక ప్రక్రియలను మిగల్చకూడదు.
 *
 * ఎందుకు: ఒక గేట్ సర్వర్ తెరిచి, ఆపకపోతే ఆ ప్రక్రియ నిద్రాణంగా మిగిలి
 * మెమరీని నింపుతుంది. నిజంగా జరిగింది: 62 మిగిలిన సర్వర్లు (~2.8 GB) →
 * `npm run verify` OOM తో “Killed”. ఈ గేట్ ఆ లోపం తిరిగి రాకుండా కాపలా కాస్తుంది.
 *
 * తనిఖీలు:
 *   1. `scripts/lib/serverProcess.ts` ఉంది, ప్రక్రియా-సమూహాన్ని ఆపే `killTree` ఉంది
 *   2. సర్వర్ తెరిచే గేట్లు `killTree` వాడుతున్నాయి (spawn + kill నేరుగా కాదు)
 *   3. నిజంగా రెండు గేట్లను నడిపి, వాటి తర్వాత **కొత్త** `server.ts` ప్రక్రియ మిగలలేదని నిర్ధారణ
 */
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

let pass = 0;
const fails: string[] = [];
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

/* ── 1. సహాయక మాడ్యూల్ ─────────────────────────────────────────── */
const helperPath = 'scripts/lib/serverProcess.ts';
check('సహాయక మాడ్యూల్ ఉంది', existsSync(helperPath));
const helper = existsSync(helperPath) ? readFileSync(helperPath, 'utf8') : '';
check('సహాయకం: killTree ఉంది', /export function killTree/.test(helper));
check('సహాయకం: ప్రక్రియా సమూహాన్ని ఆపుతుంది', /process\.kill\(-pid/.test(helper));
check('సహాయకం: detached తో తెరుస్తుంది', /detached:\s*true/.test(helper));
check('సహాయకం: సిగ్నల్ హుక్‌లు', /SIGTERM/.test(helper) && /SIGINT/.test(helper));

/* ── 2. గేట్లు ఏమి వాడుతున్నాయి ─────────────────────────────────── */
for (const file of ['scripts/verify-private-mode.ts', 'scripts/verify-production.ts']) {
  const src = readFileSync(file, 'utf8');
  check(`${file}: spawnServer వాడుతోంది`, /spawnServer\(/.test(src));
  check(`${file}: killTree వాడుతోంది`, /killTree\(/.test(src));
  check(`${file}: installCleanupHooks ఉంది`, /installCleanupHooks\(\)/.test(src));
  check(`${file}: నేరుగా spawn( వదిలింది`, !/=\s*spawn\(/.test(src));
}

/* ── 3. నిజ ప్రక్రియ పరీక్ష ──────────────────────────────────────── */
const serverPids = (): Set<number> => {
  const out = execSync(`ps -eo pid=,args=`, { encoding: 'utf8' });
  const pids = new Set<number>();
  for (const line of out.split('\n')) {
    if (!line.includes('server.ts')) continue;
    if (line.includes('verify-gate-hygiene')) continue; // తన్ను తాను
    const pid = Number(line.trim().split(/\s+/)[0]);
    if (Number.isFinite(pid)) pids.add(pid);
  }
  return pids;
};

const before = serverPids();
check('పరిశీలన: మొదట ఉన్న ప్రక్రియలు గుర్తించబడ్డాయి', true, `(${before.size})`);

const gateRuns = ['verify:private', 'verify:production'];
const gateResults = gateRuns.map((gate) => {
  const res = spawnSync('npm', ['run', '--silent', gate], { encoding: 'utf8' });
  return { gate, ok: res.status === 0 };
});
for (const { gate, ok } of gateResults) check(`గేట్ నడిచింది: ${gate}`, ok);

// ప్రక్రియలు ఆగడానికి కొంత సమయం
const deadline = Date.now() + 5000;
let leaked: number[] = [];
while (Date.now() < deadline) {
  const after = serverPids();
  leaked = [...after].filter((pid) => !before.has(pid));
  if (leaked.length === 0) break;
  execSync('sleep 0.3');
}
check(
  'మిగిలిన సర్వర్ ప్రక్రియలు లేవు',
  leaked.length === 0,
  `${leaked.length} మిగిలాయి (pid ${leaked.join(', ')})`
);

console.log(`\n${fails.length === 0 ? '✓' : '✗'} గేట్ శుభ్రత: ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
