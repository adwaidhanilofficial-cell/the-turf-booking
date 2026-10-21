import { adminUrl } from './navigation.js';
import { icon, esc, money, modal, field, enhance, empty } from './ui.js';
import { indiaToday } from '../lib/booking.js';
import { monthOf, moveMonth, validISODate } from './bookings-model.js';
import { reportModel, sampleReportModel } from './reports-model.js';
import { pageShell, adminLink, bindAdminLinks } from './admin-shell.js';

const option = (name, options, value) =>
  `<select aria-label="${name}" data-report-select="${name}">${options.map(([key, label]) => `<option value="${key}" ${value === key ? 'selected' : ''}>${label}</option>`).join('')}</select>`;
const heading = (name, action = '') =>
  `<div class="ap-section-heading"><h2>${name}</h2>${action}</div>`;
const section = (id, name, body, action = '') =>
  `<section id="${id}" class="rp-card">${heading(name, action)}${body}</section>`;
const initials = (name) =>
  esc(
    name
      .split(' ')
      .map((n) => n[0])
      .slice(0, 2)
      .join(''),
  );
const moneyShort = (n) =>
  n >= 100000 ? `${+(n / 100000).toFixed(1)}L` : n >= 1000 ? `${+(n / 1000).toFixed(1)}K` : n;

