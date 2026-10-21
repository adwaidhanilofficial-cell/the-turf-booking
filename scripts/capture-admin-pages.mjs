import { chromium } from '@playwright/test';
import { mkdir, copyFile, writeFile } from 'node:fs/promises';
const origin = 'http://127.0.0.1:5176';
const output = 'docs/verification/admin-repair';
await mkdir(output, { recursive: true });
const refs = {
  today: 'b1442a9c-e596-4b56-a87e-7135c03bc6a4',
  reports: 'fe0e2641-82fd-4033-9f9c-5faa03b8babd',
  more: '26be03ce-0dc2-41f9-abec-148312162527',
  list: '395a4185-7ba6-4512-b211-ac5029f4a4d4',
  calendar: '5e7aec0a-b9a9-4b41-9150-83416cd5edf7',
  day: '9d09a28c-0b38-4e26-adda-7c8c7847e045',
};
for (const [name, id] of Object.entries(refs))
  await copyFile(
    `C:/Users/User/AppData/Local/Temp/codex-clipboard-${id}.png`,
    `${output}/${name}-reference.png`,
  );
const browser = await chromium.launch();
const evidence = [];
try {
  const page = await browser.newPage({
    viewport: { width: 430, height: 932 },
    deviceScaleFactor: 1,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const [name, path, final] of [
    ['today', '', '.td-summary'],
    ['reports', 'reports', '.rp-export'],
    ['more', 'more', '.mp-logout'],
    ['list', 'bookings?view=list', '.bk-booking:last-child'],
    ['calendar', 'bookings?view=calendar', '.bk-booking:last-child'],
    ['day', 'bookings?view=day', '.bk-end-hour'],
  ]) {
    await page.goto(origin + '/admin/' + path + (path.includes('?') ? '&' : '?') + 'preview=1');
    await page.locator(final).waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${output}/${name}-top.png` });
    await page.evaluate(() =>
      window.scrollTo(0, (document.documentElement.scrollHeight - innerHeight) / 2),
    );
    await page.screenshot({ path: `${output}/${name}-middle.png` });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.screenshot({ path: `${output}/${name}-bottom.png` });
    const visible = await page.locator(final).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return (
        r.bottom <= document.querySelector('.td-nav').getBoundingClientRect().top + 1 &&
        r.top < innerHeight
      );
    });
    evidence.push({
      page: name,
      url: page.url(),
      finalSectionVisible: visible,
      headings: await page.locator('h2').allTextContents(),
      overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
    });
    await page.evaluate(() => window.scrollTo(0, 0));
    // Top/middle/bottom captures preserve the real fixed navigation. The full-page
    // overview places that same bar at the bottom for an unobscured comparison.
    await page.screenshot({
      path: `${output}/${name}-full.png`,
      fullPage: true,
      style: '#admin-app{position:relative}.td-nav{position:absolute!important;bottom:0!important}',
    });
  }
  await writeFile(`${output}/evidence.json`, JSON.stringify({ evidence, errors }, null, 2));
  const reference = (name) =>
    ['today', 'reports'].includes(name)
      ? `<div class="reference-stack">${[0, 1].map((i) => `<div class="phone-crop"><img src="${name}-reference.png" style="left:${i ? -494.6 : -34.7}px"></div>`).join('')}</div>`
      : name === 'more'
        ? `<div class="reference-stack">${[0, 1, 2].map((i) => `<div class="more-crop"><img src="more-reference.png" style="left:${-42 - i * 456}px"></div>`).join('')}</div>`
        : `<img class="reference-single" src="${name}-reference.png">`;
  await writeFile(
    `${output}/comparison.html`,
    `<!doctype html><html lang="en"><meta charset="utf-8"><title>TURF · Correct page ownership</title><style>*{box-sizing:border-box}body{margin:0;background:#e4eee9;color:#163d2e;font:15px Arial;padding:36px}h1{font-size:28px}h2{font-size:22px}p{color:#5e796c;max-width:900px;line-height:1.5}section{margin-bottom:65px}article{display:grid;grid-template-columns:430px 430px;gap:30px;align-items:start}h3{font-size:12px;letter-spacing:.08em;text-transform:uppercase;margin:12px 0}img.result,.reference-single{width:430px;display:block;border-radius:22px}.phone-crop{width:430px;height:1415px;overflow:hidden;position:relative;border-radius:24px;margin-bottom:12px}.phone-crop img{position:absolute;max-width:none;width:959.3px;top:-4px}.more-crop{width:430px;height:926px;position:relative;overflow:hidden;border-radius:24px;margin-bottom:12px}.more-crop img{position:absolute;max-width:none;width:1420px;top:-9px}nav{display:flex;gap:20px}a{color:#00754e}</style><h1>TURF Admin · Page-by-page reference comparison</h1><p>Each paired panel below compares the correct reference with its implementation. The multiple panels for Today, Reports and More are stacked into their intended continuous pages. Bookings retains three separate modes.</p><nav>${Object.keys(
      refs,
    )
      .map((n) => `<a href="#${n}">${n}</a>`)
      .join('')}</nav>${Object.keys(refs)
      .map(
        (name) =>
          `<section id="${name}"><h2>${name[0].toUpperCase() + name.slice(1)}</h2><article><div><h3>Supplied reference</h3>${reference(name)}</div><div><h3>Working implementation</h3><img class="result" src="${name}-full.png"></div></article></section>`,
      )
      .join(
        '',
      )}<p>Differences: Inter/Lucide and initial avatars substitute for unavailable original assets. Browser views omit the fake system status bar. Calendar dates and Day slot labels are corrected. Morning shows only 6 AM–noon, with all later hours reachable through Afternoon and Evening. The full-page images relocate the fixed navigation to the bottom for comparison; separate top/middle/bottom captures preserve its actual scrolling behavior.</p></html>`,
  );
  await page.setViewportSize({ width: 1000, height: 1100 });
  await page.goto(origin + '/' + output + '/comparison.html');
  for (const name of Object.keys(refs))
    await page.locator('section#' + name).screenshot({ path: `${output}/${name}-comparison.png` });
  console.log(JSON.stringify({ evidence, errors }, null, 2));
  if (errors.length || evidence.some((e) => e.overflow || !e.finalSectionVisible))
    process.exitCode = 1;
} finally {
  await browser.close();
}
