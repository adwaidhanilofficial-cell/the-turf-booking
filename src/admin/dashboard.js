import { received, outstanding, awaiting, verified, bookingStart } from './finance.js';
import { openBooking, adminUrl } from './navigation.js';
import { rows, db, result } from '../services/supabase.js';
import { currentAccess, can } from './context.js';
import { bookingStatus, bookingDetails } from './bookings.js';
import { indiaToday, modal, money, esc, select, message } from './ui.js';
import { addDays } from '../lib/booking.js';
import { renderDashboard, duesRow } from './dashboard-view.js';

const amount = (list) => list.reduce((sum, item) => sum + Number(item.total_amount), 0);
const dateOf = (value) => new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const hourOf = (value) =>
  Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      hour12: false,
    }).format(new Date(value)),
  );
const label = (h) => `${h % 12 || 12}:00 ${h < 12 ? 'AM' : 'PM'}`;

export function dashboardModel({ all, payments, slots, hours, profile, date }) {
  const bookings = all
    .filter((b) => b.booking_date === date && b.status !== 'cancelled')
    .sort((a, b) => a.hours[0] - b.hours[0])
    .map((b) => ({ ...b, phase: bookingStatus(b) }));
  const previous = all.filter(
    (b) => b.booking_date === addDays(date, -1) && b.status !== 'cancelled',
  );
  const dayPayments = payments.filter((p) => dateOf(p.paid_at) === date && verified(p));
  const prevPayments = payments.filter(
    (p) => dateOf(p.paid_at) === addDays(date, -1) && p.status === 'paid',
  );
  const collected = received;
  const complete = (list) => list.filter((b) => bookingStatus(b) === 'completed').length;
  const unpaid = (list) => list.filter((b) => b.payment_status === 'not_paid').length;
  const values = [collected(dayPayments), bookings.length, complete(bookings), unpaid(bookings)];
  const claims=payments.filter(p=>dateOf(p.paid_at)===date&&awaiting(p));
  const old = [collected(prevPayments), previous.length, complete(previous), unpaid(previous)];
  const changes = values.map((v, i) => (old[i] ? Math.round(((v - old[i]) / old[i]) * 100) : null));
  const dayHours = hours.find((h) => h.day_of_week === new Date(date + 'T12:00:00').getDay());
  const start = dayHours ? Number(dayHours.open_time.slice(0, 2)) : 6;
  const end = dayHours ? Number(dayHours.close_time.slice(0, 2)) : 23;
  const hourly =
    dayHours?.enabled === false
      ? []
      : Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i);
  const methods = ['cash', 'upi', 'card'];
  const breakdown = methods.map((method) => [
    method === 'upi' ? 'UPI' : method[0].toUpperCase() + method.slice(1),
    collected(dayPayments.filter((p) => p.method.toLowerCase() === method)),
  ]);
  const other = collected(dayPayments.filter((p) => !methods.includes(p.method.toLowerCase())));
  if (other) breakdown.push(['Other', other]);
  const seriesHours = Array.from({ length: 11 }, (_, i) => 6 + i * 1.5);
  return {
    date,
    isToday: date === indiaToday(),
    name: profile.full_name?.split(' ')[0] || 'Admin',
    greeting:
      hourOf(new Date()) < 12 ? 'Morning' : hourOf(new Date()) < 17 ? 'Afternoon' : 'Evening',
    bookings,
    dues: all.filter(b=>b.booking_date===date&&outstanding(b,payments)>0).map(b=>({...b,due:outstanding(b,payments)})),
    profile,
    next:bookings.find(b=>['upcoming','live'].includes(b.phase)&&bookingStart(b)+(b.duration_minutes||b.hours.length*60)*60000>Date.now()),
    metrics: {
      collected: values[0],
      pending:bookings.reduce((n,b)=>n+outstanding(b,payments),0),
      dueCount:bookings.filter(b=>outstanding(b,payments)>0).length,
      verify:claims.reduce((n,p)=>n+Number(p.amount),0),
      verifyCount:claims.length,
      bookedChange:amount(previous)?Math.round((amount(bookings)-amount(previous))/amount(previous)*100):null,
      total: values[1],
      completed: values[2],
      unpaid: values[3],
      booked: amount(bookings),
      players: bookings.reduce((sum, b) => sum + b.players, 0),
      changes,
    },
    hoursLabel:
      dayHours?.enabled === false
        ? 'Closed'
        : `${label(start).replace(':00', '')} – ${label(end).replace(':00', '')}`,
    slots: hourly.map((hour) => {
      const slot = slots.find((s) => s.start_hour === hour);
      // Payment status never determines whether a slot is reserved.
      const booked = bookings.some(
        (b) =>
          ['confirmed', 'live', 'completed'].includes(b.status) &&
          b.hours.some((h) => h <= hour && h + (b.slot_duration_minutes || 60) / 60 > hour),
      );
      return { hour, status: booked ? 'booked' : slot?.available ? 'available' : 'blocked' };
    }),
    paymentCount: dayPayments.length,
    paymentBreakdown: breakdown,
    series: {
      collected: seriesHours.map((hour) => ({
        label: `${Math.floor(hour) % 12 || 12}:${hour % 1 ? '30' : '00'} ${hour < 12 ? 'AM' : 'PM'}`,
        value: collected(
          dayPayments.filter((p) => hourOf(p.paid_at) >= hour && hourOf(p.paid_at) < hour + 1.5),
        ),
      })),
      booked: seriesHours.map((hour) => ({
        label: `${Math.floor(hour) % 12 || 12}:${hour % 1 ? '30' : '00'} ${hour < 12 ? 'AM' : 'PM'}`,
        value: amount(bookings.filter((b) => b.hours[0] >= hour && b.hours[0] < hour + 1.5)),
      })),
    },
    peak: Array.from({ length: 18 }, (_, i) => ({
      label: label(i + 6),
      value: bookings.filter((b) => b.hours.some((h) => h >= i + 6 && h < i + 7)).length,
    })),
  };
}

export async function dashboard() {
  const date = new URLSearchParams(location.search).get('date') || indiaToday();
  const allowed = can('bookings') || can('reports');
  const [all, payments, slots, hours] = await Promise.all([
    allowed ? rows('bookings') : [],
    allowed ? rows('payments') : [],
    result(db.rpc('get_available_slots', { p_date: date })),
    rows('venue_hours'),
  ]);
  const model = dashboardModel({
    all,
    payments,
    slots,
    hours,
    profile: currentAccess.profile,
    date,
  });
  const collect=id=>location.href=adminUrl('payments?booking='+id+'&action=collect');
  const handlers = {
    navigate(path) {
      location.href=adminUrl((path==='dues'?'payments?filter=dues':path)+(path.includes('?')||path==='dues'?'&':'?')+'date='+date);
    },
    booking: openBooking,
    collect,
    date: (value) => {
      location.href = '/admin/?date=' + encodeURIComponent(value);
    },
    slot: () => {
      location.href = '/admin/bookings?calendar=1&date=' + date;
    },
  };
  renderDashboard(model, handlers);
}
