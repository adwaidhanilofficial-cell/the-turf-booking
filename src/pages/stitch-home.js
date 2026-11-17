import '../styles/tailwind.css';
import '../styles/stitch-home.css';
import { db, result } from '../services/supabase.js';
import { getMyBookings, getNextUpcomingBooking, findBooking } from '../services/bookings.js';
import { publicGameplayMedia, publicOfficialMedia, mediaUrl } from '../services/gallery.js';
import { saveReceipt } from '../lib/store.js';
import { navigate } from '../lib/navigation.js';
import { VENUE, managerPhone } from '../lib/config.js';
import { hourLabel } from '../lib/booking.js';

function modal(title) {
  document.querySelector('.stitch-dialog')?.remove();
  const dialog = document.createElement('dialog');
  dialog.className = 'stitch-dialog';
  dialog.innerHTML =
    '<header><h2></h2><button aria-label="Close" type="button">×</button></header><div class="stitch-dialog-body"></div>';
  dialog.querySelector('h2').textContent = title;
  dialog.querySelector('button').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

async function myBookings() {
  const body = modal('My Bookings').querySelector('.stitch-dialog-body');
  body.textContent = 'Loading…';
  try {
    const bookings = await getMyBookings();
    body.replaceChildren();
    if (!bookings.length) body.textContent = 'No bookings found for this account.';
    for (const booking of bookings) {
      const a = document.createElement('a');
      a.href = '/booking-confirmed/';
      a.textContent = `${booking.date} · ${booking.reference || booking.id}`;
      a.onclick = (event) => {
        event.preventDefault();
        saveReceipt(booking);
        navigate('booking-confirmed');
      };
      body.append(a);
    }
    const form = document.createElement('form');
    form.innerHTML =
      '<h3>Find a booking</h3><label>Booking ID<input name="id" required></label><label>Mobile number<input name="phone" required inputmode="tel"></label><button>Find booking</button><p role="alert"></p>';
    form.onsubmit = async (event) => {
      event.preventDefault();
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        const values = Object.fromEntries(new FormData(form));
        let id = values.id.trim().replace(/^TURF-/i, '');
        try {
          id = JSON.parse(values.id).bookingId || id;
        } catch {}
        saveReceipt(await findBooking(id, values.phone.trim()));
        navigate('booking-confirmed');
      } catch (error) {
        form.querySelector('[role="alert"]').textContent = error.message;
      } finally {
        button.disabled = false;
      }
    };
    body.append(form);
  } catch (error) {
    body.textContent = error.message;
  }
}

async function bookingCard(section, offline = false) {
  section.hidden = true;
  if (offline) {
    section.innerHTML = '<p role="status">Live bookings are unavailable. Retry when the development connection returns.</p>';
    section.hidden = false;
    return;
  }
  let booking;
  try {
    booking = await getNextUpcomingBooking();
  } catch {
    section.innerHTML = '<p role="status">Bookings could not be loaded. Refresh to try again.</p>';
    section.hidden = false;
    return;
  }
  if (!booking) {
    const empty = document.querySelector('#stitch-empty-booking');
    if (empty) section.innerHTML = empty.innerHTML;
    section.querySelectorAll('a[href="#book-turf"]').forEach((a) => (a.href = '/date-time/'));
    section.hidden = false;
    return;
  }
  const date = new Date(booking.date + 'T12:00:00+05:30');
  const rows = section.querySelectorAll(
    '[data-icon="location_on"], [data-icon="schedule"], [data-icon="group"]',
  );
  if (rows.length < 3) return;
  rows[0].nextElementSibling.textContent = VENUE.name;
  const start = Number(booking.hours[0]);
  const end = Number(booking.hours.at(-1)) + (booking.slotDuration || 60) / 60;
  rows[1].nextElementSibling.textContent = `${hourLabel(start)} – ${hourLabel(end)} · ${(booking.durationMinutes || (end - start) * 60) / 60} Hr`;
  rows[2].nextElementSibling.textContent = `${Number(booking.customer?.players) || 0} Players`;
  const dateBlock = section.querySelector('.flex.flex-col.items-center.justify-center');
  dateBlock.children[0].textContent = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
  }).format(date);
  dateBlock.children[1].textContent = date.getDate();
  dateBlock.children[2].textContent = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'short',
  }).format(date);
  const view = section.querySelector('a[href="#booking-detail"]');
  view.onclick = (event) => {
    event.preventDefault();
    saveReceipt(booking);
    navigate('booking-confirmed');
  };
  section.hidden = false;
}

