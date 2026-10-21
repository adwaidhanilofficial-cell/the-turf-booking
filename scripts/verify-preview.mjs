import { chromium } from '@playwright/test';
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
const errors = [],
  failures = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('requestfailed', (r) =>
  failures.push({ url: r.url().split('?')[0], error: r.failure()?.errorText }),
);
const origin = 'https://the-turf-booking-hcahe1hwi-supportonflow-6268s-projects.vercel.app';
if (process.env.TURF_PREVIEW_SHARE_URL)
  await page.goto(process.env.TURF_PREVIEW_SHARE_URL, { waitUntil: 'networkidle', timeout: 60000 });
const paths = [
  '/',
  '/date-time/',
  '/admin/login',
  '/admin/reports',
  '/profile/',
  '/policies/?slug=terms-and-conditions',
  '/booking-checking/',
];
const checks = [];
for (const path of paths) {
  const response = await page.goto(origin + path, { waitUntil: 'networkidle', timeout: 60000 });
  checks.push({
    path,
    status: response.status(),
    finalPath: new URL(page.url()).pathname,
    heading: await page.locator('h1').allTextContents(),
    host: new URL(page.url()).hostname,
    overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
  });
  if (path === '/admin/login')
    await page.screenshot({ path: 'docs/verification/public-admin-login.png', scale: 'css' });
  if (path === '/')
    await page.screenshot({ path: 'docs/verification/public-home.png', scale: 'css' });
}
console.log(JSON.stringify({ checks, errors, failures }, null, 2));
await browser.close();
if (
  errors.length ||
  checks.some((c) => c.status !== 200 || c.overflow || c.host !== new URL(origin).hostname)
)
  process.exitCode = 1;
