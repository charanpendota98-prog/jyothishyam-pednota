/**
 * verify-at-rest-server.ts — **నిజంగా నడుస్తున్న సర్వర్** డేటాను ఎన్‌క్రిప్ట్ చేస్తోందా?
 *
 *   npx tsx scripts/verify-at-rest-server.ts
 *
 * ఇంజిన్ తనిఖీ (`verify:at-rest`) వేరు; ఇది మొత్తం మార్గం:
 *   POST /api/profiles → డిస్క్ → ఫైల్ తెరిచి చూడడం → GET /api/profiles (తిరిగి చదవడం)
 *
 * నియమాలు:
 *   1. డిస్క్‌లో పేరు/ఫోన్ **సాదాగా కనిపించకూడదు**
 *   2. ఫైల్ AES-256-GCM లిఫాఫెనే అయి ఉండాలి
 *   3. store.key ఉండాలి, అనుమతులు 0600
 *   4. API నుంచి తిరిగి చదివినప్పుడు వివరాలు అలాగే ఉండాలి (తెలుగు పేరుతో సహా)
 *   5. సర్వర్ ఆగిన తర్వాత మిగిలిన ప్రక్రియ ఉండకూడదు
 */
import type { ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { installCleanupHooks, killTree, spawnServer } from './lib/serverProcess';

const ROOT = path.resolve(import.meta.dirname, '..');
const TSX = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const SERVER = path.join(ROOT, 'server.ts');

let pass = 0;
const fails: string[] = [];
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const freePort = (): Promise<number> =>
  new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address() as net.AddressInfo;
      probe.close(() => resolve(port));
    });
  });

async function main() {
  installCleanupHooks();
  const port = await freePort();
  const dataDir = mkdtempSync(path.join(os.tmpdir(), 'jy-atrest-srv-'));
  let child: ChildProcess | null = null;
  try {
    child = spawnServer(TSX, [SERVER], {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: 'production', PORT: String(port), HOST: '127.0.0.1', JYOTHISHYA_AUTH: '', JYOTHISHYA_DATA_DIR: dataDir, GEMINI_API_KEY: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let log = '';
    child.stdout?.on('data', (d) => (log += String(d)));
    child.stderr?.on('data', (d) => (log += String(d)));

    const deadline = Date.now() + 60_000;
    let up = false;
    while (Date.now() < deadline) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/health`);
        if (res.ok) {
          up = true;
          break;
        }
      } catch {
        /* ఇంకా లేవలేదు */
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    check('సర్వర్ లేచింది', up, log.split('\n').slice(-3).join(' '));
    if (!up) return;

    const session = 'atest-session-1234';
    const profile = {
      name: 'పరీక్షా యజమాని',
      date: '1998-08-06',
      time: '09:10',
      lat: 17.385, lng: 78.4867, tzOffsetHours: 5.5,
      city: 'సిద్దిపేట', country: 'తెలంగాణ',
      notes: 'ఎన్‌క్రిప్షన్ పరీక్ష',
    };
    const post = await fetch(`http://127.0.0.1:${port}/api/profiles`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Profile-Session': session },
      body: JSON.stringify(profile),
    });
    check('POST /api/profiles విజయవంతం', post.ok, `status ${post.status}`);

    const storeFile = path.join(dataDir, 'profiles.json');
    const keyFile = path.join(dataDir, 'store.key');
    check('నిల్వ ఫైల్ తయారైంది', existsSync(storeFile));
    check('కీ ఫైల్ తయారైంది', existsSync(keyFile));

    if (existsSync(storeFile)) {
      const raw = readFileSync(storeFile, 'utf8');
      check('డిస్క్‌లో పేరు సాదాగా లేదు', !raw.includes('పరీక్షా'));
      check('డిస్క్‌లో తేదీ సాదాగా లేదు', !raw.includes('1998-08-06'));
      check('డిస్క్‌లో గ్రామం సాదాగా లేదు', !raw.includes('సిద్దిపేట'));
      const parsed = JSON.parse(raw) as { alg?: string; v?: number; data?: string };
      check('ఫైల్ AES-256-GCM లిఫాఫెన', parsed.alg === 'aes-256-gcm' && parsed.v === 1 && typeof parsed.data === 'string');
      check('సైఫర్ ఖాళీ కాదు', (parsed.data ?? '').length > 40);
    }

    if (existsSync(keyFile)) {
      const mode = statSync(keyFile).mode & 0o777;
      check('కీ అనుమతులు 0600', mode === 0o600, mode.toString(8));
      check('కీ పొడవు 32 బైట్లు', readFileSync(keyFile).length === 32);
    }

    /* ── API ద్వారా తిరిగి చదవడం (round-trip) ─────────────────── */
    const get = await fetch(`http://127.0.0.1:${port}/api/profiles`, { headers: { 'X-Profile-Session': session } });
    const body = (await get.json()) as { profiles?: Array<{ name?: string; city?: string }> };
    const mine = (body.profiles ?? []).find((p) => p.name === profile.name);
    check('GET: నా ప్రొఫైల్ కనిపించింది', !!mine, JSON.stringify(body).slice(0, 120));
    check('GET: గ్రామం చెక్కుచెదరలేదు', mine?.city === profile.city);

    /* ── వేరే సెషన్ చూడలేకపోవడం ─────────────────────────────── */
    const other = await fetch(`http://127.0.0.1:${port}/api/profiles`, { headers: { 'X-Profile-Session': 'other-session-9999' } });
    const otherBody = (await other.json()) as { profiles?: Array<{ name?: string }> };
    check('వేరే సెషన్‌కు నా ప్రొఫైల్ కనిపించదు', !(otherBody.profiles ?? []).some((p) => p.name === profile.name));

    /* ── సర్వర్ మళ్లీ లేచినా డేటా తెరవగలగడం ─────────────────── */
    killTree(child);
    await new Promise((r) => setTimeout(r, 800));
    child = spawnServer(TSX, [SERVER], {
      cwd: ROOT,
      env: { ...process.env, NODE_ENV: 'production', PORT: String(port), HOST: '127.0.0.1', JYOTHISHYA_AUTH: '', JYOTHISHYA_DATA_DIR: dataDir, GEMINI_API_KEY: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let up2 = false;
    const deadline2 = Date.now() + 60_000;
    while (Date.now() < deadline2) {
      try {
        const res = await fetch(`http://127.0.0.1:${port}/health`);
        if (res.ok) {
          up2 = true;
          break;
        }
      } catch {
        /* ఇంకా */
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    check('పునఃప్రారంభం: సర్వర్ లేచింది', up2);
    if (up2) {
      const again = await fetch(`http://127.0.0.1:${port}/api/profiles`, { headers: { 'X-Profile-Session': session } });
      const againBody = (await again.json()) as { profiles?: Array<{ name?: string }> };
      check('పునఃప్రారంభం తర్వాత డేటా తిరిగి దొరికింది', (againBody.profiles ?? []).some((p) => p.name === profile.name));
    }
  } finally {
    killTree(child);
    await new Promise((r) => setTimeout(r, 400));
    rmSync(dataDir, { recursive: true, force: true });
  }
}

await main();
console.log(`\n${fails.length === 0 ? '✓' : '✗'} సర్వర్ ఎన్‌క్రిప్షన్ (end-to-end): ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
