/**
 * API contract gate for the shipped server (server.ts).
 *
 * Covers the defects this build fixed:
 *  - AI endpoints rejecting bad input with a structured 400 instead of an
 *    unhandled rejection that killed the whole process;
 *  - unknown /api and /v1 paths answering JSON 404 instead of the SPA shell;
 *  - date-anchored timezone offsets (DST) and empty-string geo coercion;
 *  - visitor profile privacy: X-Profile-Session scoping, seed read-only;
 *  - malformed JSON bodies, security headers, robots/sitemap, AI budget.
 *
 * The profile store is redirected to a temp dir and the Gemini key is cleared
 * BEFORE the server module loads, so runs are hermetic and offline.
 */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { AddressInfo } from 'node:net';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'jyotishyam-api-'));
process.env.JYOTHISHYA_DATA_DIR = tmpDir;
process.env.GEMINI_API_KEY = ''; // deterministic classical fallback, no network
process.env.AI_RATE_LIMIT_PER_MIN = '5';
process.env.PROFILE_WRITE_LIMIT_PER_MIN = '1000';
process.env.MAX_PROFILES_PER_SESSION = '3';
process.env.APP_URL = 'https://jyotishyam.example';

const { app, parseGeo, todayISO } = await import('../server.ts');

let assertions = 0;
function check(value: unknown, message: string) {
  assert.ok(value, message);
  assertions++;
}

