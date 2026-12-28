/**
 * tools/license/keygen.ts — machine-lock కోసం Ed25519 కీ జంట తయారు చేయడం.
 *
 *   npm run license:keygen
 *
 * ముఖ్య నియమం: **ప్రైవేట్ కీ ఎప్పటికీ git/జిప్/యాప్‌లోకి పోకూడదు.**
 * అది ఇక్కడ `~/.jyothishyam-license/private.pem` లో మాత్రమే ఉంటుంది (అనుమతులు 600).
 * పబ్లిక్ కీ `public.pem` — దీన్ని లైసెన్స్ ఇచ్చే జిప్ ఫోల్డర్‌లో `license-public.pem`
 * పేరుతో పెడతాము. దాన్ని బట్టి యాప్ సంతకం నిజమా అని చూసుకుంటుంది.
 *
 * ఒకసారి మాత్రమే నడపండి; తర్వాత ఆ ప్రైవేట్ కీని బ్యాకప్ చేసి (ఎన్‌క్రిప్టెడ్ డిస్క్‌లో)
 * భద్రంగా దాచండి. పోతే కొత్త లైసెన్స్‌లు ఇవ్వలేం (యాప్ మార్చాల్సి ఉంటుంది).
 */
import { generateKeyPairSync } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const keyDir = process.env.JYOTHISHYA_KEY_DIR || path.join(os.homedir(), '.jyothishyam-license');
const privatePath = path.join(keyDir, 'private.pem');
const publicPath = path.join(keyDir, 'public.pem');

if (existsSync(privatePath) && !process.argv.includes('--force')) {
  console.log(`\n⚠️  ప్రైవేట్ కీ ఇప్పటికే ఉంది: ${privatePath}`);
  console.log('   కొత్తది కావాలంటే “--force” ఇవ్వండి (పాత లైసెన్స్‌లు చెల్లవు!).\n');
  process.exit(1);
}

mkdirSync(keyDir, { recursive: true });
const { privateKey, publicKey } = generateKeyPairSync('ed25519');
const privatePem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
const publicPem = publicKey.export({ type: 'spki', format: 'pem' }).toString();

writeFileSync(privatePath, privatePem, { mode: 0o600 });
chmodSync(privatePath, 0o600);
writeFileSync(publicPath, publicPem, { mode: 0o644 });

console.log(`
✓ కీ జంట తయారైంది
  ప్రైవేట్ కీ (రహస్యం — ఎక్కడా పంపకండి): ${privatePath}
  పబ్లిక్ కీ (జిప్‌లో పెట్టాల్సినది): ${publicPath}

తర్వాతి అడుగు:
  npm run license:issue -- --to "చరణ్ — ల్యాప్‌టాప్ 1" --machine this
  (ఆ ల్యాప్‌టాప్‌లో “npm run machine:id” నడిపి ఐడీ తెలుసుకోవాలి)
`);
