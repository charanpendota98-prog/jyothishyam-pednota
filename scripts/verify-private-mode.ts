/**
 * ప్రైవేట్-మోడ్ కాంట్రాక్ట్ గేట్
 * ---------------------------------------------------------------------------
 *  1. ప్రొడక్షన్ మోడ్‌లో సర్వర్ 127.0.0.1 పైనే తెరుచుకోవాలి (నెట్‌వర్క్‌లో కనిపించకూడదు).
 *  2. JYOTHISHYA_AUTH ఇచ్చినప్పుడు పేజీలు + API మొత్తం 401 ఇవ్వాలి; సరైన
 *     యూజర్/పాస్‌తో 200.
 *  3. JYOTHISHYA_AUTH లేకపోతే గేట్ ఉండకూడదు (లోకల్ వాడకం ఇబ్బంది పడకూడదు).
 *  4. JYOTHISHYA_AUTH తప్పు రూపంలో ఉంటే సర్వర్ మొదలవకూడదు (fail-fast).
 */
import assert from 'node:assert/strict';
import type { ChildProcess } from 'node:child_process';
import { installCleanupHooks, killTree, spawnServer } from './lib/serverProcess';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const SERVER = path.join(ROOT, 'server.ts');

let checks = 0;
const check = (condition: boolean, label: string) => {
  checks += 1;
  assert.ok(condition, label);
  console.log(`  ✓ ${label}`);
};

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as net.AddressInfo;
      probe.close(() => resolve(port));
    });
  });
}

type Launch = { child: ChildProcess; url: string; boundHost: string; stop: () => void };

installCleanupHooks();

async function launch(env: Record<string, string>): Promise<Launch> {
  const port = await freePort();
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotishyam-private-'));
  const child = spawnServer(TSX, [SERVER], {
    cwd: ROOT,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      HOST: '',
      JYOTHISHYA_AUTH: '',
      JYOTHISHYA_DATA_DIR: dataDir,
      GEMINI_API_KEY: '',
      ...env,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';
  child.stdout?.on('data', (chunk) => {
    output += String(chunk);
  });
  child.stderr?.on('data', (chunk) => {
    output += String(chunk);
  });

  const stop = () => {
    killTree(child);
    child.stdout?.destroy();
    child.stderr?.destroy();
    child.unref();
    fs.rmSync(dataDir, { recursive: true, force: true });
  };

  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    const match = output.match(/running on http:\/\/([^:]+):(\d+)/);
    if (match) return { child, url: `http://127.0.0.1:${port}/`, boundHost: match[1], stop };
    if (child.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  stop();
  throw new Error(`server did not start in time. output:\n${output}`);
}

const basic = (user: string, pass: string) =>
  'Basic ' + Buffer.from(`${user}:${pass}`, 'utf8').toString('base64');

// CI లో ఈ పరీక్ష build కంటే ముందే నడుస్తుంది — అప్పుడు dist/ ఉండదు. ప్రొడక్షన్
// సర్వర్ static ఫైల్ కోసం ఆగకుండా ఒక తాత్కాలిక స్టబ్ సృష్టించి, చివర్లో తొలగిస్తాము.
const distDir = path.join(ROOT, 'dist');
const distIndex = path.join(distDir, 'index.html');
let createdDistStub = false;
if (!fs.existsSync(distIndex)) {
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(
    distIndex,
    '<!doctype html><meta charset="utf-8"><title>Jyotishyam private-mode probe</title>'
  );
  createdDistStub = true;
}

console.log('\nప్రైవేట్ మోడ్ (loopback + optional password gate)');

// ── 1. పాస్‌వర్డ్ లేకుండా: 127.0.0.1 పైనే, గేట్ ఉండకూడదు ──────────────────────
{
  const run = await launch({});
  try {
    check(run.boundHost === '127.0.0.1', 'production binds to loopback only (127.0.0.1), not 0.0.0.0');
    const page = await fetch(run.url);
    check(page.status === 200, 'page opens without credentials when no password is set');
    const api = await fetch(`${run.url}api/profiles`);
    check(api.status === 200, 'API opens without credentials when no password is set');
  } finally {
    run.stop();
  }
}

// ── 2. పాస్‌వర్డ్‌తో: అంతా 401, సరైన క్రెడెన్షియల్స్‌తో 200 ─────────────────────
{
  const run = await launch({ JYOTHISHYA_AUTH: 'charan:MySecret123' });
  try {
    check(run.boundHost === '127.0.0.1', 'password-protected production stays on loopback');
    const anonPage = await fetch(run.url);
    check(anonPage.status === 401, 'page requires credentials (401) when JYOTHISHYA_AUTH is set');
    check(
      (anonPage.headers.get('www-authenticate') ?? '').includes('Basic'),
      'sends a WWW-Authenticate: Basic challenge so the browser prompts'
    );
    const anonApi = await fetch(`${run.url}api/profiles`);
    check(anonApi.status === 401, 'API is protected too (401 without credentials)');

    const wrongPass = await fetch(run.url, { headers: { authorization: basic('charan', 'wrong') } });
    check(wrongPass.status === 401, 'wrong password is rejected');

    const wrongUser = await fetch(run.url, { headers: { authorization: basic('someone', 'MySecret123') } });
    check(wrongUser.status === 401, 'wrong username is rejected');

    const ok = await fetch(run.url, { headers: { authorization: basic('charan', 'MySecret123') } });
    check(ok.status === 200, 'correct credentials open the app');

    const okApi = await fetch(`${run.url}api/profiles`, {
      headers: { authorization: basic('charan', 'MySecret123') },
    });
    check(okApi.status === 200, 'correct credentials open the API');
  } finally {
    run.stop();
  }
}

// ── 3. తప్పు రూపం → సర్వర్ మొదలవకూడదు ────────────────────────────────────────
{
  const port = await freePort();
  const child = spawnServer(TSX, [SERVER], {
    cwd: ROOT,
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: String(port),
      HOST: '',
      JYOTHISHYA_AUTH: 'no-colon-here',
      GEMINI_API_KEY: '',
      JYOTHISHYA_DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'jyotishyam-private-')),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const code: number | null = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(-1), 30_000);
    child.on('exit', (exitCode) => {
      clearTimeout(timer);
      resolve(exitCode);
    });
  });
  child.stdout?.destroy();
  child.stderr?.destroy();
  child.unref();
  check(code === 1, 'malformed JYOTHISHYA_AUTH aborts startup with exit code 1 (fail-fast)');
}

if (createdDistStub) fs.rmSync(distDir, { recursive: true, force: true });

console.log(`\n✓ Private-mode contract: ${checks} checks passed\n`);
// పిల్ల ప్రాసెస్‌ల పైపులు ఈవెంట్ లూప్‌ను పట్టి ఉంచకుండా నిర్దిష్టంగా ముగించు.
process.exit(0);
