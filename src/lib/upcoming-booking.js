export function nextUpcomingBooking(bookings, now = Date.now()) {
  return bookings.filter(booking => {
    if (booking.status !== 'confirmed' || !Array.isArray(booking.hours) || !booking.hours.length) return false;
    const hour = Number(booking.hours[0]);
    if (!Number.isFinite(hour)) return false;
    const start = new Date(`${booking.date}T${String(Math.floor(hour)).padStart(2,'0')}:${String(Math.round((hour%1)*60)).padStart(2,'0')}:00+05:30`).getTime();
    return Number.isFinite(start) && start > now;
  }).sort((a,b) => a.date.localeCompare(b.date) || Number(a.hours[0])-Number(b.hours[0]))[0] || null;
}
