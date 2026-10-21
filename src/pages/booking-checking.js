import { getDraft, getReceipt, saveReceipt } from '../lib/store.js';
import { customerErrors, validSelection, timeSummary } from '../lib/booking.js';
import { createBooking, getUnavailableHours } from '../services/bookings.js';
import { navigate } from '../lib/navigation.js';
import { logBookingError } from '../lib/request.js';
export function initChecking() {
  const draft = getDraft();
  if (!draft.requestId) {
    navigate('review-booking', true);
    return;
  }
  const steps = [...document.querySelectorAll('.booking-step')];
  const headings = [
    'Checking availability',
    'Checking your details',
    'Creating reservation',
    'Finalizing booking',
  ];
  const descriptions = [
    timeSummary(draft),
    'Name, mobile and location',
    'Reserving your selected slots',
    'Your QR and booking reference',
  ];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const title = document.querySelector('.booking-title');
  const notice = document.querySelector('.notice-copy');
  const actions = document.querySelector('.booking-benefits');
  const initialTitle = title.innerHTML;
  const initialNotice = notice.innerHTML;
  const initialBenefits = actions.innerHTML;
  let running = false;
  let activeStep = 0;
  async function celebrate() {
    const layer = document.createElement('section');
    layer.className = 'booking-success';
    layer.setAttribute('role', 'status');
    layer.setAttribute('aria-live', 'polite');
    layer.innerHTML =
      '<div class="booking-success-content"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/><path d="M27 50 43 66 75 34"/></svg><h1>Booking Confirmed!</h1><p>Your slot has been booked successfully.</p></div><div class="booking-confetti" aria-hidden="true"></div>';
    if (!reducedMotion)
      for (let i = 0; i < 36; i++) {
        const piece = document.createElement('i');
        piece.style.cssText = `--x:${(i * 47) % 100}%;--drift:${(i % 2 ? 1 : -1) * (30 + i * 3)}px;--delay:${(i % 7) * 45}ms;--turn:${i * 31}deg`;
        layer.lastElementChild.append(piece);
      }
    document.body.append(layer);
    document.body.classList.add('checking-complete');
    const fade = layer.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }],
      {
        duration: reducedMotion ? 2200 : 2600,
        fill: 'forwards',
        easing: 'ease-in-out',
      },
    );
    await fade.finished;
    sessionStorage.setItem('turf.celebrated', draft.requestId);
    navigate('booking-confirmed', true);
  }
  function progress(index) {
    activeStep = index;
    steps.forEach((step, i) => {
      step.className =
        'booking-step ' + (i < index ? 'is-complete' : i === index ? 'is-current' : 'is-pending');
      step.querySelector('h2').textContent = headings[i];
      step.querySelector('.step-copy p').textContent = descriptions[i];
      step.querySelector('.step-badge').textContent =
        i < index ? 'Completed' : i === index ? 'In progress' : 'Pending';
      step.querySelector('.step-marker').innerHTML = i < index ? '<i data-lucide="check"></i>' : '';
      if (i === index) step.setAttribute('aria-current', 'step');
      else step.removeAttribute('aria-current');
    });
    window.lucide?.createIcons();
  }
  progress(0);
  document.querySelector('.booking-progress').setAttribute('aria-live', 'polite');
  document.querySelector('.booking-benefit p').textContent = 'Checked before confirmation';
  const paint = () => new Promise((resolve) => setTimeout(resolve, reducedMotion ? 0 : 240));
  async function run() {
    if (running) return;
    running = true;
    actions.querySelectorAll('button').forEach(button => { button.disabled = true; });
    document.body.classList.remove('checking-failed', 'checking-complete');
    title.innerHTML = initialTitle;
    notice.innerHTML = initialNotice;
    actions.innerHTML = initialBenefits;
    document.querySelector('.rotating-arc').style.animation = '';
    document.querySelector('.football-loader').setAttribute('aria-label', 'Checking your booking');
    progress(0);
    try {
      await paint();
      const existing = getReceipt();
      if (existing?.id === draft.requestId) {
        if (sessionStorage.getItem('turf.celebrated') === draft.requestId) navigate('booking-confirmed', true);
        else { progress(4); await celebrate(); }
        return;
      }
      if (!validSelection(draft) && sessionStorage.getItem('turf.submitting') !== draft.requestId) throw new Error('Please choose an available future slot.');
      // An interrupted submission retries the same atomic request; availability alone
      // cannot distinguish its own already-created reservation from another customer.
      const retry = sessionStorage.getItem('turf.submitting') === draft.requestId;
      const unavailable = await getUnavailableHours(draft.date);
      if (!retry && draft.hours.some((h) => unavailable.includes(h)))
        throw new Error('One of your slots is no longer available. Please choose another time.');
      progress(1);
      await paint();
      if (Object.keys(customerErrors(draft.customer)).length)
        throw new Error('Please check your name, mobile number and location.');
      progress(2);
      await paint();
      const receipt = await createBooking(draft);
      if (!receipt?.id) throw new Error('The reservation could not be verified. Please try again.');
      progress(3);
      saveReceipt(receipt);
      sessionStorage.removeItem('turf.submitting');
      await paint();
      progress(4);
      await new Promise((resolve) => setTimeout(resolve, reducedMotion ? 0 : 180));
      await celebrate();
    } catch (error) {
      logBookingError('checking_step_' + activeStep, error);
      document.querySelectorAll('.booking-success').forEach(layer => layer.remove());
      document.body.classList.remove('checking-complete');
      steps.forEach((step, i) => {
        if (i < activeStep) return;
        step.className = 'booking-step is-pending';
        step.removeAttribute('aria-current');
        step.querySelector('.step-badge').textContent = i === activeStep ? 'Failed' : 'Not started';
      });
      document.querySelector('.booking-title h1').textContent = 'Booking not confirmed';
      document.querySelector('.booking-title p').textContent =
        'Please review your booking and try again.';
      const notice = document.querySelector('.notice-copy');
      notice.replaceChildren();
      const text = document.createElement('p');
      text.textContent = error.message;
      notice.append(text);
      document
        .querySelector('.football-loader')
        .setAttribute('aria-label', 'Booking needs attention');
      document.querySelector('.rotating-arc').style.animation = 'none';
      const actions = document.querySelector('.booking-benefits');
      actions.replaceChildren();
      for (const [label, route] of [
        ['Choose another slot', 'date-time'],
        ['Review details', 'customer-details'],
        ['Try again', 'booking-checking'],
      ]) {
        const button = document.createElement('button');
        button.textContent = label;
        button.className = 'checking-action';
        button.onclick = () => {
          if (running) return;
          button.disabled = true;
          if (route === 'booking-checking') run();
          else navigate(route, true);
        };
        actions.append(button);
      }
      document.body.classList.add('checking-failed');
    } finally {
      running = false;
    }
  }
  // Let the supplied processing page become visible before work begins.
  setTimeout(run, 0);
}
