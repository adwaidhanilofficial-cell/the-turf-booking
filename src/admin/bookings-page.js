import { initials } from './ui.js';
import { rangeSelection, outstanding, received } from './finance.js';
import { openBooking, adminUrl } from './navigation.js';
import './operations.css';
import { icon, esc, enhance, modal, field, select, money, message } from './ui.js';
import { addDays, dateLabel, hourLabel, customerErrors, normalizeMobile } from '../lib/booking.js';
import { dashboardNavigation } from './dashboard-view.js';
import {
  validISODate,
  monthOf,
  moveMonth,
  monthDates,
  bookingRef,
  bookingEnd,
  timeRange,
  daySlots,
  dateBookings,
  selectedHours,
  blockOnDate,
} from './bookings-model.js';
import './bookings-page.css';

const command = (action, content, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-bk-action="${action}" ${attrs}>${content}</button>`;
const paymentText = (b) =>
  ({ paid: 'Paid', not_paid: 'Unpaid', refunded: 'Refunded', partially_paid: 'Part paid' })[
    b.payment_status
  ] || 'Unpaid';
const paymentBadge = (b) =>
  `<span class="bk-badge ${b.payment_status === 'paid' ? 'paid' : 'unpaid'}">${paymentText(b)}</span>`;
const avatar = (b) =>
  `<span class="bk-avatar">${
    b.customer_name === 'Walk-in'
      ? icon('users-round')
      : esc(
          initials(b.customer_name),
        )
  }</span>`;
function bookingCard(b, compact = false) {
  return `<article class="bk-booking ${compact ? 'compact' : ''} ${b.payment_status === 'paid' ? 'paid' : 'unpaid'} ${b.reference==='TRF1235'&&b.payment_status!=='paid'?'reference-selected':''}" data-record="${esc(b.id)}">${command('detail:' + b.id, `${avatar(b)}<span class="bk-booking-copy"><span class="bk-booking-time">${timeRange(b.hours[0], bookingEnd(b))}</span><strong>${esc(b.customer_name)}</strong><small>${b.players} players <span>•</span> ${esc(bookingRef(b))}</small></span>`, 'bk-booking-main', `aria-label="View booking for ${esc(b.customer_name)}"`)}${paymentBadge(b)}${command('detail:' + b.id, icon('chevron-right'), 'bk-menu-button', `aria-label="Open ${esc(bookingRef(b))}"`)}</article>`;
}
const blank = (text) =>
  `<div class="bk-empty">${icon('calendar-days')}<h2>No bookings</h2><p>${text}</p></div>`;

// The same controller and renderers serve the live adapter and isolated preview.
export async function mountBookings(source) {
  let data = await source.load();
  const query = new URLSearchParams(location.search);
  let date = validISODate(query.get('date')) ? query.get('date') : source.today;
  let mode = ['list', 'calendar', 'day'].includes(query.get('view'))
    ? query.get('view')
    : query.has('calendar')
      ? 'calendar'
      : 'list';
  let selection={anchor:null,from:query.get('from')||date,to:query.get('to')||date,complete:true}, limit=50;
  let month = monthOf(date),
    stripStart = date,
    payment = query.get('payment')||'all',
    period = ['morning','afternoon','evening'].includes(query.get('period'))?query.get('period'):'morning',
    search = '',
    searchOpen = false;
  let availability = null,
    availabilityError = '',
    loading = true,
    requestVersion = 0;
  const statusFilter = query.get('filter');
  const app = document.querySelector('#admin-app');
  const modeButton = (value, label) =>
    command(
      'mode:' + value,
      label,
      mode === value ? 'selected' : '',
      `role="tab" aria-selected="${mode === value}" tabindex="${mode === value ? 0 : -1}"`,
    );
  const datePicker = `<label class="bk-date-picker" title="Choose date">${icon('calendar-days')}<input type="date" aria-label="Choose booking date" value="${date}"></label>`;
  function listForDate() {
    return (mode==='calendar'? data.bookings.filter(b=>b.booking_date>=selection.from&&b.booking_date<=selection.to&&(!search||[b.customer_name,b.phone,bookingRef(b)].join(' ').toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>a.booking_date.localeCompare(b.booking_date)||a.hours[0]-b.hours[0]):dateBookings(data, date, search)).filter(
      (b) =>
        !statusFilter ||
        !['completed', 'upcoming'].includes(statusFilter) ||
        (statusFilter === 'completed'
          ? b.status === 'completed' || b.booking_date < source.today
          : b.booking_date >= source.today && ['confirmed', 'pending'].includes(b.status)),
    );
  }
  function sharedHeader() {
    return `<div class="bk-heading"><h1>Bookings</h1><div class="bk-tools">${command('search', icon('search'), 'bk-search-button', 'aria-label="Search bookings" aria-expanded="' + searchOpen + '"')}${source.can('bookings') ? command('add', icon('plus') + 'Add', 'bk-add', 'aria-label="Add Booking"') : ''}${source.can('maintenance') ? command('block', 'Block', 'bk-block', 'aria-label="Block Slot"') : ''}</div></div>${searchOpen ? `<form class="bk-search"><label>${icon('search')}<input type="search" aria-label="Search name, mobile or reference" placeholder="Name, mobile or booking reference" value="${esc(search)}" autocomplete="off"></label>${command('clear-search', icon('x'), '', 'aria-label="Clear search"')}</form>` : ''}<div class="bk-view-tabs" role="tablist" aria-label="Bookings view">${modeButton('list', 'List')}${modeButton('calendar', 'Calendar')}${modeButton('day', 'Day')}</div>`;
  }
  function listHeader() {
    const list = listForDate();
    return `<div class="bk-date-row"><div class="bk-date-scroll" aria-label="Booking dates">${Array.from(
      { length: 14 },
      (_, i) => {
        const day = addDays(stripStart, i);
        return command(
          'date:' + day,
          `<small>${dateLabel(day, { weekday: 'short', day: undefined, month: undefined, year: undefined })}</small><strong>${Number(day.slice(-2))}</strong>`,
          `bk-date-card ${day === date ? 'selected' : ''}`,
          `aria-label="${dateLabel(day)}" aria-pressed="${day === date}"`,
        );
      },
    ).join(
      '',
    )}</div>${datePicker.replace(/value="[^"]*"/, `value="${date}"`)}</div><div class="bk-payment-tabs" role="group" aria-label="Payment filter">${[
      ['all', 'All', list.length],
      ['paid', 'Paid', list.filter((b) => b.payment_status === 'paid').length],
      [
        'unpaid',
        'Unpaid',
        list.filter((b) => b.payment_status === 'not_paid' || b.payment_status === 'partially_paid')
          .length,
      ],
    ]
      .map(([value, label, count]) =>
        command(
          'payment:' + value,
          `${label} (${count})`,
          value === payment ? 'selected' : '',
          `aria-pressed="${payment === value}"`,
        ),
      )
      .join('')}</div>`;
  }
  function calendar() {
    return `<section class="bk-calendar" aria-label="Monthly bookings calendar"><div class="bk-month-heading">${command('month:-1', icon('chevron-left'), '', 'aria-label="Previous month"')}<h2>${dateLabel(month, { weekday: undefined, day: undefined, month: 'long', year: 'numeric' })}</h2>${command('month:1', icon('chevron-right'), '', 'aria-label="Next month"')}${command('range',icon('calendar-range'),'','aria-label="Choose date range"')}</div><div class="bk-calendar-grid"><div class="bk-weekdays">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => `<span>${d}</span>`).join('')}</div><div class="bk-calendar-days">${monthDates(
      month,
    )
      .map((day) => {
        const hasBookings = dateBookings(data, day).length > 0,
          blocked = data.blocks.some((b) => blockOnDate(b, day));
        return command(
          'date:' + day,
          `<span>${Number(day.slice(-2))}</span><span class="bk-date-dots">${hasBookings ? '<i></i>' : ''}${blocked ? '<i class="amber"></i>' : ''}</span>`,
          `${day === selection.from || day === selection.to ? 'selected' : ''} ${day>selection.from&&day<selection.to?'in-range':''} ${day.slice(0, 7) !== month.slice(0, 7) ? 'outside' : ''} ${day === source.today ? 'today' : ''}`,
          `aria-label="${dateLabel(day)}${hasBookings ? ', has bookings' : ''}${blocked ? ', blocked slots' : ''}" aria-pressed="${day === date}" ${day === source.today ? 'aria-current="date"' : ''} data-calendar-date="${day}"`,
        );
      })
      .join(
        '',
      )}</div></div></section><div class="bk-selected-date">${selection.from===selection.to?dateLabel(selection.from):dateLabel(selection.from)+' – '+dateLabel(selection.to)}</div>${rangeSummary()}<section class="bk-calendar-list" aria-label="Bookings for selected date">${rangeResults()}</section>${listForDate().length>limit?command('more','Load more bookings','a-btn'):''}`;
  }
  function rangeSummary() {
    const list=listForDate().filter(b=>b.status!=='cancelled'),ps=(data.payments||[]).filter(p=>list.some(b=>b.id===p.booking_id));
    const net=data.payments?received(ps):null;
    return '<div class="bk-range-summary">'+[['Bookings',list.length],['Paid',list.filter(b=>b.payment_status==='paid').length],['Unpaid',list.filter(b=>b.payment_status!=='paid').length],['Collected',net===null?'Unavailable':money(net)],['Outstanding',net===null?'Unavailable':money(list.reduce((n,b)=>n+outstanding(b,ps),0))]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>';
  }
  function rangeResults() {
    const list=listForDate().slice(0,limit);let last='';
    return list.map(b=>{const heading=b.booking_date!==last?'<h3 class="bk-group-date">'+dateLabel(b.booking_date)+'</h3>':'';last=b.booking_date;return heading+bookingCard(b,true);}).join('')||blank('No bookings in this date range.');
  }
  function advancedRange() {
    const d=dialog('Choose date range',field('From date','from',selection.from,'date','required')+field('To date','to',selection.to,'date','required')+'<button type="button" class="a-btn" data-clear-range>Clear</button>','Apply',async values=>{
      if(!validISODate(values.from)||!validISODate(values.to))throw Error('Choose valid dates');
      const [from,to]=[values.from,values.to].sort();selection={anchor:from,from,to,complete:true};date=from;month=monthOf(from);limit=50;render();d.close();
    });
    d.querySelector('[data-clear-range]').onclick=()=>{d.querySelector('[name="from"]').value='';d.querySelector('[name="to"]').value='';};
  }
  function timeline() {
    const range = { morning: [6, 12], afternoon: [12, 17], evening: [17, 24] }[period];
    const slots = daySlots(data, date, availability).filter(
      (s) => s.start >= range[0] && s.start < range[1],
    );
    return `<div class="bk-period-tabs" role="tablist" aria-label="Day period">${command('mode:list', 'List', '', 'aria-label="Return to List"')}${[
      ['morning', 'Morning'],
      ['afternoon', 'Afternoon'],
      ['evening', 'Evening'],
    ]
      .map(([value, label]) =>
        command(
          'period:' + value,
          label,
          period === value ? 'selected' : '',
          `role="tab" aria-selected="${period === value}"`,
        ),
      )
      .join(
        '',
      )}</div>${loading ? '<p class="bk-inline-status" role="status">Checking current availability…</p>' : availabilityError ? `<p class="bk-inline-status error" role="alert">${esc(availabilityError)} ${command('retry', 'Retry')}</p>` : ''}<div class="bk-day-timeline" aria-label="${period} time slots">${slots
      .map((s) => {
        const b = s.booking,
          type = b ? (b.payment_status === 'paid' ? 'paid' : 'unpaid') : s.status;
        return `<div class="bk-slot ${type}" data-slot-start="${s.start}"><span class="bk-hour">${hourLabel(s.start).replace(':00', '')}</span><span class="bk-timeline-line"><i></i></span>${command(b ? 'detail:' + b.id : s.status === 'available' ? 'add:' + s.start : 'slot:' + s.start, `<span><small>${timeRange(s.start, s.end)}</small><strong>${b ? esc(b.customer_name) : { available: 'Available', blocked: 'Blocked', unavailable: 'Unavailable', loading: 'Checking availability' }[s.status]}</strong>${b ? `<span>${b.players} players</span>` : s.reason ? `<span>${esc(s.reason)}</span>` : ''}</span>${b ? paymentBadge(b) : s.status === 'available' ? `<span class="bk-slot-plus">${icon('plus')}</span>` : icon(s.status === 'blocked' ? 'lock-keyhole' : 'clock-3')}`, 'bk-slot-card', `aria-label="${timeRange(s.start, s.end)}, ${b ? esc(b.customer_name) + ', ' + paymentText(b) : s.status}"`)}</div>`;
      })
      .join(
        '',
      )}${slots.length ? `<div class="bk-end-hour">${hourLabel(slots.at(-1).end).replace(':00', '')}</div>` : blank('The venue is closed during this period.')}</div>`;
  }
  function render() {
    document.body.classList.add('turf-dashboard-body');
    app.className = 'td-app bk-app bk-mode-' + mode;
    app.innerHTML = `<header class="bk-header">${sharedHeader() + (mode==='list'?listHeader():mode==='day'?`<div class="bk-day-date">${command('day:-1',icon('chevron-left'),'','aria-label="Previous day"')}<span>${dateLabel(date)}</span>${command('day:1',icon('chevron-right'),'','aria-label="Next day"')}</div>`:'')}</header><main class="a-content bk-content">${
      mode === 'list'
        ? `<section class="bk-list" aria-label="Booking list">${
            listForDate()
              .filter(
                (b) =>
                  payment === 'all' ||
                  (payment === 'paid'
                    ? b.payment_status === 'paid'
                    : ['not_paid', 'partially_paid'].includes(b.payment_status)),
              )
              .map((b) => bookingCard(b))
              .join('') ||
            blank(
              search
                ? 'Try another name, mobile number or reference.'
                : 'No matching bookings for this date.',
            )
          }</section>`
        : mode === 'calendar'
          ? calendar()
          : timeline()
    }${source.preview ? '<p class="bk-preview-label">Design preview · Sample data · Local changes only</p>' : ''}</main>${dashboardNavigation('bookings')}`;
    enhance();
    const url = new URL(location.href);
    url.searchParams.set('view', mode);
    url.searchParams.set('date', date);
    url.searchParams.delete('calendar');
    if(mode==='calendar'){url.searchParams.set('from',selection.from);url.searchParams.set('to',selection.to);}else{url.searchParams.delete('from');url.searchParams.delete('to');}
    url.searchParams.set('payment',payment);url.searchParams.set('period',period);
    history.replaceState({}, '', url);
    bind(app);
    app.querySelector('[aria-label="Choose booking date"]')?.addEventListener('change', (e) => {
      if (validISODate(e.target.value)) changeDate(e.target.value, true);
    });
    app.querySelector('.bk-search')?.addEventListener('submit', (e) => e.preventDefault());
    app.querySelector('[type="search"]')?.addEventListener('input', (e) => {
      search = e.target.value;
      const position = e.target.selectionStart;
      render();
      const input = app.querySelector('[type="search"]');
      input.focus({ preventScroll: true });
      try {
        input.setSelectionRange(position, position);
      } catch {
        /* Search input selection differs between engines. */
      }
    });
    app.querySelectorAll('[data-dash-route]').forEach(
      (el) =>
        (el.onclick = (e) => {
          if (!source.preview) return;
          e.preventDefault();
          const path = el.dataset.dashRoute;
          if (path === 'bookings') return;
          if (['', 'reports', 'more','scanner'].includes(path))
            location.href = '/admin/' + path + '?preview=1';
          else location.href = '/admin/' + path;
        }),
    );
    app.querySelectorAll('[role="tablist"]').forEach(
      (group) =>
        (group.onkeydown = (e) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
          const tabs = [...group.querySelectorAll('button')];
          const index = tabs.indexOf(document.activeElement);
          if (index < 0) return;
          e.preventDefault();
          const next =
            e.key === 'Home'
              ? 0
              : e.key === 'End'
                ? tabs.length - 1
                : (index + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
          const action = tabs[next].dataset.bkAction;
          handle(action);
          app.querySelector(`[data-bk-action="${action}"]`)?.focus({ preventScroll: true });
        }),
    );
  }
  async function loadAvailability() {
    const version = ++requestVersion;
    loading = true;
    availability = null;
    availabilityError = '';
    render();
    try {
      const slots = await source.availability(date);
      if (version === requestVersion) availability = slots;
    } catch (error) {
      if (version === requestVersion)
        availabilityError = 'Availability could not be loaded. Please retry.';
    }
    if (version === requestVersion) {
      loading = false;
      render();
    }
  }
  function changeDate(value, resetStrip = false) {
    date = value;
    month = monthOf(date);
    if (resetStrip) stripStart = date;
    void loadAvailability();
  }
  async function refresh() {
    data = await source.load();
    await loadAvailability();
  }
  function bind(root) {
    root
      .querySelectorAll('[data-bk-action]')
      .forEach(
        (el) =>
          (el.onclick = () =>
            Promise.resolve(handle(el.dataset.bkAction)).catch((error) =>
              message(error.message, true),
            )),
      );
  }
  function dialog(title, body, label, submit) {
    const d = modal(
      title,
      body +
        (submit
          ? `<button class="a-btn primary bk-submit" type="submit" value="next">${label}</button>`
          : ''),
    );
    d.classList.add('bk-dialog');
    bind(d);
    if (submit)
      d.querySelector('form').onsubmit = async (e) => {
        if (e.submitter?.value === 'cancel') return;
        e.preventDefault();
        const button = e.submitter || d.querySelector('.bk-submit');
        button.disabled = true;
        try {
          await submit(Object.fromEntries(new FormData(e.target)));
        } catch (error) {
          d.querySelector('.error').textContent = error.message;
        } finally {
          button.disabled = false;
        }
      };
    return d;
  }
  function details(id) { openBooking(id); }
  function menu(id) {
    const b = data.bookings.find((b) => b.id === id);
    const active = b.status !== 'cancelled';
    dialog(
      'Booking actions',
      `<p class="bk-menu-customer">${esc(b.customer_name)} · ${esc(bookingRef(b))}</p><div class="bk-menu-actions">${command('detail:' + id, icon('calendar-days') + 'View Booking')}${source.can('customers') && b.user_id ? command('customer:' + id, icon('user-round') + 'View Customer') : ''}${source.can('bookings') && active ? `${b.status === 'confirmed' ? command('checkin:' + id, icon('circle-check') + 'Check In') : ''}${b.payment_status === 'not_paid' ? command('collect:' + id, icon('wallet') + 'Collect Payment') : ''}${command('cancel:' + id, icon('circle-x') + 'Cancel Booking', 'danger')}` : ''}</div>`,
    );
  }
  async function mutate(action, id, values = {}) {
    await source[action](id, values.reason);
    await refresh();
    document.querySelector('#app-dialog').close();
    message(
      source.preview
        ? 'Preview updated locally. No live record was changed.'
        : action === 'collect'
          ? 'Received payment recorded.'
          : 'Booking updated.',
    );
  }
  function add(start, existing = {}) {
    if (!source.can('bookings')) throw new Error('Your role cannot add bookings.');
    const duration = data.settings.slot_duration_minutes || 60;
    const initial = { date, start: start ?? 9, count: 1, players: 4, ...existing };
    const initialCustomer = data.customers.find((c) => c.id === initial.customer);
    const d = dialog(
      'Add Booking',
      `<p class="bk-step">1 / Details & availability</p>${source.preview ? '<p class="muted">Sample booking only. Changes stay in this preview.</p>' : '<p class="muted">Select an existing customer. New customers can register through the public booking flow.</p>'}<label class="a-field">Customer<select name="customer" required><option value="">Select customer</option>${data.customers.map((c) => `<option value="${esc(c.id)}" ${initial.customer === c.id ? 'selected' : ''}>${esc(c.full_name || c.email)}</option>`).join('')}</select></label><div class="bk-form-grid">${field('Date', 'date', initial.date, 'date', 'required')}${field('Start time', 'start', `${String(Math.floor(initial.start)).padStart(2, '0')}:${String((initial.start % 1) * 60).padStart(2, '0')}`, 'time', `required step="${duration * 60}"`)}${field('Duration (slots)', 'count', initial.count, 'number', 'min="1" max="17" required')}${field('Player count', 'players', initial.players, 'number', 'min="2" max="30" required')}</div><p class="muted">Each slot is ${duration} minutes.</p>${field('Customer name', 'name', initial.name || initialCustomer?.full_name || '', 'text', 'required minlength="2" maxlength="100"')}${field('Mobile number', 'phone', initial.phone || initialCustomer?.phone || '', 'tel', 'required')}${field('Email (optional)', 'email', initial.email || '', 'email')}${field('Location', 'location', initial.location || initialCustomer?.address || '', 'text', 'required minlength="3" maxlength="250"')}`,
      'Check availability & review',
      async (values) => {
        const [h, m] = values.start.split(':').map(Number);
        values.start = h + m / 60;
        values.phone = normalizeMobile(values.phone);
        values.requestId = existing.requestId || crypto.randomUUID();
        const errors = customerErrors({
          name: values.name,
          phone: values.phone,
          email: values.email,
          location: values.location,
          players: Number(values.players),
        });
        if (Object.keys(errors).length) throw new Error(Object.values(errors)[0]);
        if (!data.customers.some((c) => c.id === values.customer))
          throw new Error('Choose an existing customer.');
        const fresh = await source.load(),
          slots = await source.availability(values.date);
        const hours = selectedHours(values.date, values.start, Number(values.count), fresh, slots);
        const price = hours.reduce(
          (sum, hour) => sum + Number(slots.find((s) => Number(s.start_hour) === hour)?.price || 0),
          0,
        );
        review(values, hours, price);
      },
    );
    d.querySelector('[name="customer"]').onchange = (e) => {
      const c = data.customers.find((c) => c.id === e.target.value);
      if (!c) return;
      for (const [key, value] of Object.entries({
        name: c.full_name,
        phone: c.phone,
        email: c.email,
        location: c.address || c.pin_code,
      }))
        d.querySelector(`[name="${key}"]`).value = value || '';
    };
  }
  function review(values, hours, price) {
    const d = dialog(
      'Review booking',
      `<p class="bk-step">2 / Review & confirm</p><h3>${esc(values.name)}</h3><p>${dateLabel(values.date)} · ${timeRange(hours[0], hours.at(-1) + (data.settings.slot_duration_minutes || 60) / 60)}</p><p>${values.players} players · ${money(price)}</p><p>Payment: Unpaid · Pay at venue</p><p class="muted">${source.preview ? 'This creates a local sample booking only.' : 'Availability is checked again before confirmation. The server calculates the final price.'}</p>${command('edit-draft', 'Edit details', 'bk-dialog-action')}`,
      source.preview ? 'Confirm sample booking' : 'Confirm Booking',
      async () => {
        const fresh = await source.load(),
          slots = await source.availability(values.date);
        selectedHours(values.date, values.start, Number(values.count), fresh, slots);
        const booking = await source.create(values, hours);
        date = values.date;
        month = monthOf(date);
        stripStart = date;
        await refresh();
        dialog(
          source.preview ? 'Sample booking added' : 'Booking confirmed',
          `<h3>${esc(values.name)}</h3><p>${esc(bookingRef(booking))}</p><p>${dateLabel(date)} · ${timeRange(hours[0], hours.at(-1) + (data.settings.slot_duration_minutes || 60) / 60)}</p><p>${money(booking.total_amount)} · Unpaid</p>${source.preview ? '<p class="muted">Saved only in this preview session. No live booking was created.</p>' : ''}`,
        );
      },
    );
    d.querySelector('[data-bk-action="edit-draft"]').onclick = () => add(values.start, values);
  }
  function block(start = 9) {
    if (!source.can('maintenance')) throw new Error('Your role cannot block slots.');
    const duration = data.settings.slot_duration_minutes || 60;
    dialog(
      'Block Slot',
      `<p>Reserve consecutive available slots for maintenance. Existing bookings cannot be overwritten.</p>${field('Date', 'date', date, 'date', 'required')}${field('Start time', 'start', `${String(Math.floor(start)).padStart(2, '0')}:${String((start % 1) * 60).padStart(2, '0')}`, 'time', `required step="${duration * 60}"`)}${field('Number of slots', 'count', 1, 'number', 'required min="1" max="17"')}${field('Reason', 'reason', '', 'text', 'required minlength="3" maxlength="250"')}${source.preview ? '<p class="muted">Local sample schedule only.</p>' : ''}`,
      source.preview ? 'Block Slot in preview' : 'Confirm Block Slot',
      async (values) => {
        const [h, m] = values.start.split(':').map(Number);
        const fresh = await source.load(),
          slots = await source.availability(values.date);
        const hours = selectedHours(values.date, h + m / 60, Number(values.count), fresh, slots);
        await source.block(values, hours, duration);
        date = values.date;
        month = monthOf(date);
        stripStart = date;
        await refresh();
        document.querySelector('#app-dialog').close();
        message(source.preview ? 'Slot blocked in the local preview only.' : 'Slot blocked.');
      },
    );
  }
  function handle(action) {
    const [type, value] = action.split(':');
    if (type === 'mode') {
      if(value==='calendar'&&mode!=='calendar')selection={anchor:null,from:date,to:date,complete:true};
      mode = value;
      render();
      window.scrollTo(0, 0);
    } else if(type==='range') advancedRange();
    else if(type==='more'){limit+=50;render();}
    else if (type === 'date') {if(mode==='calendar'){selection=rangeSelection(selection,value);limit=50;}changeDate(value);}
    else if (type === 'month') {
      month = moveMonth(month, Number(value));
      render();
    } else if (type === 'day') changeDate(addDays(date, Number(value)), true);
    else if (type === 'payment') {
      payment = value;
      render();
    } else if (type === 'period') {
      period = value;
      render();
    } else if (type === 'search') {
      searchOpen = !searchOpen;
      render();
      app.querySelector('[type="search"]')?.focus();
    } else if (type === 'clear-search') {
      search = '';
      render();
      app.querySelector('[type="search"]')?.focus();
    } else if (type === 'detail') details(value);
    else if (type === 'menu') menu(value);
    else if (type === 'add') add(value === undefined ? undefined : Number(value));
    else if (type === 'block') block();
    else if (type === 'retry') return loadAvailability();
    else if (type === 'slot') {
      const s = daySlots(data, date, availability).find((s) => s.start === Number(value));
      dialog(
        'Slot details',
        `<p>${timeRange(s.start, s.end)}</p><p>${esc(s.reason || (s.status === 'unavailable' ? 'This slot is unavailable or has already passed.' : 'Checking availability. Please try again.'))}</p>`,
      );
    } else if (['cancel', 'checkin', 'collect', 'customer'].includes(type)) {
      const b = data.bookings.find((b) => b.id === value);
      if (type === 'customer') {
        if (!source.can('customers')) throw new Error('Your role cannot view customer profiles.');
        location.href=adminUrl('customers/'+encodeURIComponent(b.user_id),source.preview);
      } else {
        if (!source.can('bookings')) throw new Error('Your role cannot change bookings.');
        if(type==='collect')location.href=adminUrl('payments?booking='+value+'&action=collect',source.preview);
        else if (type === 'cancel')
          dialog(
            'Cancel Booking?',
            `<p>Cancel ${esc(b.customer_name)}’s booking on ${dateLabel(b.booking_date)} at ${hourLabel(b.hours[0])}?</p><p>The reserved slots will be released. This does not automatically refund a payment.</p>${source.preview ? '<p class="muted">Sample booking only.</p>' : ''}${field('Cancellation reason','reason','','text','required minlength="3"')}`,
            source.preview ? 'Cancel sample booking' : 'Confirm cancellation',
            values => mutate('cancel', value,values),
          );
        else
          dialog(
            'Check In',
            `<p>Confirm ${esc(b.customer_name)} has arrived for ${timeRange(b.hours[0], bookingEnd(b))}.</p>`,
            source.preview ? 'Check in sample booking' : 'Confirm check in',
            () => mutate('checkIn', value),
          );
      }
    }
    if (['mode', 'date', 'period'].includes(type)) document.querySelector('#app-dialog')?.close();
  }
  await loadAvailability();
  if (query.get('payment') === 'unpaid') {
    payment = 'unpaid';
    render();
  }
  if (query.get('action') === 'add') add(undefined,{customer:query.get('customer')||''});
  if (query.get('action') === 'block') block();
}

export async function bookings() {
  const { createBookingsSource } = await import('./bookings-source.js');
  await mountBookings(createBookingsSource());
}
