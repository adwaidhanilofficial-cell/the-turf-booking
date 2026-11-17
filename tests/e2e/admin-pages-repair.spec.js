import { test, expect } from '@playwright/test';
import { mock } from '../helpers/admin-fixture.js';

const origin = 'http://127.0.0.1:5176';
const preview = (path) =>
  origin + '/admin/' + path + (path.includes('?') ? '&' : '?') + 'preview=1';
const widths = [375, 390, 393, 414, 430];

test('Today, Reports and More own all sections and navigate independently', async ({ page }) => {
  test.setTimeout(90000);
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(preview(''));
  const today = [
    'Today’s Schedule',
    'More Actions',
    'Today’s Revenue',
    'Recent Bookings',
    'Pending Dues',
    'Peak Hours',
    'Today’s Summary',
  ];
  for (const text of today) {
    const heading = page.getByRole('heading', { name: text, exact: true });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeVisible();
    expect(new URL(page.url()).pathname).toBe('/admin/');
  }
  await expect(page.locator('.td-stat')).toHaveCount(4);
  await page.getByRole('navigation').getByRole('link', { name: 'Money', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/reports\?.*preview=1/);
  await expect(page.getByRole('heading', { name: 'Reports', exact: true })).toBeVisible();
  await expect(page.locator('.rp-kpi')).toHaveCount(6);
  for (const text of [
    'Revenue Trend',
    'Bookings Overview',
    'Peak Hours',
    'Top Customers',
    'Top Playing Days',
    'Booking Status',
    'Revenue Comparison',
    'Payment Method',
  ]) {
    const heading = page.getByRole('heading', { name: text, exact: true });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeVisible();
  }
  await page.getByRole('button', { name: /Export Reports/ }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: /Export Reports/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Today’s Revenue' })).toHaveCount(0);
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: /Export Reports/ }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('turf-sample-report.csv');
  await page.getByRole('navigation').getByRole('link', { name: 'More', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/more\?preview=1/);
  await expect(page.getByRole('heading', { name: 'More', exact: true })).toBeVisible();
  for (const text of [
    'Daily Operations',
    'Management',
    'Venue & Booking Setup',
    'People & Access',
    'Content & Communication',
    'Reports & Data',
    'Support & Policies',
    'App Settings',
  ]) {
    const heading = page.getByRole('heading', { name: text, exact: true });
    await heading.scrollIntoViewIfNeeded();
    await expect(heading).toBeVisible();
  }
  await page.getByRole('button', { name: 'Log Out', exact: true }).scrollIntoViewIfNeeded();
  expect(
    await page
      .getByRole('button', { name: 'Log Out', exact: true })
      .evaluate(
        (el) =>
          el.getBoundingClientRect().bottom <=
          document.querySelector('.td-nav').getBoundingClientRect().top,
      ),
  ).toBe(true);
  await expect(page.locator('.rp-kpis')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('link', { name: 'Today', exact: true }).click();
  await expect(page.locator('.td-header')).toBeVisible();
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(errors).toEqual([]);
});

test('all main pages fit mobile widths, have one navigation and keep final content clear', async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const [path, last] of [
    ['', '.td-summary'],
    ['reports', '.rp-export'],
    ['more', '.mp-logout'],
    ['bookings', '.bk-booking:last-child'],
    ['bookings?view=calendar', '.bk-booking:last-child'],
    ['bookings?view=day', '.bk-end-hour'],
  ]) {
    await page.goto(preview(path));
    await page.locator(last).waitFor();
    for (const width of widths) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ' ' + width,
      ).toBe(true);
      await expect(page.getByRole('navigation')).toHaveCount(1);
    }
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    expect(
      await page
        .locator(last)
        .evaluate(
          (el) =>
            el.getBoundingClientRect().bottom <=
            document.querySelector('.td-nav').getBoundingClientRect().top + 1,
        ),
      path + ' final item clear',
    ).toBe(true);
  }
});

