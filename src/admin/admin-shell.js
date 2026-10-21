import { bindAccountMenu } from './account-menu.js';
import { currentAccess } from './context.js';
import './operations.css';
import { icon, esc, enhance, modal } from './ui.js';
import { dashboardNavigation } from './dashboard-view.js';
import './admin-pages.css';

export const adminLink = (path, content, cls = '') =>
  `<a class="${cls}" href="/admin/${path}" data-admin-link="${path}">${content}</a>`;
export function adminBrand(name = 'Admin') {
  return `<div class="td-brand-row">${adminLink('', '<span class="td-logo">⚽</span><span><b>TURF</b><small>Admin Panel</small></span>', 'td-brand')}<div class="td-account">${adminLink('notifications', icon('bell') + '<i></i>', 'td-notifications')}${adminLink('account', `<span class="td-admin-avatar">${esc(name[0])}</span>${icon('chevron-down')}`, 'td-profile')}</div></div>`;
}
export function pageShell(
  page,
  title,
  subtitle,
  content,
  { preview = false, name = 'Admin', headerExtra = '' } = {},
) {
  document.body.classList.add('turf-dashboard-body');
  const app = document.querySelector('#admin-app');
  app.className = 'td-app ap-app ap-' + page;
  app.innerHTML = `<header class="ap-header">${adminBrand(name)}<h1>${title}</h1><p>${subtitle}</p>${headerExtra}</header><main class="a-content ap-content">${content}${preview ? '<p class="ap-preview-note">Design preview · Sample data · No live financial records</p>' : ''}</main>${dashboardNavigation(page)}`;
  enhance();
  bindAdminLinks(app, preview);
  bindAccountMenu(app, currentAccess?.profile || {full_name:name,role:"admin"}, preview);
  return app;
}
export function bindAdminLinks(root, preview) {
  root.querySelectorAll('[data-admin-link],[data-dash-route]').forEach((el) => {
    const path = el.dataset.adminLink ?? el.dataset.dashRoute;
    if (preview && ['', 'reports', 'more', 'bookings', 'payments', 'customers', 'account', 'notifications', 'scanner', 'security'].includes(path.split('?')[0]))
      el.href = '/admin/' + path + (path.includes('?') ? '&' : '?') + 'preview=1';
    else if (preview && !['scanner'].includes(path))
      el.onclick = (e) => {
        e.preventDefault();
        modal(
          'Live admin feature',
          '<p>Sign in to the admin app to manage this feature. This design preview does not change live data.</p>' +
            `<a class="a-btn primary" href="/admin/${esc(path)}">Open signed-in page</a>`,
        );
      };
  });
}
