import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reportModel } from '../src/admin/reports-model.js';

test('reports separate booking value, net receipts, cancelled bookings and India payment dates', () => {
  const booking = {
    booking_date: '2026-09-29',
    user_id: 'one',
    customer_name: 'Customer',
    players: 4,
    hours: [18],
    status: 'confirmed',
    total_amount: 1000,
    payment_status: 'not_paid',
  };
  const model = reportModel(
    {
      bookings: [booking, { ...booking, user_id: 'two', status: 'cancelled', total_amount: 2000 }],
      payments: [
        {
          paid_at: '2026-09-28T20:00:00Z',
          amount: 800,
          refund_amount: 100,
          method: 'upi',
          status: 'paid',
        },
        { paid_at: '2026-09-29T20:00:00Z', amount: 500, method: 'cash', status: 'paid' },
      ],
      blocks: [],
    },
    '2026-09-29',
    '2026-09-29',
  );
  assert.deepEqual(model.metrics, [700, 1000, 2, 1, 4, 1]);
  assert.equal(model.methods.find((m) => m.label === 'UPI').value, 700);
  assert.equal(model.methods.find((m) => m.label === 'Cash').value, 0);
  assert.equal(model.trend[0].collected, 700);
  assert.equal(model.trend[0].booked, 1000);
  assert.equal(model.peak.find((p) => p.label === '6PM').value, 1);
  assert.equal(model.customers.length, 1);
});
