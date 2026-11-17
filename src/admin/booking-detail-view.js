import { initials, icon, esc, money, field, modal, enhance } from './ui.js';
import { actionForm, unavailable } from './operations-ui.js';
import { received, outstanding, verified } from './finance.js';
import { bookingRef, timeRange, bookingEnd } from './bookings-model.js';
import { bookingStatus } from './bookings.js';
import { adminUrl, backLink } from './navigation.js';
import { imageUrl } from '../services/supabase.js';
import { recordPayment } from './payment-workflow.js';
import { slotProgress, refreshProgress } from './slot-progress.js';
import './mobile-flow.css';

const paymentLabel = (booking, net, total) =>
  booking.payment_status === 'refunded'
    ? 'Refunded'
    : net >= total
      ? 'Paid'
      : net > 0
        ? 'Part paid'
        : 'Pending Payment';

const reservationLabel = (booking) => {
  const status = bookingStatus(booking);
  return (
    {
      upcoming: 'Confirmed',
      live: 'Ongoing',
      completed: 'Completed',
      cancelled: 'Cancelled',
      pending: 'Pending',
    }[status] || status
  );
};

export async function bookingDetailView(source, data, booking, { preview, editUrl, profileURL }) {
  const app = document.querySelector('#admin-app'),
    route = (path) => adminUrl(path, preview),
    payments = data.payments.filter((payment) => payment.booking_id === booking.id),
    person = data.profiles.find((profile) => profile.id === booking.user_id),
    total = Number(booking.total_amount),
    net = received(payments),
    due = outstanding(booking, payments),
    paid = net >= total,
    name = person?.full_name || booking.customer_name,
    phone = (person?.phone || booking.phone || '').replace(/\D/g, ''),
    international = phone.length === 10 ? '91' + phone : phone,
    label = paymentLabel(booking, net, total),
    durationMinutes = Math.round((bookingEnd(booking) - Number(booking.hours[0])) * 60),
    durationLabel =
      durationMinutes % 60 === 0
        ? `${durationMinutes / 60} hour${durationMinutes === 60 ? '' : 's'}`
        : `${durationMinutes} minutes`,
    methods = [
      ...new Set(
        payments
          .filter(verified)
          .map((payment) =>
            payment.method === 'upi'
              ? 'UPI'
              : payment.method === 'cash'
                ? 'Cash'
                : payment.method,
          ),
      ),
    ].join(' / '),
    date = new Intl.DateTimeFormat('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    }).format(new Date(booking.booking_date + 'T12:00:00+05:30'));

  const paymentHistory = payments.length
    ? payments
        .slice()
        .sort((a, b) => String(b.paid_at).localeCompare(String(a.paid_at)))
        .map(
          (payment) =>
            `<a class="flow-payment" href="${route('payments/' + payment.id)}">
              <span class="flow-payment-mark">${icon('wallet')}</span>
              <span>
                <strong>${money(payment.amount)} · ${esc((payment.method || 'unknown').toUpperCase())}</strong>
                <small>${new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(payment.paid_at))}</small>
                <small>${esc(payment.notes || payment.status.replaceAll('_', ' '))}</small>
              </span>
              ${icon('chevron-right')}
            </a>`,
        )
        .join('')
    : `<div class="flow-empty"><span class="flow-empty-icon">${icon('circle-alert')}</span><span><strong>No payments yet</strong><small>Payment is pending from the customer.</small></span></div>`;

  const customerBookings = data.bookings.filter((item) => item.user_id === booking.user_id),
    customerPayments = data.payments.filter((payment) =>
      customerBookings.some((item) => item.id === payment.booking_id),
    ),
    pendingBookings = customerBookings.filter(
      (item) => outstanding(item, customerPayments) > 0,
    ).length;

  document.body.classList.add('turf-dashboard-body', 'mobile-admin-flow');
  app.className = 'td-app bd-app flow-app';
  app.innerHTML = `<header class="flow-header">
      <a href="${esc(backLink(route('bookings')))}" aria-label="Back">${icon('chevron-left')}</a>
      <h1>Booking Details</h1>
      <button type="button" data-menu aria-label="Booking actions">${icon('ellipsis')}</button>
    </header>
    <main class="flow-body">
      <section class="flow-detail-card">
        <div class="flow-top">
          <span class="flow-badge ${paid ? 'paid' : booking.status === 'cancelled' ? 'cancelled' : 'unpaid'}">${!paid && booking.status !== 'cancelled' ? icon('circle-alert') : ''}${booking.status === 'cancelled' ? 'Cancelled' : label}</span>
        </div>
        <div class="flow-reference">
          <span><strong>${esc(bookingRef(booking))}</strong><small>${esc(reservationLabel(booking))} booking</small></span>
          <img class="op-qr" data-qr width="72" height="72" alt="Booking QR code" hidden>
        </div>
        <div class="flow-person">
          <a class="op-person" href="${esc(profileURL.pathname + profileURL.search)}">
            <span class="op-avatar">${esc(initials(name))}</span>
            <span><strong>${esc(name)}</strong><small>${esc(person?.phone || booking.phone || 'Phone not supplied')}</small></span>
          </a>
          <div class="flow-contact">
            ${phone ? `<a href="tel:+${international}" aria-label="Call ${esc(name)}">${icon('phone')}</a><a class="whatsapp" href="https://wa.me/${international}" target="_blank" rel="noopener" aria-label="WhatsApp ${esc(name)}">${icon('message-circle')}</a>` : ''}
          </div>
        </div>
        <div class="flow-info">
          <div><span class="flow-info-icon">${icon('calendar-days')}</span><span class="flow-info-copy"><strong>${esc(date)}</strong></span></div>
          <div><span class="flow-info-icon">${icon('clock-3')}</span><span class="flow-info-copy"><strong>${esc(timeRange(booking.hours[0], bookingEnd(booking)))}</strong><small>(${durationLabel})</small></span></div>
          <div><span class="flow-info-icon">${icon('users-round')}</span><span class="flow-info-copy"><strong>${Number(booking.players || 0)} players</strong></span></div>
          <div class="flow-payment-detail"><span class="flow-info-icon payment">${icon('indian-rupee')}</span><span class="flow-info-copy"><strong class="${paid ? 'paid' : 'unpaid'}">${label}</strong><small>${money(total)}${methods ? ` (${esc(methods)})` : ''}</small></span>${due > 0 && source.can('bookings') ? `<button type="button" data-add-payment>Mark as Paid ${icon('chevron-right')}</button>` : ''}</div>
          <div><span class="flow-info-icon">${icon('notebook-pen')}</span><span class="flow-info-copy"><strong>${esc(booking.notes || 'No special notes')}</strong></span></div>
        </div>
        ${slotProgress(booking, paid)}
        ${source.can('bookings') ? `<div class="flow-action-grid">
          <a class="flow-button" href="${editUrl('edit')}">${icon('pencil')}Edit Booking</a>
          <a class="flow-button" href="${editUrl('reschedule')}">${icon('calendar-clock')}Reschedule</a>
          ${booking.status !== 'cancelled' ? `<button type="button" class="flow-button danger" data-cancel>${icon('trash-2')}Cancel Booking</button>` : ''}
          <button type="button" class="flow-button" data-block-visible>${icon('calendar-off')}Block This Time</button>
        </div>` : ''}
        ${!data.available ? unavailable : ''}
      </section>
      <section class="flow-history">
        <div class="flow-section-heading"><h2>Payment History</h2>${due > 0 && source.can('bookings') ? '<button type="button" data-add-payment aria-label="Add Payment">+ Add Payment</button>' : ''}</div>
        <div class="flow-history-card">${paymentHistory}</div>
      </section>
      <section class="flow-history">
        <div class="flow-section-heading"><h2>Customer History</h2><a href="${esc(profileURL.pathname + profileURL.search)}">View Profile</a></div>
        <div class="flow-history-card flow-customer-stats">
          <div><strong>${customerBookings.length}</strong><small>Total bookings</small></div>
          <div><strong>${pendingBookings}</strong><small>Pending dues</small></div>
          <div><strong>${money(received(customerPayments))}</strong><small>Total spent</small></div>
        </div>
      </section>
      ${preview ? '<p class="flow-preview">Simulation · Local sample data only</p>' : ''}
    </main>`;

  enhance();
  refreshProgress(app, [booking]);
  app.querySelectorAll('[data-add-payment]').forEach((button) =>
    button.addEventListener('click', () => recordPayment(source, data, booking)),
  );
  app.querySelector('.op-person').addEventListener('click', () =>
    sessionStorage.setItem(
      'turf.return:' + location.pathname + location.search,
      String(scrollY),
    ),
  );
  app.querySelector('[data-block-visible]')?.addEventListener('click', () =>
    booking.status === 'cancelled'
      ? location.assign(route('bookings?action=block&date=' + booking.booking_date))
      : modal(
          'Handle the reservation first',
          '<p>Cancel or reschedule this booking before creating an independent time block.</p>',
        ),
  );
  app.querySelector('[data-cancel]')?.addEventListener('click', () =>
    modal(
      'Cancel Booking',
      `<p><strong>${esc(name)}</strong> · ${esc(bookingRef(booking))}<br>${esc(date)} · ${esc(timeRange(booking.hours[0], bookingEnd(booking)))}</p><p>Recorded payments remain in the ledger. Cancellation does not issue a refund.</p><fieldset class="cancel-reasons"><legend>Reason for cancellation</legend>${['Customer requested', 'Not showing up', 'Wrong booking', 'Other'].map((reason, index) => `<label><input type="radio" name="reason_choice" value="${reason}" ${index === 0 ? 'checked' : ''}>${reason}</label>`).join('')}</fieldset>${field('Cancellation reason / optional notes', 'reason', '', 'text', 'maxlength="1000" autocomplete="off"')}`,
      async (values) => {
        if (values.reason_choice === 'Other' && values.reason.trim().length < 3)
          throw Error('Describe the cancellation reason.');
        await source.cancel(
          booking.id,
          values.reason_choice + (values.reason.trim() ? ': ' + values.reason.trim() : ''),
        );
        location.reload();
      },
      { label: 'Confirm Cancellation', danger: true, cancelLabel: 'Keep Booking' },
    ),
  );
  app.querySelector('[data-menu]').onclick = () => {
    const dialog = modal(
      'Booking actions',
      `<a class="a-btn" href="${esc(profileURL.pathname + profileURL.search)}">View Customer Profile</a>
       ${source.can('bookings') ? `<a class="a-btn" href="${editUrl('edit')}">Edit Booking</a><a class="a-btn" href="${editUrl('reschedule')}">Reschedule</a>` : ''}
       <a class="a-btn" href="${route('payments?booking=' + booking.id)}">View Payments</a>
       <button type="button" class="a-btn" data-block>Block Slot</button>
       ${source.can('scanner') || source.can('bookings') ? `<button type="button" class="a-btn" data-checkin ${booking.checked_in_at || booking.status !== 'confirmed' ? 'disabled' : ''}>${booking.checked_in_at ? 'Checked in' : 'Check In'}</button>` : ''}
       <button type="button" class="a-btn" data-audit>Booking Activity</button>`,
    );
    dialog.querySelector('[data-block]').onclick = () =>
      booking.status === 'cancelled'
        ? (location.href = route('bookings?action=block&date=' + booking.booking_date))
        : modal(
            'Handle the reservation first',
            '<p>Cancel or reschedule the occupied reservation before blocking its slot.</p>',
          );
    dialog.querySelector('[data-checkin]')?.addEventListener('click', () =>
      actionForm('Confirm arrival', `<p>Check in ${esc(name)}?</p>`, 'Check In', async () => {
        await source.checkIn(booking.id);
        location.reload();
      }),
    );
    dialog.querySelector('[data-audit]').onclick = async () => {
      try {
        const audit = await source.audit(booking.id);
        modal(
          'Booking Activity',
          audit.history
            .map(
              (entry) =>
                `<p>${esc(entry.action)} · ${new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' }).format(new Date(entry.created_at))}<br>${esc(entry.reason)}</p>`,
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
        `<img src="${esc(url)}" width="48" height="48" alt="${esc(name)}">`;
    } catch {}

  try {
    const makeQR = (await import('../lib/qr.js')).default,
      code = makeQR(0, 'M');
    code.addData(
      JSON.stringify({
        version: 1,
        bookingId: booking.id,
        ...(preview ? { demo: true } : {}),
      }),
    );
    code.make();
    const qr = app.querySelector('[data-qr]');
    qr.src = code.createDataURL(4, 4);
    qr.hidden = false;
  } catch {
    app
      .querySelector('[data-qr]')
      .replaceWith(document.createTextNode('Use booking reference: ' + bookingRef(booking)));
  }
}
