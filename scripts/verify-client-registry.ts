/**
 * verify-client-registry.ts — గ్రాహక పుస్తకం (client book) ఇంజిన్ తనిఖీ.
 *
 *   npx tsx scripts/verify-client-registry.ts
 *
 * నియమం: పేరు/ఫోన్ తో వెతకడం, డూప్లికేట్ గుర్తింపు, ఫోటో భద్రత, లెక్కలు —
 * ప్రతి ప్రవర్తనకు కనీసం ఒక తనిఖీ. వైఫల్యం ఉంటే exit 1.
 */
import {
  MAX_CLIENTS,
  MAX_PHOTO_BYTES,
  type ClientRecord,
  clientCard,
  findDuplicate,
  normalizePhone,
  pdfFileName,
  phoneVariants,
  recordVisit,
  searchClients,
  sortClients,
  toApiClient,
  upsertClient,
  validatePhoto,
} from '../src/engine/clientRegistry';

let pass = 0;
const fails: string[] = [];
const check = (name: string, cond: boolean, detail = '') => {
  if (cond) pass += 1;
  else fails.push(`${name}${detail ? ` — ${detail}` : ''}`);
};
const eq = (name: string, actual: unknown, expected: unknown) =>
  check(name, actual === expected, `వచ్చినది ${JSON.stringify(actual)} · కావాల్సినది ${JSON.stringify(expected)}`);

/* ── 1. ఫోన్ సాధారణీకరణ ─────────────────────────────────────────── */
eq('ఫోన్: సాదా 10 అంకెలు', normalizePhone('9876543210'), '9876543210');
eq('ఫోన్: +91 తో', normalizePhone('+91 98765 43210'), '9876543210');
eq('ఫోన్: 0091 తో', normalizePhone('0091-98765-43210'), '9876543210');
eq('ఫోన్: 0 తో', normalizePhone('09876543210'), '9876543210');
eq('ఫోన్: తెలుగు అంకెలు', normalizePhone('౯౮౭౬౫౪౩౨౧౦'), '9876543210');
eq('ఫోన్: దేవనాగరి అంకెలు', normalizePhone('९८७६५४३२१०'), '9876543210');
eq('ఫోన్: బ్రాకెట్లు/స్పేస్', normalizePhone('(98765) 43210'), '9876543210');
check('ఫోన్: 9 అంకెలు (కోడ్ లేకుండా) తిరస్కరణ', normalizePhone('987654321') === null);
check('ఫోన్: దేశ కోడ్‌తో 9 అంకెలు అంగీకారం', normalizePhone('+44 2079460958') === '442079460958');
check('ఫోన్: 16 అంకెలు తిరస్కరణ', normalizePhone('1234567890123456') === null);
check('ఫోన్: ఖాళీ', normalizePhone('') === null);
check('ఫోన్: null', normalizePhone(null) === null);
eq('ఫోన్: NRI (+1) నిల్వ (దేశ కోడ్‌తో)', normalizePhone('+1 415 555 0123'), '14155550123');

/* ── 2. ఫోన్ రూపాలు ─────────────────────────────────────────────── */
const variants = phoneVariants('9876543210');
check('ఫోన్ రూపాలు: పూర్తి+6+4', variants.length === 3 && variants.includes('9876543210') && variants.includes('543210') && variants.includes('3210'));
check('ఫోన్ రూపాలు: ఖాళీకి ఖాళీ', phoneVariants('').length === 0);

/* ── 3. నమోదు ───────────────────────────────────────────────────── */
const t0 = '2026-12-22T10:00:00.000Z';
let list: ClientRecord[] = [];
const add = (draft: Parameters<typeof upsertClient>[1], now = t0) => {
  const res = upsertClient(list, draft, { now });
  if (res.ok) list = res.clients;
  return res;
};

