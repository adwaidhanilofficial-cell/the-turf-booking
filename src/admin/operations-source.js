import { db, rows, result } from '../services/supabase.js';
import { can, currentAccess } from './context.js';
import { createBookingsPreviewSource } from './bookings-preview-data.js';
import { received, outstanding } from './finance.js';

export async function operationsSource(preview = false) {
  const sample = preview ? createBookingsPreviewSource() : null;
  const mutateSample = async (fn) => {
    const data = await createBookingsPreviewSource().load();
    await fn(data);
    sessionStorage.setItem(
      'turf.bookings-preview.v2',
      JSON.stringify({ bookings: data.bookings, blocks: data.blocks }),
    );
  };
  const samplePayments = async () => {
    const stored = sessionStorage.getItem('turf.preview-payments.v2');
    if (stored) return JSON.parse(stored);
    const { bookings } = await createBookingsPreviewSource().load();
    return bookings
      .map((b, i) => ({
        id: 'payment-' + i,
        booking_id: b.id,
        customer_id: b.user_id,
        amount: b.total_amount,
        status: b.payment_status === 'paid' ? 'paid' : 'pending',
        method: i % 2 ? 'upi' : 'cash',
        refund_amount: 0,
        paid_at: '2026-09-29T01:00:00Z',
        recorded_by: 'preview-admin',
        received_by: 'preview-admin',
        notes: 'Sample payment',
      }))
      .filter((p) => p.status === 'paid');
  };
  const storePayments = async (payments) => {
    sessionStorage.setItem('turf.preview-payments.v2', JSON.stringify(payments));
    await mutateSample((data) =>
      data.bookings.forEach((b) => {
        const total = received(payments.filter((p) => p.booking_id === b.id));
        b.payment_status =
          total >= b.total_amount ? 'paid' : total > 0 ? 'partially_paid' : 'not_paid';
      }),
    );
  };
  return {
    preview,
    can: (permission) => preview || can(permission),
    admin: preview || ['admin', 'manager'].includes(currentAccess?.profile.role),
    profile: preview
      ? { id: 'preview-admin', full_name: 'Admin', role: 'admin' }
      : currentAccess.profile,
    async load() {
      if (preview) {
        const data = await createBookingsPreviewSource().load();
        return {
          ...data,
          payments: await samplePayments(),
          events: [],
          history: [],
          venue: { name: 'Panchayath Ground' },
          profiles: [
            ...data.customers.map((p) => ({
              ...p,
              ...JSON.parse(sessionStorage.getItem('turf.preview-customer.' + p.id) || '{}'),
            })),
            { id: 'preview-admin', full_name: 'Admin', role: 'admin' },
          ],
          available: true,
        };
      }
      const [bookings, payments, profiles, venues] = await Promise.all([
        rows('bookings'),
        rows('payments'),
        rows('profiles'),
        rows('venues'),
      ]);
      return {
        bookings,
        payments,
        profiles,
        venue: venues[0],
        available: bookings.length === 0 || 'notes' in bookings[0],
      };
    },
    async audit(id) {
      if (preview) return { events: [], history: [] };
      return {
        events: await rows('payment_events', (q) => q.eq('booking_id', id).order('created_at')),
        history: await rows('booking_events', (q) => q.eq('booking_id', id).order('created_at')),
      };
    },
    async edit(b, values) {
      if (preview) {
        await mutateSample((data) => {
          const row = data.bookings.find((x) => x.id === b.id);
          Object.assign(row, {
            customer_name: values.name,
            players: Number(values.players),
            notes: values.notes,
          });
          if (values.date) {
            row.booking_date = values.date;
            row.hours = values.hours;
            row.total_amount = values.hours.length * 500;
          }
          row.updated_at = new Date().toISOString();
        });
        return;
      }
      return result(
        db.rpc('update_booking', {
          p_id: b.id,
          p_expected: b.updated_at,
          p_name: values.name,
          p_players: Number(values.players),
          p_notes: values.notes || '',
          p_date: values.date || null,
          p_hours: values.hours || null,
          p_reason: values.reason || '',
        }),
      );
    },
    async cancel(id, reason) {
      if (preview)
        return mutateSample((data) => {
          const b = data.bookings.find((x) => x.id === id);
          b.status = 'cancelled';
          b.cancellation_reason = reason;
        });
      return result(db.rpc('cancel_reservation', { p_id: id, p_reason: reason }));
    },
    async checkIn(id) {
      if (preview)
        return mutateSample((data) => {
          const b = data.bookings.find((x) => x.id === id);
          if (b.checked_in_at) return;
          b.status = 'live';
          b.checked_in_at = new Date().toISOString();
        });
      return result(db.rpc('check_in_reservation', { p_id: id }));
    },
    async collect(values) {
      if (!preview)
        return result(
          db.rpc('record_collection', {
            p_request: values.requestId,
            p_booking: values.booking,
            p_amount: Number(values.amount),
            p_method: values.method,
            p_receiver: values.receiver,
            p_reference: values.reference,
            p_notes: values.notes,
            p_claim: values.claim === 'on',
          }),
        );
      const data = await this.load(),
        b = data.bookings.find((x) => x.id === values.booking),
        ps = data.payments;
      if (ps.some((p) => p.request_id === values.requestId))
        return ps.find((p) => p.request_id === values.requestId);
      if (Number(values.amount) > outstanding(b, ps) || Number(values.amount) <= 0)
        throw Error('Amount exceeds outstanding balance');
      const payment = {
        id: crypto.randomUUID(),
        request_id: values.requestId,
        booking_id: b.id,
        customer_id: b.user_id,
        amount: Number(values.amount),
        status: values.claim === 'on' ? 'pending' : 'paid',
        method: values.method,
        reference: values.reference,
        notes: values.notes,
        paid_at: new Date().toISOString(),
        received_by: values.receiver,
        recorded_by: 'preview-admin',
        refund_amount: 0,
      };
      ps.push(payment);
      await storePayments(ps);
      return payment;
    },
    async review(id, decision, notes) {
      if (!preview)
        return result(db.rpc('review_payment', { p_id: id, p_decision: decision, p_notes: notes }));
      const ps = await samplePayments();
      const p = ps.find((p) => p.id === id);
      if (!['pending', 'needs_information'].includes(p.status))
        throw Error('Payment no longer awaiting verification');
      if (decision === 'paid') {
        const data = await this.load();
        const b = data.bookings.find((b) => b.id === p.booking_id);
        if (p.amount > outstanding(b, ps)) throw Error('Payment exceeds the remaining balance');
      }
      p.status = decision;
      await storePayments(ps);
    },
    async refund(id, amount, reason, requestId) {
      if (!preview)
        return result(
          db.rpc('refund_collection', {
            p_request: requestId,
            p_id: id,
            p_amount: Number(amount),
            p_reason: reason,
          }),
        );
      const ps = await samplePayments(),
        p = ps.find((p) => p.id === id);
      if (Number(amount) <= 0 || Number(amount) > p.amount - p.refund_amount)
        throw Error('Invalid refund amount');
      p.refund_amount += Number(amount);
      if (p.refund_amount === p.amount) p.status = 'refunded';
      await storePayments(ps);
    },
    async reconcile(id, notes) {
      if (!preview) return result(db.rpc('reconcile_collection', { p_id: id, p_notes: notes }));
      const ps = await samplePayments();
      ps.find((p) => p.id === id).reconciled_at = new Date().toISOString();
      await storePayments(ps);
    },
    async availability(date) {
      return preview
        ? createBookingsPreviewSource().availability(date)
        : result(db.rpc('get_available_slots', { p_date: date }));
    },
  };
}
