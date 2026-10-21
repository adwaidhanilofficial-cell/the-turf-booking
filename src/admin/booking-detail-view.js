import { initials } from './ui.js';
import { icon, esc, money, field, modal, enhance } from './ui.js';
import { actionForm, unavailable } from './operations-ui.js';
import { received, outstanding, verified } from './finance.js';
import { bookingRef, timeRange, bookingEnd } from './bookings-model.js';
import { adminUrl, backLink } from './navigation.js';
import { imageUrl } from '../services/supabase.js';
import { recordPayment } from './payment-workflow.js';
import { slotProgress, refreshProgress } from './slot-progress.js';
import './mobile-flow.css';

export async function bookingDetailView(source, data, b, { preview, editUrl, profileURL }) {
  const app = document.querySelector('#admin-app'),
    route = (p) => adminUrl(p, preview),
    payments = data.payments.filter((p) => p.booking_id === b.id),
    person = data.profiles.find((p) => p.id === b.user_id);
  const net = received(payments),
    due = outstanding(b, payments),
    paid = net >= Number(b.total_amount),
    name = person?.full_name || b.customer_name;
  const phone = (person?.phone || b.phone || '').replace(/\D/g, ''),
    international = phone.length === 10 ? '91' + phone : phone;
  const label = paid
    ? 'Paid'
    : net > 0
      ? 'Part paid'
      : b.payment_status === 'refunded'
        ? 'Refunded'
        : 'Unpaid';
  const methods = [
    ...new Set(
      payments
        .filter(verified)
        .map((p) => (p.method === 'upi' ? 'UPI' : p.method === 'cash' ? 'Cash' : p.method)),
    ),
  ].join(' / ');
  const date = new Date(b.booking_date + 'T12:00:00+05:30').toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
  const rows = [
    ['calendar-days', date],
    [
      'clock-3',
      `${timeRange(b.hours[0], bookingEnd(b))} (${(b.duration_minutes || 60) / 60} hour${b.duration_minutes > 60 ? 's' : ''})`,
    ],
    ['users-round', `${b.players} players`],
    ['indian-rupee', `${money(b.total_amount)} (${methods || 'UPI / Cash'})`],
    ['notebook-pen', b.notes || 'No special notes'],
  ];
  const history = payments.length
    ? payments
        .map(
          (p) =>
            `<a class="flow-payment" href="${route('payments/' + p.id)}"><span class="op-avatar">${icon('wallet')}</span><span><small>${new Date(p.paid_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</small><strong>${money(p.amount)} (${esc(p.method.toUpperCase())})</strong><small>${esc(p.notes || p.status.replaceAll('_', ' '))}</small>${p.status !== 'paid' ? `<small>${esc(p.status.replaceAll('_', ' '))}</small>` : ''}</span><span class="flow-overflow" aria-label="Payment details">${icon('ellipsis-vertical')}</span></a>`,
        )
        .join('')
    : '<div class="flow-empty">No payments yet<small>This booking is unpaid.</small></div>';
  const cancel =
    source.can('bookings') && b.status !== 'cancelled'
      ? `<button class="flow-button danger" data-cancel>${icon('trash-2')}Cancel Booking</button>`
      : '';
  document.body.classList.add('turf-dashboard-body', 'mobile-admin-flow');
  app.className = 'td-app bd-app flow-app';
  app.innerHTML = `<header class="flow-header"><a href="${esc(backLink(route('bookings')))}" aria-label="Back">${icon('chevron-left')}</a><h1>Booking Details</h1><button data-menu aria-label="Booking actions">${icon('ellipsis-vertical')}</button></header><main class="flow-body"><section class="flow-detail-card"><div class="flow-top"><span class="flow-badge ${paid ? 'paid' : 'unpaid'}">${label}</span>${source.can('bookings') ? `<a class="flow-edit" href="${editUrl('edit')}">${icon('pencil')}Edit</a>` : ''}</div><div class="flow-reference"><strong>${esc(bookingRef(b))}</strong><img class="op-qr" data-qr alt="Booking QR code" hidden></div><div class="flow-person"><a class="op-person" href="${esc(profileURL.pathname + profileURL.search)}"><span class="op-avatar">${esc(initials(name))}</span><span><strong>${esc(name)}</strong><small>${esc(person?.phone || b.phone || 'Phone not supplied')}</small></span></a><div class="flow-contact">${phone ? `<a href="tel:+${international}" aria-label="Call ${esc(name)}">${icon('phone')}</a><a class="whatsapp" href="https://wa.me/${international}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(name)}">${icon('message-circle')}</a>` : ''}</div></div><div class="flow-info">${rows.map(([ic, text]) => `<div>${icon(ic)}<span>${esc(text)}</span></div>`).join('')}</div><div class="flow-reservation"><span>${esc(b.status)}</span>${due > 0 && net > 0 ? `<span>Received ${money(net)} · Due ${money(due)}</span>` : ''}</div>${slotProgress(b, paid)}${due > 0 && source.can('bookings') ? `<button class="flow-button primary" data-add-payment>${icon('plus')}Add Payment</button>` : ''}${paid ? `<section class="flow-inline-history"><h2>Payment History</h2>${history}</section>` : ''}${cancel}${!data.available ? unavailable : ''}</section>${!paid ? `<section class="flow-history"><h2>Payment History</h2><div class="flow-history-card">${history}</div></section>` : ''}${preview ? '<p class="flow-preview">Simulation · Local sample data only</p>' : ''}</main>`;
  enhance();
  refreshProgress(app, [b]);
  app
    .querySelector('[data-add-payment]')
    ?.addEventListener('click', () => recordPayment(source, data, b));
  app
    .querySelector('.op-person')
    .addEventListener('click', () =>
      sessionStorage.setItem('turf.return:' + location.pathname + location.search, String(scrollY)),
    );
  app.querySelector('[data-cancel]')?.addEventListener('click', () =>
    actionForm(
      'Cancel Booking?',
      `<p>This releases the slot after saving. Recorded payments are preserved; refunds are separate.</p>${field('Cancellation reason', 'reason', '', 'text', 'required minlength="3"')}`,
      'Confirm cancellation',
      async (v) => {
        await source.cancel(b.id, v.reason);
        location.reload();
      },
    ),
  );
  app.querySelector('[data-menu]').onclick = () => {
    const d = modal(
      'Booking actions',
      `<a class="a-btn" href="${esc(profileURL.pathname + profileURL.search)}">View Customer Profile</a><a class="a-btn" href="${route('payments?booking=' + b.id)}">View Payments</a>${source.can('bookings') ? `<a class="a-btn" href="${editUrl('reschedule')}">Reschedule</a>` : ''}<button class="a-btn" data-block>Block Slot</button>${source.can('scanner') || source.can('bookings') ? `<button class="a-btn" data-checkin ${b.checked_in_at || b.status !== 'confirmed' ? 'disabled' : ''}>${b.checked_in_at ? 'Checked in' : 'Check In'}</button>` : ''}<button class="a-btn" data-audit>Booking Activity</button>`,
    );
    d.querySelector('[data-block]').onclick = () =>
      b.status === 'cancelled'
        ? (location.href = route('bookings?action=block&date=' + b.booking_date))
        : modal(
            'Handle the reservation first',
            '<p>Cancel or reschedule the occupied reservation before blocking its slot.</p>',
          );
    d.querySelector('[data-checkin]')?.addEventListener('click', () =>
      actionForm('Confirm arrival', `<p>Check in ${esc(name)}?</p>`, 'Check in', async () => {
        await source.checkIn(b.id);
        location.reload();
      }),
    );
    d.querySelector('[data-audit]').onclick = async () => {
      try {
        const audit = await source.audit(b.id);
        modal(
          'Booking Activity',
          audit.history
            .map(
              (h) =>
                `<p>${esc(h.action)} · ${new Date(h.created_at).toLocaleString('en-IN')}<br>${esc(h.reason)}</p>`,
            )
            .join('') || '<p>No recorded changes.</p>',
        );
      } catch {
        modal('History unavailable', '<p>History could not be loaded. Please retry.</p>');
      }
    };
  };
  if (!preview && person?.avatar_url)
    try {
      const url = await imageUrl('avatars', person.avatar_url);
      app.querySelector('.op-person .op-avatar').innerHTML =
        `<img src="${esc(url)}" alt="${esc(name)}">`;
    } catch {}
  try {
    const makeQR = (await import('../lib/qr.js')).default,
      code = makeQR(0, 'M');
    code.addData(
      JSON.stringify({ version: 1, bookingId: b.id, ...(preview ? { demo: true } : {}) }),
    );
    code.make();
    const qr = app.querySelector('[data-qr]');
    qr.src = code.createDataURL(4, 4);
    qr.hidden = false;
  } catch {
    app
      .querySelector('[data-qr]')
      .replaceWith(document.createTextNode('Use booking reference: ' + bookingRef(b)));
  }
}