const r1 = add({ name: '  చరణ్  కుమార్ ', phone: '+91 98765 43210', village: 'సిద్దిపేట', tags: ['జాతకం'] });
check('నమోదు: మొదటి గ్రాహకుడు', r1.ok && r1.client?.name === 'చరణ్ కుమార్', r1.error);
eq('నమోదు: ఫోన్ సాధారణీకరణ', r1.client?.phone, '9876543210');
eq('నమోదు: మొదటి సందర్శన', r1.client?.visits, 1);
eq('నమోదు: జాబితా పొడవు', list.length, 1);
check('నమోదు: id ఉంది', !!r1.client?.id && r1.client.id.length > 8);

const dupe = add({ name: 'వేరే పేరు', phone: '09876543210', village: 'హైదరాబాద్' });
check('నమోదు: ఇదే ఫోన్ → డూప్లికేట్ తిరస్కరణ', !dupe.ok && dupe.error === 'duplicate_same_phone', String(dupe.error));
eq('నమోదు: డూప్లికేట్ తర్వాత జాబితా మారలేదు', list.length, 1);
check('నమోదు: డూప్లికేట్ లో ఉన్న రికార్డు చూపబడింది', dupe.duplicate?.existing?.name === 'చరణ్ కుమార్');

const dupe2 = add({ name: 'చరణ్ కుమార్', village: 'సిద్దిపేట' });
check('నమోదు: పేరు+గ్రామం డూప్లికేట్', !dupe2.ok && dupe2.error === 'duplicate_same_name_village', String(dupe2.error));

const sameNameOther = add({ name: 'చరణ్ కుమార్', phone: '9000000001', village: 'కరీంనగర్' });
check('నమోదు: వేరే ఊరు+వేరే ఫోన్ → కొత్త రికార్డు', sameNameOther.ok);

const badPhone = add({ name: 'తప్పు ఫోన్', phone: '12345', village: 'ఎక్కడో' });
check('నమోదు: తప్పు ఫోన్ తిరస్కరణ', !badPhone.ok && badPhone.error === 'invalid_phone', String(badPhone.error));

const noName = add({ name: '   ', phone: '9000000002' });
check('నమోదు: పేరు లేకుండా తిరస్కరణ', !noName.ok && noName.error === 'name_required');

const force = upsertClient(list, { name: 'వేరే పేరు', phone: '9876543210', village: 'హైదరాబాద్' }, { now: t0, force: true });
check('నమోదు: force ఇస్తే డూప్లికేట్ అనుమతి', force.ok && force.clients.length === list.length + 1);

/* ── 4. నవీకరణ ──────────────────────────────────────────────────── */
const t1 = '2026-12-23T11:00:00.000Z';
const before = list.find((c) => c.phone === '9876543210')!;
const upd = upsertClient(list, { name: 'చరణ్ కుమార్ రెడ్డి', phone: '9876543210', village: 'సిద్దిపేట' }, { now: t1, id: before.id, force: true });
check('నవీకరణ: విజయవంతం', upd.ok, upd.error);
eq('నవీకరణ: పేరు మారింది', upd.client?.name, 'చరణ్ కుమార్ రెడ్డి');
eq('నవీకరణ: id స్థిరం', upd.client?.id, before.id);
eq('నవీకరణ: createdAt మారలేదు', upd.client?.createdAt, before.createdAt);
eq('నవీకరణ: updatedAt కొత్తది', upd.client?.updatedAt, t1);
eq('నవీకరణ: ఫోటో లేకపోయినా పాతది నిలిచింది', upd.client?.photoDataUrl, before.photoDataUrl);

