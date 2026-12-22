import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { calculateChart, type BirthInput } from '../src/engine/ephemeris.ts';
import { buildReaderReport, READER_CHAPTERS } from '../src/reports/readerReport.ts';
import { CUSTOMER_WORKSPACES } from '../src/reports/readerNavigation.ts';
import { ReaderJathakamDocument, readerDocumentPages } from '../src/components/ReaderJathakamDocument.tsx';
import { ReaderCharts } from '../src/components/ReaderReportContent.tsx';

let checks = 0;
function check(value: unknown, name: string) { assert.ok(value, name); checks++; }
const input: BirthInput = { name: 'Synthetic reader fixture', date: '1998-05-14', time: '08:45:00', lat: 17.385, lng: 78.4867, tzOffsetHours: 5.5, timezone: 'Asia/Kolkata', city: 'Hyderabad', country: 'India', ayanamsa: 'lahiri', houseSystem: 'whole_sign', notes: 'Private note must not enter the customer report' };
const request = { input, tradition: 'vedic', lang: 'te', asOf: '2026-12-20' };
const variants: BirthInput[] = [input,
  { ...input, ayanamsa: 'raman', nodeConvention: 'true', calculationMethod: 'topocentric' },
  { ...input, houseSystem: 'sripati' },
  { ...input, date: '2026-11-01', time: '01:30:00', lat: 40.7128, lng: -74.006, timezone: 'America/New_York', tzOffsetHours: -4 },
  { ...input, timezone: undefined, lat: -33.8688, lng: 151.2093, tzOffsetHours: 10 },
];
check(CUSTOMER_WORKSPACES.join() === 'jathaka_book,birth_details,hindu_calendar', 'Primary navigation has one horoscope, birth details and calendar only');
check(READER_CHAPTERS.length === 8 && new Set(READER_CHAPTERS.map((c) => c.id)).size === 8, 'Eight unique reading chapters');
for (const fixture of variants) {
  const before = JSON.stringify(fixture);
  const report = buildReaderReport({ ...request, input: fixture });
  const direct = calculateChart(report.chart.input, 'vedic', new Date(report.referenceUtcIso));
  check(report.houses.length === 12, 'All twelve houses included');
  check(report.referenceUtcIso === '2026-12-20T12:00:00.000Z', 'One explicit analysis instant');
  check(!('notes' in report.chart.input), 'Private notes are not copied into the report');
  check(report.chart.input.houseSystem === fixture.houseSystem && report.chart.input.ayanamsa === fixture.ayanamsa, 'House and ayanamsa conventions not silently changed');
  check(report.chart.nodeSphuta.convention === (fixture.nodeConvention ?? 'mean') && report.chart.calculationMethod === (fixture.calculationMethod ?? 'geocentric'), 'Node and parallax conventions preserved');
  for (const house of report.houses) {
    const actual = direct.houses[house.number - 1];
    check(house.lord === actual.lord && house.lordHouse === direct.planets.find((p) => p.id === actual.lord)!.house, 'Each interpretation anchored to its actual house lord');
    const occupants = direct.planets.filter((p) => ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn', 'Rahu', 'Ketu'].includes(p.id) && p.house === house.number).map((p) => p.id);
    assert.deepEqual(house.occupants, occupants); checks++;
    check(house.facts.length > 30 && house.reading.length > 80 && house.practical.length > 25, 'Facts, traditional context and practical guidance are distinct');
  }
  const maha = direct.dashas.find((p) => p.isCurrent);
  check(report.running?.maha === maha?.lord, 'Current dasha matches the exact-reference chart');
  const pages = readerDocumentPages(report);
  check(new Set(pages.map((page) => page.key)).size === pages.length, 'Unique PDF page groups');
  const html = renderToStaticMarkup(createElement(ReaderJathakamDocument, { report }));
  const text = html.replace(/<[^>]*>/g, ' ');
  check((html.match(/data-reader-page=/g) ?? []).length === pages.length, 'Every calculated page is rendered');
  check((html.match(/class="reader-house"/g) ?? []).length === 12, 'Each house appears once in the PDF');
  check((html.match(/class="reader-antar"/g) ?? []).length === report.chart.dashas.length, 'Every Mahadasha has its subperiod table in the PDF');
  const totalAntars = report.chart.dashas.reduce((n, p) => n + p.antardashas.length, 0);
  const antarHtml = pages.filter((page) => page.key.startsWith('periods-')).map((page) => renderToStaticMarkup(createElement('div', null, page.content))).join('');
  check((antarHtml.match(/<tr/g) ?? []).length - report.chart.dashas.length === totalAntars, 'All calculated Antardashas included, not only the active one');
  check(!/శ్రీ సంపూర్ణ|మహాగ్రంథం|గ్రంథ మండలం|మూల ఆధార గ్రంథములు|సిద్ధాంత ప్రమాణం|classicalCorpus|chart\.planets/.test(text), 'No research bibliography, inflated title or internal source paths in customer PDF');
  check(!html.includes('id="reader-house-'), 'Hidden PDF has no duplicate screen anchors');
  check(!text.includes(input.notes!), 'Private annotations absent from rendered export');
  const chartHtml = renderToStaticMarkup(createElement(ReaderCharts, { report }));
  check((chartHtml.match(/<tbody>.*?<\/tbody>/gs)?.[0].match(/<tr/g) ?? []).length === 9, 'Customer planet table has exactly nine traditional grahas');
  check(JSON.stringify(fixture) === before, 'Caller birth profile not mutated');
}
const te = buildReaderReport(request);
const en = buildReaderReport({ ...request, lang: 'en' });
check(te.favourable.purposes.length === 4 && te.favourable.purposes.map((p) => p.id).join() === 'career,marriage,business,property', 'Reader report carries four favourable purposes in order');
check(te.favourable.asOfDate === te.asOf && en.favourable.asOfDate === en.asOf, 'Favourable periods use the report as-of date');
assert.deepEqual(te.chart, en.chart); checks++;
check(en.houses.every((h) => !/[\u0C00-\u0C7F]/.test(h.reading)) && te.houses.every((h) => /[\u0C00-\u0C7F]/.test(h.reading)), 'Localized interpretation does not change arithmetic');
const beforeBirth = buildReaderReport({ ...request, asOf: '1900-01-01' });
check(beforeBirth.running === null && beforeBirth.notes.some((n) => n.includes('మొదటి దశను చూపలేదు')), 'Before-birth date never substitutes first dasha');
const distant = buildReaderReport({ ...request, asOf: '2200-01-01' });
check(distant.running === null, 'Outside finite dasha coverage is explicit');
check(beforeBirth.chart.dashas.every((p) => !p.isCurrent), 'No false active period before birth');
for (const bad of [null, {}, { ...request, tradition: 'western' }, { ...request, tradition: 'hybrid' }, { ...request, asOf: '2026-02-30' }, { ...request, input: { ...input, lat: NaN } }, { ...request, input: { ...input, date: '2026-03-08', time: '02:30', timezone: 'America/New_York' } }]) { assert.throws(() => buildReaderReport(bad)); checks++; }
const empty = structuredClone(te); empty.chart.vedicYogas = [];
check(readerDocumentPages(empty).some((page) => page.key === 'yogas-0'), 'Empty yoga result is stated, not silently omitted');
const unusual = buildReaderReport({ ...request, input: { ...input, name: '<script>alert(1)</script>' } });
const markup = renderToStaticMarkup(createElement(ReaderJathakamDocument, { report: unusual }));
check(!markup.includes('<script>') && markup.includes('&lt;script&gt;'), 'Profile text is escaped, never executed');
console.log(`✓ Reader horoscope: ${checks} checks passed (one reading, twelve houses, complete subperiod PDF, convention parity, privacy, before-birth boundaries and safe text).`);
