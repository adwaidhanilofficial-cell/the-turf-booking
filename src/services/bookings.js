import { VENUE } from '../lib/config.js';
import { customerErrors, validSelection, total, normalizeMobile, indiaToday } from '../lib/booking.js';
import { boundedRequest, logBookingError } from '../lib/request.js';
import { nextUpcomingBooking } from '../lib/upcoming-booking.js';
const url = import.meta.env?.VITE_SUPABASE_URL;
const key = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY;
export const isDemo = !url && !key;
const LOCAL_KEY = 'turf.demo.reservations.v1';
async function client() {
  if (!url || !key) throw new Error('The booking service is not configured.');
  return (await import('./supabase.js')).db;
}
let sessionRequest;
let refreshSession = false;
async function bookingClient() {
  const db = await client();
  if (!sessionRequest) {
    sessionRequest = (async () => {
      const { data, error } = refreshSession ? await db.auth.refreshSession() : await db.auth.getSession();
      if (error) throw error;
      refreshSession = false;
      let session = data.session;
      if (!session) {
        const guest = await db.auth.signInAnonymously();
        if (guest.error) throw guest.error;
        session = guest.data.session;
      }
      if (!session?.access_token || !session?.user?.id)
        throw Object.assign(new Error('No usable booking session was returned.'), { code: 'session_missing' });
      return db;
    })().finally(() => { sessionRequest = null; });
  }
  try { return await boundedRequest(sessionRequest, 'Starting your booking session'); }
  catch (error) {
    logBookingError('session', error);
    const message = error.code === 'anonymous_provider_disabled'
      ? 'Guest booking is temporarily unavailable. Please contact the turf or try again later.'
      : error.status === 429 ? 'Too many connection attempts. Please wait a moment and try again.'
      : 'We could not connect your booking session. Please check your connection and try again.';
    throw new Error(message, { cause: error });
  }
}
function readLocal() {
  try {
    const data = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}
export async function getUnavailableHours(date) {
  if (isDemo)
    return readLocal()
      .filter((b) => b.date === date)
      .flatMap((b) => b.hours);
  const db = await client();
  const { data, error } = await boundedRequest(db.rpc('get_booked_hours', { p_date: date }), 'Checking availability');
  if (error) throw new Error('We couldn’t load availability. Please try again.');
  return data.map((row) => Number(row.start_hour));
}
export async function createBooking(draft) {
  if (!validSelection(draft) && sessionStorage.getItem('turf.submitting') !== draft.requestId)
    throw new Error('Your selected time has passed. Please choose another slot.');
  if (Object.keys(customerErrors(draft.customer)).length)
    throw new Error('Please check your customer details.');
  if (!draft.requestId) throw new Error('Please refresh this page and try again.');
  if (isDemo) {
    const write = () => {
      const bookings = readLocal();
      const existing = bookings.find((b) => b.id === draft.requestId);
      if (existing) return existing;
      if (
        bookings.some((b) => b.date === draft.date && b.hours.some((h) => draft.hours.includes(h)))
      )
        throw new Error('One of those slots was just booked. Please choose another time.');
      const receipt = {
        ...structuredClone(draft),
        id: draft.requestId,
        reference: `DEMO-${draft.requestId.slice(0, 8).toUpperCase()}`,
        amount: total(draft),
        createdAt: new Date().toISOString(),
        demo: true,
      };
      localStorage.setItem(LOCAL_KEY, JSON.stringify([...bookings, receipt]));
      return receipt;
    };
    return navigator.locks ? navigator.locks.request('turf-demo-booking', write) : write();
  }
  const db = await bookingClient();
  sessionStorage.setItem('turf.submitting', draft.requestId);
  const { data, error, status } = await boundedRequest(db.rpc('create_customer_booking', {
    p_id: draft.requestId,
    p_date: draft.date,
    p_hours: draft.hours,
    p_name: draft.customer.name,
    p_phone: normalizeMobile(draft.customer.phone),
    p_email: draft.customer.email || null,
    p_players: draft.customer.players,
    p_location: draft.customer.location,
    p_place: draft.customer.place ? { ...draft.customer.place, pincode: draft.customer.pincode } :
      draft.customer.pincode ? { location_name: draft.customer.location, district: '', state: 'Kerala', country: 'India', pincode: draft.customer.pincode } : null,
  }), 'Creating your reservation');
  if (error) {
    logBookingError('reservation', error);
    if (status === 401) {
      refreshSession = true;
      throw new Error('Your booking session expired. Please try again.');
    }
    if (error.code === '23505')
      throw new Error('One of those slots was just booked. Please choose another time.');
    if (error.code === 'P0001') throw new Error(error.message);
    throw new Error(
      'We couldn’t confirm your booking. Check your connection and retry; the same request will not be booked twice.',
    );
  }
  return fromDatabase(data);
}
function fromDatabase(row) {
  return {
    id: row.id,
    reference: `TURF-${row.id.slice(0, 8).toUpperCase()}`,
    date: row.booking_date,
    hours: row.hours,
    amount: Number(row.total_amount),
    durationMinutes: row.duration_minutes,
    slotDuration: row.slot_duration_minutes,
    status: row.status,
    paymentStatus: row.payment_status,
    customer: {
      name: row.customer_name || 'Guest',
      phone: row.phone || '',
      email: row.email || '',
      location: row.customer_location || '',
      players: row.players,
      pincode: row.customer_place?.pincode || '',
      place: row.customer_place || null,
      coordinates: row.customer_place?.latitude && row.customer_place?.longitude ?
        { lat: row.customer_place.latitude, lng: row.customer_place.longitude, approximate: true } : null,
    },
    createdAt: row.created_at,
    demo: false,
  };
}
export async function getMyBookings() {
  if (isDemo) return readLocal().slice().reverse();
  const db = await client();
  const { data: auth } = await db.auth.getSession();
  if (!auth.session) return [];
  const { data, error } = await db
    .from('bookings')
    .select('*')
    .eq('user_id', auth.session.user.id)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw new Error('Unable to load your bookings. Please try again.');
  return data.map(fromDatabase);
}

// Read only the signed-in customer's next confirmed reservation. The date filter
// narrows the request, while the start-time check handles today's elapsed slots.
export async function getNextUpcomingBooking() {
  if (isDemo) return null;
  const db = await client();
  const { data: auth, error: authError } = await db.auth.getUser();
  if (authError || !auth.user) return null;
  const today = indiaToday();
  const { data, error } = await db.from('bookings').select('*')
    .eq('user_id', auth.user.id).eq('status', 'confirmed')
    .gte('booking_date', today).order('booking_date').order('created_at').limit(100);
  if (error) throw new Error('Unable to load your upcoming booking.');
  return nextUpcomingBooking(data.map(fromDatabase));
}

export async function availableSlots(date) {
  if (isDemo) return null;
  const db = await client();
  const { data, error } = await boundedRequest(db.rpc('get_available_slots', { p_date: date }), 'Checking availability');
  if (error) throw new Error('We could not load availability. Please retry.');
  return data.map((s) => ({ ...s, start_hour: Number(s.start_hour), price: Number(s.price) }));
}

export async function findBooking(id, phone) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) || !/^[6-9]\d{9}$/.test(phone))
    throw new Error('Enter the full booking ID from your QR pass and your 10-digit mobile number.');
  if (isDemo) {
    const receipt = readLocal().find((booking) => booking.id === id && booking.customer?.phone === phone);
    if (!receipt) throw new Error('No matching booking found. Check your booking ID and mobile number.');
    return receipt;
  }
  const db = await client();
  const { data, error } = await db.rpc('find_booking', { p_id: id, p_phone: phone });
  if (error) throw new Error('Unable to find your booking right now. Please try again.');
  if (!data) throw new Error('No matching booking found. Check your booking ID and mobile number.');
  return fromDatabase(data);
}

export const DAILY_LIMIT_MESSAGE = "You've reached the daily booking limit of 5 bookings for this mobile number. Please try again tomorrow.";
export async function getDailyLimit(phone, requestId = null) {
  phone = normalizeMobile(phone);
  if (isDemo) {
    const used = readLocal().filter(b => b.customer?.phone && b.createdAt && normalizeMobile(b.customer.phone) === phone && indiaToday(new Date(b.createdAt)) === indiaToday()).length;
    return { used, remaining: Math.max(0, 5-used), already_created: !!readLocal().find(b => b.id === requestId) };
  }
  const db = await bookingClient();
  const { data, error } = await boundedRequest(db.rpc('booking_daily_limit', { p_phone: phone, p_id: requestId }), 'Checking your daily limit');
  if (error) { logBookingError('daily_limit', error); throw new Error('Unable to check the daily booking limit. Please try again.'); }
  return data;
}
