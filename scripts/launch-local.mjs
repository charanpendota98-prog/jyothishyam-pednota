#!/usr/bin/env node
/**
 * జ్యోతిష్యం — లోకల్ (డెస్క్‌టాప్) లాంచర్
 * ---------------------------------------------------------------------------
 * `npm run app` అనేది యాప్‌ను "సాఫ్ట్‌వేర్‌లా" నడిపిస్తుంది:
 *   1. dist/ బిల్డ్ లేకపోతే (లేదా పాతదైతే) ఒకసారి బిల్డ్ చేస్తుంది.
 *   2. ప్రొడక్షన్ సర్వర్‌ను (Express) బ్యాక్‌గ్రౌండ్‌లో మొదలుపెడుతుంది.
 *   3. సర్వర్ సిద్ధమైన తర్వాత బ్రౌజర్‌ను **యాప్-మోడ్**లో (ట్యాబ్/అడ్రస్ బార్ లేకుండా,
 *      ప్రత్యేక విండోలో) తెరుస్తుంది — ఇన్‌స్టాల్ చేసిన సాఫ్ట్‌వేర్‌లా అనిపిస్తుంది.
 *   4. విండో మూసినా / Ctrl+C నొక్కినా సర్వర్ శుభ్రంగా ఆగిపోతుంది.
 *
 * ఉపయోగించే విధానం:
 *   npm run app              — బిల్డ్ ఉంటే అదే వాడుతుంది, లేకపోతే బిల్డ్ చేస్తుంది
 *   npm run app -- --rebuild — బలవంతంగా మళ్ళీ బిల్డ్ చేసి తెరుస్తుంది
 *   npm run app -- --no-open — బ్రౌజర్ తెరవకుండా సర్వర్ మాత్రమే (పరీక్షల కోసం)
 *   PORT=8080 npm run app    — వేరే పోర్ట్‌లో నడపాలంటే
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const FORCE_BUILD = args.includes('--rebuild');
const NO_OPEN = args.includes('--no-open');
const WANTED_PORT = Number(process.env.PORT ?? 3000);

const log = (msg) => console.log(`\x1b[36m[jyotishyam]\x1b[0m ${msg}`);
const warn = (msg) => console.log(`\x1b[33m[jyotishyam]\x1b[0m ${msg}`);
const fail = (msg) => {
  console.error(`\x1b[31m[jyotishyam]\x1b[0m ${msg}`);
  process.exit(1);
};

if (Number.isNaN(WANTED_PORT) || WANTED_PORT <= 0 || WANTED_PORT > 65535) {
  fail(`PORT విలువ తప్పు: ${process.env.PORT}`);
}

// ── 1. బిల్డ్ తాజాదా? ────────────────────────────────────────────────────────
const distIndex = path.join(ROOT, 'dist', 'index.html');

function newestMtime(target, deadlineMs = Infinity) {
  let newest = 0;
  let entries;
  try {
    entries = fs.readdirSync(target, { withFileTypes: true });
  } catch {
    return newest;
  }
  for (const entry of entries) {
    const full = path.join(target, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.git') continue;
      newest = Math.max(newest, newestMtime(full, deadlineMs));
    } else if (entry.isFile()) {
      try {
        newest = Math.max(newest, fs.statSync(full).mtimeMs);
      } catch {
        /* ignore */
      }
    }
  }
  return newest;
}

function needsBuild() {
  if (FORCE_BUILD) return 'forced';
  if (!fs.existsSync(distIndex)) return 'missing';
  const builtAt = fs.statSync(distIndex).mtimeMs;
  const watched = [
    path.join(ROOT, 'src'),
    path.join(ROOT, 'public'),
    path.join(ROOT, 'index.html'),
    path.join(ROOT, 'vite.config.ts'),
  ];
  let newest = 0;
  for (const target of watched) {
    if (fs.statSync(target, { throwIfNoEntry: false })?.isDirectory()) {
      newest = Math.max(newest, newestMtime(target));
    } else {
      const stat = fs.statSync(target, { throwIfNoEntry: false });
      if (stat?.isFile()) newest = Math.max(newest, stat.mtimeMs);
    }
  }
  return newest > builtAt + 1000 ? 'stale' : '';
}

