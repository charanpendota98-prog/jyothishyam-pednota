/**
 * run-all-gates.ts — `npm run verify` ఇక ఒక జాబితా కాదు; **package.json లో ఉన్న
 * ప్రతి `verify:*` గేట్** నడుస్తుంది.
 *
 * ఎందుకు: మునుపు `verify` ఒక చేతితో రాసిన జాబితా. కొత్త గేట్ (ఉదా. verify:print-a4,
 * verify:machine-lock) జోడించినప్పుడు ఆ జాబితాలో చేర్చడం మర్చిపోతే CI ఆ గేట్‌ను
 * అసలు నడిపేది కాదు — అదే “మిస్టేక్”కు దారి. ఇప్పుడు అది అసాధ్యం: ఏ గేట్ ఉన్నా ఇది పట్టుకుంటుంది.
 *
 * వాడకం:
 *   npm run verify            # అన్ని గేట్లు
 *   npm run verify -- print   # పేరులో “print” ఉన్న గేట్లు మాత్రమే
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SKIP = new Set(['verify', 'verify:all']);

const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as { scripts: Record<string, string> };
const filter = process.argv.slice(2).join(' ');
const gates = Object.keys(pkg.scripts)
  .filter((name) => name.startsWith('verify:') && !SKIP.has(name))
  .filter((name) => (filter ? name.includes(filter) : true))
  .sort();

if (gates.length === 0) {
  console.error(`⛔ “${filter}” కు సరిపోయే గేట్ లేదు.`);
  process.exit(1);
}

console.log(`\n▶ ${gates.length} గేట్లు నడుపుతున్నాం${filter ? ` (“${filter}” వడపోత)` : ''}\n`);

const failures: Array<{ gate: string; tail: string }> = [];
const startedAt = Date.now();

for (const [index, gate] of gates.entries()) {
  const t0 = Date.now();
  const result = spawnSync('npm', ['run', '--silent', gate], {
    encoding: 'utf8',
    env: process.env,
    shell: false,
  });
  const ms = Date.now() - t0;
  const ok = result.status === 0;
  const summary = `${(result.stdout ?? '')
    .split('\n')
    .reverse()
    .find((line) => line.includes('✓') || line.includes('పాస్')) ?? ''}`.trim();
  console.log(`${ok ? '✓' : '✗'} [${index + 1}/${gates.length}] ${gate} (${(ms / 1000).toFixed(1)}s)${summary ? ` — ${summary}` : ''}`);
  if (!ok) {
    const tail = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim().split('\n').slice(-6).join('\n');
    failures.push({ gate, tail });
  }
}

const seconds = ((Date.now() - startedAt) / 1000).toFixed(0);
console.log(`\n${failures.length === 0 ? '✓' : '✗'} మొత్తం: ${gates.length - failures.length}/${gates.length} గేట్లు పాస్ · ${seconds}s`);
if (failures.length > 0) {
  for (const { gate, tail } of failures) {
    console.log(`\n--- ${gate} ---\n${tail}`);
  }
  process.exit(1);
}
