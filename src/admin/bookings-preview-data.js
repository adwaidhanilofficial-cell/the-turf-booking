import { blockOnDate } from './bookings-model.js';
// Development-only, isolated fixture. Local changes never reach Supabase.
export const previewDate = '2026-09-29';
const key = 'turf.bookings-preview.v2';
export function createBookingsPreviewSource() {
  const bookings = [
    ['Rohan Sharma', 6, 4, 'paid'],
    ['Akhil', 7, 6, 'not_paid'],
    ['Walk-in', 8, 5, 'paid'],
    ['Neha Patel', 16, 8, 'paid'],
    ['Vikram Singh', 18, 4, 'not_paid'],
    ['Karan Mehta', 20, 6, 'paid'],
  ].map(([customer_name, hour, players, payment_status], i) => ({
    id: `sample-${i}`,
    user_id: `customer-${i}`,
    reference: `TRF${1234 + i}`,
    booking_date: previewDate,
    customer_name,
    phone: i === 1 ? '+91 79024 12345' : `987654321${i}`,
    email: '',
    customer_location: 'Kannambra',
    hours: [hour],
    players,
    payment_status,
    status: 'confirmed',
    slot_duration_minutes: 60,
    duration_minutes: 60,
    total_amount: 500,
    notes: '',
    created_at: '2026-09-25T10:00:00Z',
    updated_at: '2026-09-25T10:00:00Z',
  }));
  let data = {
    bookings,
    blocks: [],
    settings: { slot_duration_minutes: 60 },
    hours: Array.from({ length: 7 }, (_, day_of_week) => ({
      day_of_week,
      enabled: true,
      open_time: '06:00',
      close_time: '23:00',
    })),
    customers: bookings.map((b) => ({
      id: b.user_id,
      full_name: b.customer_name,
      phone: b.phone,
      email: b.id === 'sample-1' ? 'akhil@example.test' : '',
      address: b.id === 'sample-1' ? 'Vadakkenchery, Kerala 678682' : 'Kannambra',
      tags: b.id === 'sample-1' ? ['Regular'] : [],
      created_at: '2026-01-12T10:00:00Z',
    })),
  };
  try {
    const stored = JSON.parse(sessionStorage.getItem(key));
    if (stored?.bookings && stored?.blocks)
      data = { ...data, bookings: stored.bookings, blocks: stored.blocks };
  } catch {
    /* Start with the fixture when storage is unavailable. */
  }
  const persist = () =>
    sessionStorage.setItem(key, JSON.stringify({ bookings: data.bookings, blocks: data.blocks }));
  return {
    preview: true,
    today: previewDate,
    can: () => true,
    load: async () => {
      try {
        const stored = JSON.parse(sessionStorage.getItem(key));
        if (stored?.bookings) data = { ...data, ...stored };
      } catch {}
      const copy = structuredClone(data);
      copy.payments =
        JSON.parse(sessionStorage.getItem('turf.preview-payments.v2') || 'null') ||
        copy.bookings
          .filter((b) => b.payment_status === 'paid')
          .map((b) => ({
            booking_id: b.id,
            amount: b.total_amount,
            refund_amount: 0,
            status: 'paid',
          }));
      return copy;
    },
    availability: async (date) =>
      Array.from({ length: 17 }, (_, i) => ({
        start_hour: i + 6,
        available:
          !data.bookings.some(
            (b) => b.booking_date === date && b.status !== 'cancelled' && b.hours.includes(i + 6),
          ) &&
          !data.blocks.some((b) => {
            const block = blockOnDate(b, date);
            return block && block.start < i + 7 && block.end > i + 6;
          }),
        price: 500,
        duration_minutes: 60,
      })),
    async create(values, hours) {
      const customer = JSON.parse(
        sessionStorage.getItem('turf.preview-customer.' + values.customer) || '{}',
      );
      if (customer.is_blocked) throw Error('This customer is blocked from making new bookings');
      const b = {
        id: values.requestId,
        user_id: values.customer,
        reference: 'LOCAL-' + values.requestId.slice(0, 6).toUpperCase(),
        booking_date: values.date,
        customer_name: values.name,
        phone: values.phone,
        email: values.email,
        customer_location: values.location,
        hours,
        players: Number(values.players),
        status: 'confirmed',
        payment_status: 'not_paid',
        slot_duration_minutes: 60,
        duration_minutes: hours.length * 60,
        total_amount: hours.length * 500,
      };
      if (!data.bookings.some((item) => item.id === b.id)) data.bookings.push(b);
      persist();
      return b;
    },
    async block(values, hours) {
      const timestamp = (h) =>
        `${values.date}T${String(Math.floor(h)).padStart(2, '0')}:${h % 1 ? '30' : '00'}:00+05:30`;
      data.blocks.push({
        id: crypto.randomUUID(),
        start_at: timestamp(hours[0]),
        end_at: timestamp(hours.at(-1) + 1),
        reason: values.reason,
        status: 'active',
        is_recurring: false,
      });
      persist();
    },
    async cancel(id) {
      data.bookings.find((b) => b.id === id).status = 'cancelled';
      persist();
    },
    async checkIn(id) {
      data.bookings.find((b) => b.id === id).status = 'live';
      persist();
    },
    async collect(id) {
      data.bookings.find((b) => b.id === id).payment_status = 'paid';
      persist();
    },
  };
}
