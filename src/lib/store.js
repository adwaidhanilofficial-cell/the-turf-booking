import { indiaToday, validDate } from './booking.js';
const KEY = 'turf.booking.draft.v1';
const RECEIPT = 'turf.booking.receipt.v1';
const blank = () => ({
  date: indiaToday(),
  hours: [],
  customer: { name: '', phone: '', location: '', email: '', players: 10 },
  requestId: null,
});
export function readSession(key, fallback) {
  try {
    return JSON.parse(sessionStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
let current = readSession(KEY, blank());
if (!current || !Array.isArray(current.hours) || !current.customer || !validDate(current.date))
  current = blank();
export const getDraft = () => structuredClone(current);
export function saveDraft(patch) {
  current = { ...current, ...patch };
  // A changed selection or customer is a new submission. Network retries reuse the ID.
  if ('hours' in patch || 'date' in patch || 'customer' in patch) current.requestId = null;
  sessionStorage.setItem(KEY, JSON.stringify(current));
  return getDraft();
}
export function resetDraft() {
  current = blank();
  sessionStorage.removeItem(KEY);
}
export function saveReceipt(receipt) {
  sessionStorage.setItem(RECEIPT, JSON.stringify(receipt));
}
export const getReceipt = () => readSession(RECEIPT, null);
