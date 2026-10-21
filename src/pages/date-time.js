import { VENUE } from '../lib/config.js';
// Calendar, SVG animations, and slot markup retained from design/original-pages/02-date-time.html.
import { getDraft, saveDraft } from '../lib/store.js';
import {
  indiaToday,
  addDays,
  validDate,
  validSelection,
  slotExpired,
  money,
  duration,
  timeSummary,
  total,
  hourLabel,
} from '../lib/booking.js';
import { getUnavailableHours, availableSlots } from '../services/bookings.js';
import { navigate, message } from '../lib/navigation.js';

export function initDateTime() {
  // Helper: get current time in Asia/Kolkata
  function getKolkataNow() {
    return new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));
  }

  const slotDefinitions = {
    morning: {
      label: 'Morning',
      sub: 'Showing slots for Morning (6 AM – 12 PM)',
      slots: [
        { startHour: 6, label: '6:00 AM', endLabel: '7:00 AM', status: 'Available' },
        { startHour: 7, label: '7:00 AM', endLabel: '8:00 AM', status: 'Available' },
        { startHour: 8, label: '8:00 AM', endLabel: '9:00 AM', status: 'Available' },
        { startHour: 9, label: '9:00 AM', endLabel: '10:00 AM', status: 'Available' },
        { startHour: 10, label: '10:00 AM', endLabel: '11:00 AM', status: 'Available' },
        { startHour: 11, label: '11:00 AM', endLabel: '12:00 PM', status: 'Limited' },
      ],
    },
    afternoon: {
      label: 'Afternoon',
      sub: 'Showing slots for Afternoon (12 PM – 6 PM)',
      slots: [
        { startHour: 12, label: '12:00 PM', endLabel: '1:00 PM', status: 'Available' },
        { startHour: 13, label: '1:00 PM', endLabel: '2:00 PM', status: 'Available' },
        { startHour: 14, label: '2:00 PM', endLabel: '3:00 PM', status: 'Available' },
        { startHour: 15, label: '3:00 PM', endLabel: '4:00 PM', status: 'Available' },
        { startHour: 16, label: '4:00 PM', endLabel: '5:00 PM', status: 'Limited' },
        { startHour: 17, label: '5:00 PM', endLabel: '6:00 PM', status: 'Available' },
      ],
    },
    evening: {
      label: 'Evening',
      sub: 'Showing slots for Evening (6 PM – 10 PM)',
      slots: [
        { startHour: 18, label: '6:00 PM', endLabel: '7:00 PM', status: 'Available' },
        { startHour: 19, label: '7:00 PM', endLabel: '8:00 PM', status: 'Available' },
        { startHour: 20, label: '8:00 PM', endLabel: '9:00 PM', status: 'Limited' },
        { startHour: 21, label: '9:00 PM', endLabel: '10:00 PM', status: 'Available' },
      ],
    },
    night: {
      label: 'Night',
      sub: 'Showing slots for Night (10 PM – 11 PM)',
      slots: [{ startHour: 22, label: '10:00 PM', endLabel: '11:00 PM', status: 'Available' }],
    },
  };

  const draft = getDraft();
  let selectedHours = new Set(draft.hours);
  let prices = draft.prices || {};
  let loadedDate = null,
    loadingDate = null,
    unavailable = [],
    request = 0;
  const availability = new Map();
  const statusColors = ['emerald'];
  function activeISO() {
    const d = getActiveDate();
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, '0'),
      String(d.getDate()).padStart(2, '0'),
    ].join('-');
  }
  function persist() {
    saveDraft({ prices, date: activeISO(), hours: [...selectedHours].sort((a, b) => a - b) });
  }
  function syncFooter() {
    const state = { prices, date: activeISO(), hours: [...selectedHours].sort((a, b) => a - b) };
    document.querySelector('[data-purpose="sticky-checkout-drawer"]').hidden =
      state.hours.length === 0;
    document.body.classList.toggle('has-selected-slots', state.hours.length > 0);
    footerDateText.textContent = new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(getActiveDate());
    footerTimeText.textContent = state.hours.length ? timeSummary(state) : 'No slot selected';
    footerDescText.textContent = state.hours.length
      ? duration(state)
      : 'Choose an available time slot';
    document.querySelector('[data-bind="amount"]').textContent = money(total(state));
    continueBtn.disabled = loadingDate !== null || !validSelection(state);
  }
  async function loadAvailability(autoSelect) {
    const date = activeISO(),
      mine = ++request;
    loadingDate = date;
    document.querySelectorAll('.tod-btn').forEach(button => { button.disabled = true; });
    continueBtn.disabled = true;
    periodSubheading.textContent = 'Checking availability…';
    slotsGrid.setAttribute('aria-busy', 'true');
    slotsGrid.querySelectorAll('button').forEach((button) => (button.disabled = true));
    try {
      const live = await availableSlots(date);
      const result = live
        ? live.filter((s) => !s.available).map((s) => s.start_hour)
        : await getUnavailableHours(date);
      if (live && mine === request) {
        prices = Object.fromEntries(live.map((s) => [s.start_hour, s.price]));
        for (const [period, definition] of Object.entries(slotDefinitions))
          definition.slots = live
            .filter(
              (s) =>
                (s.start_hour < 12
                  ? 'morning'
                  : s.start_hour < 18
                    ? 'afternoon'
                    : s.start_hour < 22
                      ? 'evening'
                      : 'night') === period,
            )
            .map((s) => ({
              startHour: s.start_hour,
              label: hourLabel(s.start_hour),
              endLabel: hourLabel(s.start_hour + s.duration_minutes / 60),
              status: 'Available',
            }));
      }
      if (mine !== request || date !== activeISO()) return;
      unavailable = result;
      availability.set(date, result);
      loadedDate = date;
      loadingDate = null;
      selectedHours = new Set(
        [...selectedHours].filter(
          (h) =>
            (!live || live.some((s) => s.start_hour === h)) &&
            !result.includes(h) &&
            !slotExpired(date, h),
        ),
      );
      slotsGrid.removeAttribute('aria-busy');
      renderCalendarStrip();
      renderSlots(autoSelect);
    } catch (error) {
      if (mine !== request) return;
      loadingDate = null;
      loadedDate = null;
      slotsGrid.removeAttribute('aria-busy');
      periodSubheading.textContent = 'Availability could not be loaded';
      message(error.message);
      continueBtn.disabled = true;
    }
  }

  let selectedDayOffset = Math.round(
    (new Date(draft.date + 'T12:00:00Z') - new Date(indiaToday() + 'T12:00:00Z')) / 86400000,
  ); // 0 = Today, 1 = Day+1, etc. Outside values can be > 4
  let selectedCustomDate = selectedDayOffset >= 5 ? new Date(draft.date + 'T12:00:00') : null; // When selected from calendar picker directly
  let selectedPeriod =
    draft.hours[0] >= 22
      ? 'night'
      : draft.hours[0] >= 18
        ? 'evening'
        : draft.hours[0] >= 12
          ? 'afternoon'
          : 'morning';
  let selectedSlotIndex = null;
  const VISIBLE_DAYS = 5; // strictly 5 cards

  const dateStripContainer = document.getElementById('date-strip-container');
  const headerTitle = document.getElementById('calendar-header-title');
  const slotsGrid = document.getElementById('slots-grid');
  const noSlotsAlert = document.getElementById('no-slots-alert');
  const periodSubheading = document.getElementById('period-subheading');
  const footerDateText = document.getElementById('footer-date-text');
  const footerTimeText = document.getElementById('footer-time-text');
  const footerDescText = document.getElementById('footer-desc-text');
  const continueBtn = document.getElementById('continue-btn');
  const viewTomorrowBtn = document.getElementById('view-tomorrow-btn');
  const nativeDatePicker = document.getElementById('native-date-picker');
  const outsideDateBanner = document.getElementById('outside-date-banner');
  const outsideDateLabel = document.getElementById('outside-date-label');
  const resetToTodayBtn = document.getElementById('reset-to-today-btn');

  // Set native picker min date to today (Asia/Kolkata)
  function initNativePicker() {
    const kolkataNow = getKolkataNow();
    const yyyy = kolkataNow.getFullYear();
    const mm = String(kolkataNow.getMonth() + 1).padStart(2, '0');
    const dd = String(kolkataNow.getDate()).padStart(2, '0');
    nativeDatePicker.min = `${yyyy}-${mm}-${dd}`;
    nativeDatePicker.max = addDays(indiaToday(), 60);
  }
  initNativePicker();

  // Get current effective date object
  function getActiveDate() {
    if (selectedCustomDate) {
      return new Date(selectedCustomDate);
    }
    const kolkataNow = getKolkataNow();
    return new Date(kolkataNow.getTime() + selectedDayOffset * 24 * 60 * 60 * 1000);
  }

  // Update header month & year dynamically
  function updateHeaderMonth() {
    const targetDate = getActiveDate();
    const months = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    headerTitle.textContent = `${months[targetDate.getMonth()]} ${targetDate.getFullYear()}`;
  }

  // Render Fixed 5 Date Cards (Today + next 4 days)
  function renderCalendarStrip() {
    const kolkataNow = getKolkataNow();
    dateStripContainer.innerHTML = '';

    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const months = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    updateHeaderMonth();

    const isOutsideRange =
      selectedCustomDate !== null && (selectedDayOffset < 0 || selectedDayOffset >= VISIBLE_DAYS);

    if (isOutsideRange) {
      const outDate = selectedCustomDate;
      const dayName = days[outDate.getDay()];
      const dateNum = outDate.getDate();
      const monthName = months[outDate.getMonth()];
      outsideDateLabel.textContent = `Selected: ${dayName}, ${dateNum} ${monthName} ${outDate.getFullYear()}`;
      outsideDateBanner.classList.remove('hidden');
    } else {
      outsideDateBanner.classList.add('hidden');
    }

    for (let i = 0; i < VISIBLE_DAYS; i++) {
      const dayDate = new Date(kolkataNow.getTime() + i * 24 * 60 * 60 * 1000);
      const isToday = i === 0;
      const isSelected = !isOutsideRange && selectedDayOffset === i;
      const dayName = days[dayDate.getDay()];
      const dateNum = String(dayDate.getDate()).padStart(2, '0');
      const key = addDays(indiaToday(), i);
      const known = availability.get(key);
      const remaining = known
        ? Array.from({ length: 17 }, (_, j) => j + 6).filter(
            (h) => !known.includes(h) && !slotExpired(key, h),
          ).length
        : null;
      const mockStatus =
        remaining === 0 ? 'rose' : remaining !== null && remaining < 4 ? 'amber' : 'emerald';

      const dayBtn = document.createElement('button');
      dayBtn.type = 'button';
      dayBtn.dataset.offset = i;
      dayBtn.setAttribute('aria-pressed', String(isSelected));

      // Exactly 5 cards filling the width evenly, 8px gaps, no scroll
      dayBtn.className =
        'w-full h-[74px] flex flex-col items-center justify-between py-2 px-1 rounded-[10px] transition-all cursor-pointer ' +
        (isSelected
          ? 'bg-[#054734] text-white shadow-sm ring-1 ring-[#054734]'
          : 'bg-white border border-slate-200 text-slate-800 hover:border-slate-300');

      // Dot color logic
      let dotColorClass = 'bg-emerald-500';
      if (mockStatus === 'amber') dotColorClass = 'bg-amber-400';
      if (mockStatus === 'rose') dotColorClass = 'bg-rose-500';
      if (mockStatus === 'indigo') dotColorClass = 'bg-indigo-400';

      if (isSelected) {
        dotColorClass = 'bg-emerald-300';
      }

      dayBtn.innerHTML = `
            <span class="text-[11px] font-medium leading-tight ${isSelected ? 'text-emerald-100/90' : 'text-slate-400'}">${isToday ? 'Today' : dayName}</span>
            <span class="text-[17px] font-bold leading-none tracking-tight my-0.5 ${isSelected ? 'text-white' : 'text-slate-800'}">${dateNum}</span>
            <span class="w-1.5 h-1.5 rounded-full ${dotColorClass}"></span>
          `;

      dayBtn.addEventListener('click', () => {
        selectedHours.clear();
        selectedDayOffset = i;
        selectedCustomDate = null;
        renderCalendarStrip();
        renderSlots(true);
      });

      dateStripContainer.appendChild(dayBtn);
    }
  }

  // Handle custom date selection from picker
  nativeDatePicker.addEventListener('change', (e) => {
    if (!validDate(e.target.value)) {
      message('Choose a date between today and the next 60 days.');
      nativeDatePicker.value = activeISO();
      return;
    }
    selectedHours.clear();
    const [y, m, d] = e.target.value.split('-').map(Number);
    const chosenDate = new Date(y, m - 1, d);

    const kolkataNow = getKolkataNow();
    kolkataNow.setHours(0, 0, 0, 0);
    chosenDate.setHours(0, 0, 0, 0);

    const diffTime = chosenDate.getTime() - kolkataNow.getTime();
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays < VISIBLE_DAYS) {
      selectedDayOffset = diffDays;
      selectedCustomDate = null;
    } else if (diffDays >= VISIBLE_DAYS) {
      selectedDayOffset = diffDays;
      selectedCustomDate = chosenDate;
    }
    renderCalendarStrip();
    renderSlots(true);
  });

  // Reset to Today button on outside date banner
  resetToTodayBtn.addEventListener('click', () => {
    selectedHours.clear();
    selectedDayOffset = 0;
    selectedCustomDate = null;
    renderCalendarStrip();
    renderSlots(true);
  });

  // Availability Key Popover Toggle
  const legendToggleBtn = document.getElementById('legend-toggle-btn');
  const legendPopover = document.getElementById('legend-popover');
  const legendArrow = document.getElementById('legend-arrow');

  legendToggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = !legendPopover.classList.contains('hidden');
    if (isOpen) {
      legendPopover.classList.add('hidden');
      legendArrow.classList.remove('rotate-180');
    } else {
      legendPopover.classList.remove('hidden');
      legendArrow.classList.add('rotate-180');
    }
  });

  document.addEventListener('click', (e) => {
    if (!legendPopover.contains(e.target) && e.target !== legendToggleBtn) {
      legendPopover.classList.add('hidden');
      legendArrow.classList.remove('rotate-180');
    }
  });

  // Calendar SVG Animation Trigger
  const oneTimeBtn = document.getElementById('one-time-btn');
  function triggerCalendarAnimation() {
    oneTimeBtn.classList.remove('cal-anim-active');
    // force reflow
    void oneTimeBtn.offsetWidth;
    oneTimeBtn.classList.add('cal-anim-active');
  }

  // Run on page load
  triggerCalendarAnimation();

  // Replay when tapped
  oneTimeBtn.addEventListener('click', () => {
    triggerCalendarAnimation();
  });

  // Check if slot start hour is expired for today
  function isSlotExpired(slotStartHour) {
    return slotExpired(activeISO(), slotStartHour);
  }

  // Render Time Slots
  function renderSlots(autoSelect = false) {
    if (loadedDate !== activeISO()) {
      if (loadingDate !== activeISO()) loadAvailability(autoSelect);
      return;
    }
    const isBookable = slot => !slotExpired(activeISO(), slot.startHour) && !unavailable.includes(slot.startHour);
    const usablePeriods = Object.keys(slotDefinitions).filter(period => slotDefinitions[period].slots.some(isBookable));
    if (!usablePeriods.includes(selectedPeriod) && usablePeriods.length) selectedPeriod = usablePeriods[0];
    document.querySelectorAll('.tod-btn').forEach(button => {
      const enabled = usablePeriods.includes(button.dataset.period);
      const active = enabled && button.dataset.period === selectedPeriod;
      button.disabled = !enabled;
      button.setAttribute('aria-pressed', String(active));
      button.className = 'tod-btn rounded-xl p-2 flex flex-col items-center text-center transition-all ' +
        (!enabled ? 'bg-slate-100 border border-slate-200 text-slate-400 opacity-60 cursor-not-allowed' :
          active ? 'bg-[#054734] text-white' : 'bg-white border border-slate-200 text-slate-800');
      button.querySelector('svg')?.classList.toggle('text-white', active);
      button.querySelector('svg')?.classList.toggle('text-slate-700', !active && enabled);
      const subtitle = button.querySelector('span:last-child');
      if (subtitle) subtitle.className = 'text-[8px] font-medium mt-0.5 leading-tight whitespace-nowrap ' + (active ? 'text-emerald-100' : 'text-slate-400');
    });
    selectedHours = new Set([...selectedHours].filter(h => !slotExpired(activeISO(), h) && !unavailable.includes(h)));
    const periodData = slotDefinitions[selectedPeriod];
    periodSubheading.textContent = periodData.sub;
    slotsGrid.innerHTML = '';

    let validCount = 0;
    let firstValidIndex = null;

    const slots = periodData.slots;
    let currentSlotStillValid = false;

    slots.forEach((slot, idx) => {
      const expired = isSlotExpired(slot.startHour) || unavailable.includes(slot.startHour);
      if (!expired) {
        validCount++;
        if (firstValidIndex === null) firstValidIndex = idx;
        if (selectedHours.has(slot.startHour)) currentSlotStillValid = true;
      }
    });

    if (usablePeriods.length === 0) {
      const today = activeISO() === indiaToday();
      noSlotsAlert.querySelector('h3,p')?.replaceChildren(document.createTextNode(today ? 'No more slots available today' : 'No slots available on this date'));
      const explanation = noSlotsAlert.querySelectorAll('p');
      if (explanation.length) explanation[explanation.length-1].textContent = 'All time periods are passed, booked or unavailable.';
      slotsGrid.classList.add('hidden');
      noSlotsAlert.classList.remove('hidden');
      syncFooter();
      persist();
      return;
    } else {
      slotsGrid.classList.remove('hidden');
      noSlotsAlert.classList.add('hidden');
    }

    slots.forEach((slot, idx) => {
      const expired = isSlotExpired(slot.startHour) || unavailable.includes(slot.startHour);
      const isSelected = selectedHours.has(slot.startHour) && !expired;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.hour = slot.startHour;
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.className =
        'rounded-xl py-2.5 px-2 flex flex-col items-center justify-center text-center transition-all min-h-[56px] relative ';

      if (expired) {
        btn.className +=
          'bg-slate-100 border border-slate-200 text-slate-400 opacity-60 cursor-not-allowed';
        btn.disabled = true;
        btn.innerHTML = `
              <span class="text-[13px] font-bold text-slate-400 line-through">${slot.label}</span>
              <span class="text-[10px] font-medium text-slate-400">${unavailable.includes(slot.startHour) ? 'Booked' : 'Passed'}</span>
            `;
      } else if (isSelected) {
        btn.className += 'bg-[#054734] text-white shadow-xs';
        btn.innerHTML = `
              <span class="text-[13px] font-bold">${slot.label}</span>
              <span class="text-[10px] font-medium text-emerald-100">${unavailable.includes(slot.startHour) ? 'Booked' : 'Available'}</span>
              <div class="absolute top-1.5 right-1.5 w-3.5 h-3.5 bg-white rounded-full flex items-center justify-center">
                <svg class="w-2.5 h-2.5 text-[#054734]" fill="currentColor" viewBox="0 0 20 20">
                  <path clip-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" fill-rule="evenodd"></path>
                </svg>
              </div>
            `;
      } else {
        const isLimited = false; // Availability comes from the booking service, not sample fixtures.
        btn.className += isLimited
          ? 'border border-amber-200 bg-[#fff7ed] hover:border-amber-300'
          : 'border border-slate-200 bg-white hover:border-slate-300';
        btn.innerHTML = `
              <span class="text-[13px] font-bold ${isLimited ? 'text-amber-900' : 'text-slate-800'}">${slot.label}</span>
              <span class="text-[10px] font-bold ${isLimited ? 'text-amber-600' : 'text-emerald-600'}">${unavailable.includes(slot.startHour) ? 'Booked' : 'Available'}</span>
            `;
      }

      if (!expired) {
        btn.addEventListener('click', () => {
          if (selectedHours.has(slot.startHour)) selectedHours.delete(slot.startHour);
          else selectedHours.add(slot.startHour);
          renderSlots(false);
        });
      }

      slotsGrid.appendChild(btn);
    });

    syncFooter();
    persist();
  }

  // Period availability is calculated across the entire selected day.
  document.querySelectorAll('.tod-btn').forEach(button => {
    button.addEventListener('click', () => {
      if (button.disabled || loadingDate) return;
      if (selectedPeriod !== button.dataset.period) selectedHours.clear();
      selectedPeriod = button.dataset.period;
      renderSlots();
    });
  });
  setInterval(() => { if (loadedDate === activeISO() && !loadingDate) renderSlots(); }, 60000);

  // Quick Action: Advance to Tomorrow
  viewTomorrowBtn.addEventListener('click', () => {
    selectedHours.clear();
    selectedDayOffset = 1;
    selectedCustomDate = null;
    renderCalendarStrip();
    renderSlots(true);
  });

  continueBtn.addEventListener('click', async () => {
    const state = getDraft();
    continueBtn.disabled = true;
    try {
      const taken = await getUnavailableHours(state.date);
      if (!validSelection(state) || state.hours.some((h) => taken.includes(h))) {
        loadedDate = null;
        selectedHours = new Set(
          state.hours.filter((h) => !taken.includes(h) && !slotExpired(state.date, h)),
        );
        message('Some selected slots are no longer available. Please choose another time.');
        renderSlots(false);
        return;
      }
      navigate('customer-details');
    } catch (error) {
      message(error.message);
      continueBtn.disabled = false;
    }
  });
  document.querySelector('[aria-label="Toggle details"]').onclick = () =>
    message(
      footerDateText.textContent +
        ' · ' +
        footerTimeText.textContent +
        ' · ' +
        footerDescText.textContent,
    );

  // Initial execution
  renderCalendarStrip();
  document.querySelector(`.tod-btn[data-period="${selectedPeriod}"]`)?.click();
  renderSlots(selectedHours.size === 0);
}