/* ── 5. వెతుకుడు ─────────────────────────────────────────────────── */
const byFullPhone = searchClients(list, '9876543210');
check('వెతుకుడు: పూర్తి ఫోన్', byFullPhone.length > 0 && byFullPhone[0].matchedOn === 'phone', JSON.stringify(byFullPhone.map((h) => h.matchedOn)));
check('వెతుకుడు: +91 తో కూడా', searchClients(list, '+91 98765 43210').length > 0);
check('వెతుకుడు: గీతలతో', searchClients(list, '98765-43210').length > 0);
check('వెతుకుడు: చివరి 4 అంకెలు', searchClients(list, '3210').length > 0);
check('వెతుకుడు: తెలుగు అంకెలతో', searchClients(list, '౯౮౭౬౫౪౩౨౧౦').length > 0);
const byName = searchClients(list, 'చరణ్');
check('వెతుకుడు: పేరులో భాగం', byName.length >= 1 && byName[0].matchedOn === 'name');
check('వెతుకుడు: ఖాళీలతో పేరు', searchClients(list, 'చరణ్   కుమార్').length >= 1);
check('వెతుకుడు: గ్రామం', searchClients(list, 'సిద్దిపేట').length >= 1);
check('వెతుకుడు: ట్యాగ్', searchClients(list, 'జాతకం').length >= 1);
check('వెతుకుడు: పోలిక లేని ప్రశ్న → ఖాళీ', searchClients(list, 'zzzzzz').length === 0);
check('వెతుకుడు: rank అవరోహణ', searchClients(list, 'చరణ్').every((h, i, arr) => i === 0 || arr[i - 1].rank >= h.rank));
check('వెతుకుడు: limit గౌరవం', searchClients(list, 'చరణ్', 1).length <= 1);
eq('వెతుకుడు: ఖాళీ ప్రశ్నకు ఇటీవలివారు', searchClients(list, '').length, Math.min(20, list.length));
check('వెతుకుడు: ఫోన్ పోలిక పేరు పోలికను ఓడిస్తుంది', (() => {
  const hits = searchClients(list, '9876543210');
  return hits[0].matchedOn === 'phone';
})());

/* ── 6. డూప్లికేట్ నివేదిక ───────────────────────────────────────── */
check('డూప్లికేట్: ignoreId తో తన్ను తాను కనబడదు', !findDuplicate(list, { name: 'చరణ్ కుమార్ రెడ్డి', phone: '9876543210', village: 'సిద్దిపేట' }, before.id).duplicate);
check('డూప్లికేట్: వేరే వ్యక్తి', !findDuplicate(list, { name: 'కొత్త వ్యక్తి', phone: '9111111111', village: 'వేరే' }).duplicate);

/* ── 7. ఫోటో ధ్రువీకరణ ──────────────────────────────────────────── */
const tinyPng = 'data:image/png;base64,' + 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
check('ఫోటో: చిన్న PNG అంగీకారం', validatePhoto(tinyPng).ok, JSON.stringify(validatePhoto(tinyPng)));
check('ఫోటో: SVG తిరస్కరణ', !validatePhoto('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=').ok);
check('ఫోటో: javascript: తిరస్కరణ', !validatePhoto('javascript:alert(1)').ok);
check('ఫోటో: ఖాళీ తిరస్కరణ', !validatePhoto('').ok);
const big = 'data:image/jpeg;base64,' + 'A'.repeat(Math.ceil((MAX_PHOTO_BYTES * 4) / 3) + 16);
check('ఫోటో: 400KB పైన తిరస్కరణ', !validatePhoto(big).ok && validatePhoto(big).error === 'too_large', `${validatePhoto(big).bytes} bytes`);
const photoDraft = upsertClient(list, { name: 'ఫోటో యజమాని', phone: '9222222222', village: 'వరంగల్', photoDataUrl: tinyPng }, { now: t1 });
check('ఫోటో: జాబితాలో నిల్వ', photoDraft.ok && !!photoDraft.client?.photoDataUrl);
const badPhotoDraft = upsertClient(list, { name: 'తప్పు ఫోటో', phone: '9333333333', photoDataUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }, { now: t1 });
check('ఫోటో: తప్పు రకం → నమోదు తిరస్కరణ', !badPhotoDraft.ok && String(badPhotoDraft.error).startsWith('photo_'));

