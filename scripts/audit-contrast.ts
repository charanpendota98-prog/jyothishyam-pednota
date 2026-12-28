/**
 * audit-contrast.ts — రంగుల కాంట్రాస్ట్ నిజంగా కొలిచే ఆడిట్ (WCAG 2.1).
 *
 *   npx tsx scripts/audit-contrast.ts            # నివేదిక (exit 0)
 *   npx tsx scripts/audit-contrast.ts --fail-under=3   # 3:1 కంటే తక్కువ ఉంటే విఫలం
 *
 * ఏమి చేస్తుంది:
 *   1. `src/index.css` లోని రంగు టోకెన్లను చదువుతుంది
 *   2. `src/**` లో వాడిన `text-[#RRGGBB]/NN`, `text-white/NN`, `text-black/NN` వంటి
 *      పారదర్శక పాఠ్య రంగులను లెక్కిస్తుంది
 *   3. డార్క్ ఉపరితలాలపై (canvas / surface / elevated) ఆ రంగును కలిపి (alpha composite)
 *      నిజమైన కాంట్రాస్ట్ నిష్పత్తిని లెక్కిస్తుంది — 4.5 (AA సాధారణ పాఠ్యం),
 *      3.0 (పెద్ద పాఠ్యం/గ్రాఫిక్స్) సరిహద్దులతో
 *
 * ఇది నివేదిక మాత్రమే — యాప్‌ను మార్చదు. ఏ లైన్ ఎక్కడ మార్చాలో స్పష్టంగా చూపిస్తుంది.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const failUnderArg = args.find((a) => a.startsWith('--fail-under='));
const failUnder = failUnderArg ? Number(failUnderArg.split('=')[1]) : null;

/* ── రంగు గణితం ───────────────────────────────────────────────────── */
type RGB = [number, number, number];

const hexToRgb = (hex: string): RGB => {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
};

const composite = (fg: RGB, alpha: number, bg: RGB): RGB =>
  [0, 1, 2].map((i) => Math.round(fg[i] * alpha + bg[i] * (1 - alpha))) as RGB;

const luminance = (rgb: RGB): number => {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: RGB, b: RGB): number => {
  const l1 = luminance(a);
  const l2 = luminance(b);
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1];
  return (hi + 0.05) / (lo + 0.05);
};

/* ── ఉపరితలాలు (index.css నుంచి) ──────────────────────────────────── */
const css = readFileSync('src/index.css', 'utf8');
const token = (name: string, fallback: string): string => {
  const m = new RegExp(`${name}\\s*:\\s*([^;]+);`).exec(css);
  return m ? m[1].trim() : fallback;
};
const surfaces: Array<[string, RGB]> = [
  ['canvas', hexToRgb(token('--bg-canvas', '#05060E'))],
  ['surface', hexToRgb(token('--bg-surface', '#0A0D1A'))],
  ['elevated', hexToRgb(token('--bg-elevated', '#101524'))],
];

/* ── సోర్స్ స్కాన్ ─────────────────────────────────────────────────── */
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(tsx|ts)$/.test(name) ? [full] : [];
  });

interface Hit {
  color: string; // #RRGGBB
  alpha: number;
  uses: number;
  files: Set<string>;
  examples: string[];
}

const hits = new Map<string, Hit>();
const patterns: Array<{ re: RegExp; color: (m: RegExpExecArray) => string }> = [
  { re: /text-\[(#[0-9A-Fa-f]{3,6})\]\/(\d{1,3})/g, color: (m) => m[1] },
  { re: /text-white\/(\d{1,3})/g, color: () => '#FFFFFF' },
  { re: /text-black\/(\d{1,3})/g, color: () => '#000000' },
];

for (const file of walk('src')) {
  if (file.includes('/components/ClassicalJathakaPdfDocument')) continue; // ముద్రణ (తెల్ల కాగితం)
  const lines = readFileSync(file, 'utf8').split('\n');
  for (const [i, line] of lines.entries()) {
    for (const { re, color } of patterns) {
      re.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(line))) {
        const hex = color(m).toUpperCase();
        const alpha = m[re.source.includes('white') || re.source.includes('black') ? 1 : 2];
        const key = `${hex}|${alpha}`;
        const entry = hits.get(key) ?? { color: hex, alpha: Number(alpha) / 100, uses: 0, files: new Set(), examples: [] };
        entry.uses += 1;
        entry.files.add(path.basename(file));
        if (entry.examples.length < 2) entry.examples.push(`${path.basename(file)}:${i + 1}`);
        hits.set(key, entry);
      }
    }
  }
}

/* ── నివేదిక ───────────────────────────────────────────────────────── */
const rows = [...hits.values()]
  .map((hit) => {
    const fg = hexToRgb(hit.color);
    // అత్యంత సాధారణ నేపథ్యం (canvas) పైనే అత్యంత కఠినమైన (తక్కువ) నిష్పత్తి వస్తుంది.
    const worst = surfaces
      .map(([name, bg]) => ({ name, ratio: contrast(composite(fg, hit.alpha, bg), bg) }))
      .sort((a, b) => a.ratio - b.ratio)[0];
    return {
      label: hit.color + (hit.alpha < 1 ? `/${Math.round(hit.alpha * 100)}` : ''),
      uses: hit.uses,
      files: hit.files.size,
      ratio: worst.ratio,
      bg: worst.name,
      examples: hit.examples,
    };
  })
  .sort((a, b) => a.ratio - b.ratio);

console.log('\nపాఠ్య రంగు            వాడకం  ఫైల్స్  కాంట్రాస్ట్  నేపథ్యం  స్థితి');
console.log('─'.repeat(78));
for (const row of rows) {
  const status = row.ratio >= 4.5 ? 'AA ✓' : row.ratio >= 3 ? 'AA-పెద్ద సరిహద్దు' : 'తక్కువ ✗';
  console.log(
    `${row.label.padEnd(20)} ${String(row.uses).padStart(5)}  ${String(row.files).padStart(5)}  ${row.ratio.toFixed(2).padStart(9)}  ${row.bg.padEnd(8)}  ${status}`
  );
}

const belowAA = rows.filter((r) => r.ratio < 4.5);
const below3 = rows.filter((r) => r.ratio < 3);
const usageBelow3 = below3.reduce((sum, r) => sum + r.uses, 0);
const usageBelowAA = belowAA.reduce((sum, r) => sum + r.uses, 0);

console.log(
  `\nమొత్తం ${rows.length} రంగు రకాలు · 4.5 కంటే తక్కువ: ${belowAA.length} (${usageBelowAA} వాడకాలు) · 3.0 కంటే తక్కువ: ${below3.length} (${usageBelow3} వాడకాలు)`
);
if (below3.length > 0) {
  console.log('\nఅత్యంత దృష్టి కావాల్సినవి (3:1 కంటే తక్కువ — గ్రాఫిక్స్‌కూ సరిపోదు):');
  for (const row of below3.slice(0, 8)) {
    console.log(`  • ${row.label} → ${row.ratio.toFixed(2)}:1 · ${row.uses} వాడకాలు · ${row.examples.join(', ')}`);
  }
}

if (failUnder !== null) {
  const failing = rows.filter((r) => r.ratio < failUnder).reduce((sum, r) => sum + r.uses, 0);
  console.log(`\n${failing === 0 ? '✓' : '✗'} ${failUnder}:1 సరిహద్దు — ${failing} వాడకాలు విఫలం`);
  if (failing > 0) process.exit(1);
}
