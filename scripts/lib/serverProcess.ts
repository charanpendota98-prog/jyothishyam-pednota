/**
 * serverProcess.ts — గేట్లు తెరిచే సర్వర్ ప్రక్రియలను **మూలంతో సహా** ఆపే చిన్న సాధనం.
 *
 * ఎందుకు: `spawn('tsx', ['server.ts'])` తో తెరిచిన ప్రక్రియకు `child.kill()`
 * పిలిస్తే wrapper మాత్రమే ఆగొచ్చు; లోపలి నోడ్ ప్రక్రియ పోర్టును పట్టుకొని
 * మిగిలిపోతుంది. గేట్లు వరుసగా నడిచేటప్పుడు ఇలాంటి మిగిలిన ప్రక్రియలు
 * మెమరీని నింపి, చివరికి **మొత్తం verify పరుగును** ఆపేస్తాయి (OOM).
 *
 * పరిష్కారం: `detached: true` తో ప్రక్రియా-సమూహంగా తెరచి, ఆపేటప్పుడు
 * `process.kill(-pid)` తో సమూహాన్ని మొత్తం SIGKILL చేయడం. అలాగే ప్రక్రియ
 * ఆగిపోయినా/సిగ్నల్ వచ్చినా (exit · SIGINT · SIGTERM) శుభ్రం చేయడం.
 */
import { spawn, type ChildProcess, type SpawnOptions } from 'node:child_process';

const live = new Set<ChildProcess>();

/** ప్రక్రియా-సమూహంగా (detached) సర్వర్ తెరుస్తుంది; మొత్తం సమూహాన్ని ఆపగలం. */
export function spawnServer(command: string, args: string[], options: SpawnOptions): ChildProcess {
  const child = spawn(command, args, { ...options, detached: true });
  live.add(child);
  child.on('exit', () => live.delete(child));
  return child;
}

/** సమూహాన్ని మొత్తం ఆపు — wrapper మాత్రమే కాదు. */
export function killTree(child: ChildProcess | undefined | null, signal: NodeJS.Signals = 'SIGKILL'): void {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const pid = child.pid;
  if (pid) {
    try {
      process.kill(-pid, signal); // ప్రక్రియా సమూహం
      return;
    } catch {
      /* సమూహం లేకపోతే ఒక్క ప్రక్రియనే */
    }
  }
  try {
    child.kill(signal);
  } catch {
    /* ఇప్పటికే ఆగింది */
  }
}

/** ఈ ప్రక్రియ ఆగినప్పుడు మిగిలిన సర్వర్లను ఆపే హుక్ (ఒకసారి మాత్రమే నమోదు). */
let hooked = false;
export function installCleanupHooks(): void {
  if (hooked) return;
  hooked = true;
  const cleanup = () => {
    for (const child of [...live]) killTree(child);
  };
  process.on('exit', cleanup);
  process.on('SIGINT', () => {
    cleanup();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(143);
  });
  process.on('uncaughtException', (err) => {
    cleanup();
    throw err;
  });
}
