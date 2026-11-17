import { initials, icon, esc, money } from './ui.js';
import { received, outstanding, bookingStart } from './finance.js';
import { bookingRef, timeRange, bookingEnd } from './bookings-model.js';
import { bookingStatus } from './bookings.js';

const card = (title, body, action = '') =>
  `<section class="cp-card"><div class="cp-card-heading"><h2>${title}</h2>${action}</div>${body}</section>`;

const when = (value) =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));

function paymentState(booking, payments) {
  if (booking.status === 'cancelled') return { label: 'Cancelled', kind: 'cancelled' };
  const net = received(payments.filter((payment) => payment.booking_id === booking.id));
  if (net >= Number(booking.total_amount)) return { label: 'Paid', kind: 'paid' };
  if (net > 0) return { label: 'Part paid', kind: 'pending' };
  if (booking.payment_status === 'refunded') return { label: 'Refunded', kind: 'refunded' };
  return { label: 'Pending', kind: 'pending' };
}

function dateBlock(value) {
  const date = new Date(value + 'T12:00:00+05:30');
  return `<span class="cp-history-date"><strong>${new Intl.DateTimeFormat('en-IN', { day: '2-digit', timeZone: 'Asia/Kolkata' }).format(date)}</strong><small>${new Intl.DateTimeFormat('en-IN', { month: 'short', timeZone: 'Asia/Kolkata' }).format(date)}</small></span>`;
}

