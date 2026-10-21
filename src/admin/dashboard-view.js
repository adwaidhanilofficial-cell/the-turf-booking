import { bindAccountMenu } from './account-menu.js';
import { startLabel } from './finance.js';
import './operations.css';
import { icon, esc, enhance, money, empty } from './ui.js';
import './dashboard.css';

const chevron = () => icon('chevron-right');
const route = (path, text, cls = '', extra = '') =>
  `<a href="/admin/${path}" data-dash-route="${path}" class="${cls}" ${extra}>${text}</a>`;
const time = (hour) =>
  `${String(Math.floor(hour) % 12 || 12).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
const badge = (b) =>
  `<span class="td-badge ${b.payment_status === 'paid' ? 'paid' : 'unpaid'}">${b.payment_status === 'paid' ? 'Paid' : b.payment_status === 'refunded' ? 'Refunded' : 'Unpaid'}</span>`;
const initials = (name) =>
  name
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('');
const avatar = (b) =>
  `<span class="td-avatar ${b.customer_name === 'Walk-in' ? 'walk-in' : ''}">${b.customer_name === 'Walk-in' ? icon('users-round') : esc(initials(b.customer_name))}</span>`;
const reference = (b) => esc(b.reference || b.id.slice(0, 8).toUpperCase());
const title = (text, path, action = 'View All') =>
  `<div class="td-section-heading"><h2>${text}</h2>${path !== undefined ? route(path, action + chevron(), 'td-link') : ''}</div>`;

export function timelineRow(b) {
  return `<button class="td-timeline-row" data-dash-booking="${esc(b.id)}"><span class="td-time"><span>${time(b.hours[0])}</span><span>${time(b.hours.at(-1) + (b.slot_duration_minutes || 60) / 60)}</span></span><span class="td-track"><i class="${b.payment_status === 'paid' ? '' : 'amber'}"></i></span><span class="td-customer"><strong>${esc(b.customer_name)}</strong><small>${b.players} players <span>•</span> ${reference(b)}</small></span>${badge(b)}${chevron()}</button>`;
}
export function recentRow(b, dateLabel = 'Today') {
  return `<button class="td-recent-row" data-dash-booking="${esc(b.id)}">${avatar(b)}<span class="td-customer"><strong>${esc(b.customer_name)}</strong><small>${esc(dateLabel)}, ${time(b.hours[0])} <span>•</span> ${b.players} players</small></span>${badge(b)}${chevron()}</button>`;
}
export function duesRow(b) {
  return `<div class="td-due-row">${avatar(b)}<span class="td-customer"><strong>${esc(b.customer_name)}</strong><small>${reference(b)} <span>•</span> ${b.players} players</small></span><b>${money(b.due ?? b.total_amount)}</b><button class="td-collect" data-dash-collect="${esc(b.id)}">Collect</button></div>`;
}
export function actionTiles() {
  return `<div class="td-actions">${[
    ['Manage Slots', 'bookings?calendar=1', 'clock-3', 'green'],
    ['Venue Details', 'venue', 'map-pin', 'blue'],
    ['Maintenance', 'maintenance', 'wrench', 'orange'],
    ['Customer Profiles', 'customers', 'users-round', 'purple'],
    ['Reports & Analytics', 'reports', 'chart-no-axes-column-increasing', 'pink'],
    ['Settings', 'more', 'settings', 'gray'],
  ]
    .map(([label, path, ic, color]) =>
      route(path, icon(ic) + `<span>${label}</span>`, `td-action ${color}`),
    )
    .join('')}</div>`;
}
export function dashboardNavigation(active = '') {
  return `<nav class="td-nav" aria-label="Admin navigation">${[
    ['', 'house', 'Today'],
    ['bookings', 'calendar-days', 'Bookings'],
    ['scanner', 'scan', 'Scan QR code'],
    ['reports', 'chart-no-axes-column', 'Money'],
    ['more', 'menu', 'More'],
  ]
    .map(([path, ic, label]) =>
      route(
        path,
        icon(ic) + (path === 'scanner' ? '' : `<span>${label}</span>`),
        `${path === 'scanner' ? 'td-scan' : ''} ${path === active ? 'active' : ''}`,
        `aria-label="${label}" ${path === active ? 'aria-current="page"' : ''}`,
      ),
    )
    .join('')}</nav>`;
}
function kpi(label, value, ic, color, change, path, support='') {
  return route(
    path,
    `<span class="td-stat-icon">${icon(ic)}</span><span class="td-stat-copy"><span>${label}</span><strong>${esc(String(value))}</strong><span class="td-change ${color === 'orange' ? 'orange' : ''}">${change == null ? '' : icon(change < 0 ? 'arrow-down' : 'arrow-up') + Math.abs(change) + '%'}</span><small>${support}</small></span>${chevron()}`,
    `td-stat ${color}`,
  );
}
function header(model) {
  const dateLabel = new Date(model.date + 'T12:00:00').toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  return `<header class="td-header"><div class="td-brand-row">${route('', '<span class="td-logo">⚽</span><span><b>TURF</b><small>Admin</small></span>', 'td-brand')}<div class="td-account">${route('notifications', icon('bell') + '<i></i>', 'td-notifications', 'aria-label="Notifications"')}${route('account', `<span class="td-admin-avatar">${esc(model.name[0])}</span>${icon('chevron-down')}`, 'td-profile', 'aria-label="Admin account"')}</div></div><div class="td-greeting"><div><h1>Good ${esc(model.greeting)},<br>${esc(model.name)} <span>👋</span></h1><p>Here’s what’s happening today.</p></div>${model.weather ? `<div class="td-weather">${icon('sun')}<span>${esc(model.weather.temperature)}°C<small>${esc(model.weather.location)}</small></span></div>` : `<div class="td-weather">${icon('cloud')}<span>Weather<small>Unavailable</small></span></div>`}</div><label class="td-date">${icon('calendar-days')}<strong>${model.isToday ? 'Today' : 'Selected date'}</strong>${icon('chevron-down')}<span>${dateLabel}</span><input type="date" aria-label="Dashboard booking date" value="${model.date}"></label></header>`;
}
function schedule(model, activeTab) {
  const list = model.bookings.filter((b) => b.phase === activeTab);
  return `<section class="td-section td-schedule">${title(model.isToday ? 'Today’s Schedule' : 'Day’s Schedule','bookings?date='+model.date)}<p class="op-note">${model.hoursLabel}</p>${model.next?`<button class="td-next" data-dash-booking="${model.next.id}"><small>Next Booking <span data-countdown>${startLabel(model.next,model.clockNow||Date.now())}</span></small><strong>${esc(model.next.customer_name)}</strong><p>${time(model.next.hours[0])} · ${model.next.players} players · ${reference(model.next)}</p>${chevron()}</button>`:'<p class="op-note">No upcoming booking for this date.</p>'}<div class="td-hours">${model.slots.map((s) => `<button data-dash-slot="${s.hour}" aria-label="${time(s.hour)}, ${s.status}" class="${s.status}"><span>${s.hour % 12 || 12}</span><i></i></button>`).join('')}</div><div class="td-am-pm"><span>AM</span><span>PM</span></div><div class="td-legend"><span><i class="booked"></i>Booked</span><span><i class="available"></i>Available</span><span><i class="blocked"></i>Blocked/Maintenance</span></div><div class="td-tabs" role="tablist" aria-label="Booking status">${[
    ['upcoming', 'Upcoming'],
    ['live', 'Ongoing'],
    ['completed', 'Completed'],
  ]
    .map(
      ([key, label]) =>
        `<button role="tab" id="tab-${key}" aria-controls="schedule-panel" aria-selected="${activeTab === key}" tabindex="${activeTab === key ? 0 : -1}" data-dash-tab="${key}">${label} (${model.tabCounts?.[key] ?? model.bookings.filter((b) => b.phase === key).length})</button>`,
    )
    .join(
      '',
    )}</div><div class="td-timeline" id="schedule-panel" role="tabpanel" aria-labelledby="tab-${activeTab}">${list.map(timelineRow).join('') || empty('No ' + (activeTab === 'live' ? 'ongoing' : activeTab) + ' bookings for this date.')}</div></section>`;
}

// Horizontal cubic handles keep the curve smooth without overshooting values.
function smoothPath(points) {
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1],
      [x1, y1] = points[i];
    d += ` C${(x0 + x1) / 2},${y0} ${(x0 + x1) / 2},${y1} ${x1},${y1}`;
  }
  return d;
}
function revenueChart(model, mode) {
  const series = model.series[mode],
    max = Math.max(4000, ...series.map((p) => p.value));
  const points = series.map((p, i) => [
    32 + (i * 330) / Math.max(1, series.length - 1),
    126 - (p.value / max) * 92,
  ]);
  const path = smoothPath(points);
  return `<div class="td-revenue-chart"><svg viewBox="0 0 380 165" role="img" aria-label="${mode === 'collected' ? 'Collected revenue' : 'Booked value'} by hour"><defs><linearGradient id="td-area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#00b66a" stop-opacity=".48"/><stop offset="1" stop-color="#00b66a" stop-opacity=".10"/></linearGradient></defs>${[0, 0.5, 1].map((n) => `<line x1="32" y1="${126 - n * 92}" x2="362" y2="${126 - n * 92}" stroke="#edf0f3"/><text x="20" y="${130 - n * 92}" text-anchor="end">${n ? ((max * n) / 1000).toFixed(0) + 'K' : 0}</text>`).join('')}<path d="${path} L362,126 L32,126 Z" fill="url(#td-area)"/><path d="${path}" fill="none" stroke="#00b665" stroke-width="2"/>${points.map(([x, y], i) => `<circle tabindex="0" data-chart-point="${i}" cx="${x}" cy="${y}" r="2.6" fill="white" stroke="#00b665" stroke-width="1.5"><title>${money(series[i].value)} at ${series[i].label}</title></circle>`).join('')}${['6AM', '9AM', '12PM', '3PM', '6PM', '9PM'].map((t, i) => `<text x="${32 + i * 66}" y="152" text-anchor="middle">${t}</text>`).join('')}</svg><output class="td-chart-tooltip" aria-live="polite"></output></div>`;
}
function peakChart(model) {
  const max = Math.max(1, ...model.peak.map((p) => p.value)),
    peak = model.peak.findIndex((p) => p.value === max);
  return `<div class="td-peak"><div class="td-peak-axis">${[max, Math.round((max * 2) / 3), Math.round(max / 3), 0].map((v) => `<span>${v}</span>`).join('')}</div><div class="td-peak-bars">${model.peak.map((p, i) => `<div><span class="td-peak-bar ${i === peak ? 'peak' : ''}" style="height:${(p.value / max) * 76}px" tabindex="0" aria-label="${p.value} bookings at ${p.label}">${i === peak && p.value ? `<span class="td-peak-tip"><b>${p.value} bookings</b><small>${p.label}</small></span>` : ''}</span><small>${i % 2 === 0 ? p.label.replace(':00 ', '') : ''}</small></div>`).join('')}</div></div>`;
}
function revenue(model, mode) {
  const m = model.metrics;
  return `<section class="td-section td-revenue-top">${title(model.isToday ? 'Today’s Revenue' : 'Day’s Revenue', 'reports', 'View Details')}<div class="td-tabs td-revenue-tabs" role="tablist" aria-label="Revenue metric">${[
    ['collected', 'Collected'],
    ['booked', 'Booked Value'],
  ]
    .map(
      ([key, label]) =>
        `<button role="tab" aria-selected="${mode === key}" data-revenue-mode="${key}">${label}</button>`,
    )
    .join(
      '',
    )}</div><div class="td-revenue-number"><strong>${money(mode === 'collected' ? m.collected : m.booked)}</strong>${m.changes[mode === 'collected' ? 0 : 1] != null ? `<span class="td-change">${icon('arrow-up')}${m.changes[mode === 'collected' ? 0 : 1]}%</span>` : ''}</div><p class="td-payment-count">${mode === 'collected' ? model.paymentCount + ' payments' : m.total + ' bookings'} ${model.isToday ? 'today' : 'on this date'}</p>${revenueChart(model, mode)}<div class="td-payment-breakdown">${model.paymentBreakdown.map(([label, value], i) => `<div><i class="method-${i}"></i><span>${esc(label)}<strong>${money(value)}</strong></span></div>`).join('')}</div></section><section class="td-section">${title('Recent Bookings', 'bookings')}<div class="td-recent">${
    model.bookings
      .filter((b) => b.phase !== 'cancelled')
      .slice(0, 4)
      .map((b) => recentRow(b, model.isToday ? 'Today' : model.date))
      .join('') || empty()
  }</div></section><section class="td-section">${title('Pending Dues', 'dues')}<div class="td-dues">${model.dues.slice(0, 3).map(duesRow).join('') || empty('All payments are up to date.')}</div></section><section class="td-section td-peak-section">${title('Peak Hours')}${peakChart(model)}</section><section class="td-summary">${title(model.isToday ? 'Today’s Summary' : 'Day’s Summary')}<dl>${[
    ['calendar-days', 'Total Bookings', m.total],
    ['circle-check', 'Completed', m.completed],
    ['circle-alert', 'Unpaid', m.unpaid],
    ['badge-indian-rupee', 'Collected Amount', money(m.collected)],
    ['badge-indian-rupee', 'Booked Value', money(m.booked)],
    ['users-round', 'Total Players', m.players],
  ]
    .map(([ic, label, value]) => `<div><dt>${icon(ic)}${label}</dt><dd>${value}</dd></div>`)
    .join('')}</dl></section>`;
}

export function renderDashboard(model, handlers, state = {}) {
  const app = document.querySelector('#admin-app');

  const activeTab = state.tab || 'upcoming',
    mode = state.mode || 'collected';
  const render = (next) => renderDashboard(model, handlers, { ...state, ...next });
  document.body.classList.add('turf-dashboard-body');
  app.className = 'td-app';
  app.innerHTML = `${header(model)}<main class="a-content td-content"><div class="td-stats">${kpi('Collected',money(model.metrics.collected),'wallet','green',model.metrics.changes[0],'payments?filter=collected',model.paymentCount+' payments')}${kpi('Booked Value',money(model.metrics.booked),'calendar-plus','blue',model.metrics.bookedChange,'bookings',model.metrics.total+' bookings')}${kpi('Pending Dues',money(model.metrics.pending||0),'clock-3','pink',null,'payments?filter=dues',(model.metrics.dueCount||0)+' bookings')}${kpi('Verify Payments',money(model.metrics.verify||0),'badge-check','blue',null,'payments?filter=verification',(model.metrics.verifyCount||0)+' payments')}</div>${schedule(model, activeTab)}<section class="td-section td-more">${title('More Actions', 'more')}${actionTiles()}</section><div id="today-revenue">${revenue(model, mode)}</div>${model.preview ? '<p class="td-preview-note">Design preview · Sample data · No live transactions</p>' : ''}</main>${dashboardNavigation('')}`;
  enhance();
  app.querySelectorAll('[data-dash-route]').forEach(
    (el) =>
      (el.onclick = (e) => {
        e.preventDefault();
        if (el.dataset.dashRoute.startsWith('#'))
          document.querySelector(el.dataset.dashRoute)?.scrollIntoView({ behavior: 'smooth' });
        else handlers.navigate(el.dataset.dashRoute);
      }),
  );
  app
    .querySelectorAll('[data-dash-booking]')
    .forEach((el) => (el.onclick = () => handlers.booking(el.dataset.dashBooking)));
  app
    .querySelectorAll('[data-dash-collect]')
    .forEach((el) => (el.onclick = () => handlers.collect(el.dataset.dashCollect)));
  app.querySelector('[type="date"]')?.addEventListener('change', (e) => {
    if (e.target.value) handlers.date(e.target.value);
  });
  app
    .querySelectorAll('[data-dash-slot]')
    .forEach((el) => (el.onclick = () => handlers.slot(Number(el.dataset.dashSlot))));
  app.querySelectorAll('[data-dash-tab]').forEach((el) => {
    el.onclick = () => {
      render({ tab: el.dataset.dashTab });
      document.querySelector(`#tab-${el.dataset.dashTab}`).focus({ preventScroll: true });
    };
    el.onkeydown = (e) => {
      if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      const tabs = ['upcoming', 'live', 'completed'];
      const index =
        e.key === 'Home'
          ? 0
          : e.key === 'End'
            ? 2
            : (tabs.indexOf(activeTab) + (e.key === 'ArrowRight' ? 1 : 2)) % 3;
      render({ tab: tabs[index] });
      document.querySelector(`#tab-${tabs[index]}`).focus({ preventScroll: true });
    };
  });
  app.querySelectorAll('[data-revenue-mode]').forEach(
    (el) =>
      (el.onclick = () => {
        render({ mode: el.dataset.revenueMode });
        document
          .querySelector(`[data-revenue-mode="${el.dataset.revenueMode}"]`)
          .focus({ preventScroll: true });
      }),
  );
  const tooltip = app.querySelector('.td-chart-tooltip');
  function showPoint(index) {
    const point = model.series[mode][index];
    tooltip.innerHTML = `<b>${money(point.value)}</b><span>${esc(point.label)}</span>`;
    tooltip.style.left = `${Math.max(12, Math.min(86, 8 + (index / (model.series[mode].length - 1)) * 87))}%`;
    tooltip.style.top = `${Math.max(0, 70 - (point.value / Math.max(4000, ...model.series[mode].map((p) => p.value))) * 55)}%`;
  }
  app.querySelectorAll('[data-chart-point]').forEach((el) => {
    el.onmouseenter = el.onfocus = () => showPoint(Number(el.dataset.chartPoint));
  });
  if (tooltip) showPoint(Math.floor(model.series[mode].length / 2));
  bindAccountMenu(app,model.profile||{full_name:model.name,role:'admin'},!!model.preview);
  clearInterval(window.turfCountdown);const mounted=Date.now();window.turfCountdown=setInterval(()=>{const el=app.querySelector('[data-countdown]');if(el&&model.next)el.textContent=startLabel(model.next,model.clockNow?model.clockNow+Date.now()-mounted:Date.now());},30000);
  window.addEventListener('pagehide',()=>clearInterval(window.turfCountdown),{once:true});
}
