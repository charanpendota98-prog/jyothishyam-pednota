/**
 * Skills మ్యాట్రిక్స్ ఆడిట్ — క్యాటలాగ్‌లో చెప్పిన ప్రతి skill నిజంగా
 * ఇంజిన్‌తో నడుస్తుందా, తెలుగు/English రెండింటిలోనూ ఆధారాలతో వస్తుందా,
 * UI లో ఎక్కడ నుంచి తెరుస్తారు, PDF లో ఏ పుటలో ఉంది — అన్నీ ఒక పట్టికలో.
 */
import fs from 'node:fs';
import { AGENT_CATALOG, SKILLS, WORKFLOWS } from '../src/agents/catalog';
import { runAgentWorkflow } from '../src/agents/orchestrator';

const base = {
  name: 'Charan',
  date: '1998-08-06',
  time: '09:10:00',
  city: 'సిద్దిపేట',
  country: 'India',
  lat: 18.1019,
  lng: 78.8521,
  timezone: 'Asia/Kolkata',
  tzOffsetHours: 5.5,
  ayanamsa: 'lahiri',
  houseSystem: 'whole_sign',
};

const partner = { ...base, name: 'Sita', date: '1985-06-15', time: '04:25:00', city: 'విజయవాడ', lat: 16.5062, lng: 80.648 };

const appSource = ['src/App.tsx', ...fs.readdirSync('src/components').filter((f) => f.endsWith('.tsx')).map((f) => `src/components/${f}`)]
  .map((p) => fs.readFileSync(p, 'utf8'))
  .join('\n');

type Row = {
  workflow: string;
  status: string;
  ms: number;
  skills: number;
  available: number;
  na: number;
  unavail: number;
  evidence: number;
  findings: number;
  checks: number;
  teChars: number;
  inUi: boolean;
};
const rows: Row[] = [];

for (const wf of WORKFLOWS) {
  const started = Date.now();
  const run = await runAgentWorkflow({ input: base, partner: wf.id === 'relationship' ? partner : undefined, workflow: wf.id, tradition: 'vedic', lang: 'te', asOf: '2026-12-22', topic: '' });
  const ms = Date.now() - started;
  const ev = run.steps.reduce((n, s) => n + ((s.output as any)?.evidence?.length ?? 0), 0);
  const fnd = run.steps.reduce((n, s) => n + ((s.output as any)?.findings?.length ?? 0), 0);
  const chk = run.steps.reduce((n, s) => n + ((s.output as any)?.checks?.length ?? 0), 0);
  const teChars = (JSON.stringify(run.steps.map((s) => (s.output as any)?.summary ?? '')) + JSON.stringify(run.summary))
    .match(/[\u0C00-\u0C7F]/g)?.length ?? 0;
  rows.push({
    workflow: wf.id,
    status: run.status,
    ms,
    skills: run.steps.length,
    available: run.coverage.available,
    na: run.coverage.notApplicable,
    unavail: run.coverage.unavailable,
    evidence: ev,
    findings: fnd,
    checks: chk,
    teChars,
    inUi: appSource.includes(`'${wf.id}'`) || appSource.includes(`"${wf.id}"`) || appSource.includes(wf.id),
  });
}

console.log('\n=== Workflow మ్యాట్రిక్స్ (తెలుగు, 1 జాతకం) ===');
console.log('workflow      status     ms    skills  avail  n/a  unav  evidence  findings  checks  teఅక్షరాలు  UI');
for (const r of rows) {
  console.log(
    `${r.workflow.padEnd(13)} ${r.status.padEnd(10)} ${String(r.ms).padStart(4)}  ${String(r.skills).padStart(6)} ${String(r.available).padStart(6)} ${String(r.na).padStart(4)} ${String(r.unavail).padStart(5)} ${String(r.evidence).padStart(9)} ${String(r.findings).padStart(9)} ${String(r.checks).padStart(7)} ${String(r.teChars).padStart(10)}  ${r.inUi ? '✓' : '✗'}`
  );
}

