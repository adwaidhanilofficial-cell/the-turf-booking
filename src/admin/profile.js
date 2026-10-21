import { db, rows, result, save, remove, upload, imageUrl } from '../services/supabase.js';
import { currentAccess, layout } from './context.js';
import {
  area,
  btn,
  card,
  empty,
  esc,
  field,
  icon,
  link,
  message,
  modal,
  money,
  pill,
  stat,
  enhance,
} from './ui.js';
import { bookingStatus, bookingTime, paymentLabel } from './bookings.js';
export async function profilePage(id, admin) {
  const p = await result(db.from('profiles').select('*').eq('id', id).single()),
    bookings = await rows('bookings', (q) =>
      q.eq('user_id', id).order('booking_date', { ascending: false }),
    ),
    photos = await rows('gameplay_photos', (q) => q.eq('customer_id', id)),
    payments = await rows('payments', (q) => q.eq('customer_id', id)),
    notes = admin ? await rows('admin_customer_notes', (q) => q.eq('customer_id', id)) : [];
  const urls = await Promise.all(photos.map((p) => imageUrl('gameplay-photos', p.storage_path)));
  const due = bookings
      .filter((b) => b.payment_status === 'not_paid' && b.status !== 'cancelled')
      .reduce((s, b) => s + b.total_amount, 0),
    paid = payments.filter((p) => p.status === 'paid').reduce((s, p) => s + Number(p.amount), 0);
  let filter = 'all';
  let showAll = false;
  layout(
    admin ? 'Customer Profile' : 'My Profile',
    admin
      ? 'View customer details, bookings, payments and more.'
      : 'Your bookings, photos and game history.',
    `<div class="a-grid">${card('Customer since', new Date(p.created_at).toLocaleDateString())}${card('Last booking', bookings[0]?.booking_date || 'No bookings')}</div><div class="a-grid four">${stat('Total Bookings', bookings.length)}${stat('Completed', bookings.filter((b) => bookingStatus(b) === 'completed').length, 'circle-check')}${stat('Upcoming', bookings.filter((b) => bookingStatus(b) === 'upcoming').length, 'clock')}${stat('Cancelled', bookings.filter((b) => b.status === 'cancelled').length, 'circle-x')}</div><div class="a-grid four">${stat('Not Paid', bookings.filter((b) => b.payment_status === 'not_paid' && b.status !== 'cancelled').length, 'circle-alert')}${stat('Total Spent', money(paid), 'indian-rupee')}${stat('Paid', money(paid), 'credit-card')}${stat('Outstanding Due', money(due), 'receipt')}</div><div class="a-tabs">${['all', 'completed', 'upcoming', 'cancelled', 'paid', 'not_paid'].map((f) => btn({ all: 'All Bookings', completed: 'Completed', upcoming: 'Upcoming', cancelled: 'Cancelled', paid: 'Paid', not_paid: 'Not Paid' }[f], 'filter:' + f, f === filter ? 'primary' : '')).join('')}</div><div class="a-profile-history" id="history"></div><button class="a-row a-card a-view-bookings" data-action="all-bookings">View All Bookings (${bookings.length})<small>Detailed booking history, payments and more</small>›</button>${card('Gameplay Uploads (' + photos.length + ')', `<div class="a-gallery">${photos.map((p, i) => `<button style="border:0;background:none;padding:0" data-photo="${p.id}"><img src="${urls[i]}" alt="${esc(p.caption || 'Gameplay photo')}"></button>`).join('') || empty('No gameplay photos yet.')}</div>${!admin ? '<input id="gameplay-file" type="file" accept="image/jpeg,image/png,image/webp" hidden>' : ''}`, btn('View All', 'photos') + (!admin ? btn('Upload Photos', 'upload', 'soft') : ''))}<div class="a-grid">${card('Address', '<p class="muted">' + esc(p.address || p.pin_code || 'Not provided') + '</p>')}${admin ? card('Admin Notes (' + notes.length + ')', notes.map((n) => `<div class="a-card"><p>${esc(n.note)}</p><small>${new Date(n.created_at).toLocaleString()}</small></div>`).join('') || empty(), btn('Add Note', 'note', 'soft')) : card('Account', btn('Sign out', 'logout'))}</div>${card('Payments', (admin ? '<p>Refunded: ' + money(payments.filter((p) => p.status === 'refunded').reduce((s, p) => s + Number(p.amount), 0)) + '</p>' : '') + payments.map((p) => `<p>${money(p.amount)} · ${esc(p.status)} · ${new Date(p.paid_at).toLocaleDateString()}</p>`).join('') || empty())}`,
    'more',
  );
  if (!admin) {
    document.querySelector('.a-nav').innerHTML =
      '<a href="/">Home</a><a href="/date-time/">Book</a><a href="/profile/">Profile</a>';
    document.querySelector('.a-brand>a').href = '/';
    document.querySelector('.a-account')?.remove();
    document.querySelector('.a-header h1 a').href = '/';
  }
  document.querySelector('.a-header').classList.add('a-profile-header');
  const top = document.createElement('div');
  top.className = 'a-profile-top';
  top.innerHTML = `<span class="a-avatar">${esc(
    (p.full_name || 'C')
      .split(' ')
      .map((x) => x[0])
      .slice(0, 2)
      .join(''),
  )}</span><div><h2>${esc(p.full_name || 'Your profile')}</h2><p>${esc(p.phone)}</p><p>${esc(p.email)}</p><p>${esc(p.address)}</p><div class="a-actions">${btn('Edit Details', 'edit')}${admin ? `<a class="a-btn" href="tel:${esc(p.phone)}">Call</a><a class="a-btn" href="https://wa.me/91${esc(p.phone)}" target="_blank" rel="noopener">WhatsApp</a>${btn('Copy No.', 'copy')}${btn(p.is_blocked ? 'Unblock' : 'Block', 'block')}` : ''}</div></div>`;
  document.querySelector('.a-header').append(top);
  const on = (a, f) =>
    document
      .querySelector(`[data-action="${a}"]`)
      ?.addEventListener('click', () =>
        Promise.resolve(f()).catch((e) => message(e.message, true)),
      );
  function history() {
    document.querySelector('#history').innerHTML =
      bookings
        .filter(
          (b) => filter === 'all' || bookingStatus(b) === filter || b.payment_status === filter,
        )
        .slice(0, showAll ? undefined : 5)
        .map(
          (b) =>
            `<article class="a-booking"><small><b>${Number(b.booking_date.slice(-2))}</b>${new Date(b.booking_date + 'T12:00:00').toLocaleDateString('en', { month: 'short' })}<br>${b.booking_date.slice(0, 4)}</small><img src="/assets/images/admin-venue.jpg" alt="The Turf"><div><h3>The Turf</h3><p>${b.players} players · ${bookingTime(b)}</p></div>${pill(bookingStatus(b), bookingStatus(b) === 'upcoming' ? 'blue' : bookingStatus(b) === 'cancelled' ? 'red' : '')}${pill(paymentLabel(b), b.payment_status === 'paid' ? '' : 'red')}<button class="a-close" data-booking-id="${b.id}" aria-label="Booking details">›</button></article>`,
        )
        .join('') || empty();
  }
  history();
  on('all-bookings', () => {
    showAll = true;
    filter = 'all';
    history();
  });
  document.querySelectorAll('[data-action^="filter:"]').forEach(
    (b) =>
      (b.onclick = () => {
        filter = b.dataset.action.split(':')[1];
        history();
        document
          .querySelectorAll('[data-action^="filter:"]')
          .forEach((x) => x.classList.toggle('primary', x === b));
      }),
  );
  on('edit', () =>
    modal(
      'Edit profile',
      field('Full name', 'full_name', p.full_name, 'text', 'required') +
        field('Phone', 'phone', p.phone, 'tel') +
        field('Display email', 'email', p.email, 'email') +
        area('Address', 'address', p.address) +
        field('PIN', 'pin_code', p.pin_code),
      async (d) => {
        await result(db.from('profiles').update(d).eq('id', id));
        location.reload();
      },
    ),
  );
  on('copy', () =>
    navigator.clipboard.writeText(p.phone).then(() => message('Phone number copied')),
  );
  on('block', () =>
    modal(
      p.is_blocked ? 'Unblock customer?' : 'Block customer?',
      '<p>This changes whether this customer can make new bookings.</p>',
      async () => {
        await result(db.rpc('manage_profile', { p_id: id, p_blocked: !p.is_blocked }));
        location.reload();
      },
    ),
  );
  on('note', () =>
    modal('Admin note', area('Note', 'note'), async (d) => {
      await save('admin_customer_notes', { customer_id: id, note: d.note });
      location.reload();
    }),
  );
  function preview(index) {
    const photo = photos[index];
    const d = modal(
      'Gameplay photo',
      `<img src="${urls[index]}" alt="${esc(photo.caption || 'Gameplay photo')}" style="width:100%;border-radius:12px"><p>${esc(photo.caption || '')}</p>${btn('Delete photo', 'delete-photo', 'danger')}`,
    );
    d.querySelector('[data-action="delete-photo"]').onclick = () => {
      d.close();
      modal('Delete this photo?', '<p>This removes the selected gameplay photo.</p>', async () => {
        await result(db.storage.from('gameplay-photos').remove([photo.storage_path]));
        await remove('gameplay_photos', photo.id);
        location.reload();
      });
    };
  }
  document
    .querySelectorAll('[data-photo]')
    .forEach((b) => (b.onclick = () => preview(photos.findIndex((p) => p.id === b.dataset.photo))));
  on('photos', () => {
    const d = modal(
      'Gameplay photos',
      photos
        .map(
          (p, i) =>
            `<button data-photo-index="${i}" style="border:0;background:none"><img src="${urls[i]}" alt="Gameplay photo" width="90"></button>`,
        )
        .join('') || empty(),
    );
    d.querySelectorAll('[data-photo-index]').forEach(
      (b) =>
        (b.onclick = () => {
          d.close();
          preview(Number(b.dataset.photoIndex));
        }),
    );
  });
  if (!admin) {
    on('upload', () => document.querySelector('#gameplay-file').click());
    document.querySelector('#gameplay-file').onchange = async (e) => {
      try {
        const path = await upload('gameplay-photos', e.target.files[0], id);
        try {
          await save('gameplay_photos', { customer_id: id, storage_path: path });
        } catch (error) {
          await db.storage.from('gameplay-photos').remove([path]);
          throw error;
        }
        location.reload();
      } catch (e) {
        message(e.message, true);
      }
    };
    on('logout', () =>
      modal('Sign out?', '<p>Sign out from this device?</p>', async () => {
        await db.auth.signOut({ scope: 'local' });
        location.href = '/';
      }),
    );
  }
  enhance();
}
