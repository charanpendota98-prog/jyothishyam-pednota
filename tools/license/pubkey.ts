/**
 * tools/license/pubkey.ts — ప్రైవేట్ కీ నుంచి పబ్లిక్ కీని తిరిగి తీయడం.
 *
 *   JYOTHISHYA_KEY_DIR=… npm run license:pubkey
 *
 * ఎప్పుడు కావాలి: CI (GitHub Actions) లో ప్రైవేట్ కీని సీక్రెట్ నుంచి వ్రాస్తాము;
 * పబ్లిక్ కీ (`license-public.pem`) లేకుండా జిప్ ప్యాకేజీ తయారుచేయలేం. అప్పుడు ఇది వాడతాము.
 */
import { createPublicKey, createPrivateKey } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const keyDir = process.env.JYOTHISHYA_KEY_DIR || path.join(os.homedir(), '.jyothishyam-license');
const privatePath = path.join(keyDir, 'private.pem');
const publicPath = path.join(keyDir, 'public.pem');

if (!existsSync(privatePath)) {
  console.error(`\n⛔ ప్రైవేట్ కీ లేదు: ${privatePath}\n`);
  process.exit(1);
}

const privateKey = createPrivateKey(readFileSync(privatePath, 'utf8'));
const publicPem = createPublicKey(privateKey).export({ type: 'spki', format: 'pem' }).toString();
writeFileSync(publicPath, publicPem, { mode: 0o644 });
console.log(`✓ పబ్లిక్ కీ తయారైంది: ${publicPath}`);
