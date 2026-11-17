import { selectKeralaLocation } from '../helpers/kerala-location.js';
import { test, expect } from '@playwright/test';
import { indiaToday, addDays } from '../../src/lib/booking.js';
import { captureBookingSuccess, bookingSuccess } from '../helpers/booking-transition.js';
const key = 'turf.booking.draft.v1';
async function setup(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/date-time/');
  await expect(page.locator('[data-purpose="sticky-checkout-drawer"]')).toBeHidden();
  await page.getByLabel('Select custom date').fill(addDays(indiaToday(), 2));
  await page.locator('[data-period="evening"]').click();
  await page.locator('[data-hour="20"]').click();
  await expect(page.locator('[data-purpose="sticky-checkout-drawer"]')).toBeVisible();
  await page.locator('[data-hour="20"]').click();
  await expect(page.locator('[data-purpose="sticky-checkout-drawer"]')).toBeHidden();
  await page.locator('[data-hour="20"]').click();
  await page.getByRole('button', { name: 'Continue', exact: true }).click();
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
  await expect(page.locator('#error-location')).toContainText('location');
  await page.getByLabel('Full name').fill('Flow Test');
  await page.getByLabel('Mobile number').fill('9876543210');
  await selectKeralaLocation(page);
  await page.locator('#btn-increment').scrollIntoViewIfNeeded();
  const footer = page.locator('[data-purpose="sticky-booking-bar"]');
  await expect(footer).toHaveCSS('position', 'fixed');
  const box = await footer.boundingBox();
  expect(Math.abs(box.y + box.height - page.viewportSize().height)).toBeLessThan(2);
  const count = await page.locator('#btn-increment').boundingBox();
  expect(count.y + count.height).toBeLessThan(box.y);
  await page.screenshot({ path: 'docs/verification/customer-details-updated.png', fullPage: true });
  await page.getByRole('button', { name: 'Review booking', exact: true }).click();
}
test('sticky footers, payment, processing, route pins and bounded gestures', async ({
  page,
  context,
}) => {
  test.setTimeout(60000);
  await captureBookingSuccess(page);
  await context.route('https://maps.app.goo.gl/**', (r) =>
    r.fulfill({ body: 'Map destination link verified' }),
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.TURF_MAP_CONFIG = {
      geocode: async (address) => ({ lat: 10.5922019, lng: 76.4840809, approximate: true }),
      route: async (origin, destination) => ({
        coordinates: [
          [origin.lng, origin.lat],
          [76.475, 10.603],
          [destination.lng, destination.lat],
        ],
      }),
    };
  });
  await setup(page);
  await expect(page.locator('[data-purpose="review-booking-footer"]')).toHaveCSS(
    'position',
    'fixed',
  );
  const popup = context.waitForEvent('page');
  await page.locator('[data-venue-action]').click();
  const maps = await popup;
  await maps.waitForURL(/maps\.app\.goo\.gl|google\./);
  await maps.close();
  await page.locator('[data-payment-action]').click();
  await expect(page.locator('#review-modal')).toBeVisible();
  await expect(page.locator('[data-payment-total]')).toHaveText('₹500');
  await expect(page.locator('[data-call-turf]')).toBeVisible();
  await page.screenshot({ path: 'docs/verification/payment-popup.png' });
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.locator('#review-modal')).toBeHidden();
  await page.getByRole('link', { name: 'Terms & Conditions' }).click();
  await expect(page.locator('#review-dialog-title')).toHaveText('Terms & Conditions');
  await page.keyboard.press('Escape');
  // Hold the existing reservation lock in another tab, proving confirmation waits
  // for actual creation rather than a timer or optimistic navigation.
  const lock = await context.newPage();
  await lock.goto('/');
  await lock.evaluate(() => {
    navigator.locks.request(
      'turf-demo-booking',
      () =>
        new Promise((resolve) => {
          window.release = resolve;
        }),
    );
  });
  await page.getByRole('button', { name: 'Confirm Booking', exact: true }).click();
  await expect(page).toHaveURL(/booking-checking\/$/);
  await expect(page.locator('.booking-title')).toContainText('Checking');
  await page.screenshot({ path: 'docs/verification/booking-checking.png', fullPage: true });
  expect(await page.evaluate(() => sessionStorage.getItem('turf.booking.receipt.v1'))).toBeNull();
  await page.reload();
  await expect(page).toHaveURL(/booking-checking\/$/);
  await lock.evaluate(() => window.release());
  await lock.close();
  await expect(page).toHaveURL(/06-booking-confirmed\.html$/, { timeout: 15000 });
  expect(await bookingSuccess(page)).toEqual({
    title: 'Booking Confirmed!',
    stepsComplete: true,
    noProgressbar: true,
    position: 'fixed',
    fullViewport: true,
  });
  await expect(page.locator('[data-booking="startingLabel"]')).toHaveText('Kunnamkulam, Thrissur, Kerala');
  await expect(page.locator('.tc-marker-customer')).toBeVisible();
  await expect(page.locator('.tc-marker-destination')).toBeVisible();
  await expect(page.locator('#turf-confirmation')).toHaveAttribute('data-route', 'road', {
    timeout: 15000,
  });
  await page.screenshot({ path: 'docs/verification/map-initial.png' });
  const initial = await page.evaluate(() => window.TurfBooking.getMapState());
  expect(initial.routeVisible).toBe(true);
  expect(initial.minZoom).toBeLessThan(initial.zoom);
  await page.mouse.move(190, 190);
  await page.mouse.wheel(0, 10000);
  await expect
    .poll(() => page.evaluate(() => window.TurfBooking.getMapState().zoom))
    .toBe(initial.minZoom);
  await page.mouse.wheel(0, -1000);
  await expect
    .poll(() => page.evaluate(() => window.TurfBooking.getMapState().zoom))
    .toBeGreaterThan(initial.minZoom);
  await page.mouse.move(190, 190);
  await page.mouse.down();
  await page.mouse.move(1500, 1000, { steps: 20 });
  await page.mouse.up();
  await expect
    .poll(() =>
      page.evaluate(() => {
        const s = window.TurfBooking.getMapState();
        return s.center.lat >= s.bounds._southWest.lat && s.center.lat <= s.bounds._northEast.lat && s.center.lng >= s.bounds._southWest.lng && s.center.lng <= s.bounds._northEast.lng;
      }),
    )
    .toBe(true);
  await page.screenshot({ path: 'docs/verification/map-restricted.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
test('conflicting reservation stays on checking with recovery and preserves customer', async ({
  page,
}) => {
  await setup(page);
  await page.evaluate((k) => {
    const d = JSON.parse(sessionStorage.getItem(k));
    localStorage.setItem(
      'turf.demo.reservations.v1',
      JSON.stringify([{ date: d.date, hours: d.hours, id: 'someone-else' }]),
    );
  }, key);
  await page.getByRole('button', { name: 'Confirm Booking', exact: true }).click();
  await expect(page).toHaveURL(/booking-checking\/$/);
  await expect(page.locator('.booking-title h1')).toHaveText('Booking not confirmed');
  await expect(page.locator('.booking-success')).toHaveCount(0);
  await expect(page.locator('[role="progressbar"]')).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('turf.booking.receipt.v1'))).toBeNull();
  await page.getByRole('button', { name: 'Choose another slot' }).click();
  await expect(page).toHaveURL(/date-time\/$/);
  expect(
    await page.evaluate((k) => JSON.parse(sessionStorage.getItem(k)).customer.location, key),
  ).toBe('Kunnamkulam, Thrissur, Kerala');
});
