import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';

const output = 'D:/TURF_Gallery_Implementation_2026-10-31';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ headless: true, executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = [];
for (const width of [360, 390, 430]) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, deviceScaleFactor: 2 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const response = await page.goto('http://127.0.0.1:5177/gallery/', { waitUntil: 'networkidle' });
  const metrics = await page.evaluate(() => ({
    heading: document.querySelector('h1')?.textContent,
    horizontalOverflow: document.documentElement.scrollWidth > innerWidth,
    cards: document.querySelectorAll('.cg-item').length,
  }));
  await page.screenshot({ path: `${output}/customer-gallery-${width}.png`, fullPage: true });
  results.push({ width, status: response.status(), ...metrics, errors });
  const adminResponse = await page.goto('http://127.0.0.1:5177/admin/gallery?preview=1', { waitUntil: 'networkidle' });
  await page.getByRole('heading',{name:'Media Gallery'}).waitFor();
  const adminMetrics=await page.evaluate(()=>({heading:document.querySelector('h1')?.textContent,horizontalOverflow:document.documentElement.scrollWidth>innerWidth,background:getComputedStyle(document.querySelector('#admin-app')).backgroundColor}));
  await page.screenshot({path:`${output}/admin-gallery-empty-${width}.png`,fullPage:true});
  results.push({width,adminStatus:adminResponse.status(),...adminMetrics,errors});
  await page.close();
}
await browser.close();
console.log(JSON.stringify(results));