test('booking List, Calendar and Day synchronize dates, filters, search and accurate hours', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(preview('bookings'));
  await expect(page.locator('.bk-booking')).toHaveCount(6);
  await page.getByRole('button', { name: 'Paid (4)', exact: true }).click();
  await expect(page.locator('.bk-booking')).toHaveCount(4);
  await page.getByRole('button', { name: 'Unpaid (2)', exact: true }).click();
  await expect(page.locator('.bk-booking')).toHaveCount(2);
  await page.getByRole('button', { name: 'All (6)', exact: true }).click();
  await page.getByRole('button', { name: 'Search bookings', exact: true }).click();
  const search = page.getByRole('searchbox');
  for (const term of ['Akhil', '79024', 'TRF1235']) {
    await search.fill(term);
    await expect(page.locator('.bk-booking')).toHaveCount(1);
    await expect(page.locator('.bk-booking')).toContainText('Akhil');
  }
  await search.fill('');
  await page.getByRole('tab', { name: 'Calendar', exact: true }).click();
  const tuesday = page.locator('[data-calendar-date="2026-09-29"]');
  expect(await tuesday.evaluate((el) => [...el.parentElement.children].indexOf(el) % 7)).toBe(2);
  await expect(tuesday).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.bk-booking')).toHaveCount(6);
  await page.locator('[data-calendar-date="2026-09-30"]').click();
  await expect(page.locator('.bk-booking')).toHaveCount(0);
  await page.getByRole('button', { name: 'Next month' }).click();
  await expect(page.locator('.bk-month-heading')).toContainText('October 2026');
  await page.getByRole('button', { name: 'Previous month' }).click();
  await tuesday.click();
  await page.getByRole('tab', { name: 'Day', exact: true }).click();
  await expect(page.locator('.bk-slot')).toHaveCount(6);
  await expect(page.locator('[data-slot-start="7"]')).toHaveClass(/unpaid/);
  await page.getByRole('tab', { name: 'Afternoon', exact: true }).click();
  await expect(page.locator('.bk-slot')).toHaveCount(5);
  await expect(page.locator('[data-slot-start="16"]')).toContainText('Neha Patel');
  await page.getByRole('tab', { name: 'Evening', exact: true }).click();
  await expect(page.locator('.bk-slot')).toHaveCount(6);
  await expect(page.locator('[data-slot-start="18"]')).toContainText('Vikram Singh');
  await expect(page.locator('[data-slot-start="20"]')).toContainText('Karan Mehta');
  await expect(page.locator('.bk-end-hour')).toHaveText('11 PM');
  await page.getByRole('button', { name: 'Next day' }).click();
  await expect(page.locator('.bk-day-date')).toContainText('30');
  await expect(page.locator('.bk-slot.booked')).toHaveCount(0);
  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await expect(page.getByLabel('Choose booking date')).toHaveValue('2026-09-30');
  await page.getByLabel('Choose booking date').fill('2026-09-29');
  await expect(page.locator('.bk-booking')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('sample add, block, payment, check in and cancellation are synchronized and reject conflicts', async ({
  page,
}) => {
  test.setTimeout(90000);
  const posts = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('supabase')) posts.push(r.url());
  });
  await page.goto(preview('bookings?view=day'));
  await page.getByRole('button', { name: '9:00 AM – 10:00 AM, available', exact: true }).click();
  await page.getByRole('combobox', { name: 'Customer', exact: true }).selectOption('customer-0');
  await page.getByRole('button', { name: 'Check availability & review' }).click();
  await expect(page.getByRole('dialog')).toContainText('Review booking');
  await page.getByRole('button', { name: 'Confirm sample booking' }).click();
  await expect(page.getByRole('dialog')).toContainText('Sample booking added');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('[data-slot-start="9"]')).toContainText('Rohan Sharma');
  await page.getByRole('tab', { name: 'List', exact: true }).click();
  await expect(page.locator('.bk-booking')).toHaveCount(7);
  await page.getByRole('button', { name: 'Block Slot', exact: true }).click();
  await page.getByLabel('Start time').fill('07:00');
  await page.getByLabel('Reason').fill('Maintenance');
  await page.getByRole('button', { name: 'Block Slot in preview' }).click();
  await expect(page.getByRole('dialog')).toContainText('booked, blocked, or unavailable');
  await page.getByLabel('Start time').fill('10:00');
  await page.getByRole('button', { name: 'Block Slot in preview' }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'View booking for Akhil', exact: true }).click();
  await page.getByRole('button', { name: 'Add Payment', exact: true }).click();
  await page.locator('[name=\"verified_receipt\"]').check();
  await page.getByRole('button', { name: 'Confirm Payment', exact: true }).click();
  await page.getByRole('link', { name: 'View Booking Details', exact: true }).click();
  await expect(page.locator('.flow-top')).toContainText('Confirmed');
  await expect(page.locator('.flow-info')).toContainText('Paid');
  await page.getByRole('button', { name: 'Booking actions', exact: true }).click();
  await page.getByRole('button', { name: 'Check In', exact: true }).click();
  await page.getByRole('button', { name: 'Check in', exact: true }).click();
  await expect(page.locator('.flow-reservation')).toContainText('live');
  await page.getByRole('button', { name: 'Cancel Booking', exact: true }).click();
  await page.getByLabel('Cancellation reason').fill('Customer requested cancellation');
  await page.getByRole('button', { name: 'Confirm cancellation', exact: true }).click();
  await expect(page.locator('.flow-reservation')).toContainText('cancelled');
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.locator('.bk-booking')).toHaveCount(6);
  await page.getByRole('tab', { name: 'Day', exact: true }).click();
  await expect(page.locator('[data-slot-start="7"]')).toContainText('Available');
  await expect(page.locator('[data-slot-start="10"]')).toContainText('Blocked');
  expect(posts).toEqual([]);
});