async function galleryCards(section, offline = false) {
  const grid = section.querySelector('.grid');
  grid.replaceChildren();
  let items = [];
  try {
    if (offline) throw new Error('Offline');
    const [approved, official] = await Promise.all([publicGameplayMedia(), publicOfficialMedia()]);
    items = await Promise.all(
      [...official.map((item) => ({ ...item, official: true })), ...approved]
        .slice(0, 4)
        .map(async (item) => ({
          ...item,
          url: await mediaUrl(item.storage_path, item.official ? 'venue-gallery' : undefined),
        })),
    );
  } catch {
    /* Keep the authorized venue fallback. */
  }
  if (!items.length)
    items = [{ url: '/assets/images/admin-venue.jpg', caption: VENUE.name, media_type: 'photo' }];
  for (const item of items) {
    const a = document.createElement('a');
    a.href = '/gallery/';
    a.className = 'stitch-gallery-card';
    const media = document.createElement(item.media_type === 'video' ? 'video' : 'img');
    media.src = item.url;
    if (media.tagName === 'IMG') media.alt = item.alt_text || item.caption || 'Turf photo';
    else {
      media.muted = true;
      media.playsInline = true;
      media.preload = 'metadata';
    }
    media.onerror = () => a.remove();
    const label = document.createElement('span');
    label.textContent = item.caption || item.alt_text || 'Turf View';
    a.append(media, label);
    grid.append(a);
  }
  const all = document.createElement('a');
  all.href = '/gallery/';
  all.textContent = 'View All →';
  section.querySelector('h3').after(all);
}

async function faqs(section) {
  const list = section.querySelectorAll(':scope > div')[1];
  list.replaceChildren();
  if (!db) {
    section.hidden = true;
    return;
  }
  try {
    const rows = await result(
      db
        .from('faqs')
        .select('question,answer')
        .eq('is_published', true)
        .order('position')
        .limit(12),
    );
    for (const row of rows) {
      const details = document.createElement('details'),
        summary = document.createElement('summary'),
        p = document.createElement('p');
      summary.textContent = row.question;
      p.textContent = row.answer;
      details.append(summary, p);
      list.append(details);
    }
    section.hidden = !rows.length;
  } catch {
    section.hidden = true;
  }
}

export async function initHome({ offline = false } = {}) {
  const main = document.querySelector('main'),
    [, announcement, booking, gallery, game, faq] = main.querySelectorAll('section'),
    policies = main.querySelector('footer');
  announcement.classList.add('stitch-announcement');
  game.classList.add('stitch-penalty');
  main.querySelectorAll('a[href="#book-slot"]').forEach((a) => (a.href = '/date-time/'));
  main.querySelector('a[href="#scan"]').href = '/scan-qr/';
  main.querySelector('a[href="#location"]').href = VENUE.mapsUrl || '#';
  main.querySelector('a[href="#contact"]').href = managerPhone ? 'tel:' + managerPhone : '#';
  main.querySelector('a[href="#my-bookings"]').onclick = (e) => {
    e.preventDefault();
    myBookings();
  };
  main.querySelector('header button').onclick = () => {
    const body = modal('Menu').querySelector('.stitch-dialog-body');
    for (const [name, url] of [
      ['Book a Turf', '/date-time/'],
      ['Gallery', '/gallery/'],
      ['My Gallery', '/my-gallery/'],
      ['Profile', '/profile/'],
    ]) {
      const a = document.createElement('a');
      a.href = url;
      a.textContent = name;
      body.append(a);
    }
    const b = document.createElement('button');
    b.textContent = 'My Bookings';
    b.onclick = () => {
      document.querySelector('.stitch-dialog')?.close();
      myBookings();
    };
    body.append(b);
  };
  game.querySelector('img').addEventListener(
    'error',
    (event) => {
      event.currentTarget.src = '/assets/images/admin-venue.jpg';
    },
    { once: true },
  );
  policies
    .querySelectorAll('a')
    .forEach(
      (a, i) =>
        (a.href = [
          '/policies/?slug=turf-rules',
          '/policies/?slug=terms-and-conditions',
          '/policies/?slug=privacy-policy',
          '/policies/?slug=cancellation-policy',
        ][i]),
    );
  let score = 1,
    hearts = 2,
    opponent = 0;
  const scoreLabel = [...game.querySelectorAll('span')].find((span) =>
    span.textContent.trim().startsWith('Score:'),
  );
  const heartIcons = [...game.querySelectorAll('span')].filter((span) =>
    ['❤️', '🤍'].includes(span.textContent.trim()),
  );
  const prompt = [...game.querySelectorAll('div')].find(
    (div) =>
      div.textContent.trim() === 'Move the goalkeeper to save the goal!' &&
      !div.querySelector('div'),
  );
  game.querySelectorAll('button').forEach((button) => {
    button.onclick = () => {
      if (!hearts) {
        score = 0;
        hearts = 3;
        opponent = 0;
      }
      const saved = Math.random() < 0.5;
      if (saved) score++;
      else {
        hearts--;
        opponent++;
      }
      scoreLabel.textContent = `Score: ${score} – ${opponent}`;
      heartIcons.forEach((icon, index) => {
        icon.textContent = index < hearts ? '❤️' : '🤍';
      });
      if (prompt)
        prompt.textContent = saved
          ? 'Saved! Choose a side for the next shot.'
          : hearts
            ? 'Goal! Try the next shot.'
            : 'Round over. Tap a side to play again.';
    };
  });
  await Promise.allSettled([bookingCard(booking, offline), galleryCards(gallery, offline), offline ? Promise.resolve(faq.hidden = true) : faqs(faq)]);
}
