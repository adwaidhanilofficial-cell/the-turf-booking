import { initials } from './ui.js';
import { icon, esc, money } from './ui.js';
import { received, outstanding, bookingStart } from './finance.js';
import { bookingRef, timeRange, bookingEnd } from './bookings-model.js';
import { bookingStatus } from './bookings.js';
import { slotProgress } from './slot-progress.js';
const card = (title, body, action = '') =>
  `<section class="cp-card"><div class="op-toolbar"><h2>${title}</h2>${action}</div>${body}</section>`;
const when = (value) =>
  new Date(value).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
function badge(b, payments) {
  const net = received(payments.filter((p) => p.booking_id === b.id)),
    paid = net >= Number(b.total_amount);
  return `<span class="flow-badge ${paid ? 'paid' : 'unpaid'}">${paid ? 'Paid' : net > 0 ? 'Part paid' : b.payment_status === 'refunded' ? 'Refunded' : 'Unpaid'}</span>`;
}

export function customerHeader({ person, avatar, returnTo, bookings, payments, tab, tabs }) {
  const phone = (person.phone || '').replace(/\D/g, ''),
    international = phone.length === 10 ? '91' + phone : phone;
  const contact = (label, ic, url) =>
    url
      ? `<a href="${esc(url)}" ${url.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${icon(ic)}${label}</a>`
      : `<button disabled title="Contact information not supplied">${icon(ic)}${label}</button>`;
  const category = person.is_blocked
    ? 'Blocked'
    : person.tags?.includes('Regular')
      ? 'Regular'
      : 'Customer';
  return `<header class="cp-header"><div class="cp-toolbar"><a href="${esc(returnTo)}" aria-label="Back">${icon('chevron-left')}</a><h1>Customer Profile</h1><button data-edit>${icon('pencil')}Edit</button><button data-menu aria-label="Customer actions">${icon('ellipsis-vertical')}</button></div><div class="cp-identity"><span class="cp-avatar">${avatar ? `<img src="${esc(avatar)}" alt="${esc(person.full_name)}">` : esc(initials(person.full_name))}</span><div><h2>${esc(person.full_name)} <span class="cp-category">${category}</span></h2><p>${esc(person.phone || 'Phone not supplied')}</p><p>${esc(person.email || 'Email not supplied')}</p><p>${icon('map-pin')}${esc(person.address || 'Location not supplied')}</p></div></div><div class="cp-quick">${contact('Call', 'phone', phone ? 'tel:+' + international : '')}${contact('WhatsApp', 'message-circle', phone ? 'https://wa.me/' + international : '')}${contact('Message', 'mail', person.email ? 'mailto:' + person.email : phone ? 'sms:+' + international : '')}<button data-more-menu>${icon('ellipsis')}More</button></div><div class="cp-stats">${[
    ['Total Bookings', bookings.length],
    ['Completed', bookings.filter((b) => bookingStatus(b) === 'completed').length],
    ['Cancelled', bookings.filter((b) => b.status === 'cancelled').length],
    ['Unpaid', bookings.filter((b) => outstanding(b, payments) > 0).length],
  ]
    .map(([label, value]) => `<div><strong>${value}</strong><small>${label}</small></div>`)
    .join(
      '',
    )}</div><div class="cp-tabs" role="tablist" aria-label="Customer profile sections">${tabs.map((t) => `<button role="tab" data-tab="${t}" id="cp-tab-${t}" aria-selected="${tab === t}" aria-controls="cp-panel" tabindex="${tab === t ? 0 : -1}">${t}</button>`).join('')}</div></header>`;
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
  limit,
  expanded,
  notes,
  notesError,
  communications,
  communicationError,
  joined,
}) {
  const due = bookings.reduce((n, b) => n + outstanding(b, payments), 0),
    author = (id) => data.profiles.find((p) => p.id === id)?.full_name || 'Staff member';
  const tags = () =>
    person.tags?.length
      ? person.tags.map((t) => `<span class="cp-tag">${esc(t)}</span>`).join('')
      : '<p class="op-note">No customer tags.</p>';
  const recent = (b) =>
    `<button class="cp-recent" data-open="${b.id}"><span><strong>${esc(bookingRef(b))}</strong><small>${b.booking_date} · ${timeRange(b.hours[0], bookingEnd(b))}</small></span>${badge(b, payments)}${icon('chevron-right')}</button>`;
  function bookingCard(b) {
    const status = bookingStatus(b),
      balance = outstanding(b, payments),
      paid = received(payments.filter((p) => p.booking_id === b.id)) >= Number(b.total_amount);
    return `<article class="cp-booking ${expanded === b.id ? 'expanded' : ''}" data-booking="${b.id}"><button class="cp-booking-head" data-expand="${b.id}" aria-expanded="${expanded === b.id}" aria-label="${esc(bookingRef(b))} booking actions"><img src="/assets/images/admin-venue.jpg" alt="Turf venue"><span><strong>${esc(data.venue?.name || 'Turf venue')}</strong><small>${esc(bookingRef(b))} · ${status === 'live' ? 'Ongoing' : esc(status)}</small></span>${badge(b, payments)}</button><div class="cp-booking-info"><span>${icon('calendar-days')}${b.booking_date}</span><span>${icon('clock-3')}${timeRange(b.hours[0], bookingEnd(b))}</span><span>${icon('users-round')}${b.players} players</span><strong>${money(b.total_amount)}</strong></div>${slotProgress(b, paid, false)}${expanded === b.id ? `<div class="cp-booking-actions"><button data-open="${b.id}">View Details</button>${balance > 0 && source.can('bookings') ? `<button class="primary" data-pay="${b.id}">Accept Payment</button>` : ''}${source.can('bookings') && b.status !== 'cancelled' ? `<button class="danger" data-cancel="${b.id}">Cancel Booking</button>` : ''}</div>` : ''}</article>`;
  }
  if (tab === 'Overview')
    return (
      card(
        'Personal Information',
        `<dl class="cp-info">${[
          ['Name', person.full_name],
          ['Phone', person.phone || 'Not supplied'],
          ['Email', person.email || 'Not supplied'],
          ['Location', person.address || 'Not supplied'],
          ['PIN', person.pin_code || 'Not supplied'],
          ['Joined', joined],
        ]
          .map(([label, value]) => `<div><dt>${label}</dt><dd>${esc(value)}</dd></div>`)
          .join('')}</dl>`,
      ) +
      card(
        'Booking Summary',
        `<div class="cp-finance"><div><small>Total paid</small><strong>${money(received(payments))}</strong></div><div><small>Outstanding</small><strong>${money(due)}</strong></div></div><div>${tags()}</div>`,
      ) +
      card(
        'Recent Activity',
        bookings
          .slice()
          .sort((a, b) => bookingStart(b) - bookingStart(a))
          .slice(0, 3)
          .map(recent)
          .join('') || '<p class="op-note">No bookings yet.</p>',
        '<button class="op-link" data-tab="Bookings">View All</button>',
      )
    );
  if (tab === 'Bookings') {
    const list = bookings
      .filter(
        (b) =>
          (filter === 'all' ||
            bookingStatus(b) === filter ||
            (filter === 'upcoming' && bookingStatus(b) === 'live')) &&
          [bookingRef(b), b.booking_date].join(' ').toLowerCase().includes(search.toLowerCase()),
      )
      .sort((a, b) =>
        filter === 'upcoming'
          ? bookingStart(a) - bookingStart(b)
          : bookingStart(b) - bookingStart(a),
      );
    return `<div class="cp-section-heading"><h2>Bookings <small>(${list.length})</small></h2>${source.can('bookings') ? `<a class="op-link" href="${route('bookings?action=add&customer=' + id)}">+ Add Booking</a>` : ''}</div><input class="cp-search" type="search" aria-label="Search customer bookings" placeholder="Search booking ID or date" value="${esc(search)}"><div class="cp-filter" role="group" aria-label="Customer booking filters">${['all', 'upcoming', 'completed', 'cancelled'].map((f) => `<button data-filter="${f}" aria-pressed="${filter === f}" class="${filter === f ? 'active' : ''}">${f[0].toUpperCase() + f.slice(1)}</button>`).join('')}</div>${list.slice(0, limit).map(bookingCard).join('') || card('No bookings', '<p class="op-note">No bookings match this filter.</p>')}${list.length > limit ? '<button class="flow-button secondary" data-more>Load more bookings</button>' : ''}`;
  }
  if (tab === 'Payments')
    return (
      card(
        'Payment Summary',
        `<div class="cp-finance"><div><small>Total received</small><strong>${money(received(payments))}</strong></div><div><small>Outstanding</small><strong>${money(due)}</strong></div></div><p class="op-note">Verified receipts less recorded refunds. Unverified claims are excluded.</p>`,
      ) +
      `<h2 class="cp-section-title">Payment History</h2>` +
      (payments
        .slice()
        .sort((a, b) => b.paid_at.localeCompare(a.paid_at))
        .slice(0, limit)
        .map((p) => {
          const b = bookings.find((b) => b.id === p.booking_id);
          return `<a class="cp-card cp-payment" href="${route('payments/' + p.id)}"><div class="op-toolbar"><strong>${money(p.amount)}</strong><span class="cp-status">${esc(p.status.replaceAll('_', ' '))}</span></div><p>${esc(p.method.toUpperCase())} · ${when(p.paid_at)}</p><p>${b ? esc(bookingRef(b)) : 'Booking unavailable'} · Recorded by ${esc(author(p.recorded_by))}</p>${p.notes ? `<small>${esc(p.notes)}</small>` : ''}</a>`;
        })
        .join('') ||
        card('No payments yet', '<p class="op-note">Received payments will appear here.</p>')) +
      (payments.length > limit
        ? '<button class="flow-button secondary" data-more>Load more payments</button>'
        : '')
    );
  return (
    `<div class="cp-section-heading"><h2>Notes & Tags</h2><button class="op-link" data-add-note>+ Add Note</button></div>` +
    (notesError
      ? card('Notes unavailable', `<p>${notesError}</p>`)
      : notes
          .map(
            (n) =>
              `<article class="cp-card cp-note"><header><span class="op-avatar">${esc(author(n.author_id).slice(0, 1))}</span><span><strong>${esc(author(n.author_id))}</strong><small>${when(n.updated_at || n.created_at)}</small></span><button class="cp-icon" data-note-menu="${n.id}" aria-label="Note actions">${icon('ellipsis-vertical')}</button></header><p>${esc(n.note)}</p></article>`,
          )
          .join('') || card('Notes', '<p class="op-note">No notes yet.</p>')) +
    card('Customer Tags', tags(), '<button class="op-link" data-tags>Edit Tags</button>') +
    card(
      'Communication History',
      communicationError
        ? `<p class="op-note">${esc(communicationError)}</p>`
        : communications
            .slice(0, limit)
            .map(
              (n) =>
                `<article class="cp-note"><strong>${esc(n.title)}</strong><p>${esc(n.message)}</p><small>${when(n.created_at)}</small></article>`,
            )
            .join('') ||
            '<p class="op-note">No logged interactions. Opening a call, WhatsApp or Message does not record a sent message.</p>',
    ) +
    `<button class="flow-button danger cp-block" data-block>${icon('shield-ban')}${person.is_blocked ? 'Unblock Customer' : 'Block Customer'}</button><p class="cp-block-note">Blocking prevents future bookings. Existing reservations and payments remain unchanged.</p>`
  );
}
