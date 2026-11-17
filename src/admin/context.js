import { bindAccountMenu } from './account-menu.js';
import './operations.css';
import { header, nav, enhance } from './ui.js';

export let currentAccess;
export const setAccess = (value) => { currentAccess = value; };
export const can = (permission) =>
  location.pathname.startsWith('/admin') && currentAccess && !currentAccess.profile.is_blocked &&
  (['admin', 'manager'].includes(currentAccess.profile.role) ||
    currentAccess.permissions?.includes(permission) ||
    (currentAccess.profile.role === 'scanner_operator' && permission === 'scanner'));

export function layout(title, subtitle, body, page, back = true) {
  const app = document.querySelector('#admin-app');
  const customer = !location.pathname.startsWith('/admin');
  app.className = 'a-page-' + (customer ? 'profile' : location.pathname.split('/')[2] || 'dashboard');
  app.innerHTML = header(title, subtitle, currentAccess.profile, back, customer) +
    `<main class="a-content">${body}</main>` +
    (customer ? '<nav class="a-nav" aria-label="Customer navigation"><a href="/">Home</a><a href="/date-time/">Book</a><a href="/profile/">Profile</a></nav>' : nav(page));
  enhance();
  if(currentAccess?.preview){
    app.querySelector('main').insertAdjacentHTML('afterbegin','<p class="ad-preview-label">Local preview · Changes stay in this browser · No live records</p>');
    app.querySelectorAll('a[href^="/admin"]').forEach(a=>{const u=new URL(a.href);u.searchParams.set('preview','1');a.href=u.pathname+u.search+u.hash;});
  }
  if(!customer)bindAccountMenu(app,currentAccess.profile,!!currentAccess.preview);
}
