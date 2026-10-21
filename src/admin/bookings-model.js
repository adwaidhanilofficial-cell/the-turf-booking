import { addDays, hourLabel } from '../lib/booking.js';

export const validISODate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value || '') &&
  !Number.isNaN(Date.parse(value + 'T12:00:00Z')) &&
  new Date(value + 'T12:00:00Z').toISOString().slice(0, 10) === value;
export const monthOf = (date) => date.slice(0, 7) + '-01';
export function moveMonth(month, delta) {
  const d = new Date(month + 'T12:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + delta);
  return d.toISOString().slice(0, 10);
}
export function monthDates(month) {
  const first = monthOf(month);
  const offset = new Date(first + 'T12:00:00Z').getUTCDay();
  const days = Number(addDays(moveMonth(first, 1), -1).slice(-2));
  return Array.from({ length: Math.ceil((offset + days) / 7) * 7 }, (_, i) =>
    addDays(first, i - offset),
  );
}
export const bookingRef = (booking) => booking.reference || booking.id.slice(0, 8).toUpperCase();
export const bookingEnd = (b) => Number(b.hours.at(-1)) + (b.slot_duration_minutes || 60) / 60;
export const timeRange = (start, end) => `${hourLabel(start)} – ${hourLabel(end)}`;
export const occupiesSlot = (b) => ['confirmed', 'live', 'completed', 'pending'].includes(b.status);
export function blockOnDate(block, date) {
  if (block.status === 'cancelled') return null;
  const localParts = (value) => {
    const shifted = new Date(new Date(value).getTime() + 330 * 60000);
    return {
      date: shifted.toISOString().slice(0, 10),
      hour: shifted.getUTCHours() + shifted.getUTCMinutes() / 60,
    };
  };
  const start = localParts(block.start_at),
    end = localParts(block.end_at);
  if (block.is_recurring) {
    if (
      date < start.date ||
      new Date(date + 'T12:00:00Z').getUTCDay() !== new Date(start.date + 'T12:00:00Z').getUTCDay()
    )
      return null;
    return { start: start.hour, end: end.hour, reason: block.reason };
  }
  if (date < start.date || date > end.date) return null;
  return {
    start: date === start.date ? start.hour : 0,
    end: date === end.date ? end.hour : 24,
    reason: block.reason,
  };
}
export function daySlots(data, date, availability) {
  const day = data.hours.find((h) => h.day_of_week === new Date(date + 'T12:00:00Z').getUTCDay());
  if (day && !day.enabled) return [];
  const hour = (value) => Number(value.slice(0, 2)) + Number(value.slice(3, 5)) / 60;
  const start = day ? hour(day.open_time) : 6,
    end = day ? hour(day.close_time) : 23;
  const duration = (data.settings.slot_duration_minutes || 60) / 60;
  return Array.from({ length: Math.floor((end - start) / duration) }, (_, i) => {
    const startHour = start + i * duration,
      endHour = startHour + duration;
    const booking = data.bookings.find(
      (b) =>
        b.booking_date === date &&
        occupiesSlot(b) &&
        b.hours.some(
          (h) =>
            Number(h) < endHour && Number(h) + (b.slot_duration_minutes || 60) / 60 > startHour,
        ),
    );
    const block = data.blocks
      .map((b) => blockOnDate(b, date))
      .find((b) => b && b.start < endHour && b.end > startHour);
    const api = availability?.find((s) => Number(s.start_hour) === startHour);
    return {
      start: startHour,
      end: endHour,
      booking,
      reason: block?.reason,
      price: api?.price,
      status: booking
        ? 'booked'
        : block
          ? 'blocked'
          : api?.available
            ? 'available'
            : availability
              ? 'unavailable'
              : 'loading',
    };
  });
}
export function dateBookings(data, date, search = '') {
  const query = search.trim().toLowerCase();
  return data.bookings
    .filter(
      (b) =>
        b.booking_date === date &&
        b.status !== 'cancelled' &&
        `${b.customer_name} ${b.phone || ''} ${bookingRef(b)}`.toLowerCase().includes(query),
    )
    .sort((a, b) => a.hours[0] - b.hours[0]);
}
export function selectedHours(date, start, count, data, availability) {
  if (
    !validISODate(date) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 48 ||
    !Number.isFinite(start)
  )
    throw new Error('Choose a valid date and consecutive slots.');
  const step = (data.settings.slot_duration_minutes || 60) / 60;
  const hours = Array.from({ length: count }, (_, i) => start + i * step);
  const slots = daySlots(data, date, availability);
  if (hours.some((h) => !slots.some((s) => s.start === h && s.status === 'available')))
    throw new Error(
      'One or more slots are booked, blocked, or unavailable. Choose consecutive available slots.',
    );
  return hours;
}
