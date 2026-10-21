import { received, outstanding } from './finance.js';
import { addDays, indiaToday } from '../lib/booking.js';
import { blockOnDate, monthOf, moveMonth } from './bookings-model.js';

const sum = (list, field) => list.reduce((n, item) => n + Number(item[field] || 0), 0);
const paymentDate = (p) =>
  new Date(p.paid_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
export function reportModel(data, from, to) {
  const list = data.bookings.filter((b) => b.booking_date >= from && b.booking_date <= to);
  const active = list.filter((b) => b.status !== 'cancelled');
  const payments = data.payments.filter((p) => paymentDate(p) >= from && paymentDate(p) <= to);
  const net = received;
  const days = Math.round((Date.parse(to) - Date.parse(from)) / 86400000) + 1;
  const previousFrom = addDays(from, -days),
    previousTo = addDays(from, -1);
  const previous = data.bookings.filter(
    (b) => b.booking_date >= previousFrom && b.booking_date <= previousTo,
  );
  const values = (bs, ps) => [
    net(ps),
    sum(
      bs.filter((b) => b.status !== 'cancelled'),
      'total_amount',
    ),
    bs.length,
    new Set(bs.filter((b) => b.status !== 'cancelled').map((b) => b.user_id)).size,
    sum(
      bs.filter((b) => b.status !== 'cancelled'),
      'players',
    ),
    bs.filter((b) => b.status === 'cancelled').length,
  ];
  const metrics = values(list, payments),
    old = values(
      previous,
      data.payments.filter((p) => paymentDate(p) >= previousFrom && paymentDate(p) <= previousTo),
    );
  const methods = ['cash', 'upi', 'card'].map((key) => ({
    label: key === 'upi' ? 'UPI' : key[0].toUpperCase() + key.slice(1),
    value: net(payments.filter((p) => p.method?.toLowerCase() === key)),
  }));
  const other = net(
    payments.filter((p) => !['cash', 'upi', 'card'].includes(p.method?.toLowerCase())),
  );
  if (other) methods.push({ label: 'Other', value: other });
  const dates = Array.from({ length: days }, (_, i) => addDays(from, i));
  const group = Math.max(1, Math.ceil(days / 16));
  const trend = dates
    .filter((_, i) => i % group === 0)
    .map((date) => {
      const end = addDays(date, group - 1);
      return {
        label: new Date(date + 'T12:00:00').toLocaleDateString('en-GB', {
          day: 'numeric',
          month: 'short',
        }),
        collected: net(payments.filter((p) => paymentDate(p) >= date && paymentDate(p) <= end)),
        booked: sum(
          active.filter((b) => b.booking_date >= date && b.booking_date <= end),
          'total_amount',
        ),
      };
    });
  const customers = new Map();
  for (const b of active) {
    const c = customers.get(b.user_id) || {
      id: b.user_id,
      name: b.customer_name,
      count: 0,
      players: 0,
      amount: 0,
    };
    c.count++;
    c.players += b.players;
    c.amount += Number(b.total_amount);
    customers.set(b.user_id, c);
  }
  const status = [
    [
      'Confirmed',
      list.filter((b) => ['confirmed', 'live', 'completed'].includes(b.status)).length,
      '#00a467',
    ],
    ['Pending', list.filter((b) => b.status === 'pending').length, '#ffb300'],
    ['Cancelled', metrics[5], '#ff4c2d'],
    [
      'Blocked',
      data.blocks.filter((b) => dates.some((date) => blockOnDate(b, date))).length,
      '#a9b0b9',
    ],
  ];
  const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, i) => ({
    label,
    value: active.filter((b) => new Date(b.booking_date + 'T12:00:00Z').getUTCDay() === (i + 1) % 7)
      .length,
    players: sum(
      active.filter((b) => new Date(b.booking_date + 'T12:00:00Z').getUTCDay() === (i + 1) % 7),
      'players',
    ),
  }));
  return {
    from,
    to,
    metrics,
    changes: metrics.map((v, i) => (old[i] ? Math.round(((v - old[i]) / old[i]) * 100) : null)),
    methods,
    trend,
    status,
    customers: [...customers.values()].sort((a, b) => b.count - a.count),
    weekdays,
    peak: Array.from({ length: 18 }, (_, i) => ({
      label: `${(i + 6) % 12 || 12}${i + 6 < 12 ? 'AM' : 'PM'}`,
      value: active.filter((b) => b.hours.some((h) => h >= i + 6 && h < i + 7)).length,
      weekend: active.filter(
        (b) =>
          [0, 6].includes(new Date(b.booking_date + 'T12:00:00Z').getUTCDay()) &&
          b.hours.some((h) => h >= i + 6 && h < i + 7),
      ).length,
    })),
    comparison: Array.from({ length: 6 }, (_, i) => {
      const first = moveMonth(monthOf(to), i - 5),
        end = moveMonth(first, 1);
      return {
        label: new Date(first + 'T12:00:00Z').toLocaleDateString('en', { month: 'short' }),
        booked: sum(
          data.bookings.filter(
            (b) => b.booking_date >= first && b.booking_date < end && b.status !== 'cancelled',
          ),
          'total_amount',
        ),
        collected: net(
          data.payments.filter((p) => paymentDate(p) >= first && paymentDate(p) < end),
        ),
      };
    }),
    unpaid: active.filter(b=>outstanding(b,data.payments)>0).map(b=>({...b,due:outstanding(b,data.payments)})),
  };
}
export function sampleReportModel(from = '2026-09-01', to = '2026-09-30') {
  if (from !== '2026-09-01' || to !== '2026-09-30')
    return reportModel({ bookings: [], payments: [], blocks: [] }, from, to);
  return {
    from,
    to,
    metrics: [128400, 162000, 128, 96, 720, 8],
    changes: [14, 8, 12, 10, 18, -20],
    methods: [
      { label: 'Cash', value: 48600 },
      { label: 'UPI', value: 62200 },
      { label: 'Card', value: 17600 },
    ],
    trend: [
      0, 1400, 1450, 2700, 2720, 2850, 4100, 4800, 4700, 3700, 3900, 3000, 4000, 4900, 4700, 5600,
      5100,
    ].map((value, i) => ({
      label: `${Math.min(30, i * 2 + 1)} Sep`,
      collected: value,
      booked: Math.round(value * 1.26),
    })),
    status: [
      ['Confirmed', 112, '#00a467'],
      ['Pending', 8, '#ffb300'],
      ['Cancelled', 8, '#ff4c2d'],
      ['Blocked', 10, '#a9b0b9'],
    ],
    customers: ['Rohan Sharma', 'Amit Kumar', 'Neha Patel', 'Vikram Singh', 'Karan Mehta'].map(
      (name, i) => ({
        id: 'customer-' + [0,1,3,4,5][i],
        name,
        count: [12, 10, 8, 7, 6][i],
        players: [48, 42, 38, 32, 28][i],
        amount: [6000, 5000, 4000, 3500, 3000][i],
      }),
    ),
    weekdays: [28, 24, 18, 16, 20, 26, 22].map((value, i) => ({
      label: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i],
      value,
      players: value * 4,
    })),
    peak: [4, 6, 9, 12, 16, 19, 16, 13, 7, 9, 11, 14, 28, 16, 15, 11, 7, 4].map((value, i) => ({
      label: `${(i + 6) % 12 || 12}${i + 6 < 12 ? 'AM' : 'PM'}`,
      value,
      weekend: Math.round(value * 0.4),
    })),
    comparison: [48000, 100000, 100000, 125000, 145000, 162000].map((booked, i) => ({
      label: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'][i],
      booked,
      collected: [80000, 70000, 130000, 92000, 110000, 128400][i],
    })),
    unpaid: [],
  };
}