const buildReason = needsBuild();
if (buildReason) {
  const why = buildReason === 'forced' ? 'బలవంతంగా' : buildReason === 'missing' ? 'dist లేదు' : 'సోర్స్ మారింది';
  log(`బిల్డ్ చేస్తోంది (${why}) — ఒకసారి మాత్రమే, కొద్ది సెకన్లు...`);
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const build = spawnSync(npmCmd, ['run', 'build'], { cwd: ROOT, stdio: 'inherit' });
  if (build.status !== 0) fail('బిల్డ్ విఫలమైంది — పైన దోషాన్ని చూడండి.');
} else {
  log('బిల్డ్ తాజాగా ఉంది — మళ్ళీ బిల్డ్ చేయడం లేదు.');
}

// ── 2. స్వేచ్ఛా పోర్ట్ కనుక్కో ─────────────────────────────────────────────
function portIsFree(port) {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.once('error', () => resolve(false));
    probe.once('listening', () => probe.close(() => resolve(true)));
    probe.listen(port, '0.0.0.0');
  });
}

let PORT = WANTED_PORT;
for (let candidate = WANTED_PORT; candidate < WANTED_PORT + 12; candidate += 1) {
  if (await portIsFree(candidate)) {
    PORT = candidate;
    break;
  }
  if (candidate === WANTED_PORT + 11) {
    fail(`${WANTED_PORT}–${candidate} పోర్ట్‌లు అన్నీ బిజీగా ఉన్నాయి — PORT=8080 npm run app అని ప్రయత్నించండి.`);
  }
}
if (PORT !== WANTED_PORT) warn(`${WANTED_PORT} బిజీగా ఉంది — ${PORT} పోర్ట్‌లో నడుపుతున్నాను.`);

// ── 3. సర్వర్ మొదలుపెట్టు ────────────────────────────────────────────────────
const tsxBin = path.join(ROOT, 'node_modules', '.bin', process.platform === 'win32' ? 'tsx.cmd' : 'tsx');
const nodeBin = process.execPath;
let serverCmd;
let serverArgs;
let serverVia;
if (fs.existsSync(tsxBin)) {
  serverCmd = tsxBin;
  serverArgs = ['server.ts'];
  serverVia = 'tsx';
} else {
  serverCmd = nodeBin;
  serverArgs = ['--experimental-strip-types', 'server.ts'];
  serverVia = 'node --experimental-strip-types';
}

const HOST = process.env.HOST?.trim() || '127.0.0.1';
const AUTH_ON = Boolean(process.env.JYOTHISHYA_AUTH?.trim());
log(`సర్వర్ మొదలవుతోంది (${serverVia}) — http://localhost:${PORT}`);
if (HOST === '127.0.0.1' || HOST === 'localhost') {
  log('🔒 ప్రైవేట్ మోడ్: ఈ కంప్యూటర్ నుంచే తెరుచుకుంటుంది — నెట్‌వర్క్‌లో ఇతరులకు కనిపించదు.');
} else {
  warn(`⚠  HOST=${HOST} — ఈ యాప్ నెట్‌వర్క్‌లో ఇతరులకూ కనిపిస్తుంది. ఒంటరిగా ఉంచాలంటే HOST=127.0.0.1 వాడండి.`);
}
if (AUTH_ON) log('🔑 పాస్‌వర్డ్ గోడ ON (JYOTHISHYA_AUTH) — తెరిచేటప్పుడు యూజర్/పాస్‌వర్డ్ అడుగుతుంది.');
const server = spawn(serverCmd, serverArgs, {
  cwd: ROOT,
  env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT), HOST },
  stdio: ['ignore', 'inherit', 'inherit'],
});

let shuttingDown = false;
function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  log('ఆపేస్తున్నాను...');
  if (!server.killed) server.kill('SIGTERM');
  setTimeout(() => {
    if (!server.killed) server.kill('SIGKILL');
    process.exit(code);
  }, 1200).unref();
}

server.on('exit', (code) => {
  if (!shuttingDown) {
    warn(`సర్వర్ ఆగిపోయింది (exit ${code}).`);
    process.exit(code ?? 0);
  }
});
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

