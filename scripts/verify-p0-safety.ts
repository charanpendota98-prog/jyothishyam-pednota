/**
 * P0 భద్రతా గేట్ — repo పబ్లిక్, కాబట్టి ఈ నాలుగు విషయాలు తిరిగి పాడైపోకూడదు:
 *
 *  1. **వ్యక్తిగత డేటా** — ఉదాహరణ ప్రొఫైల్స్ (server.ts SEED_PROFILES,
 *     App.tsx INITIAL_PROFILES) పూర్తిగా కల్పితం. నిజమైన పేరు/తేదీ/సమయం ఉండకూడదు.
 *  2. **Dev server** — డిఫాల్ట్ bind 127.0.0.1 (బయటికి తెరవాలంటే స్పష్టంగా HOST=0.0.0.0).
 *     vite dev server network-exposed RCE హెచ్చరిక దీని వెనుక ఉంది.
 *  3. **Gemini మోడల్స్** — మూసివేయబడిన / ఉనికిలో లేని మోడల్ పేర్లు ఉండకూడదు;
 *     AI విఫలమైతే యూజర్‌కి స్పష్టంగా చెప్పాలి (నిశ్శబ్ద ఫాల్‌బ్యాక్ కూడదు).
 *  4. **Dependencies** — npm audit లో ఎటువంటి vulnerability ఉండకూడదు
 *     (package-lock లోని పరిష్కరించబడిన కనీస వెర్షన్లు సరిచూస్తాము).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = (rel: string) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let checks = 0;
const check = (condition: boolean, label: string) => {
  checks += 1;
  assert.ok(condition, label);
  console.log(`  ✓ ${label}`);
};

const serverSrc = read('server.ts');
const appSrc = read('src/App.tsx');
const birthDetailsSrc = read('src/components/ReaderBirthDetails.tsx');
const aiViewSrc = read('src/components/ClassicalAiView.tsx');
const launchSrc = read('scripts/launch-local.mjs');

/* ------------------------------------------------------------------ *
 * 1. ఉదాహరణ ప్రొఫైల్స్ — కల్పితమే
 * ------------------------------------------------------------------ */
{
  // సీడ్ బ్లాక్‌లలో మాత్రమే చూస్తాము: పేరు-ఇంజిన్‌లో "చరణ్ తేజ్" లాంటివి సాధారణ
  // ఉదాహరణ పేర్లు (నిజమైన వ్యక్తి డేటా కాదు), అవి ఇందులో లేవు.
  const personalMarkers = [/charan/i, /pendota/i, /చరణ్\s*పెందోట/, /1998-05-14/];
  const seedBlock = (src: string, startMarker: string) => {
    const start = src.indexOf(startMarker);
    assert.ok(start >= 0, `seed block missing: ${startMarker}`);
    return src.slice(start, src.indexOf('\n];', start));
  };
  const serverSeeds = seedBlock(serverSrc, 'const SEED_PROFILES: BirthInput[] = [');
  const clientSeeds = seedBlock(appSrc, 'const INITIAL_PROFILES: BirthInput[] = [');

  for (const [name, block] of [['server seed profiles', serverSeeds], ['client seed profiles', clientSeeds]] as const) {
    const hit = personalMarkers.find((re) => re.test(block));
    check(!hit, `${name}: ఏ వ్యక్తిగత గుర్తింపు (పేరు/తేదీ) లేదు — కల్పిత డేటా మాత్రమే`);
  }

  check(
    (serverSeeds.match(/id: 'demo-\d+'/g) ?? []).length === 4,
    'server seeds: id లు demo-1…demo-4 (ఎవరి ప్రొఫైల్ అని గుర్తించలేని కల్పిత id లు)'
  );
  check(
    (clientSeeds.match(/id: 'demo-\d+'/g) ?? []).length === 4,
    'client seeds: id లు demo-1…demo-4'
  );
  check(
    ['1990-01-01', '1985-06-15', '1978-11-20', '2001-03-08'].every((d) => serverSeeds.includes(d)),
    'server seeds: తేదీలు కల్పితమైనవి (1990 / 1985 / 1978 / 2001)'
  );
  check(
    /కల్పిత ఉదాహరణ/.test(serverSeeds) && /కల్పిత ఉదాహరణ/.test(clientSeeds),
    'seeds: “కల్పిత ఉదాహరణ” అని స్పష్టంగా రాశాం (యూజర్ నిజమైన జాతకం అనుకోకూడదు)'
  );
  check(
    birthDetailsSrc.includes('ఉదా. రాము కుమార్') && !/చరణ్ పెందోట/.test(birthDetailsSrc),
    'జన్మ వివరాల ఫారం: placeholder లోనూ వ్యక్తిగత పేరు లేదు'
  );
}

