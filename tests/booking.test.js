import test from 'node:test';
import assert from 'node:assert/strict';
import {
  indiaToday,
  addDays,
  validDate,
  slotExpired,
  validSelection,
  customerErrors,
  total,
  timeSummary,
  escapeHtml,
} from '../src/lib/booking.js';

const now = new Date('2026-09-23T18:45:00Z'); // 00:15 in India on the next day.
test('uses the Indian date across UTC midnight boundaries', () => {
  assert.equal(indiaToday(now), '2026-09-24');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});
test('allows only valid dates in the advance booking window', () => {
  assert.equal(validDate('2026-09-23', now), false);
  assert.equal(validDate('2026-09-24', now), true);
  assert.equal(validDate('2026-11-23', now), true);
  assert.equal(validDate('2026-11-24', now), false);
  assert.equal(validDate('2026-09-31', now), false);
});
test('rejects started, duplicate, and out-of-hours selections', () => {
  const atNoon = new Date('2026-09-24T06:30:00Z');
  assert.equal(slotExpired('2026-09-24', 12, atNoon), true);
  assert.equal(validSelection({ date: '2026-09-24', hours: [12] }, atNoon), false);
  assert.equal(validSelection({ date: '2026-09-24', hours: [13, 14] }, atNoon), true);
  for (const hours of [[], [13, 13], [5], [23], ['13']])
    assert.equal(validSelection({ date: '2026-09-24', hours }, atNoon), false);
});
test('validates customer details without requiring an email', () => {
  const customer = {
    name: 'Test Player',
    phone: '9876543210',
    email: '',
    location: '678682',
    players: 10,
  };
  assert.deepEqual(customerErrors(customer), {});
  assert.ok(customerErrors({ ...customer, location: '' }).location);
  assert.ok(customerErrors({ ...customer, location: '123' }).location);
  assert.ok(customerErrors({ ...customer, phone: '1234567890' }).phone);
  assert.ok(customerErrors({ ...customer, email: 'bad@' }).email);
  assert.ok(customerErrors({ ...customer, name: ' ' }).name);
  assert.ok(customerErrors({ ...customer, players: 31 }).players);
  assert.ok(customerErrors({ ...customer, players: 2.5 }).players);
});
test('calculates totals and labels nonconsecutive slots honestly', () => {
  assert.equal(total({ hours: [18, 19] }), 1000);
  assert.equal(timeSummary({ hours: [18, 19] }), '6:00 PM – 8:00 PM');
  assert.equal(timeSummary({ hours: [18, 20] }), '2 selected slots');
});
test('escapes customer text before rendering HTML', () => {
  assert.equal(
    escapeHtml('<img src=x onerror="alert(1)">'),
    '&lt;img src=x onerror=&quot;alert(1)&quot;&gt;',
  );
});
