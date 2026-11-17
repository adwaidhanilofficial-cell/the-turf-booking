import { selectKeralaLocation } from '../helpers/kerala-location.js';
import { test, expect } from '@playwright/test';
import { mock, tables } from '../helpers/admin-fixture.js';
import { indiaToday, addDays } from '../../src/lib/booking.js';
import { captureBookingSuccess, bookingSuccess } from '../helpers/booking-transition.js';

const origin = 'http://127.0.0.1:5176';
for (const role of ['customer', 'admin']) {
  test(`complete customer journey stays customer-facing with a ${role} session`, async ({
    page,
  }) => {
    test.setTimeout(120000);
    await mock(page, role);
    await captureBookingSuccess(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route('**/rpc/get_booked_hours', (r) => r.fulfill({ json: [] }));
    let requests = 0;
    let submitted;
    await page.route('**/rpc/create_customer_booking', async (r) => {
      requests++;
      submitted = r.request().postDataJSON();
      await r.fulfill({
        json: {
          ...tables.bookings[0],
          id: submitted.p_id,
          customer_name: submitted.p_name,
          customer_location: submitted.p_location,
          booking_date: submitted.p_date,
          hours: submitted.p_hours,
          players: submitted.p_players,
        },
      });
    });
    // Deliberately leave an admin URL earlier in this tab's history.
    await page.goto(origin + '/admin/');
    await expect(
      page.getByRole('heading', { name: role === 'admin' ? /Good/ : 'Admin Login' }),
    ).toBeVisible();
    const urls = [],
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('framenavigated', (f) => {
      if (f === page.mainFrame()) urls.push(new URL(f.url()).pathname);
    });
    await page.goto(origin + '/');
    await page.getByRole('button', { name: 'Check Availability', exact: true }).click();
    await page.getByLabel('Select custom date').fill(addDays(indiaToday(), 2));
    await page.locator('[data-period="evening"]').click();
    await page.locator('[data-hour="20"]').click();
    await page.getByRole('button', { name: 'Continue', exact: true }).click();
    await page.getByLabel('Full name').fill('Post Review Test');
    await page.getByLabel('Mobile number').fill('9876543210');
    await selectKeralaLocation(page);
    await page.getByRole('button', { name: 'Review booking', exact: true }).click();
    await page.getByRole('button', { name: 'Confirm Booking', exact: true }).click();
    await expect(page).toHaveURL(/booking-checking\/$/);
    await expect(page).toHaveURL(/06-booking-confirmed\.html$/, { timeout: 15000 });
    expect(await bookingSuccess(page)).toEqual({
      title: 'Booking Confirmed!',
      stepsComplete: true,
      noProgressbar: true,
      position: 'fixed',
      fullViewport: true,
    });
    await expect(page.locator('[data-booking="customerName"]').first()).toHaveText(
      'Post Review Test',
    );
    const receipt = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem('turf.booking.receipt.v1')),
    );
    expect(receipt.id).toBe(submitted.p_id);
    expect(receipt.customer.location).toBe('Kunnamkulam, Thrissur, Kerala');
    expect(receipt.hours).toEqual([20]);
    await page.reload();
    await expect(page.locator('[data-booking="customerName"]').first()).toHaveText(
      'Post Review Test',
    );
    await page.goBack();
    await expect(page).toHaveURL(/review-booking\/$/);
    await page.getByRole('button', { name: 'Confirm Booking', exact: true }).click();
    await expect(page).toHaveURL(/06-booking-confirmed\.html$/, { timeout: 15000 });
    expect(requests).toBe(1);
    expect(urls.some((u) => u.startsWith('/admin'))).toBe(false);
    // The confirmation header's Back must not follow arbitrary prior history.
    await page.goto(origin + '/admin/');
    urls.length = 0;
    await page.goto(origin + '/booking-confirmed/');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(origin + '/');
    expect(urls.some((u) => u.startsWith('/admin'))).toBe(false);
    expect(errors).toEqual([]);
  });
}

test('distant customer cannot widen the map; wheel, keyboard and pinch respect local limits', async ({
  page,
  context,
}, testInfo) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'turf.booking.receipt.v1',
      JSON.stringify({
        id: '20000000-0000-4000-8000-000000000009',
        reference: 'TURF-MAP-TEST',
        date: '2026-10-01',
        hours: [20],
        amount: 500,
        slotDuration: 60,
        customer: {
          name: 'Map Test',
          phone: '9876543210',
          players: 10,
          location: 'Far away',
          coordinates: { lat: 28.61, lng: 77.21 },
        },
      }),
    );
    window.TURF_MAP_CONFIG = {
      route: async (from, to) => ({
        coordinates: [
          [from.lng, from.lat],
          [to.lng, to.lat],
        ],
      }),
    };
  });
  await page.goto('/booking-confirmed/');
  const state = () => page.evaluate(() => window.TurfBooking.getMapState());
  await expect.poll(async () => (await state()).routeVisible).toBe(true);
  await page.getByRole('button', { name: 'Map options: fit both locations' }).click();
  const initial = await state();
  expect(initial.zoom).toBeGreaterThan(initial.minZoom);
  expect(initial.routeVisible).toBe(true);
  expect(initial.minZoom).toBeGreaterThanOrEqual(0);
  await page.mouse.move(190, 190);
  await page.mouse.wheel(0, 10000);
  await expect.poll(async () => (await state()).zoom).toBe(initial.minZoom);
  await page.mouse.wheel(0, -1000);
  await expect.poll(async () => (await state()).zoom).toBeGreaterThan(initial.minZoom);
  await page.locator('#tc-live-map').focus();
  await page.keyboard.press('-');
  expect((await state()).zoom).toBeGreaterThanOrEqual(initial.minZoom);
  if (testInfo.project.name === 'mobile') {
    const cdp = await context.newCDPSession(page);
    async function pinch(start, finish) {
      const touches = (d) => [
        { x: 195 - d, y: 190, id: 0 },
        { x: 195 + d, y: 190, id: 1 },
      ];
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: touches(start),
      });
      for (let i = 1; i <= 10; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: touches(start + ((finish - start) * i) / 10),
        });
        await page.evaluate(() => new Promise(requestAnimationFrame));
        expect((await state()).zoom).toBeGreaterThanOrEqual(initial.minZoom);
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    await pinch(100, 8);
    await expect.poll(async () => (await state()).zoom).toBe(initial.minZoom);
    await pinch(12, 100);
    await expect.poll(async () => (await state()).zoom).toBeGreaterThan(initial.minZoom);
    await pinch(140, 5);
    await expect.poll(async () => (await state()).zoom).toBe(initial.minZoom);
    await cdp.detach();
  }
  await page.getByRole('button', { name: 'Map options: fit both locations' }).click();
  expect((await state()).routeVisible).toBe(true);
  await page.screenshot({
    path: `docs/verification/map-local-limits-${testInfo.project.name}.png`,
  });
});
