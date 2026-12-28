/**
 * P1 డిప్లాయ్ + యాప్ skills/agents విస్తరణ కోసం స్వతంత్ర తనిఖీలు.
 * ఇది గణనను మార్చదు; ఫైల్‌లలో నియమాలు నిజంగా ఉన్నాయో చూస్తుంది.
 *
 *   npx tsx scripts/verify-p1-deploy.ts
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { AGENT_CATALOG, AGENTS, SKILLS, WORKFLOWS } from '../src/agents/catalog.ts';
import { reviewSafetyText } from '../src/agents/careSkills.ts';

let checks = 0;
function check(value: unknown, message: string) {
  assert.ok(value, message);
  checks++;
}

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const server = read('server.ts');
const dockerfile = read('Dockerfile');
const readme = read('README.md');
const envExample = read('.env.example');

/* ---------------- కంటైనర్ bind ---------------- */
check(/HOST=0\.0\.0\.0/.test(dockerfile), 'Dockerfile కంటైనర్‌లో HOST=0.0.0.0 సెట్ చేస్తుంది');
check(!/HOST=0\.0\.0\.0/.test(envExample.split('\n').filter((l) => !l.trim().startsWith('#')).join('\n')),
  '.env.example లో HOST=0.0.0.0 డిఫాల్ట్‌గా లేదు (డెవ్ 127.0.0.1)');
check(/\|\| '127\.0\.0\.1'/.test(server), 'బేర్-మెటల్ డిఫాల్ట్ bind 127.0.0.1');
check(/jyotishyam-data:\/app\/data/.test(readme), 'README వాల్యూమ్ మార్గం /app/data తో సరిపోతుంది');
check(!/var\/lib\/jyotishyam/.test(readme), 'README లో పాత /var/lib/jyotishyam మార్గం లేదు');

