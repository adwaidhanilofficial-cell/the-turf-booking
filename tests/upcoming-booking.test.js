import test from 'node:test';
import assert from 'node:assert/strict';
import { nextUpcomingBooking } from '../src/lib/upcoming-booking.js';

test('nearest future confirmed slot wins; cancelled, completed and elapsed slots stay hidden', () => {
  const now = Date.parse('2026-11-10T17:00:00+05:30');
  const booking = (id, date, hours, status='confirmed') => ({id,date,hours,status});
  const rows = [
    booking('later','2026-11-11',[18]),
    booking('cancelled','2026-11-10',[18],'cancelled'),
    booking('elapsed','2026-11-10',[16]),
    booking('nearest','2026-11-10',[18]),
    booking('completed','2026-11-10',[19],'completed'),
  ];
  assert.equal(nextUpcomingBooking(rows,now)?.id,'nearest');
  assert.equal(nextUpcomingBooking(rows,Date.parse('2026-11-12T00:00:00+05:30')),null);
});
