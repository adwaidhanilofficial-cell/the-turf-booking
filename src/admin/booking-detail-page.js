import { bookingDetailView } from './booking-detail-view.js';
import { bookingStart } from './finance.js';
import './customer-profile.css';
import { operationsSource } from './operations-source.js';
import { operationShell, actionForm, formAction, unavailable } from './operations-ui.js';
import { esc, money, field, area, modal } from './ui.js';
import { timeRange } from './bookings-model.js';
import { received } from './finance.js';
import { adminUrl, backLink } from './navigation.js';

export async function bookingDetailPage(id, { preview = false, editor = '' } = {}) {
  const source = await operationsSource(preview),
    data = await source.load(),
    b = data.bookings.find((x) => x.id === id);
  if (!b) {
    operationShell(
      'Booking not found',
      '<div class="op-panel">This booking is unavailable or you do not have access.</div>',
      { preview },
    );
    return;
  }
  const payments = data.payments.filter((p) => p.booking_id === id),
    net = received(payments);
  const route = (path) => adminUrl(path, preview);
  const returnPath = location.pathname + location.search;

  const profileURL = new URL(route('customers/' + b.user_id), location.origin);
  profileURL.searchParams.set('return', returnPath);
  const editUrl = (mode) => {
    const u = new URL(route('bookings/' + id + '/' + mode), location.origin);
    u.searchParams.set('return', returnPath);
    return u.pathname + u.search;
  };
  if (editor === 'edit') {
    await bookingDetailView(source, data, b, { preview, editUrl, profileURL });
    modal('Edit Booking', `${field('Customer name', 'name', b.customer_name, 'text', 'required minlength="2" maxlength="100"')}${field('Players', 'players', b.players, 'number', 'required min="2" max="30"')}${area('Notes', 'notes', b.notes || '')}<p>Payment history stays unchanged. Use Reschedule to change dates and available times.</p>`, async values => {
      if (!data.available) throw Error('Reconnect the existing database before saving.');
      await source.edit(b, values);
      location.href = backLink(route('bookings/' + id));
    }, {label:'Save Changes'});
    return;
  }
  if (editor) {
    const reschedule = editor === 'reschedule';
    const app = operationShell(
      reschedule ? 'Reschedule Booking' : 'Edit Booking',
      `<section class="op-panel">${data.available ? '' : unavailable}<form class="op-form">${field('Customer name', 'name', b.customer_name, 'text', 'required minlength="2" maxlength="100"')}${field('Players', 'players', b.players, 'number', 'required min="2" max="30"')}${area('Notes', 'notes', b.notes || '')}${reschedule ? `${field('Date', 'date', b.booking_date, 'date', 'required')}<button type="button" class="a-btn" data-slots>Load available times</button><div data-available></div>${field('Duration (slots)', 'count', b.hours.length, 'number', 'min="1" max="17" required')}${field('Reason', 'reason', '', 'text', 'required minlength="3"')}` : ''}<p class="op-note">Recorded payments stay unchanged. Any price difference becomes an outstanding balance or a credit requiring explicit refund reconciliation.</p><button class="a-btn primary" ${data.available ? '' : 'disabled'}>Review changes</button><p class="error" role="alert"></p></form></section>`,
      { preview },
    );
    let available = [];
    app.querySelector('[data-slots]')?.addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        const selectedDate = app.querySelector('[name="date"]').value;
        available = await source.availability(selectedDate);
        if (selectedDate === b.booking_date)
          available = available.map((s) => ({
            ...s,
            available:
              s.available ||
              (b.hours.includes(Number(s.start_hour)) &&
                (preview || bookingStart({ ...b, hours: [Number(s.start_hour)] }) > Date.now())),
          }));
        app.querySelector('[data-available]').innerHTML =
          `<label class="a-field">Start time<select name="start" required>${available
            .filter((s) => s.available)
            .map(
              (s) =>
                `<option value="${s.start_hour}">${timeRange(Number(s.start_hour), Number(s.start_hour) + s.duration_minutes / 60)} · ${money(s.price)}</option>`,
            )
            .join('')}</select></label>`;
      } catch (err) {
        app.querySelector('[role="alert"]').textContent = err.message;
      } finally {
        e.target.disabled = false;
      }
    });
    app.querySelector('[name="date"]')?.addEventListener('change', () => {
      available = [];
      app.querySelector('[data-available]').innerHTML = '';
    });
    formAction(app.querySelector('form'), async (values) => {
      if (reschedule) {
        if (values.start === undefined)
          throw Error('Load and select genuine available times first');
        const start = Number(values.start),
          duration = Number(
            available.find((s) => Number(s.start_hour) === start)?.duration_minutes || 60,
          );
        values.hours = Array.from(
          { length: Number(values.count) },
          (_, i) => start + (i * duration) / 60,
        );
        if (
          values.hours.some(
            (h) => !available.some((s) => Number(s.start_hour) === h && s.available),
          )
        )
          throw Error('Choose consecutive available times');
      }
      actionForm(
        'Review booking changes',
        `<p>${esc(values.name)} · ${values.players} players</p>${reschedule ? `<p>${values.date} · ${timeRange(values.hours[0], values.hours.at(-1) + Number(available[0].duration_minutes) / 60)}</p><p>New charge: ${money(values.hours.reduce((n, h) => n + Number(available.find((s) => Number(s.start_hour) === h).price), 0))}</p>` : ''}<p>Collected ${money(net)} remains on the ledger.</p>`,
        'Confirm changes',
        async () => {
          await source.edit(b, values);
          location.href = backLink(route('bookings/' + id));
        },
      );
    });
    return;
  }
  return bookingDetailView(source, data, b, { preview, editUrl, profileURL });
}
