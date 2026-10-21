export const VENUE = {
  id: 'the-turf',
  name: 'The Turf',
  locality: 'Kunnamkulam, Thrissur',
  hourlyRate: 500,
  openHour: 6,
  closeHour: 23,
  maxAdvanceDays: 60,
  timeZone: 'Asia/Kolkata',
  mapsUrl: 'https://maps.app.goo.gl/TvWZdLjMohdovqy58',
};
export const ROUTES = [
  'home',
  'date-time',
  'customer-details',
  'review-booking',
  'booking-confirmed',
];
export const STEP_LABELS = ['Home', 'Date & time', 'Your details', 'Review', 'Confirmed'];
export let managerPhone = import.meta.env?.VITE_MANAGER_PHONE || '';
export let liveSettings = null;
export let supportSettings = null;
export async function loadVenueConfig() {
  if (!import.meta.env.VITE_SUPABASE_URL) return;
  const { db, result } = await import('../services/supabase.js');
  const [{ data: settings, error }, { data: venues }, { data: support }] = await Promise.all([
    db.from('venue_booking_settings').select('*').eq('venue_id', 'the-turf').single(),
    db.from('venues').select('*').eq('id', 'the-turf').single(),
    db.from('support_settings').select('*').single(),
  ]);
  if (error) throw error;
  liveSettings = settings;
  VENUE.live = true;
  VENUE.maxAdvanceDays = settings.advance_booking_days;
  VENUE.slotDuration = settings.slot_duration_minutes;
  if (venues) {
    VENUE.name = venues.name;
    VENUE.mapsUrl = venues.maps_url;
    VENUE.address = venues.address;
    VENUE.coordinates = { lat: Number(venues.latitude), lng: Number(venues.longitude) };
  }
  managerPhone = support?.support_phone || venues?.phone || managerPhone;
  supportSettings = support;
}