function areaChart(data, metric) {
  const max = Math.max(6000, ...data.map((p) => p[metric]));
  const points = data.map((p, i) => [
    28 + (i * 330) / Math.max(1, data.length - 1),
    140 - (p[metric] / max) * 110,
  ]);
  let path = `M${points[0]?.join(',') || '28,140'}`;
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i],
      [px, py] = points[i - 1];
    path += ` C${(px + x) / 2},${py} ${(px + x) / 2},${y} ${x},${y}`;
  }
  return `<div class="rp-trend"><svg viewBox="0 0 380 177" role="img" aria-label="Revenue trend"><defs><linearGradient id="rp-area" x2="0" y2="1"><stop stop-color="#00a961" stop-opacity=".55"/><stop offset="1" stop-color="#00ba70" stop-opacity=".10"/></linearGradient></defs>${[0, 1, 2, 3].map((i) => `<line x1="28" x2="358" y1="${140 - (i * 110) / 3}" y2="${140 - (i * 110) / 3}" stroke="#edf0f2"/><text x="18" y="${144 - (i * 110) / 3}" text-anchor="end">${moneyShort((max * i) / 3)}</text>`).join('')}<path d="${path} L358,140 L28,140 Z" fill="url(#rp-area)"/><path d="${path}" stroke="#079d5b" stroke-width="2" fill="none"/>${points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="2.5" fill="white" stroke="#079d5b" tabindex="0"><title>${esc(data[i].label)}: ${money(data[i][metric])}</title></circle>`).join('')}${data
    .filter((_, i) => i % Math.max(1, Math.ceil(data.length / 5)) === 0)
    .map(
      (p) =>
        `<text x="${28 + (data.indexOf(p) * 330) / Math.max(1, data.length - 1)}" y="165" text-anchor="middle">${esc(p.label)}</text>`,
    )
    .join('')}</svg></div>`;
}
function donut(parts, total, subtitle, financial = false) {
  const amount = parts.reduce((sum, p) => sum + p[1], 0);
  let offset = 0;
  const arcs = parts.map(([label, value, color]) => {
    const start = offset;
    offset += amount ? (value / amount) * 100 : 0;
    return `${color} ${start}% ${offset}%`;
  });
  return `<div class="rp-donut" role="img" aria-label="${esc(subtitle)}: ${parts.map(([label, value]) => esc(label) + ': ' + value).join(', ')}" style="background:conic-gradient(${amount ? arcs.join(',') : '#edf1ee 0% 100%'})"><span><strong>${financial ? money(total) : total}</strong><small>${subtitle}</small></span></div>`;
}
function bars(data, key = 'value', peak = false) {
  const max = Math.max(1, ...data.map((p) => p[key])),
    highest = data.findIndex((p) => p[key] === max);
  return `<div class="rp-bars ${peak ? 'rp-peak-bars' : ''}" role="img" aria-label="${data.map((p) => `${p.label}: ${p[key]}`).join(', ')}">${data.map((p, i) => `<div class="rp-bar-column">${!peak ? `<b>${p[key]}</b>` : ''}<span style="height:${(p[key] / max) * (peak ? 85 : 90)}px">${peak && i === highest && max > 0 ? `<span class="rp-peak-tip"><b>${p[key]} bookings</b><small>${p.label}</small></span>` : ''}</span><small>${!peak || i % 2 === 0 ? esc(p.label) : ''}</small></div>`).join('')}</div>`;
}
function statusRows(model, progress = false) {
  return `<div class="rp-status ${progress ? 'with-progress' : ''}">${model.status.map(([label, value, color]) => `<div><span><i style="background:${color}"></i>${label}</span><b>${value}</b><small>${label === 'Blocked' ? '—' : Math.round((value / Math.max(1, model.metrics[2])) * 100) + '%'}</small>${progress ? `<span class="rp-progress"><i style="background:${color};width:${label === 'Blocked' ? Math.min(100, value) : (value / Math.max(1, model.metrics[2])) * 100}%"></i></span>` : ''}</div>`).join('')}</div>`;
}
function comparisonChart(data) {
  const max = Math.max(200000, ...data.flatMap((p) => [p.booked, p.collected]));
  return `<div class="rp-chart-legend"><span><i></i>Booked Value</span><span><i></i>Collected</span></div><div class="rp-comparison"><div class="rp-axis">${[1, 0.75, 0.5, 0.25, 0].map((n) => `<span>${moneyShort(max * n)}</span>`).join('')}</div><div class="rp-pairs">${data.map((p) => `<div><span><i style="height:${(p.booked / max) * 100}px" title="Booked value: ${money(p.booked)}"></i><i style="height:${(p.collected / max) * 100}px" title="Collected: ${money(p.collected)}"></i></span><small>${p.label}</small></div>`).join('')}</div></div>`;
}

export async function reports({ preview = false } = {}) {
  let data = { bookings: [], payments: [], blocks: [] };
  let name = 'Admin';
  if (!preview) {
    const [{ rows }, { currentAccess, can }] = await Promise.all([
      import('../services/supabase.js'),
      import('./context.js'),
    ]);
    const [bookings, payments, blocks] = await Promise.all([
      rows('bookings'),
      rows('payments'),
      can('maintenance') ? rows('maintenance_blocks') : [],
    ]);
    data = { bookings, payments, blocks };
    name = currentAccess.profile.full_name || 'Admin';
  }
  let from = preview ? '2026-09-01' : monthOf(indiaToday()),
    to = preview ? '2026-09-30' : indiaToday();
  let tab = 'Overview',
    metric = 'collected',
    playing = 'value',
    peak = 'value',
    comparison = 'monthly',
    payment = 'collected';
  const getModel = () => (preview ? sampleReportModel(from, to) : reportModel(data, from, to));
  function render() {
    const m = getModel(),
      methodColors = ['#08ad6e', '#902bfa', '#087ff9', '#9aa2b0'];
    const kpiNames = [
      'Collected Revenue',
      'Booked Value',
      'Total Bookings',
      'Unique Customers',
      'Total Players',
      'Cancelled Bookings',
    ];
    const icons = ['wallet', 'calendar-plus', 'users-round', 'user-round', 'users-round', 'ban'];
    const kpis = `<div class="rp-kpis">${m.metrics.map((v, i) => `<article class="rp-kpi rp-kpi-${i}"><span class="rp-kpi-icon">${icon(icons[i])}</span><div><span>${kpiNames[i]}</span><strong>${i < 2 ? money(v) : v}</strong><small class="${i === 5 ? 'negative' : ''}">${m.changes[i] == null ? '—' : icon(m.changes[i] < 0 ? 'arrow-down' : 'arrow-up') + Math.abs(m.changes[i]) + '%'}</small><p>${m.changes[i] == null ? 'No previous data' : preview ? 'vs last month' : 'vs previous period'}</p></div></article>`).join('')}</div>`;
    const methodBreakdown = `<div class="rp-breakdown">${m.methods.map((p, i) => `<div><i style="background:${methodColors[i]}"></i><span>${p.label}<b>${money(p.value)}</b></span></div>`).join('')}</div>`;
    const customers = `<div class="rp-customers">${
      m.customers
        .slice(0, 5)
        .map(
          (c) =>
            `<button data-report-customer="${esc(c.id)}"><span class="td-avatar">${initials(c.name)}</span><span><strong>${esc(c.name)}</strong><small>${c.count} bookings <span>•</span> ${c.players} players</small></span><b>${money(c.amount)}</b>${icon('chevron-right')}</button>`,
        )
        .join('') || empty('No customers in this period.')
    }</div>`;
    const methodParts = [...m.methods]
      .sort((a, b) => b.value - a.value)
      .map((p, i) => [p.label, p.value, ['#008c56', '#2bc883', '#b4ecd5', '#7a9387'][i]]);
    const paymentParts =
      payment === 'collected'
        ? methodParts
        : [['Unpaid', m.unpaid.reduce((sum, b) => sum + Number(b.due??b.total_amount), 0), '#f8a916']];
    const paymentTotal = paymentParts.reduce((sum, p) => sum + p[1], 0);
    const app = pageShell(
      'reports',
      'Reports',
      'Track bookings, revenue and insights.',
      `<div class="rp-tabs" role="tablist" aria-label="Report sections">${['Overview', 'Revenue', 'Bookings', 'Customers'].map((t) => `<button role="tab" aria-selected="${t === tab}" data-report-tab="${t}">${t}</button>`).join('')}</div>${kpis}${section(
        'revenue-trend',
        'Revenue Trend',
        areaChart(m.trend, metric) + methodBreakdown,
        option(
          'Revenue trend metric',
          [
            ['collected', 'Collected'],
            ['booked', 'Booked Value'],
          ],
          metric,
        ),
      )}${section('bookings-overview', 'Bookings Overview', `<div class="rp-donut-layout">${donut(m.status.slice(0, 3), m.metrics[2], 'Total Bookings')}${statusRows(m)}</div>`, option('Bookings overview', [['status', 'By Status']], 'status'))}${section(
        'report-peak',
        'Peak Hours',
        bars(m.peak, peak, true),
        option(
          'Peak days',
          [
            ['value', 'All Days'],
            ['weekend', 'Weekends'],
          ],
          peak,
        ),
      )}${section('top-customers', 'Top Customers', customers, '<button class="ap-link" data-report-action="customers">View All ' + icon('chevron-right') + '</button>')}${section(
        'playing-days',
        'Top Playing Days',
        bars(m.weekdays, playing),
        option(
          'Playing days metric',
          [
            ['value', 'By Bookings'],
            ['players', 'By Players'],
          ],
          playing,
        ),
      )}${section('booking-status', 'Booking Status', statusRows(m, true), adminLink('bookings', 'View All ' + icon('chevron-right'), 'ap-link'))}${section(
        'revenue-comparison',
        'Revenue Comparison',
        comparisonChart(comparison === 'monthly' ? m.comparison : m.comparison.slice(-3)),
        option(
          'Comparison range',
          [
            ['monthly', 'Monthly'],
            ['quarter', 'Last 3 months'],
          ],
          comparison,
        ),
      )}${section(
        'payment-method',
        'Payment Method',
        `<div class="rp-donut-layout payment">${donut(paymentParts, paymentTotal, payment === 'collected' ? 'Total Collected' : 'Outstanding', true)}<div class="rp-payment-legend">${paymentParts.map(([label, value, color]) => `<div><span><i style="background:${color}"></i>${label}</span><small>${Math.round((value / Math.max(1, paymentTotal)) * 100)}%</small><b>${money(value)}</b></div>`).join('')}</div></div>${payment === 'unpaid' ? '<button data-report-action="unpaid" class="ap-link">View unpaid customers</button>' : ''}`,
        option(
          'Payment summary',
          [
            ['collected', 'Collected'],
            ['unpaid', 'Not Paid'],
          ],
          payment,
        ),
      )}<button class="rp-export" data-report-action="export"><span>${icon('file-down')}</span><span><strong>Export Reports</strong><small>Download detailed reports (PDF / Excel)</small></span>${icon('chevron-right')}</button>`,
      {
        preview,
        name,
        headerExtra: `<button class="ap-range" data-report-action="range">${icon('calendar-days')}<span>${from.slice(8) === '01' ? 'This Month' : 'Custom Range'}</span>${icon('chevron-down')}<small>${new Date(from + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} – ${new Date(to + 'T12:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</small></button>`,
      },
    );
    app.querySelectorAll('[data-report-tab]').forEach(
      (el) =>
        (el.onclick = () => {
          tab = el.dataset.reportTab;
          render();
          document
            .querySelector(
              {
                Overview: '.rp-tabs',
                Revenue: '#revenue-trend',
                Bookings: '#bookings-overview',
                Customers: '#top-customers',
              }[tab],
            )
            .scrollIntoView({ behavior: 'smooth', block: 'start' });
        }),
    );
    app.querySelectorAll('[data-report-select]').forEach(
      (el) =>
        (el.onchange = () => {
          const y = scrollY;
          const v = el.value;
          ({
            'Revenue trend metric': () => (metric = v),
            'Playing days metric': () => (playing = v),
            'Peak days': () => (peak = v),
            'Comparison range': () => (comparison = v),
            'Payment summary': () => (payment = v),
          })[el.dataset.reportSelect]?.();
          render();
          window.scrollTo(0, y);
        }),
    );
    app
      .querySelectorAll('[data-report-customer]')
      .forEach(
        (el) =>
          (el.onclick = () =>
            showCustomer(m.customers.find((c) => c.id === el.dataset.reportCustomer))),
      );
    app.querySelectorAll('[data-report-action]').forEach(
      (el) =>
        (el.onclick = () => {
          const action = el.dataset.reportAction;
          if (action === 'range')
            modal(
              'Report period',
              field('From', 'from', from, 'date', 'required') +
                field('To', 'to', to, 'date', 'required'),
              (values) => {
                if (
                  !validISODate(values.from) ||
                  !validISODate(values.to) ||
                  values.from > values.to ||
                  Date.parse(values.to) - Date.parse(values.from) > 366 * 86400000
                )
                  throw new Error('Choose a valid period of up to one year.');
                from = values.from;
                to = values.to;
                render();
              },
            );
          else if (action === 'customers') {
            const d = modal('Top Customers', customers);
            d.querySelectorAll('[data-report-customer]').forEach(
              (el) =>
                (el.onclick = () =>
                  showCustomer(m.customers.find((c) => c.id === el.dataset.reportCustomer))),
            );
          } else if (action === 'unpaid')
            modal(
              'Unpaid Customers',
              m.unpaid
                .map((b) => `<p>${esc(b.customer_name)} · ${money(b.due??b.total_amount)}</p>`)
                .join('') || empty('No outstanding payments in this period.'),
            );
          else if (action === 'export') {
            if (!preview) location.href = '/admin/exports?from='+from+'&to='+to;
            else {
              const blob = new Blob(
                [
                  'Sample TURF report — not live financial records\r\nMetric,Value\r\n' +
                    kpiNames.map((n, i) => `${n},${m.metrics[i]}`).join('\r\n'),
                ],
                { type: 'text/csv;charset=utf-8' },
              );
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = 'turf-sample-report.csv';
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 10000);
            }
          }
        }),
    );
  }
  function showCustomer(c) {location.href=adminUrl('customers/'+encodeURIComponent(c.id),preview);}
  render();
}
