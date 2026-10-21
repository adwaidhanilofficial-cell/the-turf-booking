import { selectKeralaLocation } from '../helpers/kerala-location.js';
import { test, expect } from '@playwright/test';
import { indiaToday, addDays } from '../../src/lib/booking.js';

async function selectSlots(page) {
  await page.goto('/date-time/');
  await page.getByLabel('Select custom date').fill(addDays(indiaToday(), 1));
  await page.locator('[data-period="evening"]').click();
  await expect(page.locator('#slots-grid')).not.toHaveAttribute('aria-busy', 'true');
  // The original screen automatically chooses its first available hour.
  for (const button of await page.locator('#slots-grid button[aria-pressed="true"]').all())
    await button.click();
  await page.locator('[data-hour="20"]').click();
  await page.locator('[data-hour="21"]').click();
  // Clear any automatically selected slot from a different period.
  await page.evaluate(() => {
    const key = 'turf.booking.draft.v1';
    const draft = JSON.parse(sessionStorage.getItem(key));
    if (draft.hours.some((h) => h !== 20 && h !== 21))
      throw new Error('Unexpected hidden slot selection');
  });
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await expect(page).toHaveURL(/customer-details\/$/);
}

test('the original pages complete the requested booking flow', async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  await expect(page.locator('.home')).toBeVisible();
  await expect(page.locator('.hero-curve')).toHaveCount(1);
  await page.getByRole('button', { name: 'Check Availability', exact: true }).click();
  await expect(page).toHaveURL(/date-time\/$/);
  await selectSlots(page);
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await expect(page).toHaveURL(/customer-details\/$/);
  await page.getByLabel('Full name').fill('Test Player');
  await page.getByLabel('Mobile number').fill('9876543210');
  await selectKeralaLocation(page);
  await page.getByLabel('Email (optional)').fill('player@example.com');
  await page.getByRole('button', { name: 'Increase player count' }).click();
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await expect(page).toHaveURL(/review-booking\/$/);
  await expect(page.locator('[data-bind="amount"]')).toHaveText('₹1,000');
  await expect(page.locator('[data-review-slots] > div')).toHaveCount(2);
  await page.getByRole('button', { name: 'Go back', exact: true }).click();
  await expect(page.getByLabel('Full name')).toHaveValue('Test Player');
  await page.getByLabel('Full name').fill('Edited Player');
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Confirm Booking', exact: true }).click();
  await expect(page).toHaveURL(/06-booking-confirmed\.html$/, { timeout: 15000 });
  await expect(page.locator('[data-confirmation-title]')).toHaveText('Demo booking confirmed!');
  await expect(page.locator('[data-booking="customerName"]').first()).toHaveText('Edited Player');
  await expect(page.locator('[data-booking="players"]')).toHaveText('11');
  await expect(page.locator('[data-booking="amountDisplay"]')).toHaveText('₹1,000');
  await expect(page.locator('[data-qr]')).toHaveAttribute('src', /^data:image\//);
  await page.getByRole('button', { name: 'Save Booking Pass' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download pass image' }).click();
  expect((await download).suggestedFilename()).toMatch(/booking-pass\.png$/);
  await page.reload();
  await expect(page.locator('[data-confirmation-title]')).toHaveText('Demo booking confirmed!');
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('turf.demo.reservations.v1')).length),
  ).toBe(1);
  await page.goto('/date-time/');
  await page.getByLabel('Select custom date').fill(addDays(indiaToday(), 1));
  await page.locator('[data-period="evening"]').click();
  await expect(page.locator('[data-hour="20"]')).toBeDisabled();
  expect(errors).toEqual([]);
});

test('route guards, editing slots, and refresh preserve the original flow', async ({ page }) => {
  await page.goto('/review-booking/');
  await expect(page).toHaveURL(/date-time\/$/);
  await selectSlots(page);
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page).toHaveURL(/date-time\/$/);
  await expect(page.locator('[data-hour="20"]')).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('[data-hour="21"]')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('original mobile proportions and existing gallery dialog remain intact', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('.hero')).toHaveCSS('height', '273px');
  await expect(page.locator('.home')).toHaveCSS('max-width', '430px');
  await expect(page.locator('.site-header')).toHaveCount(0);
  await page.getByRole('button', { name: 'View Gallery' }).click();
  await expect(page.locator('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('dialog')).not.toBeVisible();
  await page.goto('/date-time/');
  await expect(page.locator('header')).toHaveCSS('height', '280px');
  await expect(page.locator('[data-purpose="sticky-checkout-drawer"]')).toHaveCSS(
    'position',
    'fixed',
  );
});