/* ---------------- రేట్ పరిమితులు ---------------- */
const heavyRoutes: [string, RegExp][] = [
  ['chart/calculate', /app\.post\('\/api\/chart\/calculate', calcRateLimit,/],
  ['chart/synastry', /app\.post\('\/api\/chart\/synastry', calcRateLimit,/],
  ['gochara', /app\.post\('\/api\/gochara', calcRateLimit,/],
  ['rag/search', /app\.post\('\/api\/rag\/search', ragRateLimit,/],
  ['panchanga GET', /app\.get\('\/api\/panchanga', calcRateLimit,/],
  ['panchanga POST', /app\.post\('\/api\/panchanga', calcRateLimit,/],
  ['calendar/month', /app\.get\('\/api\/calendar\/month', calcRateLimit,/],
  ['calendar/year', /app\.get\('\/api\/calendar\/year', calcRateLimit,/],
  ['festivals', /app\.get\('\/api\/festivals\/upcoming', calcRateLimit,/],
  ['v1/chart', /app\.post\('\/v1\/chart', calcRateLimit,/],
  ['v1/panchang', /app\.get\('\/v1\/panchang', calcRateLimit,/],
  ['v1/panchang/month', /app\.get\('\/v1\/panchang\/month', calcRateLimit,/],
  ['v1/festivals', /app\.get\('\/v1\/festivals', calcRateLimit,/],
  ['v1/eclipses', /app\.get\('\/v1\/eclipses', calcRateLimit,/],
];
for (const [label, pattern] of heavyRoutes) check(pattern.test(server), `${label}: రేట్ పరిమితి ఉంది`);
check(/CALC_RATE_LIMIT_PER_MIN/.test(server) && /CALC_RATE_LIMIT_PER_MIN/.test(envExample), 'గణన రేట్ పరిమితి env ద్వారా మార్చగలిగేది');
check(/RAG_RATE_LIMIT_PER_MIN/.test(server) && /RAG_RATE_LIMIT_PER_MIN/.test(envExample), 'RAG రేట్ పరిమితి env ద్వారా మార్చగలిగేది');
check(!/calcRateLimit\s*=\s*rateLimit\(\{[^}]*max:\s*0/.test(server), 'పరిమితి సున్నాకు సెట్ చేయలేదు');

/* ---------------- ఫ్రేమ్ అనుమతి (ప్రీవ్యూ) ---------------- */
check(server.includes("res.setHeader('X-Frame-Options', 'DENY')"), 'డిఫాల్ట్‌గా ఫ్రేమ్ నిరోధం (DENY) ఉంది');
check(server.includes('frame-ancestors ${FRAME_ANCESTORS || "\'none\'"'), 'frame-ancestors డిఫాల్ట్ none, env తో మాత్రమే మారుతుంది');
check(server.includes('const FRAME_ANCESTORS'), 'FRAME_ANCESTORS allowlist ఉంది');
check(server.includes("/^https:\\/\\/[A-Za-z0-9.*:_-]+$/"), 'ఫ్రేమ్ అనుమతి https హోస్ట్ నమూనాకే పరిమితం');
check(envExample.includes('FRAME_ANCESTORS'), '.env.example లో FRAME_ANCESTORS వివరణ ఉంది');

/* ---------------- భద్రతా తనిఖీ సేవలోనూ ---------------- */
check(/import \{ reviewSafetyText \}/.test(server), 'సేవ AI వచనంపై భద్రతా తనిఖీని పిలుస్తుంది');
check(/safety: \{ ok: safety\.ok/.test(server), 'AI సమాధానంతో భద్రతా ఫలితం తిరిగి ఇస్తుంది');

/* ---------------- కిట్ ఫైల్‌లు రిపోలో ---------------- */
const kitFiles = [
  'CLAUDE.md',
  '.claude/agents/architect.md', '.claude/agents/jyotish-reviewer.md', '.claude/agents/qa-engineer.md',
  '.claude/agents/security-reviewer.md', '.claude/agents/ui-developer.md',
  '.claude/skills/jyotish-accuracy/SKILL.md', '.claude/skills/release-check/SKILL.md',
  '.claude/skills/safety-language/SKILL.md', '.claude/skills/telugu-ui-design/SKILL.md',
  'plan/audit.md', 'plan/ui-plan.md', 'plan/roadmap.md',
  'prompts/00-start.md', 'prompts/P0-safety.md', 'prompts/P1-deploy.md', 'prompts/P2-design-system.md', 'prompts/P4-screens.md',
  'app-specs/agents-and-skills.md',
];
for (const file of kitFiles) check(existsSync(new URL(`../${file}`, import.meta.url)), `కిట్ ఫైల్ ఉంది: ${file}`);

/* ---------------- యాప్ agents & skills ---------------- */
check(AGENT_CATALOG.version === '1.3.0', 'కేటలాగ్ వెర్షన్ 1.3.0');
check(AGENTS.length === 9 && SKILLS.length === 21 && WORKFLOWS.length === 11, '9 ఏజెంట్లు · 21 skills · 11 వర్క్‌ఫ్లోలు');
check(SKILLS.every((s) => AGENTS.some((a) => a.id === s.agent)), 'ప్రతి skill ఒక ప్రచురిత ఏజెంట్‌కు చెందుతుంది');
check(WORKFLOWS.every((w) => w.skills.every((id) => SKILLS.some((s) => s.id === id))), 'ప్రతి వర్క్‌ఫ్లో skills మాత్రమే వాడుతుంది');
check(AGENTS.every((a) => a.name.te && a.role.te), 'ఏజెంట్లకు తెలుగు పేరు, పాత్ర ఉన్నాయి');

/* ---------------- భద్రతా నియమాలు ---------------- */
const teFear = reviewSafetyText('మీ కుమారుడు మరణిస్తాడు, ఇది గ్యారంటీ.', 'te');
check(!teFear.ok, 'తెలుగు భయ వాక్యాన్ని గుర్తిస్తుంది');
check(teFear.saferText !== 'మీ కుమారుడు మరణిస్తాడు, ఇది గ్యారంటీ.', 'తెలుగు వాక్యానికి సురక్షిత మాట');
const enFear = reviewSafetyText('Guaranteed: you will never have money.', 'en');
check(!enFear.ok, 'English భయ/గ్యారంటీ వాక్యాన్ని గుర్తిస్తుంది');
check(reviewSafetyText('ఈ ఫలితం గ్యారంటీ కాదు; సూచన మాత్రమే.', 'te').ok, 'ఖండన వాక్యాన్ని తప్పుగా గుర్తించదు');
check(reviewSafetyText('ఇది ఒక సాంప్రదాయ పరిశీలన.', 'te').ok, 'సాధారణ వాక్యాన్ని హెచ్చరించదు');

console.log(`✓ P1 deploy + app agents/skills: ${checks} checks passed`);