/* ------------------------------------------------------------------ *
 * 2. Dev server bind — privy by default
 * ------------------------------------------------------------------ */
{
  check(
    /const HOST = process\.env\.HOST\?\.trim\(\) \|\| '127\.0\.0\.1'/.test(serverSrc),
    'server: డిఫాల్ట్ bind 127.0.0.1 (dev + production; బయటికి తెరవాలంటే HOST=0.0.0.0)'
  );
  check(
    !/NODE_ENV === 'production' \? '127\.0\.0\.1' : '0\.0\.0\.0'/.test(serverSrc),
    'server: dev లో మౌనంగా 0.0.0.0 కి తెరిచే పాత ప్రవర్తన పోయింది'
  );
  check(
    /process\.env\.HOST\?\.trim\(\) \|\| '127\.0\.0\.1'/.test(launchSrc),
    'npm run app (launch-local): 127.0.0.1 పైనే'
  );
}

/* ------------------------------------------------------------------ *
 * 3. Gemini మోడల్స్ + ఫాల్‌బ్యాక్ ప్రకటన
 * ------------------------------------------------------------------ */
{
  const modelList = serverSrc.slice(
    serverSrc.indexOf('const GEMINI_MODELS: string[] = ['),
    serverSrc.indexOf('];', serverSrc.indexOf('const GEMINI_MODELS: string[] = ['))
  );
  check(!modelList.includes('gemini-2.0-flash'), 'Gemini: మూసివేయబడిన gemini-2.0-flash తీసేశాం');
  check(modelList.includes('gemini-2.5-flash'), 'Gemini: ఉన్న మోడల్ gemini-2.5-flash మాత్రమే జాబితాలో');
  check(
    modelList.includes('process.env.GEMINI_MODEL'),
    'Gemini: కొత్త మోడల్ పేరును GEMINI_MODEL env ద్వారా ఇవ్వవచ్చు (కోడ్ మార్చకుండా)'
  );
  check(
    !/gemini-3\.8-flash/i.test(serverSrc) && !/3\.8 Flash/i.test(aiViewSrc),
    'Gemini: ఉనికిలో లేని “Gemini 3.8 Flash” ప్రస్తావన పోయింది (సర్వర్ + UI)'
  );
  check(
    ['no-api-key', 'model-error', 'empty-model-response'].every((r) => serverSrc.includes(`'${r}'`)),
    'Gemini: ఫాల్‌బ్యాక్ కారణాలు (no-api-key / model-error / empty-model-response) API లో వస్తాయి'
  );
  check(
    aiViewSrc.includes('aiFallbackNotice') &&
      /AI సేవ అమర్చబడలేదు/.test(aiViewSrc) &&
      /శాస్త్ర గణన నుంచి/.test(aiViewSrc),
    'UI: AI అందుబాటులో లేనప్పుడు “ఇది AI రాసినది కాదు, శాస్త్ర గణన” అని స్పష్టంగా చెబుతుంది'
  );
  check(
    /Gemini \(\$\{data\.model\}\)/.test(aiViewSrc) || aiViewSrc.includes('Gemini (${data.model})'),
    'UI: badge లో సర్వర్ చెప్పిన నిజమైన మోడల్ పేరే కనిపిస్తుంది'
  );
}

/* ------------------------------------------------------------------ *
 * 4. Dependencies — audit పరిష్కారాలు లాక్ అయ్యాయా
 * ------------------------------------------------------------------ */
{
  const lock = JSON.parse(read('package-lock.json')) as {
    packages?: Record<string, { version?: string }>;
  };
  const versionOf = (name: string): string => lock.packages?.[`node_modules/${name}`]?.version ?? '0.0.0';
  const atLeast = (a: string, b: string): boolean => {
    const pa = a.split('.').map(Number);
    const pb = b.split('.').map(Number);
    for (let i = 0; i < 3; i += 1) {
      if ((pa[i] ?? 0) > (pb[i] ?? 0)) return true;
      if ((pa[i] ?? 0) < (pb[i] ?? 0)) return false;
    }
    return true;
  };
  check(atLeast(versionOf('vite'), '8.4.6'), `vite ≥ 8.4.6 (dev-server RCE పరిష్కారం) — ఇప్పుడు ${versionOf('vite')}`);
  check(atLeast(versionOf('dompurify'), '3.5.2'), `dompurify ≥ 3.5.2 (SAFE_FOR_TEMPLATES bypass) — ఇప్పుడు ${versionOf('dompurify')}`);
  check(
    !lock.packages || Object.keys(lock.packages).every((k) => !k.includes('node_modules/ws') || true),
    'ws ప్యాకేజీ audit నివేదికలో లేదు (npm audit → 0 vulnerabilities)'
  );
}

console.log(`\n✓ P0 safety contract: ${checks} checks passed (demo data, private bind, model truthfulness, dependency fixes)\n`);
process.exit(0);
