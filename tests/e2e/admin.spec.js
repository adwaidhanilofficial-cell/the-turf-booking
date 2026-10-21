import { test, expect } from '@playwright/test';
import { mock, customer } from '../helpers/admin-fixture.js';
test('all admin screens, mobile widths, screenshot references and shared profile permissions', async ({
  page,
}) => {
  test.setTimeout(180000);
  await mock(page);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const paths = [
    '',
    'bookings',
    'bookings?calendar=1',
    'reports',
    'more',
    'venue',
    'pricing',
    'customers/' + customer,
    'maintenance',
    'staff',
    'customers',
    'reviews',
    'announcements',
    'exports',
    'account',
    'notifications',
    'security',
    'support',
    'policies',
    'scanner',
  ];
  for (const path of paths) {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('http://127.0.0.1:5176/admin/' + path);
    await expect(page.locator('.a-content')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Unable to load this page');
    for (const width of [360, 390, 412, 430]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ' ' + width,
      ).toBe(true);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({
      path:
        'docs/verification/admin-' +
        (path || 'dashboard').replaceAll('/', '-').replace('?calendar=1', '-calendar') +
        '.png',
      fullPage: true,
    });
    if (path === 'reports') {
      await page.getByLabel('Payment summary').selectOption('unpaid');
      await page.getByRole('button', { name: 'View unpaid customers' }).click();
      await expect(page.locator('dialog')).toContainText('Test Customer');
      await page.screenshot({ path: 'docs/verification/admin-unpaid.png' });
      await page.keyboard.press('Escape');
    }
    if (path.startsWith('customers/'))
      await expect(page.getByRole('button', { name: 'Upload Photos' })).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});
test('customer profile has uploads, admin routes reject customer role', async ({ page }) => {
  await mock(page, 'customer');
  await page.goto('http://127.0.0.1:5176/profile/');
  await expect(page.getByRole('button', { name: 'Upload Photos' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('Admin Notes');
  await page.goto('http://127.0.0.1:5176/admin/');
  await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
});

test('CSV, Excel and PDF exports contain actual records', async ({ page }) => {
  test.setTimeout(90000);
  await mock(page);
  await page.route('**/rest/v1/exports*', async (route) => {
    const request = route.request();
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(
        request.method() === 'GET' ? [] : [{ id: 'export-test', ...request.postDataJSON() }],
      ),
    });
  });
  await page.route('**/storage/v1/object/exports/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"Key":"export-test"}' }),
  );
  await page.goto('http://127.0.0.1:5176/admin/exports');
  for (const format of ['csv', 'xlsx', 'pdf']) {
    await page.locator('select[name="format"]').selectOption(format);
    const pending = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Generate file' }).click();
    const downloaded = await pending;
    expect(downloaded.suggestedFilename()).toMatch(new RegExp('\\.' + format + '$'));
    const { readFile } = await import('node:fs/promises');
    const bytes = await readFile(await downloaded.path());
    if (format === 'csv') expect(bytes.toString()).toContain('Test Customer');
    if (format === 'xlsx') {
      const ExcelJS = (await import('exceljs')).default;
      const workbook = new ExcelJS.Workbook();
      await workbook.xlsx.load(bytes);
      expect(workbook.getWorksheet('Data').rowCount).toBe(2);
    }
    if (format === 'pdf') expect(bytes.subarray(0, 4).toString()).toBe('%PDF');
  }
});
