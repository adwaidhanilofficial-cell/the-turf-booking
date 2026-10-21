import test from 'node:test';
import assert from 'node:assert/strict';
import { monthDates, moveMonth, daySlots, selectedHours } from '../src/admin/bookings-model.js';

test('calendar has unique aligned dates across leap years and year boundaries', () => {
  const sept = monthDates('2026-09-01');
  assert.equal(sept.indexOf('2026-09-29') % 7, 2);
  assert.equal(new Set(sept).size, sept.length);
  assert.equal(monthDates('2028-02-01').includes('2028-02-29'), true);
  assert.equal(moveMonth('2026-12-01', 1), '2027-01-01');
});
test('unpaid, cancelled, recurring blocks and partial hours are independent', () => {
  const data = {
    hours: [],
    settings: { slot_duration_minutes: 30 },
    bookings: [
      {
        booking_date: '2026-09-29',
        hours: [7, 7.5],
        slot_duration_minutes: 30,
        status: 'confirmed',
        payment_status: 'not_paid',
      },
    ],
    blocks: [
      {
        start_at: '2026-09-22T10:00:00+05:30',
        end_at: '2026-09-22T11:00:00+05:30',
        status: 'active',
        is_recurring: true,
        reason: 'Weekly care',
      },
    ],
  };
  const availability = Array.from({ length: 34 }, (_, i) => ({
    start_hour: 6 + i * 0.5,
    available: true,
  }));
  assert.equal(
    daySlots(data, '2026-09-29', availability).find((s) => s.start === 7.5).status,
    'booked',
  );
  assert.throws(() => selectedHours('2026-09-29', 7, 1, data, availability), /unavailable/);
  assert.equal(
    daySlots(data, '2026-09-29', availability).find((s) => s.start === 10).status,
    'blocked',
  );
  data.bookings[0].status = 'cancelled';
  assert.deepEqual(selectedHours('2026-09-29', 7, 2, data, availability), [7, 7.5]);
});