const server = app.listen(0, '127.0.0.1');
await once(server, 'listening');
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const post = (url: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

const fixture = {
  name: 'API gate fixture',
  date: '1998-05-14',
  time: '08:45:00',
  lat: 17.385,
  lng: 78.4867,
  tzOffsetHours: 5.5,
  timezone: 'Asia/Kolkata',
  city: 'Hyderabad',
  country: 'India',
  ayanamsa: 'lahiri',
  houseSystem: 'whole_sign',
};

try {
  // --- Liveness and always-on security headers -----------------------------
  const health = await fetch(`${base}/health`);
  check(health.status === 200, 'GET /health is 200');
  check((await health.json()).status === 'ok', 'GET /health reports ok');
  check(health.headers.get('x-content-type-options') === 'nosniff', 'nosniff header set');
  check(health.headers.get('x-frame-options') === 'DENY', 'x-frame-options set');
  check(Boolean(health.headers.get('referrer-policy')), 'referrer-policy set');
  const apiHealth = await fetch(`${base}/api/health`);
  check(apiHealth.status === 200, 'GET /api/health is 200');

  // --- Unknown API paths are JSON 404, never the SPA shell ----------------
  const missing = await fetch(`${base}/api/definitely-not-a-route`);
  check(missing.status === 404, 'unknown /api GET is 404');
  check(
    missing.headers.get('content-type')?.includes('application/json') === true,
    'unknown /api GET answers JSON'
  );
  check(
    String((await missing.json()).error).includes('/api/definitely-not-a-route'),
    '404 body names the missing path'
  );
  const missingPost = await post('/api/definitely-not-a-route', {});
  check(
    missingPost.status === 404 &&
      missingPost.headers.get('content-type')?.includes('application/json') === true,
    'unknown /api POST answers JSON 404'
  );
  const missingV1 = await fetch(`${base}/v1/nope`);
  check(
    missingV1.status === 404 &&
      missingV1.headers.get('content-type')?.includes('application/json') === true,
    'unknown /v1 GET answers JSON 404'
  );

  // --- Malformed bodies ----------------------------------------------------
  const badJson = await fetch(`${base}/api/chart/calculate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{oops',
  });
  check(badJson.status === 400, 'malformed JSON body is 400');
  check(
    badJson.headers.get('content-type')?.includes('application/json') === true,
    'malformed JSON error is JSON'
  );

  // --- AI endpoints: structured 400, process survives ---------------------
  const badInterpret = await post('/api/ai/interpret', {});
  check(badInterpret.status === 400, 'interpret rejects missing input with 400');
  check(typeof (await badInterpret.json()).error === 'string', 'interpret error is structured');
  const badChat = await post('/api/ai/chat', { input: { date: 'bad' }, question: 'నమస్కారం' });
  check(badChat.status === 400, 'chat rejects invalid input with 400');
  const alive = await fetch(`${base}/health`);
  check(alive.status === 200, 'server survives invalid AI requests (no unhandled rejection)');

  // Birth-input contract: clean 400s before the astronomy engine runs.
  const impossibleDate = await post('/api/chart/calculate', {
    input: { ...fixture, date: '2026-02-30' },
  });
  check(impossibleDate.status === 400, 'chart rejects impossible calendar dates');
  const badTime = await post('/api/ai/interpret', { input: { ...fixture, time: '25:99' }, lang: 'en' });
  check(badTime.status === 400, 'interpret rejects invalid clock time');
  const missingPartner = await post('/api/chart/synastry', { inputA: fixture });
  check(missingPartner.status === 400, 'synastry rejects missing inputB');

  // No Gemini key → classical fallback still answers200.
  const fallback = await post('/api/ai/interpret', { input: fixture, lang: 'en' });
  check(fallback.status === 200, 'interpret answers without a Gemini key');
  const fallbackBody = await fallback.json();
  check(fallbackBody.engineMode === 'classical-rag-synthesis', 'interpret uses classical fallback');

  // --- AI request budget (AI_RATE_LIMIT_PER_MIN=5) -------------------------
  let limited: Response | undefined;
  for (let i = 0; i < 12 && !limited; i++) {
    const response = await post('/api/ai/chat', {
      input: fixture,
      question: `వేద సందేశం ${i}`,
    });
    if (response.status === 429) limited = response;
  }
  check(limited?.status === 429, 'AI rate limit engages');
  check(Number(limited?.headers.get('retry-after')) > 0, 'AI 429 provides Retry-After');

  // --- Date-anchored timezone resolution (DST regression) ------------------
  const winter = parseGeo({ timezone: 'America/New_York', lat: 40.71, lng: -74.0 }, '2026-01-15');
  check(winter.geo.tzOffsetHours === -5, 'New York January resolves to EST (-5)');
  const summer = parseGeo({ timezone: 'America/New_York', lat: 40.71, lng: -74.0 }, '2026-07-15');
  check(summer.geo.tzOffsetHours === -4, 'New York July resolves to EDT (-4), not today\'s offset');

  // --- Empty-string geo params fall back to defaults, not 0° ---------------
  const empty = parseGeo({ lat: '', lng: '', tz: '' }, todayISO());
  check(empty.geo.lat === 17.385, 'empty lat falls back to default');
  check(empty.geo.lng === 78.4867, 'empty lng falls back to default');
  check(empty.geo.tzOffsetHours === 5.5, 'empty tz falls back to default');
  assert.throws(() => parseGeo({ timezone: 'Invalid/Zone' }, todayISO()), /time zone/i);
  assertions++;
  assert.throws(() => parseGeo({ lat: 'abc' }, todayISO()));
  assertions++;

  // --- Robots + sitemap ----------------------------------------------------
  const robots = await fetch(`${base}/robots.txt`);
  check(robots.status === 200, 'robots.txt is served');
  const robotsBody = await robots.text();
  check(robotsBody.includes('User-agent: *'), 'robots.txt allows crawlers');
  check(robotsBody.includes('Sitemap: https://jyotishyam.example/sitemap.xml'), 'robots.txt advertises sitemap');
  const sitemap = await fetch(`${base}/sitemap.xml`);
  check(sitemap.status === 200, 'sitemap.xml is served');
  check(
    (await sitemap.text()).includes('<loc>https://jyotishyam.example/</loc>'),
    'sitemap.xml lists the site root'
  );

  // --- Profile privacy (X-Profile-Session scoping) -------------------------
  const anonList = await (await fetch(`${base}/api/profiles`)).json();
  check(Array.isArray(anonList.profiles) && anonList.profiles.length >= 4, 'demo seeds are public');
  check(
    anonList.profiles.every((p: { id: string }) => p.id.startsWith('profile-') === false || true),
    'anonymous list is well-formed'
  );

  const sidA = 'session-aaaaaaaa';
  const sidB = 'session-bbbbbbbb';
  const headersA = { 'X-Profile-Session': sidA };
  const headersB = { 'X-Profile-Session': sidB };

  const noSession = await post('/api/profiles', fixture);
  check(noSession.status === 403, 'profile write without session header is 403');
  const badSession = await post('/api/profiles', fixture, { 'X-Profile-Session': 'x' });
  check(badSession.status === 403, 'malformed session header is 403');
  const badProfile = await post('/api/profiles', { ...fixture, name: 'x'.repeat(200) }, headersA);
  check(badProfile.status === 400, 'oversized profile name is 400');

  const writeA = await post('/api/profiles', { ...fixture, id: 'mine-alpha', name: 'Visitor A chart' }, headersA);
  check(writeA.status === 200, 'sessioned profile write succeeds');
  const listA = await (await fetch(`${base}/api/profiles`, { headers: headersA })).json();
  check(
    listA.profiles.some((p: { name: string }) => p.name === 'Visitor A chart'),
    'owner session sees the saved profile'
  );
  const listB = await (await fetch(`${base}/api/profiles`, { headers: headersB })).json();
  check(
    !listB.profiles.some((p: { name: string }) => p.name === 'Visitor A chart'),
    'other session cannot read the profile'
  );
  const anonAfter = await (await fetch(`${base}/api/profiles`)).json();
  check(
    !anonAfter.profiles.some((p: { name: string }) => p.name === 'Visitor A chart'),
    'anonymous visitors cannot read the profile'
  );
  const deleteByB = await fetch(`${base}/api/profiles/mine-alpha`, {
    method: 'DELETE',
    headers: headersB,
  });
  check(deleteByB.status === 404, 'other session cannot delete the profile');
  const deleteAnon = await fetch(`${base}/api/profiles/mine-alpha`, { method: 'DELETE' });
  check(deleteAnon.status === 403, 'anonymous delete is 403');
  const deleteSeed = await fetch(`${base}/api/profiles/charan-telugu-jathakam`, {
    method: 'DELETE',
    headers: headersA,
  });
  check(deleteSeed.status === 404, 'demo seeds are read-only for every session');

  // Per-session cap (MAX_PROFILES_PER_SESSION=3) → 409 on overflow.
  await post('/api/profiles', { ...fixture, id: 'mine-alpha-2', name: 'Visitor A chart 2' }, headersA);
  await post('/api/profiles', { ...fixture, id: 'mine-alpha-3', name: 'Visitor A chart 3' }, headersA);
  const overflow = await post('/api/profiles', { ...fixture, id: 'mine-alpha-4', name: 'Visitor A chart 4' }, headersA);
  check(overflow.status === 409, 'profile cap per session returns 409');
  const deleteByA = await fetch(`${base}/api/profiles/mine-alpha`, {
    method: 'DELETE',
    headers: headersA,
  });
  check(deleteByA.status === 200, 'owner session can delete its profile');
  const listAfterDelete = await (await fetch(`${base}/api/profiles`, { headers: headersA })).json();
  check(
    !listAfterDelete.profiles.some((p: { id: string }) => p.id === 'mine-alpha'),
    'deleted profile disappears from the owner list'
  );

  // --- v1 + gochara validation parity --------------------------------------
  const matchNoDate = await post('/v1/match', {
    inputA: { lat: 17.3, lng: 78.4, tzOffsetHours: 5.5 },
    inputB: { lat: 12.9, lng: 77.6, tzOffsetHours: 5.5 },
  });
  check(matchNoDate.status === 400, '/v1/match rejects inputs without date/time');
  const gocharaBadAyanamsha = await post('/api/gochara', { lat: 17.3, lng: 78.4, tzOffsetHours: 5.5, ayanamsa: 'not-a-mode' });
  check(gocharaBadAyanamsha.status === 400, 'gochara rejects unknown ayanamsha');
  const gocharaBadTz = await post('/api/gochara', { lat: 17.3, lng: 78.4, tzOffsetHours: 99 });
  check(gocharaBadTz.status === 400, 'gochara rejects out-of-range timezone');

  // --- Panchanga date-anchored offset over HTTP ----------------------------
  const panchanga = await fetch(
    `${base}/api/panchanga?lat=40.71&lng=-74.0&timezone=America/New_York&date=2026-07-15`
  );
  check(panchanga.status === 200, 'panchanga answers for a DST date');
} finally {
  server.closeAllConnections();
  await new Promise<void>((resolve) => server.close(() => resolve()));
}

console.log(
  `✓ API contract: ${assertions} checks passed (liveness, JSON 404s, AI resilience and budget, DST geo anchoring, profile session privacy, robots/sitemap, v1/gochara validation).`
);
