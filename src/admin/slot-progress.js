import { bookingStart } from './finance.js';
import { timeRange, bookingEnd } from './bookings-model.js';
import { esc, icon } from './ui.js';

export function slotTiming(booking, now = Date.now()) {
  const start = bookingStart(booking),
    end =
      start +
      (booking.duration_minutes || booking.hours.length * (booking.slot_duration_minutes || 60)) *
        60000;
  const percent = Math.max(0, Math.min(100, ((now - start) / (end - start)) * 100));
  const minutes = Math.max(0, Math.ceil((start - now) / 60000));
  const countdown =
    minutes >= 1440
      ? `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`
      : minutes >= 60
        ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`
        : `${minutes} min`;
  return {
    start,
    end,
    percent: booking.status === 'cancelled' ? 0 : percent,
    label:
      booking.status === 'cancelled'
        ? 'Cancelled'
        : now < start
          ? `Starts in ${countdown}`
          : now >= end
            ? 'Ended'
            : `${Math.floor((now - start) / 60000)} min elapsed · ${Math.ceil((end - now) / 60000)} min left`,
  };
}
export function slotProgress(booking, paid, heading = true) {
  const timing = slotTiming(booking),
    state =
      booking.status === 'cancelled'
        ? 'Cancelled'
        : Date.now() < timing.start
          ? 'Upcoming'
          : Date.now() >= timing.end
            ? 'Completed'
            : 'Ongoing',
    [start, end] = timeRange(booking.hours[0], bookingEnd(booking)).split(' – ');
  return `<section class="flow-progress ${paid ? 'paid' : 'unpaid'}" data-progress="${esc(booking.id)}">${heading ? `<div class="flow-progress-heading"><h3>Slot Progress</h3><span>${icon(state === 'Completed' ? 'circle-check' : state === 'Cancelled' ? 'circle-x' : 'clock-3')}${state}</span></div>` : ''}<div class="flow-track" role="progressbar" aria-label="Elapsed booking time" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(timing.percent)}"><span style="width:${timing.percent}%"></span><i style="left:${timing.percent}%"></i></div><div class="flow-progress-labels"><span><strong>${start}</strong><small>Start</small></span><b data-progress-copy>${esc(timing.label)}</b><span><strong>${end}</strong><small>End</small></span></div></section>`;
}
export function refreshProgress(root, bookings) {
  const timer = setInterval(
    () =>
      root.querySelectorAll('[data-progress]').forEach((el) => {
        const booking = bookings.find((b) => b.id === el.dataset.progress);
        if (!booking) return;
        const timing = slotTiming(booking),
          track = el.querySelector('.flow-track');
        track.setAttribute('aria-valuenow', Math.round(timing.percent));
        track.querySelector('span').style.width = timing.percent + '%';
        track.querySelector('i').style.left = timing.percent + '%';
        el.querySelector('[data-progress-copy]').textContent = timing.label;
      }),
    30000,
  );
  window.addEventListener('pagehide', () => clearInterval(timer), { once: true });
}
