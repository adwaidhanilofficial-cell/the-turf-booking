import { openBooking } from './navigation.js';
import { db, rows, result } from '../services/supabase.js';
import { layout, can } from './context.js';
import {
  btn,
  card,
  chart,
  empty,
  esc,
  field,
  icon,
  indiaToday,
  link,
  message,
  modal,
  money,
  pill,
  select,
  stat,
  enhance,
} from './ui.js';
import { addDays, hourLabel } from '../lib/booking.js';
export function bookingStatus(b) {
  if (b.status !== 'confirmed') return b.status;
  const base = new Date(b.booking_date + 'T00:00:00+05:30').getTime();
  const start = base + Number(b.hours[0]) * 3600000;
  const end = base + (Number(b.hours.at(-1)) + (b.slot_duration_minutes || 60) / 60) * 3600000;
  return Date.now() < start ? 'upcoming' : Date.now() < end ? 'live' : 'completed';
}
export const bookingTime = (b) =>
  hourLabel(b.hours[0]) + ' – ' + hourLabel(b.hours.at(-1) + (b.slot_duration_minutes || 60) / 60);
export const paymentLabel = (b) =>
  ({ paid: 'Paid', not_paid: 'Not Paid', refunded: 'Refunded' })[b.payment_status] || 'Not Paid';
function remainingTime(b) {
  const end =
    new Date(b.booking_date + 'T00:00:00+05:30').getTime() +
    (Number(b.hours.at(-1)) + (b.slot_duration_minutes || 60) / 60) * 3600000;
  return Math.max(0, Math.ceil((end - Date.now()) / 60000)) + ' min left';
}
export function bookingRow(b) {
  const st = bookingStatus(b);
  return `<div class="a-timeline-row"><div class="a-time">${hourLabel(b.hours[0]).replace(' ', '<small>')}</small></div><article class="a-booking ${st === 'live' ? 'live' : ''}"><div>${st === 'live' ? pill('● LIVE NOW') : ''}<h3>${esc(b.customer_name)}</h3><p>${b.players} players · ${bookingTime(b)}</p></div>${pill(st === 'live' ? remainingTime(b) : st, st === 'upcoming' ? 'blue' : st === 'cancelled' ? 'red' : '')}${pill(paymentLabel(b), b.payment_status === 'paid' ? '' : 'red')}${st === 'live' ? `<div class="a-actions"><button class="a-btn" data-booking-id="${b.id}">View Details ↗</button><a class="a-btn" href="tel:${esc(b.phone)}">${icon('phone')} Call</a></div>` : `<button class="a-close" aria-label="Booking details" data-booking-id="${b.id}">›</button>`}</article></div>`;
}
export async function bookingDetails(id) { openBooking(id); }
export async function addBooking() {
  const customers = await rows('profiles', (q) => q.eq('role', 'customer'));
  modal(
    'Add booking',
    `<label class="a-field">Customer<select name="customer" required>${customers.map((c) => `<option value="${c.id}">${esc(c.full_name || c.email)}</option>`).join('')}</select></label>${field('Date', 'date', indiaToday(), 'date', 'required')}${field('Start time', 'start', '18:00', 'time', 'required')}${field('Number of slots', 'count', 1, 'number', 'min="1" max="12" required')}`,
    async (v) => {
      const c = customers.find((c) => c.id === v.customer);
      if (!c) throw new Error('Create or select a customer first.');
      const [settings] = await rows('venue_booking_settings');
      const [h, m] = v.start.split(':').map(Number);
      await result(
        db.rpc('create_booking', {
          p_id: crypto.randomUUID(),
          p_date: v.date,
          p_hours: Array.from(
            { length: Number(v.count) },
            (_, i) => h + m / 60 + (i * settings.slot_duration_minutes) / 60,
          ),
          p_name: c.full_name,
          p_phone: c.phone,
          p_email: c.email,
          p_players: 10,
          p_location: c.address || c.pin_code,
          p_customer: c.id,
        }),
      );
      location.reload();
    },
  );
}
