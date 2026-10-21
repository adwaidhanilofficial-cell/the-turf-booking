import test from 'node:test';
import assert from 'node:assert/strict';
import { slotTiming } from '../src/admin/slot-progress.js';
const booking={id:'b',booking_date:'2026-09-29',hours:[7],duration_minutes:60,status:'confirmed',payment_status:'not_paid'};
test('slot progress follows India timestamps independently of payment status',()=>{
  const before=slotTiming(booking,Date.parse('2026-09-29T06:45:00+05:30'));
  assert.equal(before.percent,0);assert.equal(before.label,'Starts in 15 min');
  const during=slotTiming(booking,Date.parse('2026-09-29T07:32:00+05:30'));
  assert.equal(Math.round(during.percent),53);assert.equal(during.label,'32 min elapsed · 28 min left');
  assert.deepEqual(slotTiming({...booking,payment_status:'paid'},Date.parse('2026-09-29T07:32:00+05:30')),during);
  const after=slotTiming(booking,Date.parse('2026-09-29T09:00:00+05:30'));
  assert.equal(after.percent,100);assert.equal(after.label,'Ended');
  const cancelled=slotTiming({...booking,status:'cancelled'},Date.parse('2026-09-29T07:30:00+05:30'));
  assert.equal(cancelled.percent,0);assert.equal(cancelled.label,'Cancelled');
});
