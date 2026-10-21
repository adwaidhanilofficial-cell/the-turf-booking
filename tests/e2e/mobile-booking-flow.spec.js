import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { mock, tables } from '../helpers/admin-fixture.js';
const origin = 'http://127.0.0.1:5176',
  directory = 'docs/verification/mobile-flow';
const url = (path) => origin + '/admin/' + path + (path.includes('?') ? '&' : '?') + 'preview=1';
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2026-09-29T07:32:00+05:30'));
  fs.mkdirSync(directory, { recursive: true });
});
test('six reference states connect and persist payment and customer edits', async ({
  page,
}, info) => {
  test.setTimeout(90000);
  const errors = [],
    writes = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('supabase')) writes.push(r.url());
  });
  const capture = async (name) => {
    if (info.project.name === 'mobile')
      await page.screenshot({ path: directory + '/' + name + '.png', fullPage: true });
  };
  await page.goto(url('bookings'));
  await expect(page.locator('.bk-booking')).toHaveCount(6);
  await expect(page.getByRole('button', { name: 'Paid (4)', exact: true })).toBeVisible();
  await capture('01-list');
  await page.getByRole('button', { name: 'View booking for Akhil', exact: true }).click();
  await expect(page.locator('.flow-reference')).toContainText('TRF1235');
  await expect(page.getByAltText('Booking QR code')).toBeVisible();
  await expect(page.locator('.flow-empty')).toContainText('No payments yet');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '53');
  await capture('02-unpaid');
  await page.getByRole('button', { name: 'Add Payment', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Mark Payment');
  await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('500');
  await page.getByLabel('Optional Notes').fill('Paid via GPay');
  await capture('03-payment-modal');
  await page.getByLabel('Amount', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.flow-empty')).toContainText('No payments yet');
  await page.getByRole('button', { name: 'Add Payment', exact: true }).click();
  await page.getByLabel('Optional Notes').fill('Paid via GPay');
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Payment Confirmed', exact: true })).toBeVisible();
  await expect(page.locator('.pay-confirm-person')).toContainText('Paid');
  await capture('04-confirmation');
  await page.getByRole('link', { name: 'View Booking Details', exact: true }).click();
  await expect(page.locator('.flow-top')).toContainText('Paid');
  await expect(page.getByRole('button', { name: 'Add Payment', exact: true })).toHaveCount(0);
  await expect(page.locator('.flow-inline-history')).toContainText('₹500 (UPI)');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '53');
  await capture('05-paid');
  await page.locator('.op-person').click();
  await expect(page.getByRole('heading', { name: 'Customer Profile', exact: true })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(4);
  await expect(page.locator('.cp-identity')).toContainText('Akhil');
  await expect(page.getByRole('link', { name: 'Directions', exact: true })).toHaveCount(0);
  await capture('06-profile-overview');
  await page.getByRole('tab', { name: 'Bookings', exact: true }).click();
  await expect(page.locator('.cp-booking')).toHaveCount(1);
  await page.getByRole('button', { name: 'TRF1235 booking actions' }).click();
  await capture('07-profile-bookings');
  await page.getByRole('button', { name: 'View Details', exact: true }).click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Bookings', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByRole('tab', { name: 'Payments', exact: true }).click();
  await expect(page.locator('.cp-content')).toContainText('₹500');
  await expect(page.locator('.cp-payment')).toContainText('Recorded by Admin');
  await capture('08-profile-payments');
  await page.getByRole('tab', { name: 'Notes', exact: true }).click();
  await page.getByRole('button', { name: '+ Add Note', exact: true }).click();
  await page.getByLabel('Internal note').fill('Prefers evening slots.');
  await page.getByRole('button', { name: 'Save Note', exact: true }).click();
  await expect(page.locator('.cp-content')).toContainText('Prefers evening slots.');
  await page.getByRole('button', { name: 'Edit Tags', exact: true }).click();
  await page.getByLabel('Tags (comma separated)').fill('Regular, Evening slots');
  await page.getByRole('button', { name: 'Save tags', exact: true }).click();
  await capture('09-profile-notes');
  await page.getByRole('button', { name: 'Note actions', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Note', exact: true }).click();
  await page.getByLabel('Internal note').fill('Prefers evenings after 6.');
  await page.getByRole('button', { name: 'Save Note', exact: true }).click();
  await expect(page.locator('.cp-content')).toContainText('Prefers evenings after 6.');
  await page.getByRole('button', { name: 'Block Customer', exact: true }).click();
  await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.locator('.cp-category')).toHaveText('Blocked');
  await page.getByRole('button', { name: 'Unblock Customer', exact: true }).click();
  await page.getByRole('button', { name: 'Unblock', exact: true }).click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Full name').fill('Akhil Updated');
  await page.getByRole('button', { name: 'Save Profile', exact: true }).click();
  await page.reload();
  await expect(page.locator('.cp-identity')).toContainText('Akhil Updated');
  await page.goto(url('bookings'));
  await expect(page.getByRole('button', { name: 'Paid (5)', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Unpaid (1)', exact: true })).toBeVisible();
  expect(writes).toEqual([]);
  expect(errors).toEqual([]);
});
test('profile payment returns to its Bookings tab and partial balances remain due', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-09-29T06:45:00+05:30'));
  await page.goto(url('customers/customer-1?tab=Bookings'));
  await expect(page.getByRole('button', { name: 'Upcoming', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'Accept Payment', exact: true })).toBeVisible();
  await expect(page.locator('.flow-progress')).toContainText('Starts in 15 min');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await page.getByRole('button', { name: 'Accept Payment', exact: true }).click();
  await page.getByLabel('Amount', { exact: true }).fill('200');
  await page.getByLabel('Cash', { exact: false }).check();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.locator('.pay-confirmation')).toContainText('Outstanding: ₹300');
  await page.getByRole('link', { name: 'Done', exact: true }).click();
  await expect(page).toHaveURL(/customers\/customer-1.*tab=Bookings/);
  await expect(page.locator('.cp-booking')).toContainText('Part paid');
  await page.getByRole('button', { name: 'Accept Payment', exact: true }).click();
  await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('300');
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await page.getByRole('link', { name: 'Done', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Accept Payment', exact: true })).toHaveCount(0);
  await expect(page.locator('.cp-stats>div').last()).toContainText('0');
  await page.getByRole('button', { name: 'Cancel Booking', exact: true }).click();
  await page.getByLabel('Cancellation reason').fill('Customer requested cancellation');
  await page.getByRole('button', { name: 'Confirm cancellation', exact: true }).click();
  await page.getByRole('button', { name: 'Cancelled', exact: true }).click();
  await expect(page.locator('.cp-booking')).toHaveCount(1);
  await expect(page.locator('.cp-stats>div').nth(2)).toContainText('1');
  await page.getByRole('tab', { name: 'Payments', exact: true }).click();
  await expect(page.locator('.cp-finance')).toContainText('₹500');
});
test('mobile widths retain black surfaces and centred mobile layout', async ({ page }) => {
  test.setTimeout(90000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  for (const path of [
    'bookings',
    'bookings/sample-1',
    'customers/customer-1',
    'customers/customer-1?tab=Bookings',
    'customers/customer-1?tab=Payments',
    'customers/customer-1?tab=Notes',
  ]) {
    await page.goto(url(path));
    await page.locator('#admin-app').waitFor();
    await expect(page.locator('h1')).not.toBeEmpty();
    for (const width of [360, 375, 390, 393, 414, 430, 900]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ' ' + width,
      ).toBe(true);
      if (width === 900)
        expect(
          await page.locator('#admin-app').evaluate((el) => el.getBoundingClientRect().width),
        ).toBeLessThanOrEqual(430);
    }
    if (path.includes('customers')) {
      expect(
        await page.locator('.cp-content').evaluate((el) => getComputedStyle(el).backgroundColor),
      ).toBe('rgb(3, 8, 8)');
      expect(
        await page.locator('.cp-header').evaluate((el) => getComputedStyle(el).backgroundColor),
      ).toBe('rgb(3, 8, 8)');
      await expect(page.getByRole('tab')).toHaveCount(4);
    }
  }
  expect(errors).toEqual([]);
});
test('a failed backend receipt cannot produce success and duplicate submits are disabled', async ({
  page,
}) => {
  await mock(page);
  await page.route('**/rest/v1/bookings*', (r) =>
    r.fulfill({ json: [{ ...tables.bookings[0], notes: '', updated_at: '2026-10-01T00:00:00Z' }] }),
  );
  let count = 0;
  await page.route('**/rpc/record_collection', async (r) => {
    count++;
    await new Promise((resolve) => setTimeout(resolve, 400));
    await r.fulfill({ status: 409, json: { message: 'Receipt rejected by ledger' } });
  });
  await page.goto(origin + '/admin/bookings/' + tables.bookings[0].id);
  await page.getByRole('button', { name: 'Add Payment', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm Payment', exact: true })).toBeDisabled();
  await expect(page.getByRole('dialog')).toContainText('Receipt rejected by ledger');
  await expect(page.getByRole('heading', { name: 'Payment Confirmed' })).toHaveCount(0);
  expect(count).toBe(1);
});