// ── 4. సర్వర్ సిద్ధమయ్యే వరకు ఎదురుచూడు ────────────────────────────────────
const url = `http://localhost:${PORT}/`;
const deadline = Date.now() + 90_000;
let ready = false;
while (Date.now() < deadline) {
  if (shuttingDown) break;
  if (server.exitCode !== null) break;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      ready = true;
      break;
    }
  } catch {
    /* ఇంకా సిద్ధం కాలేదు */
  }
  await new Promise((r) => setTimeout(r, 700));
}

if (!ready) {
  shutdown(1);
  fail('సర్వర్ 90 సెకన్లలో సిద్ధం కాలేదు.');
}

log('సిద్ధం! ✅');
console.log(`
  ╭──────────────────────────────────────────────────────────────╮
  │  జ్యోతిష్యం నడుస్తోంది:  ${url.padEnd(36)}│
  │  మూసేయాలంటే: ఆ విండో మూసి, ఇక్కడ Ctrl + C నొక్కండి.          │
  ╰──────────────────────────────────────────────────────────────╯
`);

// ── 5. యాప్-మోడ్ విండో తెరువు ───────────────────────────────────────────────
function openAppWindow(target) {
  const platform = process.platform;
  const attempts = [];

  if (platform === 'win32') {
    const pf = process.env['ProgramFiles'] ?? 'C:\\Program Files';
    const pf86 = process.env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)';
    const local = process.env['LOCALAPPDATA'] ?? '';
    attempts.push(
      [`${pf}\\Google\\Chrome\\Application\\chrome.exe`, ['--app=' + target, '--new-window']],
      [`${pf86}\\Google\\Chrome\\Application\\chrome.exe`, ['--app=' + target, '--new-window']],
      [`${local}\\Google\\Chrome\\Application\\chrome.exe`, ['--app=' + target, '--new-window']],
      [`${pf86}\\Microsoft\\Edge\\Application\\msedge.exe`, ['--app=' + target]],
      [`${pf}\\Microsoft\\Edge\\Application\\msedge.exe`, ['--app=' + target]],
    );
  } else if (platform === 'darwin') {
    attempts.push(
      ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--app=' + target, '--new-window']],
      ['/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', ['--app=' + target]],
      ['/Applications/Brave Browser.app/Contents/MacOS/Brave Browser', ['--app=' + target]],
    );
  } else {
    for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'microsoft-edge', 'brave-browser']) {
      attempts.push([bin, ['--app=' + target, '--new-window']]);
    }
  }

  for (const [bin, binArgs] of attempts) {
    if (platform !== 'win32' && platform !== 'darwin' && !bin.includes(path.sep) && !which(bin)) continue;
    if ((platform === 'win32' || platform === 'darwin') && !fs.existsSync(bin) && !which(bin)) continue;
    try {
      const child = spawn(bin, binArgs, { detached: true, stdio: 'ignore' });
      child.unref();
      log('యాప్ విండో తెరిచాను (ట్యాబ్‌లు/అడ్రస్ బార్ లేకుండా).');
      return true;
    } catch {
      /* తదుపరి బ్రౌజర్ ప్రయత్నించు */
    }
  }

  // యాప్-మోడ్ కుదరకపోతే — సాధారణ బ్రౌజర్‌లో తెరువు.
  const fallback =
    platform === 'win32'
      ? ['cmd', ['/c', 'start', '', target]]
      : platform === 'darwin'
        ? ['open', [target]]
        : ['xdg-open', [target]];
  try {
    const child = spawn(fallback[0], fallback[1], { detached: true, stdio: 'ignore' });
    child.unref();
    log('డిఫాల్ట్ బ్రౌజర్‌లో తెరిచాను.');
    return true;
  } catch {
    warn(`విండో తెరవలేకపోయాను — బ్రౌజర్‌లో ${url} తెరవండి.`);
    return false;
  }
}

function which(bin) {
  const probe = spawnSync(process.platform === 'win32' ? 'where' : 'which', [bin], { stdio: 'ignore' });
  return probe.status === 0;
}

if (NO_OPEN) {
  log('--no-open ఇచ్చారు — బ్రౌజర్ తెరవడం లేదు.');
} else {
  openAppWindow(url);
}
