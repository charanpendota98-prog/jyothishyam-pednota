/**
 * tools/machine-id.ts — ఈ ల్యాప్‌టాప్ ఐడీని చూపించు (లైసెన్స్ కోసం).
 *
 *   npm run machine:id
 *
 * ఈ ఐడీని మా ఆఫీస్ ల్యాప్‌టాప్‌కు పంపితే అక్కడ `license:issue` తో ఆ ల్యాప్‌టాప్
 * కోసం సంతకం చేసిన license.json తయారవుతుంది. ఐడీ గోప్యమైనది కాదు.
 */
import { machineId, machineIdDisplay, rawMachineSeed } from '../src/security/machineId.ts';

const { source } = rawMachineSeed();
console.log(`
ఈ ల్యాప్‌టాప్ ఐడీ : ${machineIdDisplay()}
(లోపలి రూపం)      : ${machineId()}
వనరు              : ${source}
ప్లాట్‌ఫారం         : ${process.platform} · ${process.arch} · Node ${process.versions.node}

ఈ ఐడీని జిప్/లైసెన్స్ తయారు చేసే ల్యాప్‌టాప్‌కు పంపండి. ఇది ఇతరులకు తెలిసినా
ప్రమాదం లేదు — లైసెన్స్ సంతకం లేకుండా ఎవరూ ఏమీ చేయలేరు.
`);
