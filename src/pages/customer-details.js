import { getDraft, saveDraft } from '../lib/store.js';
import { customerErrors, normalizeMobile } from '../lib/booking.js';
import { bindSummary, navigate, slotLabel } from '../lib/navigation.js';
import { suggestPlaces, placeData, placeLabel, pinError } from '../lib/kerala-location.js';

export function initCustomerDetails() {
  const draft = getDraft();
  bindSummary(draft);
  const chips = document.querySelector('[data-slot-chips]');
  const chip = chips.firstElementChild.cloneNode(true);
  chips.replaceChildren();
  for (const hour of draft.hours) {
    const next = chip.cloneNode(true);
    next.textContent = slotLabel(hour).replace(/:00 (AM|PM) – (.*) \1$/, ':00–$2 $1');
    chips.append(next);
  }
  const form = document.querySelector('#booking-form');
  const name = document.querySelector('#fullName'),
    phone = document.querySelector('#mobileNumber'),
    email = document.querySelector('#email'),
    location = document.querySelector('#customerLocation'),
    pincode = document.querySelector('#customerPin');
  const count = document.querySelector('#player-count');
  let players = draft.customer.players;
  name.value = draft.customer.name;
  phone.value = draft.customer.phone;
  email.value = draft.customer.email;
  location.value = draft.customer.location || '';
  pincode.value = draft.customer.pincode || '';
  let selectedPlace = draft.customer.place || null;
  let places = [];
  const suggestions = document.createElement('div');
  suggestions.id = 'location-suggestions';
  suggestions.className = 'location-suggestions';
  suggestions.setAttribute('role', 'listbox');
  suggestions.hidden = true;
  location.setAttribute('role', 'combobox');
  location.setAttribute('aria-autocomplete', 'list');
  location.setAttribute('aria-controls', suggestions.id);
  location.setAttribute('aria-expanded', 'false');
  location.parentElement.parentElement.append(suggestions);
  const credits = document.createElement('footer');
  credits.className = 'location-attribution';
  credits.innerHTML = '<a href="/credits.html" target="_blank" rel="noopener">Data credits</a>';
  form.after(credits);
  const hideSuggestions = () => { suggestions.hidden = true; location.setAttribute('aria-expanded', 'false'); };
  function choosePlace(place, focus = false) {
    selectedPlace = place;
    location.value = placeLabel(place);
    pincode.value = place.pincode;
    hideSuggestions();
    showErrors({});
    save();
    if (focus) pincode.focus();
  }
  function showPlaces(rows) {
    suggestions.replaceChildren();
    const seen = new Set();
    for (const row of rows) {
      const place = placeData(row), key = placeLabel(place) + place.pincode;
      if (seen.has(key)) continue;
      seen.add(key);
      const option = document.createElement('button');
      option.type = 'button';
      option.setAttribute('role', 'option');
      option.textContent = placeLabel(place) + ' · ' + place.pincode;
      option.onclick = () => choosePlace(place, true);
      suggestions.append(option);
    }
    suggestions.hidden = !suggestions.children.length;
    location.setAttribute('aria-expanded', String(!suggestions.hidden));
  }
  function pinMatches() { return places.filter(row => row[2] === pincode.value.trim()); }
  function resolvePin() {
    if (!/^[0-9]{6}$/.test(pincode.value) || !places.length) return;
    const matches = pinMatches();
    if (!matches.length) {
      selectedPlace = null;
      hideSuggestions();
      showErrors({ pincode: 'Please enter a valid Kerala PIN code.' });
      return;
    }
    if (selectedPlace?.pincode === pincode.value) { showErrors({}); return; }
    selectedPlace = null;
    const unique = [...new Map(matches.map(row => [row[0]+','+row[1], row])).values()];
    if (unique.length === 1) choosePlace(placeData(unique[0]));
    else { showErrors({}); showPlaces(unique); }
  }
  fetch('/data/kerala-places.json', { signal: AbortSignal.timeout(15000) }).then(response => {
    if (!response.ok) throw new Error('Location data unavailable');
    return response.json();
  }).then(data => {
    places = data;
    if (pincode.value.length === 6) resolvePin();
    else if (location.value && !selectedPlace) showPlaces(suggestPlaces(location.value, places));
  }).catch(error => console.warn('Kerala postal data unavailable:', error.message));
  location.addEventListener('input', () => {
    selectedPlace = null;
    showPlaces(suggestPlaces(location.value, places));
  });
  pincode.addEventListener('input', () => {
    showErrors({});
    if (selectedPlace && selectedPlace.pincode !== pincode.value) selectedPlace = null;
    resolvePin();
  });
  location.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' && !suggestions.hidden) { event.preventDefault(); suggestions.firstElementChild.focus(); }
    if (event.key === 'Escape') hideSuggestions();
  });
  suggestions.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') { event.preventDefault(); (event.target.nextElementSibling || suggestions.firstElementChild).focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); (event.target.previousElementSibling || location).focus(); }
    if (event.key === 'Escape') { hideSuggestions(); location.focus(); }
  });
  const inputs = { name, phone, location, pincode, email };
  for (const [key, input] of Object.entries(inputs)) {
    const error = document.createElement('p');
    error.id = 'error-' + key;
    error.dataset.appError = '';
    error.setAttribute('aria-live', 'polite');
    input.setAttribute('aria-describedby', error.id);
    input.parentElement.parentElement.append(error);
  }
  function showErrors(errors) {
    for (const [key, input] of Object.entries(inputs)) {
      document.getElementById('error-' + key).textContent = errors[key] || '';
      input.setAttribute('aria-invalid', String(!!errors[key]));
    }
  }
  count.textContent = players;
  function values() {
    return {
      name: name.value.trim(),
      phone: normalizeMobile(phone.value),
      email: email.value.trim(),
      location: location.value.trim(),
      pincode: pincode.value.trim(),
      place: selectedPlace,
      coordinates: selectedPlace ? { lat: selectedPlace.latitude, lng: selectedPlace.longitude, approximate: true } : null,
      players,
    };
  }
  function save() {
    saveDraft({ customer: values() });
  }
  form.addEventListener('input', (event) => {

    save();
  });
  document.querySelector('#btn-decrement').onclick = () => {
    players = Math.max(2, players - 1);
    count.textContent = players;
    save();
  };
  document.querySelector('#btn-increment').onclick = () => {
    players = Math.min(30, players + 1);
    count.textContent = players;
    save();
  };
  form.onsubmit = (event) => {
    event.preventDefault();
    const customer = values(),
      errors = customerErrors(customer);
    const pinIssue = pinError(customer.pincode, selectedPlace);
    if (pinIssue) errors.pincode = pinIssue;
    if (places.length && /^[0-9]{6}$/.test(customer.pincode)) {
      const matches = pinMatches();
      if (!matches.length) errors.pincode = 'Please enter a valid Kerala PIN code.';
      if (!selectedPlace && matches.length) {
        // Show matching choices instead of adding another helper paragraph.
        showPlaces(matches);
        location.setAttribute('aria-invalid', 'true');
        showErrors(errors);
        suggestions.querySelector('button')?.focus();
        return;
      }
    }
    showErrors(errors);
    if (Object.keys(errors).length) {
      inputs[Object.keys(errors)[0]]?.focus();
      return;
    }
    saveDraft({ customer });
    navigate('review-booking');
  };
}