export function customerHeader({ person, avatar, returnTo, bookings, payments, tab, tabs }) {
  const phone = (person.phone || '').replace(/\D/g, ''),
    international = phone.length === 10 ? '91' + phone : phone,
    totalPlayers = bookings
      .filter((booking) => booking.status !== 'cancelled')
      .reduce((sum, booking) => sum + Number(booking.players || 0), 0),
    totalSpent = received(payments),
    locationUrl = person.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(person.address)}`
      : '';
  const contact = (label, ic, url, external = false) =>
    url
      ? `<a class="cp-contact" href="${esc(url)}" ${external ? 'target="_blank" rel="noopener"' : ''}>${icon(ic)}<span>${label}</span></a>`
      : `<button class="cp-contact" type="button" disabled title="${label} information is unavailable">${icon(ic)}<span>${label}</span></button>`;
  const category = person.is_blocked ? 'Blocked' : 'Customer';

  return `<header class="cp-header">
    <div class="cp-toolbar">
      <a href="${esc(returnTo)}" aria-label="Back">${icon('chevron-left')}</a>
      <h1>Customer Profile</h1>
      <button type="button" data-menu aria-label="Customer actions">${icon('ellipsis')}</button>
    </div>
    <section class="cp-profile-card" aria-label="Customer information">
      <div class="cp-identity">
        <span class="cp-avatar">${avatar ? `<img src="${esc(avatar)}" width="72" height="72" alt="${esc(person.full_name)}">` : esc(initials(person.full_name))}</span>
        <div>
          <h2>${esc(person.full_name)} <span class="cp-category">${category}</span></h2>
          <p>${esc(person.phone || 'Phone not supplied')}</p>
          <p>${esc(person.email || 'Email not supplied')}</p>
          ${person.address ? `<p class="cp-location-line">${icon('map-pin')}${esc(person.address)}</p>` : ''}
        </div>
      </div>
      <div class="cp-quick">
        ${contact('Call', 'phone', phone ? 'tel:+' + international : '')}
        ${contact('WhatsApp', 'message-circle', phone ? 'https://wa.me/' + international : '', true)}
        ${contact('Email', 'mail', person.email ? 'mailto:' + person.email : '')}
        ${contact('Location', 'map-pin', locationUrl, true)}
      </div>
    </section>
    <section class="cp-stats" aria-label="Customer statistics">
      <div><span class="cp-stat-icon">${icon('calendar-days')}</span><strong>${bookings.length}</strong><small>Total bookings</small></div>
      <div><span class="cp-stat-icon">${icon('users-round')}</span><strong>${totalPlayers}</strong><small>Total players</small></div>
      <div><span class="cp-stat-icon">${icon('indian-rupee')}</span><strong>${money(totalSpent)}</strong><small>Total spent</small></div>
    </section>
    <div class="cp-tabs-shell">
      <div class="cp-tabs" role="tablist" aria-label="Customer profile sections">
        ${tabs.map((name) => `<button type="button" role="tab" data-tab="${name}" id="cp-tab-${name}" aria-selected="${tab === name}" aria-controls="cp-panel" tabindex="${tab === name ? 0 : -1}">${name}</button>`).join('')}
      </div>
    </div>
  </header>`;
}

export function customerContent({
  person,
  bookings,
  payments,
  data,
  source,
  route,
  id,
  tab,
  filter,
  search,
  sort,
  limit,
  notes,
  notesError,
  communications,
  communicationError,
  photos,
  photoUrls,
}) {
  const due = bookings.reduce((sum, booking) => sum + outstanding(booking, payments), 0),
    author = (profileId) =>
      data.profiles.find((profile) => profile.id === profileId)?.full_name || 'Staff member';
  const tags = () =>
    person.tags?.length
      ? person.tags.map((tag) => `<span class="cp-tag">${esc(tag)}</span>`).join('')
      : '<p class="cp-empty-copy">No customer tags yet.</p>';

  if (tab === 'Bookings') {
    const list = bookings
      .filter(
        (booking) =>
          (filter === 'all' ||
            bookingStatus(booking) === filter ||
            (filter === 'upcoming' && bookingStatus(booking) === 'live')) &&
          [bookingRef(booking), booking.booking_date, booking.customer_name]
            .join(' ')
            .toLowerCase()
            .includes(search.toLowerCase()),
      )
      .sort((a, b) =>
        sort === 'oldest' ? bookingStart(a) - bookingStart(b) : bookingStart(b) - bookingStart(a),
      );
    const rows = list
      .slice(0, limit)
      .map((booking) => {
        const state = paymentState(booking, payments),
          duration = Math.round((bookingEnd(booking) - Number(booking.hours[0])) * 60),
          venue = data.venue?.name || 'The Turf';
        return `<button type="button" class="cp-history-row" data-open="${booking.id}" aria-label="Open ${esc(bookingRef(booking))} booking details">
          ${dateBlock(booking.booking_date)}
          <span class="cp-history-copy">
            <strong>${esc(venue)}</strong>
            <small>${esc(timeRange(booking.hours[0], bookingEnd(booking)))}${duration !== 60 ? ` · ${duration} min` : ''}</small>
            <small>${icon('users-round')}${Number(booking.players || 0)} players</small>
          </span>
          <span class="cp-history-total">
            <em class="cp-booking-state ${state.kind}">${state.label}</em>
            <strong>${money(booking.total_amount)}</strong>
          </span>
          ${icon('chevron-right')}
        </button>`;
      })
      .join('');
    return `<div class="cp-section-heading">
        <h2>Booking History</h2>
        <label class="cp-sort"><span class="sr-only">Booking order</span><select data-sort aria-label="Booking order"><option value="latest" ${sort === 'latest' ? 'selected' : ''}>Latest First</option><option value="oldest" ${sort === 'oldest' ? 'selected' : ''}>Oldest First</option></select></label>
      </div>
      <div class="cp-history-list">${rows || `<div class="cp-empty"><strong>No bookings found</strong><p>${bookings.length ? 'Change the search or filter to see more bookings.' : 'This customer has no booking history yet.'}</p></div>`}</div>
      ${list.length > limit ? '<button type="button" class="cp-load-more" data-more>Load more bookings</button>' : ''}
      ${source.can('bookings') ? `<a class="cp-add-booking" href="${route('bookings?action=add&customer=' + id)}">${icon('plus')}Add Booking</a>` : ''}`;
  }

  if (tab === 'Payments') {
    const history = payments
      .slice()
      .sort((a, b) => String(b.paid_at).localeCompare(String(a.paid_at)))
      .slice(0, limit)
      .map((payment) => {
        const booking = bookings.find((item) => item.id === payment.booking_id);
        return `<a class="cp-payment-row" href="${route('payments/' + payment.id)}">
          <span class="cp-payment-icon">${icon('wallet')}</span>
          <span><strong>${money(payment.amount)}</strong><small>${esc(payment.method.toUpperCase())} · ${when(payment.paid_at)}</small><small>${booking ? esc(bookingRef(booking)) : 'Booking unavailable'} · ${esc(payment.status.replaceAll('_', ' '))} · Recorded by ${esc(author(payment.recorded_by))}</small></span>
          ${icon('chevron-right')}
        </a>`;
      })
      .join('');
    return `${card('Payment Summary', `<div class="cp-finance"><div><small>Total received</small><strong>${money(received(payments))}</strong></div><div><small>Outstanding</small><strong>${money(due)}</strong></div></div><p class="cp-empty-copy">Only verified receipts count toward the received total.</p>`)}
      <div class="cp-section-heading"><h2>Payment History</h2></div>
      <div class="cp-payment-list">${history || '<div class="cp-empty"><strong>No payments yet</strong><p>Verified payments for this customer will appear here.</p></div>'}</div>
      ${payments.length > limit ? '<button type="button" class="cp-load-more" data-more>Load more payments</button>' : ''}`;
  }

  if (tab === 'Photos') {
    const gallery = photos
      .map((photo) => {
        const url = photoUrls?.get(photo.id);
        return url
          ? `<figure class="cp-photo"><img src="${esc(url)}" width="320" height="240" loading="lazy" alt="Gameplay photo for ${esc(person.full_name)}"><figcaption>${photo.created_at ? when(photo.created_at) : 'Gameplay photo'}</figcaption></figure>`
          : '';
      })
      .join('');
    return `<div class="cp-section-heading"><h2>Gameplay Photos</h2></div><div class="cp-gallery">${gallery || '<div class="cp-empty"><strong>No gameplay photos</strong><p>Photos linked to this customer will appear here.</p></div>'}</div>`;
  }

  return `<div class="cp-section-heading"><h2>Notes</h2>${source.can('customers') ? '<button type="button" class="cp-text-action" data-add-note>+ Add Note</button>' : ''}</div>
    ${notesError ? `<div class="cp-empty error"><strong>Notes unavailable</strong><p>${esc(notesError)}</p></div>` : notes.map((note) => `<article class="cp-note-card"><header><span class="op-avatar">${esc(author(note.author_id).slice(0, 1))}</span><span><strong>${esc(author(note.author_id))}</strong><small>${when(note.updated_at || note.created_at)}</small></span><button type="button" class="cp-icon" data-note-menu="${note.id}" aria-label="Note actions">${icon('ellipsis')}</button></header><p>${esc(note.note)}</p></article>`).join('') || '<div class="cp-empty"><strong>No notes yet</strong><p>Add an internal note for the venue team.</p></div>'}
    ${card('Customer Tags', `<div class="cp-tags">${tags()}</div>`, source.can('customers') ? '<button type="button" class="cp-text-action" data-tags>Edit Tags</button>' : '')}
    ${card('Communication History', communicationError ? `<p class="cp-empty-copy">${esc(communicationError)}</p>` : communications.slice(0, limit).map((item) => `<article class="cp-communication"><strong>${esc(item.title)}</strong><p>${esc(item.message)}</p><small>${when(item.created_at)}</small></article>`).join('') || '<p class="cp-empty-copy">No logged venue communications.</p>')}`;
}
