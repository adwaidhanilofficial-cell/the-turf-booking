import { VENUE, managerPhone } from '../lib/config.js';
import { getDraft, saveDraft } from '../lib/store.js';
import { isDemo, getDailyLimit, DAILY_LIMIT_MESSAGE } from '../services/bookings.js';
import { bindSummary, slotLabel, navigate, message } from '../lib/navigation.js';

export function initReview() {
  const draft = getDraft();
  bindSummary(draft);
  const container = document.querySelector('[data-review-slots]');
  const rows = [...container.children].filter((el) => el.tagName !== 'H3');
  const template = rows[0].cloneNode(true);
  rows.forEach((row) => row.remove());
  for (const hour of draft.hours) {
    const row = template.cloneNode(true);
    const date = new Date(draft.date + 'T12:00:00');
    const labels = row.firstElementChild.querySelectorAll('span');
    labels[0].textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'short' })
      .format(date)
      .toUpperCase();
    labels[1].textContent = date.getDate();
    labels[2].textContent = new Intl.DateTimeFormat('en-GB', { month: 'short', year: 'numeric' })
      .format(date)
      .replace('Sept', 'Sep');
    row.children[1].querySelector('span:last-child').textContent = slotLabel(hour);
    container.append(row);
  }
  document.querySelector('[data-booking-notice]').textContent = isDemo
    ? 'Demo mode: this booking stays in your browser and does not reserve the real ground.'
    : 'Your slots will be reserved after confirmation succeeds.';
  const overlay = document.querySelector('#review-modal');
  const card = document.querySelector('#review-modal-card');
  let trigger;
  const close = () => {
    overlay.classList.add('hidden');
    document.body.style.overflow = '';
    trigger?.focus();
  };
  function open(title, contents) {
    trigger = document.activeElement;
    card.innerHTML =
      '<h2 id="review-dialog-title" class="text-xl font-bold"></h2>' +
      contents +
      '<button type="button" data-close-modal>Close</button>';
    card.querySelector('h2').textContent = title;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'review-dialog-title');
    overlay.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    card.querySelector('[data-close-modal]').onclick = close;
    card.querySelector('a,button')?.focus();
  }
  overlay.onclick = (event) => {
    if (event.target === overlay) close();
  };
  overlay.onkeydown = (event) => {
    if (event.key === 'Escape') close();
    if (event.key === 'Tab') {
      const items = [...card.querySelectorAll('a[href],button:not(:disabled)')];
      const first = items[0],
        last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  };
  const venue = document.querySelector('[data-venue-action]');
  venue.onclick = () => window.open(VENUE.mapsUrl, '_blank', 'noopener,noreferrer');
  const payment = document.querySelector('[data-payment-action]');
  payment.onclick = () => {
    open(
      'Payment at venue',
      '<p>Pay <strong data-payment-total></strong> at the turf when you arrive.</p><p><strong>Cash or UPI</strong> accepted <strong>at the venue</strong>.</p><p>Online UPI payment will be <strong>available soon</strong>.</p><a data-call-turf>Call Turf</a>',
    );
    card.querySelector('[data-payment-total]').textContent =
      document.querySelector('[data-bind="amount"]').textContent;
    const call = card.querySelector('[data-call-turf]');
    if (managerPhone) call.href = 'tel:' + managerPhone;
    else {
      call.setAttribute('aria-disabled', 'true');
      call.textContent = 'Call Turf — number not supplied';
    }
  };
  for (const row of [venue, payment])
    row.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        row.click();
      }
    };
  document.querySelector('[href="#terms"]').onclick = async (e) => {
    e.preventDefault();
    if (isDemo) {
      open('Terms & Conditions', '<p>The venue has not published its terms yet.</p>');
      return;
    }
    try {
      const { db, result } = await import('../services/supabase.js');
      const p = await result(
        db
          .from('policy_documents')
          .select('title,content')
          .eq('slug', 'terms-and-conditions')
          .eq('is_published', true)
          .maybeSingle(),
      );
      open(
        p?.title || 'Terms & Conditions',
        '<p data-policy-content style="white-space:pre-wrap"></p>',
      );
      card.querySelector('[data-policy-content]').textContent =
        p?.content || 'The venue has not published its terms yet.';
    } catch (error) {
      message(error.message);
    }
  };
  const confirm = document.querySelector('#confirm-booking');
  const limitStatus = document.createElement('div');
  limitStatus.className = 'daily-booking-limit';
  limitStatus.setAttribute('role', 'status');
  container.after(limitStatus);
  let limit;
  let checkingLimit = false;
  async function refreshLimit() {
    if (checkingLimit) return false;
    checkingLimit = true;
    confirm.disabled = true;
    limitStatus.textContent = 'Daily booking limit · Checking…';
    try {
      limit = await getDailyLimit(draft.customer.phone, getDraft().requestId);
      const reached = limit.remaining === 0 && !limit.already_created;
      limitStatus.textContent = `Daily booking limit · ${limit.used} of 5 bookings used today · ${reached ? 'Daily booking limit reached. ' + DAILY_LIMIT_MESSAGE : limit.remaining + ' remaining'}`;
      confirm.disabled = reached;
      return !reached;
    } catch (error) {
      limit = null;
      limitStatus.textContent = error.message;
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = 'Try again';
      retry.onclick = () => { retry.disabled = true; refreshLimit(); };
      limitStatus.append(document.createElement('br'), retry);
      return false;
    } finally { checkingLimit = false; }
  }
  refreshLimit();
  confirm.onclick = async (event) => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      if (!await refreshLimit()) return;
      button.disabled = true;
      if (!getDraft().requestId) saveDraft({ requestId: crypto.randomUUID() });
      navigate('booking-checking');
    } catch (error) {
      message(error.message);
    } finally {
      button.disabled = !limit || (limit.remaining === 0 && !limit.already_created);
    }
  };
}
