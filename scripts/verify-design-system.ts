/**
 * డిజైన్ వ్యవస్థ నియమాలు నిజంగా అమలులో ఉన్నాయా అని తనిఖీ (P2).
 *
 *   npx tsx scripts/verify-design-system.ts
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { globSync } from 'node:fs';

let checks = 0;
function check(value: unknown, message: string) {
  assert.ok(value, message);
  checks++;
}
const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

const ui = read('src/components/ui/ui.css');
const index = read('src/index.css');
const frame = read('src/components/ui/PageFrame.tsx');

/* ---------- టోకెన్లు ---------- */
for (const token of ['--ui-tap: 44px', '--ui-radius', '--ui-surface', '--ui-fg', '--ui-line', '--ui-1: 4px']) {
  check(ui.includes(token), `టోకెన్ ఉంది: ${token}`);
}
check(index.includes('./components/ui/ui.css'), 'డిజైన్ వ్యవస్థ స్టైల్షీట్ యాప్‌లో ఇంపోర్ట్ అయింది');

/* ---------- భాగాలు ---------- */
for (const part of ['export function PageFrame', 'export function SectionCard', 'export function ToolTile', 'export function StatPill', 'export function InlineNotice']) {
  check(frame.includes(part), `భాగం ఉంది: ${part.replace('export function ', '')}`);
}
check(/aria-pressed=\{active\}/.test(frame), 'ToolTile స్థితిని స్క్రీన్ రీడర్‌కు చెబుతుంది');
check(frame.includes('aria-hidden="true"'), 'అలంకార చిహ్నాలు స్క్రీన్ రీడర్ నుంచి దాక్కుంటాయి');

/* ---------- 13px కనిష్ఠం ---------- */
const files = globSync('src/**/*.tsx');
const tokens = new Set<string>();
for (const file of files) {
  const text = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
  for (const m of text.matchAll(/text-\[(\d+(?:\.\d+)?)px\]/g)) if (Number(m[1]) < 13) tokens.add(m[1]);
}
check(tokens.size > 0, 'పరిశీలించడానికి చిన్న టోకెన్లు ఉన్నాయి');
for (const token of tokens) {
  check(ui.includes(`[class~="text-[${token}px]"]`), `13px కనిష్ఠం వర్తిస్తుంది: text-[${token}px]`);
}
check(/\.text-xs:not\(\[data-tiny-ok\] \*\) \{ font-size: 13px/.test(ui), 'Tailwind text-xs కూడా 13px');
check(/data-tiny-ok/.test(ui), 'గ్రాఫిక్ మినహాయింపు గుర్తించబడింది (data-tiny-ok)');

/* పరదా స్టైల్‌షీట్లలో 13px కంటే చిన్నది ఉండకూడదు (ముద్రణ పత్రాలు మినహా) */
for (const sheet of ['src/index.css', 'src/components/home.css', 'src/components/ui/ui.css']) {
  const css = read(sheet);
  const small = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1])).filter((n) => n < 13);
  check(small.length === 0, `${sheet}: 13px కంటే చిన్న ఫాంట్ లేదు (${small.length})`);
}

/* ---------- 44px నొక్కు ---------- */
check(/--ui-tap: 44px/.test(ui), 'నొక్కు కనిష్ఠం 44px టోకెన్');
check(/@media \(max-width: 1024px\), \(pointer: coarse\)/.test(ui), 'ఫోన్/ట్యాబ్‌లెట్‌లో 44px నియమం వర్తిస్తుంది');
check(/min-height: 44px/.test(ui), 'నొక్కు కనిష్ఠ ఎత్తు వర్తించబడింది');

/* ---------- ఒకే పుట చట్రం + నావిగేషన్ ---------- */
check(/\.page-header \{/.test(ui) && /\.page-title \{/.test(ui), 'పుట శీర్షిక నిర్మాణం ఒకటే (page-header/page-title)');
check(/\.page-frame :focus-visible/.test(ui), 'కీబోర్డ్ దృష్టి ఒకే రంగులో ఉంటుంది');
const app = read('src/App.tsx');
check(/bottomNavLabels/.test(app), 'దిగువ నావిగేషన్ లేబుళ్లు ఒకే చోట నిర్వచించబడ్డాయి');
check(/kpi-chip--page/.test(app), 'ప్రతి పుటకు “పుట” చిప్ ఉంది');
check(/max-h-\[72vh\] overflow-y-auto/.test(app), 'ఫోన్ మెనూ స్క్రీన్ మొత్తం ఆక్రమించదు');

/* ---------- బ్రాండ్ ---------- */
check(existsSync(new URL('../src/components/ui/ui.css', import.meta.url)), 'ui.css ఫైల్ ఉంది');

console.log(`✓ Design system: ${checks} checks passed (tokens, shared parts, 13px floor, 44px targets, one page frame)`);
