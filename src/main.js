import './styles/integration.css';
import { getDraft, getReceipt } from './lib/store.js';
import { validSelection, customerErrors } from './lib/booking.js';
import { navigate, message, routePaths } from './lib/navigation.js';
import { managerPhone, loadVenueConfig } from './lib/config.js';

let venueConnectionFailed = false;
try {
  await loadVenueConfig();
} catch (error) {
  if (document.body.dataset.page === 'home') venueConnectionFailed = true;
  else {
    document.documentElement.removeAttribute('data-loading');
    document.body.innerHTML =
      '<main style="padding:32px;font-family:Arial"><h1>Connection unavailable</h1><p>We could not load the venue’s current settings.</p><button id="retry-venue">Try again</button></main>';
    document.querySelector('#retry-venue').onclick = () => location.reload();
    throw error;
  }
}
const page = document.body.dataset.page;
const legacy = location.hash.match(/^#\/([a-z-]+)$/)?.[1];
let redirect = page !== 'booking-confirmed' && legacy && routePaths[legacy] ? legacy : null;
const draft = getDraft();
if (
  ['customer-details', 'review-booking', 'booking-checking'].includes(page) &&
  !validSelection(draft)
)
  redirect = 'date-time';
else if (
  ['review-booking', 'booking-checking'].includes(page) &&
  Object.keys(customerErrors(draft.customer)).length
)
  redirect = 'customer-details';

if (redirect) {
  navigate(redirect, true);
} else if (page === 'booking-confirmed' && !getReceipt()) {
  document.body.innerHTML = '<main class="confirmation-empty"><h1>Find your booking</h1><p>Open your booking from My Bookings or use your booking ID to view its confirmation.</p><a href="/?find-booking=1">Find My Booking</a><a href="/">Home</a></main>';
  document.documentElement.removeAttribute('data-loading');
} else {
  try {
    if (['date-time', 'customer-details', 'review-booking'].includes(page)) {
      await import('./styles/tailwind.css');
      if (page === 'customer-details') await import('./styles/inter.css');
      else await import('./styles/jakarta.css');
    }
    const controllers = {
      home: () => import('./pages/stitch-home.js').then((m) => m.initHome({ offline: venueConnectionFailed })),
      'date-time': () => import('./pages/date-time.js').then((m) => m.initDateTime()),
      'customer-details': () =>
        import('./pages/customer-details.js').then((m) => m.initCustomerDetails()),
      'review-booking': () => import('./pages/review-booking.js').then((m) => m.initReview()),
      'booking-checking': () => import('./pages/booking-checking.js').then((m) => m.initChecking()),
      'booking-confirmed': () =>
        import('./pages/booking-confirmed.js').then((m) => m.initConfirmation()),
    };
    await controllers[page]();
    if (venueConnectionFailed) {
      const status = document.createElement('div');
      status.className = 'stitch-connection-status';
      status.setAttribute('role', 'alert');
      status.innerHTML = 'Development connection unavailable. Live booking data cannot load. <button type="button">Retry</button>';
      status.querySelector('button').onclick = () => location.reload();
      document.querySelector('main')?.prepend(status);
    }
    if(['home','date-time'].includes(page)) {
      const { mountCustomerAds } = await import('./components/ad-banner.js');
      mountCustomerAds(page, { offline: venueConnectionFailed });
    }
    await document.fonts.ready;
  } catch (error) {
    console.error(error);
    message('This page could not finish loading. Please refresh and try again.');
  } finally {
    document.documentElement.removeAttribute('data-loading');
  }
}
document.addEventListener('click', (event) => {
  // The map uses data-route="road" as status; only actual navigation controls route.
  const route = event.target.closest('a[data-route],button[data-route]');
  if (route) {
    event.preventDefault();
    navigate(route.dataset.route);
    return;
  }
  const support = event.target.closest(
    '[aria-label="Call support"],[aria-label="Call turf management"],[href="#help"]',
  );
  if (support) {
    event.preventDefault();
    if (managerPhone) location.href = 'tel:' + managerPhone;
    else
      message(
        'The turf manager’s phone number has not been supplied yet. Please contact the venue directly.',
      );
  }
  if (event.target.closest('[aria-label="Menu"]')) navigate('home');
});
window.addEventListener('pageshow', (event) => {
  if (event.persisted) location.reload();
});
