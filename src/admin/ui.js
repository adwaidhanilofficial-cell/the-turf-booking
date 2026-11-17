import { createIcons, icons } from 'lucide';
import { escapeHtml, money, indiaToday } from '../lib/booking.js';
export { money, indiaToday };
export const esc = escapeHtml;
export const initials = (name) => {
  const words = String(name || '?')
    .trim()
    .split(/\s+/);
  return (
    words.length === 1
      ? words[0].slice(0, 2)
      : words
          .slice(0, 2)
          .map((w) => w[0])
          .join('')
  ).toUpperCase();
};
export const icon = (name) => `<i data-lucide="${name}" aria-hidden="true"></i>`;
export const btn = (text, action, kind = '') =>
  `<button type="button" class="a-btn ${kind}" data-action="${action}">${text}</button>`;
export const link = (text, path, kind = '') =>
  `<a class="${kind}" href="/admin/${path}">${text}</a>`;
export const empty = (text = 'No records yet.') => `<p class="a-empty">${esc(text)}</p>`;
export const field = (label, name, value = '', type = 'text', extra = '') =>
  `<label class="a-field">${label}<input name="${name}" type="${type}" value="${esc(value ?? '')}" ${extra}></label>`;
export const select = (label, name, value, options) =>
  `<label class="a-field">${label}<select name="${name}">${options.map((v) => `<option value="${v}" ${String(v) === String(value) ? 'selected' : ''}>${String(v).replaceAll('_', ' ')}</option>`).join('')}</select></label>`;
export const area = (label, name, value = '') =>
  `<label class="a-field">${label}<textarea name="${name}" rows="4">${esc(value)}</textarea></label>`;
export const card = (title, content, action = '') =>
  `<section class="a-card"><div class="a-section-title"><h2>${title}</h2>${action}</div>${content}</section>`;
