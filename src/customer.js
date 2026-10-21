import './admin/admin.css';
import './admin/reference.css';
import { access } from './services/supabase.js';
import { setAccess } from './admin/context.js';
import { profilePage } from './admin/profile.js';
import { getMyBookings } from './services/bookings.js';
import { saveReceipt } from './lib/store.js';
import { navigate } from './lib/navigation.js';

// This entry deliberately does not import or execute admin/main.js.
async function start() {
  const customer = await access();
  if (!customer || customer.profile.role !== 'customer' || customer.profile.is_blocked) {
    location.replace('/?find-booking=1');
    return;
  }
  setAccess(customer);
  if (location.pathname.startsWith('/auth')) { location.replace('/profile/'); return; }
  await profilePage(customer.profile.id, false);
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-booking-id]');
    if (!button) return;
    const bookings = await getMyBookings();
    const receipt = bookings.find((booking) => booking.id === button.dataset.bookingId);
    if (receipt) { saveReceipt(receipt); navigate('booking-confirmed'); }
  });
}
start().catch(() => {
  document.querySelector('#admin-app').innerHTML = '<main class="a-content"><h1>Unable to load your profile</h1><p>Please try again, or find your booking using your booking ID.</p><a href="/?find-booking=1">Find My Booking</a><p><a href="/">Home</a></p></main>';
});
