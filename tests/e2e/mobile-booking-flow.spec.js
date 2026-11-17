import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { mock, tables } from '../helpers/admin-fixture.js';
const origin = 'http://127.0.0.1:5176',
  testOrigin = 'http://127.0.0.1:5177',
  directory = 'docs/verification/mobile-flow',
  connectedBrowser = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'].every((name) =>
    new RegExp('^' + name + '=.+$', 'm').test(fs.readFileSync('.env.test', 'utf8')),
  );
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
  await expect(page.getByRole('dialog')).toContainText('Accept Payment');
  await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('500');
  await page.getByLabel('Optional Notes').fill('Paid via GPay');
  await page.locator('[name="method"][value="upi"]').check();
  await capture('03-payment-modal');
  await page.getByLabel('Amount', { exact: true }).fill('');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Discard changes', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.flow-empty')).toContainText('No payments yet');
  await page.getByRole('button', { name: 'Add Payment', exact: true }).click();
  await page.getByLabel('Optional Notes').fill('Paid via GPay');
  await page.locator('[name="method"][value="upi"]').check();
  await page.locator('[name="verified_receipt"]').check();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Payment Confirmed', exact: true })).toBeVisible();
  await expect(page.locator('.pay-confirm-person')).toContainText('Paid');
  await capture('04-confirmation');
  await page.getByRole('link', { name: 'View Booking Details', exact: true }).click();
  await expect(page.locator('.flow-top')).toContainText('Paid');
  await expect(page.locator('.flow-info')).toContainText('Paid');
  await expect(page.getByRole('button', { name: 'Add Payment', exact: true })).toHaveCount(0);
  await expect(page.locator('.flow-payment')).toContainText('₹500 · UPI');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '53');
  await capture('05-paid');
  await page.locator('.op-person').click();
  await expect(page.getByRole('heading', { name: 'Customer Profile', exact: true })).toBeVisible();
  await expect(page.getByRole('tab')).toHaveCount(4);
  await expect(page.locator('.cp-identity')).toContainText('Akhil');
  await expect(page.getByRole('link', { name: 'Location', exact: true })).toBeVisible();
  await capture('06-profile-overview');
  await expect(page.getByRole('tab', { name: 'Bookings', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(page.locator('.cp-history-row')).toHaveCount(1);
  await capture('07-profile-bookings');
  await page.getByRole('button', { name: 'Open TRF1235 booking details' }).click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Bookings', exact: true })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await page.getByRole('tab', { name: 'Payments', exact: true }).click();
  await expect(page.locator('.cp-content')).toContainText('₹500');
  await expect(page.locator('.cp-payment-row')).toContainText('Recorded by Admin');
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
  await page.getByRole('button', { name: 'Customer actions', exact: true }).click();
  await page.getByRole('button', { name: 'Edit Profile', exact: true }).click();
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
  await expect(page.getByLabel('Booking order')).toHaveValue('latest');
  await page.getByRole('button', { name: 'Open TRF1235 booking details' }).click();
  await expect(page.locator('.flow-progress')).toContainText('Starts in 15 min');
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '0');
  await page.getByRole('button', { name: 'Mark as Paid', exact: false }).click();
  await page.getByLabel('Amount', { exact: true }).fill('200');
  await page.getByLabel('Cash', { exact: false }).check();
  await page.locator('[name="verified_receipt"]').check();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.locator('.pay-confirmation')).toContainText('Outstanding: ₹300');
  await page.getByRole('link', { name: 'Done', exact: true }).click();
  await expect(page).toHaveURL(/customers\/customer-1.*tab=Bookings/);
  await expect(page.locator('.cp-history-row')).toContainText('Part paid');
  await page.getByRole('button', { name: 'Open TRF1235 booking details' }).click();
  await page.getByRole('button', { name: 'Mark as Paid', exact: false }).click();
  await expect(page.getByLabel('Amount', { exact: true })).toHaveValue('300');
  await page.locator('[name="verified_receipt"]').check();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await page.getByRole('link', { name: 'Done', exact: true }).click();
  await expect(page.locator('.cp-history-row')).toContainText('Paid');
  await page.getByRole('button', { name: 'Open TRF1235 booking details' }).click();
  await page.getByRole('button', { name: 'Cancel Booking', exact: true }).click();
  await page.getByLabel('Cancellation reason / optional notes').fill(
    'Customer requested cancellation',
  );
  await page.getByRole('button', { name: 'Confirm Cancellation', exact: true }).click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.locator('.cp-history-row')).toContainText('Cancelled');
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
    'customers/customer-1?tab=Photos',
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
      ).toBe('rgb(255, 255, 255)');
      expect(
        await page.locator('.cp-header').evaluate((el) => getComputedStyle(el).backgroundColor),
      ).toBe('rgb(3, 16, 15)');
      await expect(page.getByRole('tab')).toHaveCount(4);
    }
  }
  expect(errors).toEqual([]);
});
test('visible profile and booking actions keep their real routes and safe dialogs', async ({
  page,
}) => {
  await page.goto(url('customers/customer-1'));
  await expect(page.getByRole('link', { name: 'Call', exact: true })).toHaveAttribute(
    'href',
    /tel:/,
  );
  await expect(page.getByRole('link', { name: 'WhatsApp', exact: true })).toHaveAttribute(
    'href',
    /wa\.me/,
  );
  await expect(page.getByRole('link', { name: 'Email', exact: true })).toHaveAttribute(
    'href',
    /mailto:/,
  );
  await expect(page.getByRole('link', { name: 'Location', exact: true })).toHaveAttribute(
    'href',
    /google\.com\/maps/,
  );
  await page.getByLabel('Booking order').selectOption('oldest');
  await expect(page).toHaveURL(/sort=oldest/);
  await page.getByRole('link', { name: 'Add Booking', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Add Booking', exact: true })).toBeVisible();

  await page.goto(url('bookings/sample-1'));
  await expect(page.getByRole('link', { name: /Call Akhil/ })).toHaveAttribute('href', /tel:/);
  await expect(page.getByRole('link', { name: /WhatsApp Akhil/ })).toHaveAttribute(
    'href',
    /wa\.me/,
  );
  await expect(page.getByRole('link', { name: 'Edit Booking', exact: true })).toHaveAttribute(
    'href',
    /\/edit/,
  );
  await expect(page.getByRole('link', { name: 'Reschedule', exact: true })).toHaveAttribute(
    'href',
    /\/reschedule/,
  );
  await page.getByRole('button', { name: 'Block This Time', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Cancel or reschedule');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel Booking', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Recorded payments remain');
  await page.getByRole('button', { name: 'Keep Booking', exact: true }).click();
  await page.getByRole('button', { name: 'Booking actions', exact: true }).click();
  await expect(page.getByRole('link', { name: 'View Customer Profile', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Booking Activity', exact: true })).toBeVisible();
});
test('a failed backend receipt cannot produce success and duplicate submits are disabled', async ({
  page,
}) => {
  test.skip(
    !connectedBrowser,
    'A connected browser environment is required to exercise mocked Supabase RPC failure.',
  );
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
  await page.goto(testOrigin + '/admin/bookings/' + tables.bookings[0].id);
  await page.getByRole('button', { name: 'Add Payment', exact: true }).click();
  await page.locator('[name="verified_receipt"]').check();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Confirm Payment', exact: true })).toBeDisabled();
  await expect(page.getByRole('dialog')).toContainText('Receipt rejected by ledger');
  await expect(page.getByRole('heading', { name: 'Payment Confirmed' })).toHaveCount(0);
  expect(count).toBe(1);
});
