import { test, expect } from '@playwright/test';
import { mock, tables } from '../helpers/admin-fixture.js';
import { indiaToday, addDays } from '../../src/lib/booking.js';

function guestDraft() {
  return {
    date: addDays(indiaToday(), 2),
    hours: [20],
    customer: { name: 'Guest Test', phone: '9876543210', location: '678682', players: 10 },
    requestId: '20000000-0000-4000-8000-000000000010',
  };
}

test('signed-out customer silently signs in as guest and never visits auth or admin', async ({
  page,
}) => {
  test.setTimeout(60000);
  await mock(page, 'customer', { seedSession: false });
  const draft = guestDraft();
  await page.addInitScript((value) => {
    // A fresh browser context starts signed out; preserve the guest session across navigation.
    sessionStorage.setItem('turf.booking.draft.v1', JSON.stringify(value));
  }, draft);
  await page.route('**/rpc/get_booked_hours', (r) => r.fulfill({ json: [] }));
  const user = {
    ...tables.profiles[0],
    id: '20000000-0000-4000-8000-000000000012',
    is_anonymous: true,
  };
  const token = [
    Buffer.from(JSON.stringify({ alg: 'HS256' })).toString('base64url'),
    Buffer.from(
      JSON.stringify({
        sub: user.id,
        exp: Math.floor(Date.now() / 1000) + 3600,
        role: 'authenticated',
        is_anonymous: true,
      }),
    ).toString('base64url'),
    'test',
  ].join('.');
  let guestSignIns = 0;
  await page.route('**/auth/v1/signup*', (r) => {
    guestSignIns++;
    return r.fulfill({
      json: {
        access_token: token,
        refresh_token: 'guest-test',
        token_type: 'bearer',
        expires_in: 3600,
        user,
      },
    });
  });
  await page.route('**/rpc/create_customer_booking', (r) =>
    r.fulfill({ json: { ...tables.bookings[0], id: draft.requestId, booking_date: draft.date } }),
  );
  const paths = [];
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) paths.push(new URL(f.url()).pathname);
  });
  await page.goto('http://127.0.0.1:5176/review-booking/');
  await page.getByRole('button', { name: 'Confirm Booking', exact: true }).click();
  await expect(page).toHaveURL(/booking-checking\/$/);
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page.locator('.booking-success h1')).toHaveText('Booking Confirmed!');
  await expect(page).toHaveURL(/06-booking-confirmed\.html$/);
  expect(guestSignIns).toBe(1);
  expect(paths.some((p) => p.startsWith('/admin') || p === '/auth/')).toBe(false);
});

test('guest session failure stays on checking without showing success', async ({ page }) => {
  await mock(page, 'customer', { seedSession: false });
  await page.addInitScript((draft) => {
    // A fresh browser context starts signed out; preserve the guest session across navigation.
    sessionStorage.setItem('turf.booking.draft.v1', JSON.stringify(draft));
  }, guestDraft());
  await page.route('**/rpc/get_booked_hours', (r) => r.fulfill({ json: [] }));
  await page.route('**/auth/v1/signup*', (r) =>
    r.fulfill({
      status: 403,
      json: { code: 'anonymous_provider_disabled', msg: 'Anonymous sign-ins are disabled' },
    }),
  );
  await page.goto('http://127.0.0.1:5176/booking-checking/');
  await expect(page.locator('.booking-title h1')).toHaveText('Booking not confirmed');
  await expect(page).toHaveURL(/booking-checking\/$/);
  await expect(page.locator('.booking-success')).toHaveCount(0);
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
});
