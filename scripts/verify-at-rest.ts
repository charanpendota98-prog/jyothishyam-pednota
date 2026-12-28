/**
 * verify-at-rest.ts — డిస్క్‌లో డేటా నిజంగా ఎన్‌క్రిప్ట్ అవుతోందా?
 *
 *   npx tsx scripts/verify-at-rest.ts
 *
 * తనిఖీలు: రౌండ్-ట్రిప్ · కీ తప్పు అయితే తెరవకపోవడం · డేటా మార్చబడితే (GCM tag) తెరవకపోవడం ·
 * పాత సాదా JSON ఇంకా చదవగలగడం · ఫైల్‌లో పేర్లు/తేదీలు సాదాగా కనిపించకపోవడం ·
 * కీ ఫైల్ 0600 · ప్రతి రాయడంలో కొత్త IV/salt · యూనికోడ్ (తెలుగు) చెక్కుచెదరకపోవడం.
 */
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import {
  ALG,
  isEnvelope,
  loadOrCreateKeyFile,
  open,
  readSealedFile,
  resolveKey,
  seal,
  writeSealedFile,
} from '../src/security/atRest';

let pass = 0;
const fails: string[] = [];
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};

const dir = mkdtempSync(path.join(tmpdir(), 'jy-atrest-'));
try {
  /* ── 1. రౌండ్-ట్రిప్ ─────────────────────────────────────────── */
  const key = loadOrCreateKeyFile(dir);
  check('కీ: 32 బైట్లు', key.length === 32, `${key.length}`);
  const sample = { version: 2, sessions: { s1: [{ name: 'చరణ్ కుమార్', date: '1998-08-06', phone: '9876543210' }] } };
  const env = seal(sample, key);
  check('లిఫాఫెన: సరైన ఆల్గోరిథం', env.alg === ALG && env.v === 1);
  check('లిఫాఫెన: salt/iv/tag ఉన్నాయి', env.salt.length > 0 && env.iv.length > 0 && env.tag.length > 0);
  const back = open<typeof sample>(env, key);
  check('రౌండ్-ట్రిప్: డేటా అలాగే', JSON.stringify(back) === JSON.stringify(sample));
  check('రౌండ్-ట్రిప్: తెలుగు చెక్కుచెదరలేదు', back.sessions.s1[0].name === 'చరణ్ కుమార్');

  /* ── 2. కీ తప్పు ─────────────────────────────────────────────── */
  const wrongKey = Buffer.alloc(32, 7);
  let wrongFailed = false;
  try {
    open(env, wrongKey);
  } catch {
    wrongFailed = true;
  }
  check('తప్పు కీతో తెరవలేము', wrongFailed);

  /* ── 3. డేటా మార్చబడిందా (GCM ధ్రువీకరణ) ────────────────────── */
  const tampered = { ...env, data: Buffer.from('మార్చిన డేటా').toString('base64') };
  let tamperFailed = false;
  try {
    open(tampered, key);
  } catch {
    tamperFailed = true;
  }
  check('మార్చిన డేటాను తిరస్కరిస్తుంది (GCM)', tamperFailed);
  const tamperedTag = { ...env, tag: Buffer.alloc(16, 1).toString('base64') };
  let tagFailed = false;
  try {
    open(tamperedTag, key);
  } catch {
    tagFailed = true;
  }
  check('మార్చిన tag ను తిరస్కరిస్తుంది', tagFailed);

  /* ── 4. ఫైల్ రాయడం ▪ చదవడం ─────────────────────────────────── */
  const file = path.join(dir, 'profiles.json');
  writeSealedFile(file, sample, key);
  const raw = readFileSync(file, 'utf8');
  check('ఫైల్: సాదా పేరు కనిపించదు', !raw.includes('చరణ్'));
  check('ఫైల్: సాదా ఫోన్ కనిపించదు', !raw.includes('9876543210'));
  check('ఫైల్: సాదా తేదీ కనిపించదు', !raw.includes('1998-08-06'));
  const read1 = readSealedFile<typeof sample>(file, key);
  check('ఫైల్: తిరిగి చదవగలిగింది', !!read1 && read1.encrypted && JSON.stringify(read1.value) === JSON.stringify(sample));
  check('ఫైల్: tmp ఫైలు మిగలలేదు', !existsSync(`${file}.tmp`));

  /* ── 5. పాత సాదా ఫైలు (వెనుక అనుకూలత) ──────────────────────── */
  const legacyFile = path.join(dir, 'legacy.json');
  writeFileSync(legacyFile, JSON.stringify(sample), 'utf8');
  const legacy = readSealedFile<typeof sample>(legacyFile, key);
  check('పాత సాదా ఫైలు చదవగలిగింది', !!legacy && legacy.encrypted === false);
  check('పాత ఫైలు విలువ సరి', JSON.stringify(legacy?.value) === JSON.stringify(sample));

  /* ── 6. ప్రతి రాయడంలో కొత్త IV/salt ─────────────────────────── */
  const a = seal(sample, key);
  const b = seal(sample, key);
  check('ప్రతి సారి కొత్త IV', a.iv !== b.iv);
  check('ప్రతి సారి కొత్త salt', a.salt !== b.salt);
  check('ఒకే డేటాకు వేరే సైఫర్', a.data !== b.data);

  /* ── 7. కీ మూలం (env) ───────────────────────────────────────── */
  const envKey1 = resolveKey(dir, { JYOTHISHYA_DATA_KEY: 'a'.repeat(64) } as NodeJS.ProcessEnv);
  const envKey2 = resolveKey(dir, { JYOTHISHYA_DATA_KEY: 'a'.repeat(64) } as NodeJS.ProcessEnv);
  check('env కీ: స్థిరం', envKey1.equals(envKey2) && envKey1.length === 32);
  const passKey = resolveKey(dir, { JYOTHISHYA_DATA_KEY: 'బలమైన పాస్‌ఫ్రేజ్ 1234' } as NodeJS.ProcessEnv);
  check('env పాస్‌ఫ్రేజ్: scrypt కీ', passKey.length === 32 && !passKey.equals(envKey1));

  /* ── 8. కీ ఫైల్ అనుమతులు ───────────────────────────────────── */
  const keyPath = path.join(dir, 'store.key');
  const mode = statSync(keyPath).mode & 0o777;
  check('కీ ఫైల్: 0600 అనుమతులు', mode === 0o600, mode.toString(8));

  /* ── 9. అంచులు ──────────────────────────────────────────────── */
  check('isEnvelope: ఖాళీకి అబద్ధం', !isEnvelope(null) && !isEnvelope({}) && !isEnvelope(sample));
  const big = { rows: Array.from({ length: 2000 }, (_, i) => ({ i, name: `వ్యక్తి ${i}` })) };
  check('పెద్ద డేటా (2000 వరుసలు)', JSON.stringify(open<typeof big>(seal(big, key), key)) === JSON.stringify(big));
} finally {
  rmSync(dir, { recursive: true, force: true });
}

console.log(`\n${fails.length === 0 ? '✓' : '✗'} డేటా ఎన్‌క్రిప్షన్ (at-rest): ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
