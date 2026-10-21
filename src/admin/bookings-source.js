import { db, rows, result, save } from '../services/supabase.js';
import { can } from './context.js';
import { indiaToday } from '../lib/booking.js';

export function createBookingsSource() {
  return {
    preview: false,
    today: indiaToday(),
    can,
    async load() {
      const [bookings, blocks, settings, hours, customers, payments] = await Promise.all([
        rows('bookings', (q) => q.order('booking_date').order('created_at')),
        can('maintenance') ? rows('maintenance_blocks') : [],
        rows('venue_booking_settings'),
        rows('venue_hours'),
        can('customers') ? rows('profiles', (q) => q.eq('role', 'customer')) : [],
        rows('payments'),
      ]);
      return {
        bookings,
        blocks,
        settings: settings[0] || { slot_duration_minutes: 60 },
        hours,
        customers,
        payments,
      };
    },
    availability: (date) => result(db.rpc('get_available_slots', { p_date: date })),
    create: (values, hours) =>
      result(
        db.rpc('create_booking', {
          p_id: values.requestId,
          p_date: values.date,
          p_hours: hours,
          p_customer: values.customer,
          p_name: values.name.trim(),
          p_phone: values.phone,
          p_email: values.email || null,
          p_players: Number(values.players),
          p_location: values.location.trim(),
        }),
      ),
    block: (values, hours, duration) => {
      const timestamp = (h) =>
        `${values.date}T${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}:00+05:30`;
      return save('maintenance_blocks', {
        venue_id: 'the-turf',
        start_at: timestamp(hours[0]),
        end_at: timestamp(hours.at(-1) + duration / 60),
        reason: values.reason.trim(),
        notes: '',
        is_recurring: false,
        status: 'active',
      });
    },
    cancel: (id,reason) => result(db.rpc('cancel_reservation', { p_id: id, p_reason: reason })),
    checkIn: (id) => result(db.rpc('check_in_reservation', { p_id: id })),
    collect: (id, method) =>
      result(db.rpc('record_payment', { p_booking: id, p_method: method, p_refund: false })),
  };
}
