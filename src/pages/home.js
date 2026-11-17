import initializeOriginalHome from 'virtual:design-script/home';
import { managerPhone, supportSettings } from '../lib/config.js';
import { navigate } from '../lib/navigation.js';
import { getMyBookings, getNextUpcomingBooking, findBooking, isDemo } from '../services/bookings.js';
import { saveReceipt } from '../lib/store.js';
import { dateLabel, money, escapeHtml, hourLabel } from '../lib/booking.js';
import { VENUE } from '../lib/config.js';
import '../styles/home-upcoming.css';

export function initHome() {
  window.TURF_HOME_CONFIG = { bookingUrl: '/date-time/', managerPhone };
  initializeOriginalHome();
  const upcomingHost = document.createElement('div');
  upcomingHost.className = 'home-upcoming-host';
  document.querySelector('.features')?.before(upcomingHost);
  let upcomingRequest = 0;
  async function refreshUpcoming() {
    const request = ++upcomingRequest;
    let booking = null;
    try { booking = await getNextUpcomingBooking(); } catch { /* Keep private details hidden on error. */ }
    if (request !== upcomingRequest) return;
    upcomingHost.replaceChildren();
    if (!booking) return;
    const start = Number(booking.hours[0]);
    const end = Number(booking.hours.at(-1)) + (booking.slotDuration || 60) / 60;
    const date = new Date(booking.date+'T12:00:00+05:30');
    const duration = (booking.durationMinutes || (end-start)*60)/60;
    const section = document.createElement('section');
    section.className = 'home-upcoming';
    section.setAttribute('aria-label', 'Your upcoming booking');
    section.innerHTML = `<div class="home-upcoming-heading"><h2>Your Upcoming Booking</h2><button type="button" data-upcoming-all>View All →</button></div><div class="home-upcoming-card"><div class="home-upcoming-date"><b>${new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',month:'short'}).format(date)}</b><strong>${date.getDate()}</strong><span>${new Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata',weekday:'short'}).format(date)}</span></div><div class="home-upcoming-info"><strong>${escapeHtml(VENUE.name)}</strong><span>${hourLabel(start)} – ${hourLabel(end)} · ${duration} ${duration===1?'hour':'hours'}</span><span>${Number(booking.customer?.players)||0} players</span><em>Confirmed</em></div><button type="button" class="home-upcoming-details" data-upcoming-detail>View Details →</button></div>`;
    section.querySelector('[data-upcoming-all]').onclick = () => window.dispatchEvent(new Event('turf:my-booking'));
    section.querySelector('[data-upcoming-detail]').onclick = () => {saveReceipt(booking);navigate('booking-confirmed');};
    upcomingHost.append(section);
  }
  refreshUpcoming();
  document.addEventListener('visibilitychange', () => {if(!document.hidden) refreshUpcoming();});
  const upcomingTimer = window.setInterval(() => {if(!document.hidden) refreshUpcoming();},30000);
  window.addEventListener('pagehide', () => window.clearInterval(upcomingTimer), {once:true});
  document.querySelectorAll('[data-action="scan"],a[href^="/admin"]').forEach((el) => el.remove());
  const profile = document.createElement('a');
  profile.href = '/profile/';
  profile.textContent = 'Profile';
  document.querySelector('#menu').append(profile);
  const gallery = document.createElement('a');
  gallery.href = '/gallery/';
  gallery.textContent = 'Gallery';
  document.querySelector('#menu').append(gallery);
  const myBookings = document.querySelector('#menu [data-action="my-booking"]');
  if (myBookings) myBookings.textContent = 'My Bookings';
  const help = document.createElement('button');
  help.textContent = 'Help & Support';
  help.onclick = () => {
    const { open, paragraph } = window.TurfHomeUI;
    open('Help & Support');
    paragraph(supportSettings?.help_message || 'Contact the venue for help with your booking.');
    const body = document.querySelector('.dialog-body');
    for (const [label, value, prefix] of [
      ['Call', supportSettings?.support_phone || managerPhone, 'tel:'],
      ['WhatsApp', supportSettings?.whatsapp_number?.replace(/\D/g, ''), 'https://wa.me/'],
      ['Email', supportSettings?.support_email, 'mailto:'],
    ]) {
      if (!value) continue;
      const row = document.createElement('p');
      const a = document.createElement('a');
      a.textContent = label + ': ' + value;
      a.href = prefix + value;
      row.append(a);
      body.append(row);
    }
    for (const [slug, label] of [
      ['terms-and-conditions', 'Terms & Conditions'],
      ['privacy-policy', 'Privacy Policy'],
      ['cancellation-policy', 'Cancellation Policy'],
      ['refund-policy', 'Refund Policy'],
    ]) {
      const row = document.createElement('p'),
        a = document.createElement('a');
      a.textContent = label;
      a.href = '/policies/?slug=' + slug;
      row.append(a);
      body.append(row);
    }
  };
  document.querySelector('#menu').append(help);
  function openFindBooking() {
    const { open, paragraph } = window.TurfHomeUI;
    open('Find My Booking');
    paragraph('Enter the full booking ID from Booking Details or your QR pass and the mobile number used for the booking.');
    const form = document.createElement('form');
    form.className = 'customer-find-booking';
    form.innerHTML = '<label>Booking ID<input name="bookingId" required autocomplete="off" placeholder="Full booking ID from your QR pass"></label><label>Mobile Number<input name="phone" required inputmode="tel" autocomplete="tel-national" maxlength="10" pattern="[6-9][0-9]{9}"></label><button type="submit">Find My Booking</button><p role="alert"></p><a href="/date-time/">Make a new booking</a>';
    document.querySelector('.dialog-body').append(form);
    form.onsubmit = async (event) => {
      event.preventDefault();
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        const values = Object.fromEntries(new FormData(form));
        let id = values.bookingId.trim().replace(/^TURF-/i, '');
        try { id = JSON.parse(values.bookingId).bookingId || id; } catch {}
        saveReceipt(await findBooking(id, values.phone.trim()));
        navigate('booking-confirmed');
      } catch (error) { form.querySelector('[role="alert"]').textContent = error.message; }
      finally { button.disabled = false; }
    };
  }
  if (new URLSearchParams(location.search).has('find-booking')) openFindBooking();
  window.addEventListener('turf:my-booking', async (event) => {
    event.preventDefault();
    const { open, paragraph } = window.TurfHomeUI;
    open('My Bookings');
    paragraph('Loading your bookings…');
    try {
      const bookings = await getMyBookings();
      const body = document.querySelector('.dialog-body');
      body.replaceChildren();
      if (!bookings.length) {
        openFindBooking();
        return;
      }
      if (isDemo) paragraph('Demo bookings saved in this browser. No real slots are reserved.');
      const filters = document.createElement('div');
      filters.className = 'my-bookings-filters';
      const list = document.createElement('div');
      body.append(filters, list);
      let selected = 'Upcoming';
      const state = (booking) =>
        booking.status === 'cancelled'
          ? 'Cancelled'
          : booking.status === 'completed' ||
              new Date(booking.date + 'T00:00:00+05:30').getTime() +
                (Number(booking.hours.at(-1)) + (booking.slotDuration || 60) / 60) * 3600000 <
                Date.now()
            ? 'Completed'
            : 'Upcoming';
      function render() {
        list.replaceChildren();
        filters
          .querySelectorAll('button')
          .forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === selected)));
        const visible = bookings.filter((b) => state(b) === selected);
        if (!visible.length) list.textContent = `No ${selected.toLowerCase()} bookings.`;
        for (const booking of visible) {
          const row = document.createElement('p');
          const link = document.createElement('a');
          link.href = '/booking-confirmed/';
          link.textContent = `${dateLabel(booking.date)} · ${money(booking.amount)} · ${booking.reference}`;
          const status = document.createElement('small');
          status.textContent =
            ' · ' +
            state(booking) +
            ' · ' +
            ({ paid: 'Paid', not_paid: 'Not Paid', refunded: 'Refunded' }[booking.paymentStatus] ||
              'Not Paid');
          link.onclick = (event) => {
            event.preventDefault();
            saveReceipt(booking);
            navigate('booking-confirmed');
          };
          row.append(link, status);
          list.append(row);
        }
      }
      for (const label of ['Upcoming', 'Completed', 'Cancelled']) {
        const button = document.createElement('button');
        button.textContent = label;
        button.onclick = () => {
          selected = label;
          render();
        };
        filters.append(button);
      }
      render();
    } catch (error) {
      document.querySelector('.dialog-body').replaceChildren();
      paragraph(error.message);
    }
  });
}
