/**
 * ప్రొడక్షన్ స్మోక్ గేట్ (Production smoke gate)
 *
 * `vite build` చేసిన `dist/` ను నిజంగా production మోడ్‌లో సర్వ్ చేసి, లాంచ్‌కు
 * ముందు తప్పక ఉండాల్సినవి తనిఖీ చేస్తుంది:
 *   1. `/` తెరుచుకుంటుంది (SPA షెల్, తెలుగు శీర్షిక)
 *   2. హ్యాష్ చేసిన JS/CSS → `immutable` కాష్; `index.html` → తక్షణ రీవాలిడేట్
 *   3. టెక్స్ట్ రెస్పాన్సులు gzip/brotli తో కుదించబడతాయి (3G భారతంలో వేగం)
 *   4. తెలియని పేజీ రూట్ → SPA షెల్ (404 కాదు), తెలియని `/api/*` → JSON 404
 *   5. భద్రతా హెడర్లు (CSP, nosniff, HSTS) ప్రొడక్షన్‌లో సక్రియం
 *   6. `/health` 200 · ప్రాసెస్ క్రాష్ అవ్వదు
 */
import assert from 'node:assert/strict';
import type { ChildProcess } from 'node:child_process';
import { installCleanupHooks, killTree, spawnServer } from './lib/serverProcess';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import http from 'node:http';

const root = process.cwd();
const dist = path.join(root, 'dist');
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error('✗ dist/index.html లేదు — మొదట `npm run build` నడపండి.');
  process.exit(1);
}

let assertions = 0;
function check(value: unknown, message: string) {
  assert.ok(value, message);
  assertions++;
}

const port = 4200 + Math.floor(Math.random() * 500);
const env = {
  ...process.env,
  NODE_ENV: 'production',
  PORT: String(port),
  HOST: '127.0.0.1',
  GEMINI_API_KEY: '',
  JYOTHISHYA_DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'jyotishyam-prod-')),
  // ప్రివ్యూ హోస్ట్‌లాంటి ఫ్రేమ్ అనుమతి అవసరం లేదు — ప్రొడక్షన్ డిఫాల్ట్.
  FRAME_ANCESTORS: '',
};

installCleanupHooks();

