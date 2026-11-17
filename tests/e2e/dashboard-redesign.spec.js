import { test, expect } from '@playwright/test';
import { mock } from '../helpers/admin-fixture.js';

const origin = 'http://127.0.0.1:5176';

test('dashboard preview: mobile fit, tabs, details, dates and local slot blocks', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(origin + '/admin/?preview=1');
  await expect(page.locator('.td-stat')).toHaveCount(4);
  for (const width of [375, 390, 393, 414, 430]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const overlaps = await page.locator('.td-stat').evaluateAll((cards) =>
      cards.some((card) => {
        const value = card.querySelector('strong').getBoundingClientRect();
        const arrow = card.lastElementChild.getBoundingClientRect();
        return value.right > arrow.left + 1;
      }),
    );
    expect(overlaps, 'KPI values fit at ' + width).toBe(false);
  }
  await page.getByRole('tab', { name: 'Ongoing (0)' }).click();
  await expect(page.getByRole('tabpanel')).toContainText('No ongoing bookings');
  await page.getByRole('tab', { name: 'Completed (0)' }).click();
  await expect(page.locator('.td-timeline-row')).toHaveCount(0);
  await page.getByRole('tab', { name: 'Upcoming (6)' }).click();
  await page.locator('.td-timeline-row').first().click();
  await expect(page.locator('.op-person')).toContainText('Rohan Sharma');
  await page.getByRole('link', { name: 'Back', exact: true }).click();
  await page.getByRole('button', { name: '01:00 PM, available', exact: true }).click();
  await page.getByRole('button', { name: 'Block Slot', exact: true }).click();
  await page.getByLabel('Start time').fill('13:00');
  await page.getByLabel('Reason').fill('Pitch care');
  await page.getByRole('button', { name: 'Block Slot in preview' }).click();
  await page.getByRole('navigation').getByRole('link', { name: 'Today', exact: true }).click();
  await expect(page.getByRole('button', { name: '01:00 PM, blocked', exact: true })).toBeVisible();
  await page.getByLabel('Dashboard booking date').fill('2026-09-30');
  await expect(page.getByRole('tabpanel')).toContainText('No upcoming bookings');
  await expect(page.locator('.td-stat').nth(1)).toContainText('0');
  expect(errors).toEqual([]);
});

test('revenue preview switches metrics and never submits a real payment', async ({ page }) => {
  const writes = [];
  page.on('request', (r) => {
    if (r.method() === 'POST' && r.url().includes('supabase')) writes.push(r.url());
  });
  await page.goto(origin + '/admin/?preview=1&screen=revenue');
  await expect(page.locator('.td-revenue-number')).toContainText('8,400');
  await page.getByRole('tab', { name: 'Booked Value' }).click();
  await expect(page.locator('.td-revenue-number')).toContainText('12,000');
  await page.getByRole('tab', { name: 'Collected', exact: true }).click();
  await page.getByRole('button', { name: 'Collect', exact: true }).first().click();
  await expect(page.getByRole('dialog')).toContainText('No real payment is processed');
  await page.getByLabel('UPI',{exact:false}).check();
  await page.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', {name:'Discard changes',exact:true}).click();
  expect(writes).toEqual([]);
  for (const width of [375, 390, 393, 414, 430]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
  await page.getByRole('link', { name: 'Today', exact: true }).last().click();
  await expect(page.locator('.td-stats')).toBeVisible();
});

test('signed-in dashboard renders API data and records only a confirmed collection', async ({
  page,
}) => {
  await mock(page);
  await page.goto(origin + '/admin/');
  await expect(page.locator('.td-stats')).toContainText('₹0');
  await expect(page.locator('.td-stat').nth(1)).toContainText('₹500');
  await expect(page.locator('.td-preview-note')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '08:00 PM, booked', exact: true })).toBeVisible();
  await page.goto(origin + '/admin/revenue');
  await expect(page.locator('.td-recent')).toContainText('Test Customer');
  let payload;
  await page.route('**/rest/v1/rpc/record_collection', (route) => {
    payload = route.request().postDataJSON();
    return route.fulfill({ status: 400, json: { message: 'Test payment rejected' } });
  });
  await page.getByRole('button', { name: 'Collect', exact: true }).click();
  expect(payload).toBeUndefined();
  await page.getByLabel('UPI',{exact:false}).check();
  await page.locator('[name=\"verified_receipt\"]').check();
  await page.getByRole('button', { name: 'Confirm Payment' }).click();
  await expect(page.getByRole('dialog')).toContainText('Test payment rejected');
  expect(payload.p_method).toBe('upi');
  expect(payload.p_claim).toBe(false);
});

test('revenue screen continues to reject customer access', async ({ page }) => {
  await mock(page, 'customer');
  await page.goto(origin + '/admin/revenue');
  await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
  await expect(page.locator('.td-summary')).toHaveCount(0);
});