export const stat = (label, value, ic = 'calendar', sub = '') =>
  `<div class="a-stat" data-kind="${ic}"><span class="a-icon">${icon(ic)}</span><div><strong>${esc(value)}</strong><span>${label}</span>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
export const pill = (text, kind = '') => `<span class="a-pill ${kind}">${esc(text)}</span>`;
export function enhance() {
  createIcons({ icons, attrs: { width: 19, height: 19, 'stroke-width': 1.8 } });
}
export function message(text, error = false) {
  const el = document.querySelector('#app-status');
  el.textContent = text;
  el.className = error ? 'error' : 'success';
}
export function modal(title, body, onSubmit, {label='Save', danger=false, cancelLabel='Cancel'}={}) {
  const dialog = document.querySelector('#app-dialog');
  const previousFocus = document.activeElement;
  let dirty=false, busy=false;
  dialog.className = '';
  dialog.setAttribute('aria-labelledby','sheet-title');
  dialog.innerHTML = `<form method="dialog"><div class="sheet-handle" aria-hidden="true"></div><header><h2 id="sheet-title">${esc(title)}</h2><button class="a-close" type="button" value="cancel" formnovalidate aria-label="Close">×</button></header><div class="a-dialog-content">${body}</div><p class="error" role="alert"></p>${onSubmit ? `<div class="sheet-actions"><button class="a-btn ${danger?'destructive':'primary'}" type="submit" value="save">${esc(label)}</button><button class="a-btn" type="button" data-dismiss>${esc(cancelLabel)}</button></div>` : ''}</form>`;
  const form=dialog.querySelector('form');
  const close=()=>{if(busy)return;if(dirty&&onSubmit){if(!form.querySelector('.sheet-discard')){const warning=document.createElement('div');warning.className='sheet-discard';warning.innerHTML='<p>You have unsaved changes. Discard them?</p><button type="button" data-keep>Keep editing</button><button type="button" data-discard>Discard changes</button>';form.append(warning);warning.querySelector('[data-keep]').onclick=()=>warning.remove();warning.querySelector('[data-discard]').onclick=()=>{dirty=false;close();};warning.querySelector('button').focus();}return;}dialog.close();previousFocus?.focus();};
  form.addEventListener('input',()=>{dirty=true;});
  dialog.showModal();
  enhance();
  dialog.onclick = (e) => {
    if (e.target === dialog) {const rect=dialog.getBoundingClientRect();if(e.clientY<rect.top||e.clientX<rect.left||e.clientX>rect.right)close();}
  };
  dialog.oncancel=e=>{e.preventDefault();close();};
  dialog.querySelector('.a-close').onclick=close;
  dialog.querySelector('[data-dismiss]')?.addEventListener('click',close);
  form.onsubmit = async (e) => {
    if (!onSubmit) return;
    e.preventDefault();
    if(busy)return;
    const button = e.submitter || form.querySelector('[value="save"]');
    button.disabled = true;busy=true;
    try {
      await onSubmit(Object.fromEntries(new FormData(e.target)));
      // A callback may replace this dialog with the next confirmation step.
      if(dialog.querySelector('form')===form){dirty=false;busy=false;close();}
    } catch (err) {
      form.querySelector('.error').textContent = err.message;
    } finally {
      button.disabled = false;busy=false;
    }
  };
  return dialog;
}
export function header(title, subtitle, profile, back = false, customer = false) {
  return `<header class="a-header"><div class="a-brand"><a href="${customer ? '/' : '/admin/'}"><img class="a-ball" src="/assets/images/turf-mark.svg" alt=""><span><b>THE TURF</b><small>KUNNAMKULAM</small></span></a>${customer ? '' : `<div class="a-account"><a aria-label="Notifications" href="/admin/notifications">${icon('bell')}</a><a class="a-avatar td-profile" href="/admin/account">${esc((profile.full_name || 'A')[0])}</a><a href="/admin/account">${esc(profile.full_name?.split(' ')[0] || 'Admin')}<small>${esc(profile.role)}</small></a></div>`}</div><h1>${back ? '<a aria-label="Back" href="' + (customer ? '/' : '/admin/more') + '">' + icon('chevron-left') + '</a>' : ''}${title}</h1><p>${subtitle}</p></header>`;
}
export function nav(page) {
  return `<nav class="a-nav" aria-label="Admin navigation">${[
    ['', 'house', 'Today'],
    ['bookings', 'calendar-days', 'Bookings'],
    ['scanner', 'scan-line', 'Scan QR code'],
    ['reports', 'chart-no-axes-column', 'Money'],
    ['more', 'ellipsis', 'More'],
  ]
    .map(
      ([p, i, t]) =>
        `<a href="/admin/${p}" class="${page === p ? 'active' : ''} ${p === 'scanner' ? 'scan' : ''}">${icon(i)}<span>${t}</span></a>`,
    )
    .join('')}</nav>`;
}
export function chart(data, label = 'Revenue', paired = false) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const ceiling = Math.ceil(max / (max > 1000 ? 1000 : 5)) * (max > 1000 ? 1000 : 5);
  const number = (n) =>
    n >= 1000 ? '₹' + Number((n / 1000).toFixed(1)) + 'K' : (paired ? '' : '₹') + n;
  return `<div class="a-chart ${paired ? 'paired' : ''}" role="img" aria-label="${esc(label)}">${paired ? '<div class="a-chart-legend"><span>● Bookings</span><span>● Occupancy</span></div>' : `<div class="a-chart-axis">${[1, 0.75, 0.5, 0.25, 0].map((n) => `<span>${number(Math.round(ceiling * n))}</span>`).join('')}</div>`}<div class="a-bars">${data.map((d) => `<div class="a-bar-col"><small>${esc(d.display ?? (paired ? d.value : number(d.value)))}</small><div class="a-bar-pair"><div class="a-bar" style="height:${Math.max(1, (d.value / ceiling) * 72)}px"></div>${paired ? `<div class="a-bar occupancy" style="height:${Math.max(1, Math.min(100, d.occupancy || 0) * 0.72)}px"></div>` : ''}</div>${paired ? `<span>${esc(d.occupancy ?? 0)}%</span>` : ''}<small>${esc(d.label)}</small></div>`).join('')}</div></div>`;
}