/* ── 8. సందర్శన లెక్క + క్రమం ────────────────────────────────────── */
const visited = recordVisit(list, before.id, t1);
eq('సందర్శన: +1', visited.find((c) => c.id === before.id)?.visits, (before.visits ?? 0) + 1);
eq('సందర్శన: ఇతరులు మారలేదు', visited.find((c) => c.id !== before.id)?.visits, list.find((c) => c.id !== before.id)?.visits);
const sorted = sortClients(visited);
check('క్రమం: ఇటీవలివారు ముందు', sorted[0].updatedAt >= sorted[sorted.length - 1].updatedAt);

/* ── 9. మొదటి పుట కార్డు + ఫైల్ పేరు ────────────────────────────── */
const card = clientCard(before);
check('కార్డు: యజమాని పంక్తి', card.lines[0].label === 'యజమాని' && card.lines[0].value === 'చరణ్ కుమార్');
check('కార్డు: ఫోన్ పంక్తి', card.lines.some((l) => l.label === 'ఫోన్'));
check('కార్డు: గ్రామం పంక్తి', card.lines.some((l) => l.label === 'గ్రామం' && l.value === 'సిద్దిపేట'));
eq('ఫైల్ పేరు: సురక్షిత ASCII', pdfFileName({ ...before, name: 'Charan Kumar' }, 'Jathakam', '2026-12-22'), 'Charan_Kumar_2026-12-22_Jathakam.pdf');
check('ఫైల్ పేరు: తెలుగు పేరుకు fallback', pdfFileName({ ...before, name: 'చరణ్' }, 'Vastu', '2026-12-22').endsWith('_2026-12-22_Vastu.pdf'));
check('ఫైల్ పేరు: ఖాళీ పేరుకు Client', pdfFileName({ ...before, name: '' }, 'Prashna', '2026-12-22').startsWith('Client_'));

/* ── 10. API రూపం ▪ భద్రత ────────────────────────────────────────── */
const api = toApiClient(before);
check('API: సెషన్ ఐడి లేదు', !JSON.stringify(api).match(/session/i));
check('API: ఫోటో నిలిచింది', api.photoDataUrl === before.photoDataUrl);
check('API: tags కాపీ (మూలం మారకుండా)', api.tags !== before.tags);
eq('API: అన్ని కీలు', Object.keys(api).sort().join(','), ['createdAt', 'id', 'name', 'notes', 'phone', 'photoDataUrl', 'rawPhone', 'tags', 'updatedAt', 'village', 'visits'].sort().join(','));

/* ── 11. పరిమితులు ▪ అంచులు ─────────────────────────────────────── */
check('పరిమితి: MAX_CLIENTS సానుకూలం', MAX_CLIENTS > 0);
const many: ClientRecord[] = Array.from({ length: MAX_CLIENTS }, (_, i) => ({
  id: `c${i}`, name: `వ్యక్తి ${i}`, phone: String(9000000000 + i), rawPhone: '', village: 'ఊరు',
  tags: [], createdAt: t0, updatedAt: t0, visits: 1,
}));
check('పరిమితి: నిండిన తర్వాత తిరస్కరణ', upsertClient(many, { name: 'అదనం', phone: '9555555555' }, { now: t1 }).error === 'limit_reached');
check('అంచు: undefined తో search క్రాష్ కాదు', Array.isArray(searchClients(list, undefined as unknown as string)));
check('అంచు: ఫోటో లేని కార్డు', clientCard({ ...before, photoDataUrl: undefined }).photo === undefined);
const nanScan = JSON.stringify(list);
check('అంచు: NaN/undefined లేదు', !nanScan.includes('NaN') && !nanScan.includes('undefined'));

/* ── ఫలితం ───────────────────────────────────────────────────────── */
console.log(`\n${fails.length === 0 ? '✓' : '✗'} గ్రాహక పుస్తకం: ${pass} పాస్ · ${fails.length} విఫలం`);
if (fails.length) {
  for (const f of fails) console.log('  ✗ ' + f);
  process.exit(1);
}
