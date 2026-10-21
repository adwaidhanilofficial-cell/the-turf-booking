import { test, expect } from '@playwright/test';
import { mock, tables, customer } from '../helpers/admin-fixture.js';
// Reference-like records exist only in the browser test; production always reads Supabase.
test('390px reference captures and responsive admin navigation', async ({ page }) => {
  test.setTimeout(180000);
  await page.clock.setFixedTime(new Date('2026-09-14T20:40:00+05:30'));
  const names = [
    'Arjun Nair',
    'Vishnu Menon',
    'Rahul Krishnan',
    'Nikhil Das',
    'Sreerag K',
    'Akhil Ramesh',
  ];
  tables.profiles[1].full_name = 'Adwaith Anil';
  tables.profiles[1].email = 'adwaith.anil@example.com';
  tables.profiles[1].address = 'Kunnamkulam, Thrissur, Kerala 678686';
  tables.bookings = names.map((name, i) => ({
    ...tables.bookings[0],
    id: '10000000-0000-4000-8000-' + String(i + 1).padStart(12, '0'),
    customer_name: name,
    user_id: i === 0 ? customer : 'customer-' + i,
    booking_date: '2026-09-14',
    hours: [[20], [21], [22], [23], [17], [18]][i],
    players: [8, 10, 11, 8, 10, 8][i],
    payment_status: [0, 1, 3, 4].includes(i) ? 'paid' : 'not_paid',
  }));
  tables.venues[0] = {
    ...tables.venues[0],
    name: 'THE TURF',
    address: 'Near Kunnamkulam Bypass, Mannampatta, Kunnamkulam, Thrissur, Kerala - 680503',
    phone: '+91 9847 123 456',
    email: 'info@theturf.in',
  };
  tables.venue_gallery = Array.from({ length: 5 }, (_, i) => ({
    id: 'photo-' + i,
    venue_id: 'the-turf',
    storage_path: 'the-turf/photo-' + i + '.jpg',
    position: i,
  }));
  tables.gameplay_photos = Array.from({ length: 5 }, (_, i) => ({
    id: 'game-' + i,
    customer_id: customer,
    storage_path: customer + '/game-' + i + '.jpg',
  }));
  await mock(page);
  await page.route('**/storage/v1/object/sign/**', (r) =>
    r.fulfill({ json: { signedURL: '/object/public/venue-gallery/photo.jpg' } }),
  );
  await page.route('**/storage/v1/object/public/**', (r) =>
    r.fulfill({ path: 'public/assets/images/admin-venue.jpg', contentType: 'image/jpeg' }),
  );
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const pages = [
    ['08-admin-dashboard', ''],
    ['09-admin-bookings', 'bookings?date=2026-09-14'],
    ['10-admin-bookings-calendar', 'bookings?calendar=1&date=2026-09-14'],
    ['11-admin-reports', 'reports'],
    ['13-admin-more', 'more'],
    ['14-admin-venue-details', 'venue'],
    ['15-admin-pricing-and-slots', 'pricing'],
    ['16-admin-customer-profiles', 'customers/' + customer],
  ];
  for (const [name, path] of pages) {
    if (path.startsWith('customers/')) {
      tables.bookings = tables.bookings.map((b) => ({ ...b, user_id: customer }));
      tables.admin_customer_notes = [
        {
          id: 'note-1',
          customer_id: customer,
          note: 'Regular customer. Usually books evening slots. Prefers 8–10 players.',
          created_at: '2026-09-12T10:24:00Z',
        },
        {
          id: 'note-2',
          customer_id: customer,
          note: 'Good group. Always on time.',
          created_at: '2026-08-12T18:15:00Z',
        },
      ];
    }
    await page.setViewportSize({ width: 390, height: 790 });
    await page.goto('http://127.0.0.1:5176/admin/' + path);
    await expect(page.locator('.a-content')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))),
    );
    await page.screenshot({
      path: 'docs/verification/visual/' + name + '.png',
      fullPage: true,
      scale: 'css',
    });
    if (path === 'reports') {
      await page.getByLabel('Payment summary').selectOption('unpaid');
      await page.getByRole('button', { name: 'View unpaid customers' }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))),
      );
      await page.screenshot({
        path: 'docs/verification/visual/12-admin-reports-unpaid-users.png',
        scale: 'css',
      });
      await page.keyboard.press('Escape');
    }
    for (const width of [360, 412, 430]) {
      await page.setViewportSize({ width, height: 790 });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        path + ' ' + width,
      ).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});
test('390px login and password visibility', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('http://127.0.0.1:5176/admin/login');
  await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();
  await page.screenshot({ path: 'docs/verification/visual/07-admin-login.png', scale: 'css' });
});