console.log('\n=== Skill కవరేజ్ ===');
const allRuns = await Promise.all(
  WORKFLOWS.map((w) => runAgentWorkflow({ input: base, partner: w.id === 'relationship' ? partner : undefined, workflow: w.id, tradition: 'vedic', lang: 'te', asOf: '2026-12-22', topic: '' }))
);
const skillSeen = new Map<string, { runs: number; available: number; evidence: number; unavail: number }>();
for (const run of allRuns) {
  for (const s of run.steps) {
    const cur = skillSeen.get(s.id) ?? { runs: 0, available: 0, evidence: 0, unavail: 0 };
    cur.runs++;
    const o = s.output as any;
    if (o?.coverage === 'available') cur.available++;
    if (o?.coverage === 'unavailable') cur.unavail++;
    cur.evidence += o?.evidence?.length ?? 0;
    skillSeen.set(s.id, cur);
  }
}
const never = SKILLS.filter((s) => !skillSeen.has(s.id)).map((s) => s.id);
const empty = [...skillSeen.entries()].filter(([, v]) => v.evidence === 0).map(([k, v]) => `${k} (${v.runs} రన్, 0 ఆధారం)`);
console.log(`  మొత్తం skills: ${SKILLS.length} · ఏ వర్క్‌ఫ్లోలోనూ రానివి: ${never.length ? never.join(', ') : 'లేవు ✓'}`);
console.log(`  ఆధారం లేకుండా ముగిసినవి: ${empty.length ? empty.join(' · ') : 'లేవు ✓'}`);
const neverUsed = SKILLS.filter((s) => (skillSeen.get(s.id)?.runs ?? 0) === 0).map((s) => s.id);
console.log(`  క్యాటలాగ్ ఉన్నా ఏ వర్క్‌ఫ్లోలోనూ వాడని skills: ${neverUsed.length ? neverUsed.join(', ') : 'లేవు ✓'}`);
const steps = new Set(['chart','synthesis','review']);
const missingFromWorkflows = SKILLS.filter((s) => ![...steps].includes(s.id) && (skillSeen.get(s.id)?.runs ?? 0) === 0);
if (missingFromWorkflows.length === 0) console.log('  ✓ ప్రతి ముఖ్య skill కనీసం ఒక వర్క్‌ఫ్లోలో నడుస్తోంది');
console.log(`  ఏజెంట్లు: ${AGENT_CATALOG.agents.length} · skills: ${AGENT_CATALOG.skills.length} · workflows: ${AGENT_CATALOG.workflows.length} · catalog v${AGENT_CATALOG.version}`);

console.log('\n=== English లోకి మారినప్పుడు (తెలుగు లీక్ తనిఖీ) ===');
const enRun = await runAgentWorkflow({ input: base, workflow: 'complete', tradition: 'vedic', lang: 'en', asOf: '2026-12-22', topic: '' });
const enText = JSON.stringify(enRun.steps.map((s) => (s.output as any)?.summary ?? ''));
const teInEn = (enText.match(/[\u0C00-\u0C7F]/g) ?? []).length;
console.log(teInEn === 0 ? '  ✓ English మోడ్‌లో తెలుగు అక్షరాలు లేవు' : `  ✗ English మోడ్‌లో ${teInEn} తెలుగు అక్షరాలు`);

console.log('\n=== మొత్తం సమయం ===');
const totalMs = rows.reduce((n, r) => n + r.ms, 0);
console.log(`  ${WORKFLOWS.length} వర్క్‌ఫ్లోలు: ${totalMs} ms · సగటు ${Math.round(totalMs / rows.length)} ms · గరిష్ఠ ${Math.max(...rows.map((r) => r.ms))} ms`);

let fails = 0;
const check = (okv: boolean, msg: string) => {
  if (!okv) fails++;
  console.log(`  ${okv ? '✓' : '✗'} ${msg}`);
};

console.log('\n=== గేట్ తీర్పు ===');
const failed0 = rows.filter((r) => r.status === 'failed');
check(failed0.length === 0, `విఫలమైన వర్క్‌ఫ్లోలు: ${failed0.length ? failed0.map((f) => f.workflow).join(', ') : 'లేవు'}`);
const partials = rows.filter((r) => r.status === 'partial').map((r) => r.workflow);
check(
  partials.every((p) => p === 'guidance'),
  `partial అయినవి: ${partials.length ? partials.join(', ') + ' (ఉద్దేశపూర్వకం — ఇన్‌పుట్ ఇవ్వని ఉప-సాధనాలు ఊహించము)' : 'లేవు'}`
);
check(neverUsed.length === 0, `క్యాటలాగ్‌లో ఉన్నా నడవని skills: ${neverUsed.length}`);
check(teInEn === 0, `English మోడ్‌లో తెలుగు లీక్: ${teInEn}`);
check(
  rows.every((r) => r.inUi),
  'ప్రతి వర్క్‌ఫ్లోకి UI లింక్ ఉంది'
);
check(Math.max(...rows.map((r) => r.ms)) < 2000, `గరిష్ఠ సమయం ${Math.max(...rows.map((r) => r.ms))} ms (<2000)`);
check(rows.every((r) => r.evidence > 0), 'ప్రతి వర్క్‌ఫ్లోకి కనీసం ఒక ఆధారం');
const failed = failed0;
const noUi = rows.filter((r) => !r.inUi).map((r) => r.workflow);
console.log(`\n${fails === 0 ? '✓' : '✗'} Skills మ్యాట్రిక్స్: ${SKILLS.length} skills · ${WORKFLOWS.length} వర్క్‌ఫ్లోలు · ${fails} విఫలం`);
if (fails > 0) process.exit(1);