test('live routes keep auth, server errors and scanner navigation', async ({ page }) => {
  await mock(page);
  await page.goto(origin + '/admin/reports');
  await expect(page.locator('.rp-kpi').nth(2)).toContainText('1');
  await expect(page.locator('.rp-kpi').first()).toContainText('₹0');
  await expect(page.locator('.ap-preview-note')).toHaveCount(0);
  await page.getByRole('navigation').getByRole('link', { name: 'Bookings', exact: true }).click();
  await expect(page.locator('.bk-booking')).toContainText('Test Customer');
  await page.route('**/rest/v1/rpc/cancel_reservation', (r) =>
    r.fulfill({ status: 400, json: { message: 'Test cancellation rejected' } }),
  );
  await page.getByRole('button', { name: 'View booking for Test Customer' }).click();
  await page.getByRole('button', { name: 'Cancel Booking', exact: true }).click();
  await page.getByLabel('Cancellation reason').fill('Test cancellation');
  await page.getByRole('button', { name: 'Confirm cancellation' }).click();
  await expect(page.getByRole('dialog')).toContainText('Test cancellation rejected');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Discard changes', exact: true }).click();
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await expect(page.locator('.bk-booking')).toHaveCount(1);
  await page.getByRole('navigation').getByRole('link', { name: 'More', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'More', exact: true })).toBeVisible();
  await page.getByRole('navigation').getByRole('link', { name: 'Scan QR code' }).click();
  await expect(page).toHaveURL(/\/admin\/scanner/);
  await expect(page.locator('body')).not.toContainText('Unable to load this page');
});

test('customer cannot access repaired admin pages', async ({ page }) => {
  await mock(page, 'customer');
  for (const path of ['reports', 'more', 'bookings']) {
    await page.goto(origin + '/admin/' + path);
    await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
  }
});
