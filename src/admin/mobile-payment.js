import { initials } from './ui.js';
import { actionForm, unavailable, operationShell } from './operations-ui.js';
import { operationsSource } from './operations-source.js';
import { outstanding, received } from './finance.js';
import { esc, money, field, area, modal, icon, enhance } from './ui.js';
import { bookingRef, timeRange, bookingEnd } from './bookings-model.js';
import { adminUrl, backLink } from './navigation.js';
import './mobile-flow.css';

export function recordPayment(source, data, b) {
  if (!data.available) {
    modal('Database update required', unavailable);
    return;
  }
  const due = outstanding(b, data.payments);
  if (due <= 0) {
    modal('No outstanding balance', '<p>This booking has no amount due.</p>');
    return;
  }
  const requestId = crypto.randomUUID(),
    staff = data.profiles.filter(
      (p) => ['admin', 'manager', 'staff'].includes(p.role) && !p.is_blocked,
    );
  const current = location.pathname + location.search;
  const done = location.pathname.includes('/customers/')
    ? current
    : location.pathname.includes('/bookings/')
      ? backLink(adminUrl('bookings', source.preview))
      : current;
  if (done === current || sessionStorage.getItem('turf.return:' + done) === null)
    sessionStorage.setItem('turf.return:' + done, String(scrollY));
  const dialog = actionForm(
    'Accept Payment',
    `<div class="pay-booking"><strong>${esc(bookingRef(b))}</strong><div class="op-toolbar"><span class="op-avatar">${esc(initials(b.customer_name))}</span><span><b>${esc(b.customer_name)}</b><small>${timeRange(b.hours[0], bookingEnd(b))}</small></span><span><b>${money(due)}</b><small>Amount due</small></span></div></div><fieldset class="pay-methods"><legend>Select Payment Method</legend><label><input type="radio" name="method" value="upi"><span>${icon('indian-rupee')}<b>UPI</b><small>Received via UPI<br>(GPay, PhonePe, etc.)</small></span></label><label><input type="radio" name="method" value="cash" checked><span>${icon('banknote')}<b>Cash</b><small>Received in cash</small></span></label></fieldset>${field('Amount', 'amount', due, 'number', `required min="0.01" max="${due}" step="0.01"`)}${area('Optional Notes', 'notes')}<details class="pay-extra"><summary>Receipt details & verification</summary><label class="a-field">Received by<select name="receiver">${staff.map((p) => `<option value="${p.id}" ${p.id === source.profile.id ? 'selected' : ''}>${esc(p.full_name || p.email)}</option>`).join('')}</select></label>${field('Transaction reference (optional)', 'reference', '', 'text')}<label class="pay-check"><input type="checkbox" name="claim"> Payment claim — awaiting verification</label><p>Record only money actually received. UPI claims from staff require authorized verification.</p></details>${source.preview ? '<p class="flow-preview">Simulation · No real payment is processed</p>' : ''}`,
    'Confirm Payment',
    async (values) => {
      if(!values.verified_receipt) throw Error('Confirm receipt or submit a claim for review.');
      const payment = await source.collect({ ...values, booking: b.id, requestId });
      if (!payment?.id)
        throw Error('The server did not return a payment record. Retry safely with this form.');
      const url = new URL(
        adminUrl('payments/' + payment.id + '/confirmation', source.preview),
        location.origin,
      );
      url.searchParams.set('return', done);
      location.href = url.pathname + url.search;
    },
  );
  dialog.classList.add('pay-dialog');
  const methods=dialog.querySelector('.pay-methods');
  const cash=methods.querySelector('[value="cash"]').closest('label');
  methods.insertBefore(cash,methods.querySelector('label'));
  const confirm=document.createElement('label');confirm.className='pay-check';confirm.innerHTML='<input type="checkbox" name="verified_receipt" required> I have received this payment (or am submitting a claim for review).';dialog.querySelector('.a-dialog-content').append(confirm);
  dialog.querySelector('textarea').rows = 2;
  dialog.querySelector('textarea').placeholder = 'e.g. Paid via GPay, cash received, etc.';
}
export async function paymentConfirmation(id, { preview = false } = {}) {
  const source = await operationsSource(preview),
    data = await source.load(),
    p = data.payments.find((p) => p.id === id);
  if (!p) {
    operationShell(
      'Payment unavailable',
      '<section class="op-panel">No confirmed payment record was returned.</section>',
      { preview },
    );
    return;
  }
  const b = data.bookings.find((b) => b.id === p.booking_id);
  if (!b) {
    operationShell(
      'Booking unavailable',
      '<section class="op-panel">This payment’s booking is unavailable.</section>',
      { preview },
    );
    return;
  }
  const confirmed = ['paid', 'refunded'].includes(p.status),
    balance = outstanding(b, data.payments),
    paid = received(data.payments.filter((p) => p.booking_id === b.id)) >= Number(b.total_amount);
  const done = backLink(adminUrl('bookings', preview)),
    detail = new URL(adminUrl('bookings/' + b.id, preview), location.origin);
  detail.searchParams.set('return', done);
  const app = document.querySelector('#admin-app');
  document.body.classList.add('turf-dashboard-body', 'mobile-admin-flow');
  app.className = 'td-app flow-app pay-app';
  app.innerHTML = `<main class="pay-confirmation"><div class="pay-confirm-mark">${icon(confirmed ? 'check' : 'clock-3')}${confirmed ? `<span class="flow-confetti">${Array.from({ length: 8 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</span>` : ''}</div><h1>${confirmed ? 'Payment Confirmed' : 'Payment Submitted'}</h1><p>${money(p.amount)} ${confirmed ? 'received' : 'awaiting verification'}<br>for booking ${esc(bookingRef(b))}</p><div class="pay-confirm-person"><span class="op-avatar">${esc(initials(b.customer_name))}</span><span><strong>${esc(b.customer_name)}</strong><small>${timeRange(b.hours[0], bookingEnd(b))}</small></span><span class="flow-badge ${paid ? 'paid' : 'unpaid'}">${paid ? 'Paid' : received(data.payments.filter((p) => p.booking_id === b.id)) > 0 ? 'Part paid' : 'Unpaid'}</span></div>${balance ? `<p class="pay-balance">Outstanding: ${money(balance)}</p>` : ''}<div class="pay-buttons"><a class="flow-button primary" href="${esc(detail.pathname + detail.search)}">View Booking Details</a><a class="flow-button secondary" href="${esc(done)}">Done</a></div>${preview ? '<small class="flow-preview">Simulation · Local sample transaction only</small>' : ''}</main>`;
  enhance();
}
