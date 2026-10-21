import { VENUE } from './config.js';
import { dateLabel, duration, hourLabel, money, timeSummary, total } from './booking.js';

export const routePaths = {
  home: '/',
  'date-time': '/date-time/',
  'customer-details': '/customer-details/',
  'review-booking': '/review-booking/',
  'booking-checking': '/booking-checking/',
  'booking-confirmed': '/06-booking-confirmed.html',
};
export function navigate(page, replace = false) {
  if (!Object.hasOwn(routePaths, page)) throw new Error('Unknown customer route');
  if (replace) location.replace(routePaths[page]);
  else location.assign(routePaths[page]);
}
// Native operational dialogs match the behavior already used in the source page.
export function message(text) {
  window.alert(text);
}
export function bindSummary(draft) {
  const hours = draft.hours.length;
  const gameHours = (hours * (VENUE.slotDuration || 60)) / 60;
  const period = (h) => (h < 12 ? 'Morning' : h < 18 ? 'Afternoon' : h < 22 ? 'Evening' : 'Night');
  const periods = [...new Set(draft.hours.map(period))];
  const values = {
    date: new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })
      .format(new Date(draft.date + 'T12:00:00'))
      .replace('Sept', 'Sep'),
    time: timeSummary(draft),
    'short-time': timeSummary(draft).replaceAll(':00', ''),
    duration: duration(draft),
    'slot-summary': `${hours} ${draft.hours.every((h, i, a) => i === 0 || h === a[i - 1] + (VENUE.slotDuration || 60) / 60) ? 'consecutive' : 'selected'} ${hours === 1 ? 'slot' : 'slots'} · ${gameHours} ${gameHours === 1 ? 'hour' : 'hours'}`,
    amount: money(total(draft)),
    hours: `${gameHours} ${gameHours === 1 ? 'hour' : 'hours'}`,
    slots: `${hours} ${hours === 1 ? 'slot' : 'slots'}`,
    period: periods.length === 1 ? periods[0] : 'Mixed times',
    'price-breakdown': `${hours} slots · ${money(total(draft))} total`,
  };
  document
    .querySelectorAll('[data-bind]')
    .forEach((el) => (el.textContent = values[el.dataset.bind] ?? ''));
}
export function slotLabel(hour) {
  return `${hourLabel(hour)} – ${hourLabel(hour + (VENUE.slotDuration || 60) / 60)}`;
}