const child: ChildProcess = spawnServer(process.execPath, ['server.ts'], {
  cwd: root,
  env,
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
child.stdout?.on('data', (d) => (serverLog += String(d)));
child.stderr?.on('data', (d) => (serverLog += String(d)));

const cleanup = () => {
  killTree(child, 'SIGTERM');
  // 1.5 సెకన్లలో ఆగకపోతే సమూహాన్ని బలవంతంగా ఆపు (మిగిలిన ప్రక్రియలు మెమరీ నింపకుండా)
  setTimeout(() => killTree(child, 'SIGKILL'), 1500).unref?.();
};
process.on('exit', cleanup);

async function waitForServer() {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`సర్వర్ ఆగిపోయింది:\n${serverLog}`);
    try {
      const res = await fetch(`http://127.0.0.1:${port}/health`);
      if (res.ok) return;
    } catch {
      /* ఇంకా లేవలేదు */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`సర్వర్ 60 సెకన్లలో లేవలేదు:\n${serverLog}`);
}

try {
  await waitForServer();
  const base = `http://127.0.0.1:${port}`;
  const gz = { 'Accept-Encoding': 'gzip, br' };

  // 1) హోమ్ పేజీ
  const home = await fetch(`${base}/`, { headers: gz });
  const homeHtml = await home.text();
  check(home.status === 200, '/ → 200');
  check(homeHtml.includes('Jyotishyam'), '/ లో శీర్షిక ఉంది');
  check(homeHtml.includes('/assets/'), '/ లో హ్యాష్ చేసిన అసెట్‌లు ఉన్నాయి');
  check(/must-revalidate/.test(home.headers.get('cache-control') ?? ''), 'index.html → must-revalidate కాష్');

  // 2) ప్రొడక్షన్ భద్రతా హెడర్లు
  check(home.headers.get('x-content-type-options') === 'nosniff', 'nosniff');
  check(/default-src 'self'/.test(home.headers.get('content-security-policy') ?? ''), 'CSP ప్రొడక్షన్‌లో సక్రియం');
  check(/max-age=31536000/.test(home.headers.get('strict-transport-security') ?? ''), 'HSTS');

  // 3) హ్యాష్ చేసిన JS — immutable కాష్ + నిజంగా కుదించబడిన బైట్‌లు
  //    (fetch స్వయంగా డీకంప్రెస్ చేస్తుంది కాబట్టి, వైర్ పరిమాణం కోసం http.request)
  const jsMatch = homeHtml.match(/\/assets\/index-[^"']+\.js/);
  check(Boolean(jsMatch), 'ముఖ్య JS బండిల్ కనిపించింది');

  const wire = (assetPath: string) =>
    new Promise<{ status: number; headers: http.IncomingHttpHeaders; bytes: number }>((resolve, reject) => {
      const req = http.get(
        { host: '127.0.0.1', port, path: assetPath, headers: { 'Accept-Encoding': 'gzip, br' } },
        (res) => {
          let bytes = 0;
          res.on('data', (chunk: Buffer) => (bytes += chunk.length));
          res.on('end', () => resolve({ status: res.statusCode ?? 0, headers: res.headers, bytes }));
        },
      );
      req.on('error', reject);
    });

  const js = await wire(jsMatch![0]);
  check(js.status === 200, 'JS బండిల్ → 200');
  check(/immutable/.test(String(js.headers['cache-control'] ?? '')), 'JS బండిల్ → immutable కాష్');
  const encoding = String(js.headers['content-encoding'] ?? '');
  check(encoding === 'gzip' || encoding === 'br' || encoding === 'deflate', `JS బండిల్ కుదించబడింది (${encoding || 'లేదు'})`);
  check(js.bytes > 0 && js.bytes < 900_000, `JS వైర్ పరిమాణం < 900 kB (${Math.round(js.bytes / 1024)} kB)`);
  const jsSize = js.bytes;

  // 4) CSS గైడ్
  const cssMatch = homeHtml.match(/\/assets\/index-[^"']+\.css/);
  check(Boolean(cssMatch), 'CSS బండిల్ కనిపించింది');
  const css = await wire(cssMatch![0]);
  check(css.status === 200, 'CSS బండిల్ → 200');
  check(/immutable/.test(String(css.headers['cache-control'] ?? '')), 'CSS → immutable కాష్');
  check(css.bytes < 200_000, `CSS వైర్ పరిమాణం < 200 kB (${Math.round(css.bytes / 1024)} kB)`);

  // 5) SPA ఫాల్‌బ్యాక్ vs API 404
  const spa = await fetch(`${base}/some/deep/route`);
  check(spa.status === 200, 'తెలియని పేజీ రూట్ → SPA షెల్ (200)');
  check((await spa.text()).includes('<div id="root">'), 'SPA షెల్ ఖాళీ కాదు');
  const api404 = await fetch(`${base}/api/definitely-not-a-route`);
  check(api404.status === 404, 'తెలియని /api రూట్ → 404');
  check((api404.headers.get('content-type') ?? '').includes('application/json'), '/api 404 → JSON');

  // 6) హెల్త్
  const health = await fetch(`${base}/health`);
  check(health.status === 200, '/health → 200');
  check((await health.json()).status === 'ok', '/health ok');

  // 7) ప్రాసెస్ ఇంకా బ్రతికే ఉందా (క్రాష్ లేదు)
  check(child.exitCode === null, 'సర్వర్ ప్రాసెస్ స్థిరంగా నడుస్తోంది');

  console.log(`✓ ప్రొడక్షన్ స్మోక్: ${assertions} తనిఖీలు పాస్ · gzip=${encoding || 'n/a'} · JS ${Math.round(jsSize / 1024)} kB`);
} catch (err) {
  console.error('✗ ప్రొడక్షన్ స్మోక్ విఫలం:', err instanceof Error ? err.message : err);
  if (serverLog) console.error(serverLog.slice(-2000));
  cleanup();
  process.exitCode = 1;
} finally {
  const exited = once(child, 'exit').catch(() => undefined);
  cleanup();
  await Promise.race([exited, new Promise((r) => setTimeout(r, 3000))]);
}
