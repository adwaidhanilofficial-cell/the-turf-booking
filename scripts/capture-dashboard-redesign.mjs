import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const origin = process.env.TURF_PREVIEW_ORIGIN || 'http://127.0.0.1:5176';
const output = 'docs/verification';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 430, height: 1500 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [name, screen] of [['dashboard', 'today'], ['revenue', 'revenue']]) {
    await page.goto(`${origin}/admin/?preview=1&screen=${screen}`);
    await page.locator(screen === 'today' ? '.td-stats' : '.td-summary').waitFor();
    await page.evaluate(() => document.fonts.ready);
    // Place fixed navigation at the end of the full-content viewport so it does
    // not cover a middle section in the exported full-page screenshot.
    const height = await page.locator('#admin-app').evaluate(el => el.scrollHeight);
    await page.setViewportSize({ width: 430, height });
    await page.screenshot({ path: `${output}/${name}-redesign.png`, fullPage: true });
    console.log(`${name}: 430 × ${height}`);
    await page.setViewportSize({ width: 430, height: 1500 });
  }
  await writeFile(`${output}/dashboard-comparison.html`, `<!doctype html>
<html lang="en"><meta charset="utf-8"><title>TURF · Dashboard design comparison</title>
<style>
*{box-sizing:border-box}body{margin:0;padding:40px;background:#e6f0ec;color:#123e31;font:15px Arial,sans-serif}h1{font-size:28px;margin:0 0 8px}p{color:#517367;margin:0 0 32px}main{display:grid;grid-template-columns:repeat(2,430px);gap:36px;width:max-content}h2{font-size:15px;letter-spacing:.05em;text-transform:uppercase;margin:0 0 16px}figure{margin:0}img.render{display:block;width:430px;border-radius:28px}.reference{position:relative;width:430px;height:1415px;overflow:hidden;border-radius:28px}.reference img{position:absolute;width:959.3px;max-width:none;top:-3.7px;left:-34.7px}.reference.right img{left:-494.6px}.note{font-size:12px;margin-top:14px;max-width:430px;line-height:1.5}
</style>
<h1>TURF Admin · Design comparison</h1><p>Reference and working implementation at equivalent mobile width. Both screens use the same components as the live admin UI.</p>
<main><figure><h2>01 / Dashboard reference</h2><div class="reference"><img src="dashboard-reference.png" alt="Supplied dashboard reference"></div></figure><figure><h2>02 / Dashboard implementation</h2><img class="render" src="dashboard-redesign.png" alt="Redesigned dashboard"></figure><figure><h2>03 / Revenue reference</h2><div class="reference right"><img src="dashboard-reference.png" alt="Supplied revenue reference"></div></figure><figure><h2>04 / Revenue implementation</h2><img class="render" src="revenue-redesign.png" alt="Redesigned daily revenue"></figure></main>
<p class="note">Intentional differences: browser navigation replaces the simulated phone status bar; initials replace the unprovided customer portrait; schedule availability remains consistent with bookings; a persistent navigation bar and explicit sample-data label remain in the interactive preview. The supplied reference itself uses different booking times and totals across its sections.</p></html>`);
  await page.setViewportSize({ width: 1000, height: 1600 });
  await page.goto(`${origin}/docs/verification/dashboard-comparison.html`);
  await page.screenshot({ path: `${output}/dashboard-comparison.png`, fullPage: true });
  if (errors.length) throw new Error(errors.join('\n'));
  console.log('Screenshots and reference comparison saved. No page errors.');
} finally {
  await browser.close();
}
