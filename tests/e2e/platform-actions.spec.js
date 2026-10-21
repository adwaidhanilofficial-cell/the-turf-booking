import { test, expect } from '@playwright/test';
import { mock, tables, customer } from '../helpers/admin-fixture.js';
import { indiaToday, addDays } from '../../src/lib/booking.js';
const origin = 'http://127.0.0.1:5176';
test('reservation RPC gates progress, celebration and customer-only confirmation', async ({
  page,
}) => {
  test.setTimeout(60000);
  await mock(page, 'customer');
  const draft = {
    date: addDays(indiaToday(), 2),
    hours: [20],
    customer: {
      name: 'Test Customer',
      phone: '9876543210',
      location: '678682',
      email: '',
      players: 10,
    },
    requestId: '20000000-0000-4000-8000-000000000001',
  };
  await page.addInitScript(
    (d) => sessionStorage.setItem('turf.booking.draft.v1', JSON.stringify(d)),
    draft,
  );
  await page.route('**/rpc/get_booked_hours', (r) => r.fulfill({ json: [] }));
  let release;
  const held = new Promise((resolve) => (release = resolve));
  let created = false;
  await page.route('**/rpc/create_customer_booking', async (r) => {
    await held;
    created = true;
    await r.fulfill({
      json: { ...tables.bookings[0], id: draft.requestId, booking_date: draft.date },
    });
  });
  const urls = [];
  page.on('framenavigated', (f) => {
    if (f === page.mainFrame()) urls.push(f.url());
  });
  await page.goto(origin + '/booking-checking/');
  await expect(page.locator('.booking-step.is-current')).toContainText('Creating reservation');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  expect(created).toBe(false);
  expect(await page.evaluate(() => sessionStorage.getItem('turf.booking.receipt.v1'))).toBeNull();
  await expect(page.locator('.booking-success')).toHaveCount(0);
  release();
  await expect(page.locator('.booking-success')).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page).toHaveURL(/06-booking-confirmed\.html$/, { timeout: 15000 });
  await expect(page.locator('[data-booking="customerName"]').first()).toHaveText('Test Customer');
  expect(urls.some((u) => new URL(u).pathname.startsWith('/admin'))).toBe(false);
});
test('server failure never celebrates or confirms; reduced motion still confirms safely', async ({
  page,
}) => {
  await mock(page, 'customer');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const draft = {
    date: addDays(indiaToday(), 2),
    hours: [20],
    customer: {
      name: 'Test Customer',
      phone: '9876543210',
      location: '678682',
      email: '',
      players: 10,
    },
    requestId: '20000000-0000-4000-8000-000000000002',
  };
  await page.addInitScript(
    (d) => sessionStorage.setItem('turf.booking.draft.v1', JSON.stringify(d)),
    draft,
  );
  await page.route('**/rpc/get_booked_hours', (r) => r.fulfill({ json: [] }));
  await page.route('**/rpc/create_customer_booking', (r) =>
    r.fulfill({ status: 409, json: { code: '23505', message: 'Slot conflict' } }),
  );
  await page.goto(origin + '/booking-checking/');
  await expect(page.locator('.booking-title h1')).toHaveText('Booking not confirmed');
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  await expect(page.locator('.booking-success')).toHaveCount(0);
  await page.route('**/rpc/create_customer_booking', (r) =>
    r.fulfill({ json: { ...tables.bookings[0], id: draft.requestId, booking_date: draft.date } }),
  );
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page).toHaveURL(/06-booking-confirmed\.html$/, { timeout: 15000 });
});
test('customer auth ignores a stale admin return path and admin URLs never request bookings', async ({
  page,
}) => {
  await mock(page, 'customer');
  await page.addInitScript(() => sessionStorage.setItem('turf.after-login', '/admin/reports'));
  await page.goto(origin + '/auth/');
  await expect(page).toHaveURL(origin + '/profile/');
  for (const path of ['', 'reports', 'more', 'customers/' + customer]) {
    const requests = [];
    const listener = (r) => {
      if (r.url().includes('/rest/v1/bookings')) requests.push(r.url());
    };
    page.on('request', listener);
    await page.goto(origin + '/admin/' + path);
    await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
    expect(requests).toEqual([]);
    page.off('request', listener);
  }
});
test('support and policy edits persist and are read by customer pages', async ({ page }) => {
  await mock(page);
  let support = { ...tables.support_settings[0] };
  let policy = { ...tables.policy_documents[0] };
  await page.route('**/rest/v1/support_settings*', async (r) => {
    if (r.request().method() !== 'GET') support = { ...support, ...r.request().postDataJSON() };
    await r.fulfill({
      json: r.request().headers().accept?.includes('vnd.pgrst.object') ? support : [support],
    });
  });
  await page.route('**/rest/v1/policy_documents*', async (r) => {
    if (r.request().method() !== 'GET') policy = { ...policy, ...r.request().postDataJSON() };
    await r.fulfill({
      json: r.request().headers().accept?.includes('vnd.pgrst.object') ? policy : [policy],
    });
  });
  await page.goto(origin + '/admin/support');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Support phone').fill('9876543210');
  await page.getByLabel('Support email').fill('support@example.test');
  await page.getByLabel('Help message').fill('Call us for booking assistance.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.a-content')).toContainText('support@example.test');
  await page.goto(origin + '/');
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.getByRole('button', { name: 'Help & Support' }).click();
  await expect(page.locator('.dialog-body')).toContainText('Call us for booking assistance.');
  await expect(page.locator('.dialog-body a[href="mailto:support@example.test"]')).toBeVisible();
  await page.goto(origin + '/admin/policies');
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Content').fill('Updated booking terms from the venue.');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await page.goto(origin + '/policies/?slug=terms-and-conditions');
  await expect(page.locator('.policy-content')).toHaveText('Updated booking terms from the venue.');
});
test('pricing saves the duration and weekly schedule through the existing atomic RPC', async ({
  page,
}) => {
  await mock(page);
  let payload;
  await page.route('**/rpc/save_pricing', async (r) => {
    payload = r.request().postDataJSON();
    await r.fulfill({ json: null });
  });
  await page.goto(origin + '/admin/pricing');
  await page.locator('input[name="slot_duration_minutes"][value="30"]').check({ force: true });
  await page.locator('input[name="open_1"]').fill('07:00');
  await page.getByRole('button', { name: 'Apply to All' }).click();
  await page.getByRole('button', { name: 'Save Changes' }).click();
  await expect(page.locator('#app-status')).toHaveText('Pricing and availability saved.');
  expect(payload.p_settings.slot_duration_minutes).toBe(30);
  expect(payload.p_hours.every((h) => h.open_time === '07:00')).toBe(true);
});
test('customer photo upload/delete uses storage and owned records', async ({ page }) => {
  await mock(page, 'customer');
  let photos = [];
  const storage = [];
  await page.route('**/rest/v1/gameplay_photos*', async (r) => {
    const req = r.request();
    if (req.method() === 'POST') photos = [{ id: 'photo-own', ...req.postDataJSON() }];
    if (req.method() === 'DELETE') photos = [];
    await r.fulfill({ json: photos });
  });
  await page.route('**/storage/v1/**', async (r) => {
    storage.push(r.request().method());
    if (r.request().url().includes('/sign/'))
      await r.fulfill({ json: { signedURL: '/object/public/gameplay-photos/photo.jpg' } });
    else if (r.request().method() === 'GET')
      await r.fulfill({ path: 'public/assets/images/admin-venue.jpg', contentType: 'image/jpeg' });
    else await r.fulfill({ json: { Key: 'photo-own' } });
  });
  await page.goto(origin + '/profile/');
  await page.locator('#gameplay-file').setInputFiles('public/assets/images/admin-venue.jpg');
  await expect(page.locator('[data-photo="photo-own"]')).toBeVisible();
  expect(photos[0].customer_id).toBe(customer);
  expect(photos[0].storage_path).toMatch(new RegExp('^' + customer + '/'));
  await page.locator('[data-photo="photo-own"]').click();
  await page.getByRole('button', { name: 'Delete photo', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.a-gallery')).toContainText('No gameplay photos yet.');
  expect(storage).toContain('DELETE');
});

test('My Bookings filters upcoming, completed and cancelled with payment labels', async ({
  page,
}) => {
  await mock(page, 'customer');
  const base = tables.bookings[0];
  await page.route('**/rest/v1/bookings*', (r) =>
    r.fulfill({
      json: [
        {
          ...base,
          id: 'future01-0000-4000-8000-000000000001',
          booking_date: addDays(indiaToday(), 2),
        },
        {
          ...base,
          id: 'past0001-0000-4000-8000-000000000001',
          booking_date: addDays(indiaToday(), -2),
          payment_status: 'paid',
        },
        {
          ...base,
          id: 'cancel01-0000-4000-8000-000000000001',
          status: 'cancelled',
          payment_status: 'refunded',
        },
      ],
    }),
  );
  await page.goto(origin + '/');
  await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await page.getByText('My Bookings', { exact: true }).click();
  await expect(page.locator('.dialog-body')).toContainText('TURF-FUTURE01');
  await expect(page.locator('.dialog-body')).not.toContainText('TURF-PAST0001');
  await page.locator('.my-bookings-filters').getByRole('button', { name: 'Completed' }).click();
  await expect(page.locator('.dialog-body')).toContainText('TURF-PAST0001');
  await expect(page.locator('.dialog-body')).toContainText('Paid');
  await page.locator('.my-bookings-filters').getByRole('button', { name: 'Cancelled' }).click();
  await expect(page.locator('.dialog-body')).toContainText('TURF-CANCEL01');
  await expect(page.locator('.dialog-body')).toContainText('Refunded');
});

test('admin can moderate customer photos but cannot upload into their gallery', async ({
  page,
}) => {
  await mock(page);
  let photos = [
    { id: 'moderate-photo', customer_id: customer, storage_path: customer + '/photo.jpg' },
  ];
  let deletedStorage = false;
  await page.route('**/rest/v1/gameplay_photos*', (r) => {
    if (r.request().method() === 'DELETE') photos = [];
    return r.fulfill({ json: photos });
  });
  await page.route('**/storage/v1/**', (r) => {
    if (r.request().url().includes('/sign/'))
      return r.fulfill({ json: { signedURL: '/object/public/gameplay-photos/photo.jpg' } });
    if (r.request().method() === 'DELETE') {
      deletedStorage = true;
      return r.fulfill({ json: [] });
    }
    return r.fulfill({ path: 'public/assets/images/admin-venue.jpg', contentType: 'image/jpeg' });
  });
  await page.goto(origin + '/admin/customers/' + customer);
  await expect(page.getByRole('button', { name: 'Upload Photos' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Customer actions', exact: true }).click();
  await page.getByRole('button', { name: 'Gameplay Photos', exact: true }).click();
  await page.locator('[data-photo="moderate-photo"]').click();
  await page.getByRole('button', { name: 'Delete photo', exact: true }).click();
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Customer actions', exact: true }).click();
  await page.getByRole('button', { name: 'Gameplay Photos', exact: true }).click();
  await expect(page.locator('.a-gallery')).toContainText('No gameplay photos yet.');
  expect(deletedStorage).toBe(true);
});

test('historical confirmation uses live venue, receipt status and original slot duration', async ({
  page,
}) => {
  await mock(page, 'customer');
  const receipt = {
    id: '10000000-0000-4000-8000-000000000001',
    reference: 'TURF-10000000',
    date: indiaToday(),
    hours: [18, 18.5],
    slotDuration: 30,
    durationMinutes: 60,
    amount: 500,
    status: 'cancelled',
    paymentStatus: 'refunded',
    customer: {
      name: 'Test Customer',
      phone: '9876543210',
      email: '',
      location: '678682',
      players: 10,
    },
    demo: false,
  };
  await page.addInitScript(
    (d) => sessionStorage.setItem('turf.booking.receipt.v1', JSON.stringify(d)),
    receipt,
  );
  await page.goto(origin + '/booking-confirmed/');
  await expect(page.locator('[data-confirmation-title]')).toHaveText('Booking cancelled');
  await expect(page.locator('[data-booking="destinationName"]').first()).toHaveText('The Turf');
  await expect(page.locator('[data-booking="destinationLocality"]').first()).toHaveText(
    tables.venues[0].address,
  );
  await expect(page.locator('[data-booking="timeDisplay"]').first()).toHaveText('6:00–7:00 PM');
  await expect(page.locator('[data-booking="paymentLabel"]').first()).toContainText('Refunded');
});
