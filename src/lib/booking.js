import { VENUE } from './config.js';

export function normalizeMobile(value = '') {
  const digits = String(value).replace(/[\s()+-]/g, '');
  return /^91[6-9]\d{9}$/.test(digits) ? digits.slice(2) : digits;
}

export function indiaToday(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: VENUE.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}
export function addDays(date, count) {
  const result = new Date(`${date}T12:00:00Z`);
  result.setUTCDate(result.getUTCDate() + count);
  return result.toISOString().slice(0, 10);
}
export function dateLabel(date, options = {}) {
  return new Intl.DateTimeFormat('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(new Date(`${date}T12:00:00`));
}
export function hourLabel(hour) {
  return `${Math.floor(hour) % 12 || 12}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
}
export function money(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}
export function slotExpired(date, hour, now = new Date()) {
  return (
    new Date(
      `${date}T${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}:00+05:30`,
    ).getTime() <= now.getTime()
  );
}
export function validDate(date, now = new Date()) {
  const today = indiaToday(now);
  return (
    typeof date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    !Number.isNaN(Date.parse(`${date}T12:00:00Z`)) &&
    new Date(`${date}T12:00:00Z`).toISOString().startsWith(date) &&
    date >= today &&
    date <= addDays(today, VENUE.maxAdvanceDays)
  );
}
export function validSelection(draft, now = new Date()) {
  return (
    !!draft &&
    validDate(draft.date, now) &&
    Array.isArray(draft.hours) &&
    draft.hours.length > 0 &&
    draft.hours.length <= (VENUE.live ? 48 : VENUE.closeHour - VENUE.openHour) &&
    new Set(draft.hours).size === draft.hours.length &&
    [...draft.hours].sort((a, b) => a - b).every((h, i, hours) => i === 0 || Math.abs(h - hours[i - 1] - (VENUE.slotDuration || 60) / 60) < 0.001) &&
    draft.hours.every(
      (h) =>
        Number.isFinite(h) &&
        (h * 2) % 1 === 0 &&
        h >= (VENUE.live ? 0 : VENUE.openHour) &&
        h + (VENUE.slotDuration || 60) / 60 <= (VENUE.live ? 24 : VENUE.closeHour) &&
        !slotExpired(draft.date, h, now),
    )
  );
}
export function customerErrors(customer = {}) {
  const errors = {};
  if (
    typeof customer.name !== 'string' ||
    customer.name.trim().length < 2 ||
    customer.name.trim().length > 100
  )
    errors.name = 'Enter your full name (2–100 characters).';
  if (!/^[6-9]\d{9}$/.test(normalizeMobile(customer.phone)))
    errors.phone = 'Enter a valid 10-digit Indian mobile number.';
  if (
    typeof customer.location !== 'string' ||
    customer.location.trim().length < 3 ||
    customer.location.trim().length > 250 ||
    (/^\d+$/.test(customer.location.trim()) && !/^[1-9]\d{5}$/.test(customer.location.trim()))
  )
    errors.location = 'Please enter your location or a valid 6-digit PIN.';
  if (
    customer.email &&
    (customer.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email))
  )
    errors.email = 'Enter a valid email address, or leave this blank.';
  if (!Number.isInteger(customer.players) || customer.players < 2 || customer.players > 30)
    errors.players = 'Choose between 2 and 30 players.';
  return errors;
}
export function total(draft) {
  return draft.hours.reduce(
    (sum, h) => sum + (draft.prices?.[h] ?? (VENUE.hourlyRate * (VENUE.slotDuration || 60)) / 60),
    0,
  );
}
export function duration(draft) {
  if (VENUE.slotDuration && VENUE.slotDuration !== 60)
    return `${(draft.hours.length * VENUE.slotDuration) / 60} hours · ${draft.hours.length} slots`;
  return `${draft.hours.length} ${draft.hours.length === 1 ? 'hour' : 'hours'} · ${draft.hours.length} ${draft.hours.length === 1 ? 'slot' : 'slots'}`;
}
export function timeSummary(draft) {
  const hours = [...draft.hours].sort((a, b) => a - b);
  const step = (draft.slotDuration || VENUE.slotDuration || 60) / 60;
  if (!hours.length) return 'Choose your time';
  if (hours.every((h, i) => i === 0 || h === hours[i - 1] + step))
    return `${hourLabel(hours[0])} – ${hourLabel(hours.at(-1) + step)}`;
  return `${hours.length} selected slots`;
}
export function escapeHtml(value = '') {
  return String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
}
