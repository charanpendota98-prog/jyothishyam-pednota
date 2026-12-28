/**
 * పుట లోపలి బ్లాక్ ఎత్తుల కొలత — ఏ భాగం ఎంత స్థలం తీసుకుంటోందో mm లో చెబుతుంది.
 *   node scripts/measure-page-blocks.mjs 1        (ప్రివ్యూ 4173 నడుస్తుండాలి)
 */
import puppeteer from 'puppeteer-core';
import chromium from '@sparticuz/chromium';

const num = Number(process.argv[2] || 1);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.launch({ args: [...chromium.args, '--no-sandbox'], executablePath: await chromium.executablePath(), headless: true });
const p = await b.newPage();
await p.setViewport({ width: 1440, height: 1200 });
await p.goto('http://localhost:4173/?pdf=1', { waitUntil: 'domcontentloaded', timeout: 120000 });
await wait(1500);
await p.evaluate(() => {
  const n = [...document.querySelectorAll('button')].find((x) => /^సంపూర్ణ జాతకం/.test((x.textContent || '').trim()) && x.getBoundingClientRect().top < 80);
  if (n) n.click();
});
for (let i = 0; i < 40; i++) {
  if (await p.evaluate(() => !!document.querySelector('#grantha-p46'))) break;
  await wait(3000);
}
const out = await p.evaluate(async (n) => {
  await document.fonts.ready;
  const MM = 96 / 25.4;
  document.querySelectorAll('.classical-pdf-only').forEach((el) => { el.classList.remove('hidden'); el.style.display = 'block'; });
  const pg = document.querySelector(`#grantha-p${n}`);
  let a = pg.parentElement; while (a) { a.classList.add('pdf-a4-export'); a = a.parentElement; }
  pg.style.width = '210mm'; pg.style.maxWidth = '210mm';
  const rect = pg.getBoundingClientRect();
  const rows = [...pg.children].map((el) => {
    const r = el.getBoundingClientRect();
    return {
      tag: el.tagName.toLowerCase(),
      cls: (el.className || '').toString().slice(0, 40),
      hMm: +(r.height / MM).toFixed(1),
      text: (el.innerText || '').replace(/\s+/g, ' ').slice(0, 60),
    };
  });
  return { totalMm: +(rect.height / MM).toFixed(1), blocks: rows };
}, num);
console.log(JSON.stringify(out, null, 1));
await b.close();
