/**
 * పుట కొలత సహాయకుడు — ప్రివ్యూ సర్వర్ (npm run preview, పోర్ట్ 4173) నడుస్తుండగా:
 *   node scripts/measure-pdf-page.mjs [పుట-సంఖ్య]
 * mm లో శీర్షిక స్థానం, పాడింగ్, ఫాంట్ పరిమాణాలు, పుట ఎత్తు ముద్రిస్తుంది.
 */
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

const pageNum = Number(process.argv[2] || 1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1000 });
await p.goto('http://localhost:4173/', { waitUntil: 'networkidle2', timeout: 90000 });
await wait(3000);
await p.evaluate(() => { const n = [...document.querySelectorAll('button')].find((x) => /^సంపూర్ణ జాతకం/.test((x.textContent || '').trim()) && x.getBoundingClientRect().top < 60); if (n) n.click(); });
await wait(50000);
const m = await p.evaluate(async (num) => {
  await document.fonts.ready;
  const MM = 96 / 25.4;
  document.querySelectorAll('.classical-pdf-only').forEach((el) => { el.classList.remove('hidden'); el.style.display = 'block'; });
  const pg = document.querySelector(`#grantha-p${num}`);
  if (!pg) return null;
  let a = pg.parentElement; while (a) { a.classList.add('pdf-a4-export'); a = a.parentElement; }
  pg.style.width = '210mm'; pg.style.maxWidth = '210mm';
  const prect = pg.getBoundingClientRect();
  const rel = (el) => el ? { topMm: +((el.getBoundingClientRect().top - prect.top) / MM).toFixed(2), fs: getComputedStyle(el).fontSize } : null;
  const cs = getComputedStyle(pg);
  return {
    pageMm: +(prect.height / MM).toFixed(1),
    padding: cs.padding,
    font: cs.fontSize,
    headline: rel(pg.querySelector('.grantha-headline')),
    meta: rel(pg.querySelector('.grantha-runmeta')),
    h1: rel(pg.querySelector('h1')),
    h2: rel(pg.querySelector('h2')),
    table: rel(pg.querySelector('table')),
  };
}, pageNum);
console.log(JSON.stringify(m, null, 1));
await b.close();
