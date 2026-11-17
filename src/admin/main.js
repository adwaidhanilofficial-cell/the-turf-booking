import { paymentConfirmation } from './payment-workflow.js';
import { faqsPage, settingsPage } from './settings-pages.js';
import { customerPage } from './customer-page.js';
import { accountPage } from './account-page.js';
import { bookingDetailPage } from './booking-detail-page.js';
import { paymentsPage } from './payments-page.js';
import { restoreScroll } from './navigation.js';
import './admin.css';
import './reference.css';
import './design-system.css';
import { adsPage } from './ads-page.js';
import { db, access, result } from '../services/supabase.js';
import { header, nav, enhance, field, btn, modal, message, esc } from './ui.js';
import { bookingDetails } from './bookings.js';
import { reports } from './reports-page.js';
import { bookings, mountBookings } from './bookings-page.js';
import { dashboard } from './dashboard.js';
import { management } from './management.js';
import { more } from './more-page.js';
import { profilePage } from './profile.js';
import { galleryPage } from './gallery-page.js';
import { currentAccess, setAccess, can, layout } from './context.js';
const app = document.querySelector('#admin-app');
export async function refresh() {
  location.reload();
}
export async function login() {
  app.className = 'a-login';
  app.innerHTML = `<div class="a-login-brand"><img class="a-ball" src="/assets/images/turf-mark.svg" alt=""><h1>THE TURF</h1><p>KUNNAMKULAM</p></div><form class="a-login-card"><h1>Admin Login</h1><p>Sign in to manage bookings, reports and turf operations.</p>${field('Email or Phone', 'identity', '', 'text', 'required autocomplete="username"')}${field('Password', 'password', '', 'password', 'required autocomplete="current-password" minlength="8"')}<div class="a-login-options"><label><input type="checkbox" name="remember" checked> Remember me</label><button type="button" data-action="forgot">Forgot Password?</button></div><button class="a-btn primary" type="submit">Login →</button><p class="error" role="alert"></p><footer>♧ Staff & Admin Access Only</footer></form>`;
  const form = app.querySelector('form');
  if(!db){form.querySelector('[role="alert"]').textContent='Admin sign-in needs the existing Supabase environment configuration.';form.querySelector('button[type="submit"]').disabled=true;}
  for (const [name, label, ic] of [
    ['identity', 'Email or Phone', 'mail'],
    ['password', 'Password', 'lock-keyhole'],
  ]) {
    const input = form.querySelector('[name="' + name + '"]');
    input.placeholder = label;
    input.setAttribute('aria-label', label);
    const wrapper = input.parentElement;
    wrapper.classList.add('a-login-input');
    wrapper.childNodes[0].textContent = '';
    const badge = document.createElement('span');
    badge.className = 'a-icon';
    badge.innerHTML = '<i data-lucide="' + ic + '"></i>';
    wrapper.prepend(badge);
  }
  enhance();
  const password = form.querySelector('[name="password"]');
  const visibility = document.createElement('button');
  visibility.type = 'button';
  visibility.className = 'a-password-toggle';
  visibility.setAttribute('aria-label', 'Show password');
  visibility.innerHTML = '<i data-lucide="eye-off"></i>';
  password.parentElement.append(visibility);
  visibility.onclick = () => {
    const show = password.type === 'password';
    password.type = show ? 'text' : 'password';
    visibility.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    visibility.innerHTML = '<i data-lucide="' + (show ? 'eye' : 'eye-off') + '"></i>';
    enhance();
  };
  enhance();
  const submit = async () => {
    const data = Object.fromEntries(new FormData(form));
    localStorage.setItem('turf.remember', String(!!data.remember));
    const credentials = data.identity.includes('@')
      ? { email: data.identity, password: data.password }
      : { phone: data.identity, password: data.password };
    const response = await db.auth.signInWithPassword(credentials);
    if (response.error) throw response.error;
    if (!(await verifyMfa())) return;
    const a = await access();
    if (!a || a.profile.role === 'customer' || a.profile.is_blocked) {
      await db.auth.signOut();
      throw new Error('Staff and admin access only.');
    }
    location.href = a.profile.role === 'scanner_operator' ? '/admin/scanner' : '/admin/';
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const b = e.submitter;
    b.disabled = true;
    try {
      await submit(false);
    } catch (err) {
      form.querySelector('.error').textContent = err.message;
    } finally {
      b.disabled = false;
    }
  };
  form.querySelector('[data-action="forgot"]').onclick = () =>
    modal('Reset password', field('Email', 'email', '', 'email', 'required'), async (v) => {
      await result(
        db.auth.resetPasswordForEmail(v.email, {
          redirectTo: location.origin + '/admin/login?reset=1',
        }),
      );
      message('Check your email for the reset link.');
    });
}
async function verifyMfa() {
  const factors = await result(db.auth.mfa.listFactors());
  const factor = factors.totp?.find((f) => f.status === 'verified');
  if (!factor) return true;
  const level = await result(db.auth.mfa.getAuthenticatorAssuranceLevel());
  if (level.currentLevel === 'aal2') return true;
  modal(
    'Enter your authenticator code',
    field(
      '6-digit code',
      'code',
      '',
      'text',
      'required pattern="[0-9]{6}" autocomplete="one-time-code"',
    ),
    async (v) => {
      await result(db.auth.mfa.challengeAndVerify({ factorId: factor.id, code: v.code }));
      location.reload();
    },
  );
  return false;
}
async function start() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).get('preview') === '1') {
    const parts=location.pathname.replace(/^\/admin\/?/,'').split('/');
    if(parts[0]==='announcements') {await adsPage({preview:true});return;}
    if(parts[0]==='gallery') {await galleryPage({preview:true});return;}
    if(parts[0]==='bookings' && parts[1]) {await bookingDetailPage(parts[1],{preview:true,editor:parts[2]||''});return;}
    if(parts[0]==='payments') {if(parts[2]==='confirmation')await paymentConfirmation(parts[1],{preview:true});else await paymentsPage({preview:true,id:parts[1]});return;}
    if(['customers','account','notifications','security','scanner'].includes(parts[0])) {const { previewManagement }=await import('./preview-management.js');await previewManagement(parts[0],parts[1]);return;}
    if (location.pathname.replace(/\/$/, '') === '/admin/reports') {
      await reports({ preview: true });
      return;
    }
    if (location.pathname.replace(/\/$/, '') === '/admin/more') {
      await more({ preview: true });
      return;
    }
    if (location.pathname.replace(/\/$/, '') === '/admin/bookings') {
      const { createBookingsPreviewSource } = await import('./bookings-preview-data.js');
      await mountBookings(createBookingsPreviewSource());
      return;
    }
    if(parts[0] && !['dashboard'].includes(parts[0])) {const { previewManagement }=await import('./preview-management.js');await previewManagement(parts[0],parts[1]);return;}
    const { startDashboardPreview } = await import('./dashboard-preview.js');
    await startDashboardPreview();
    return;
  }
  if (location.pathname.startsWith('/policies')) {
    const slug = new URLSearchParams(location.search).get('slug') || 'terms-and-conditions';
    if (!db) {
      app.innerHTML = '<main class="a-content"><a href="/">← Home</a><h1>Policies</h1><p>Venue policies are available when connected to the booking service.</p></main>';
      return;
    }
    if(slug==='faqs'){const list=await (await import('../services/supabase.js')).rows('faqs',q=>q.eq('is_published',true).order('position'));app.innerHTML='<main class="a-content"><a href="/">← Home</a><h1>Frequently asked questions</h1>'+list.map(r=>'<details class="a-card"><summary>'+esc(r.question)+'</summary><p>'+esc(r.answer)+'</p></details>').join('')+'</main>';return;}
    const policy = await result(
      db
        .from('policy_documents')
        .select('*')
        .eq('slug', slug)
        .eq('is_published', true)
        .maybeSingle(),
    );
    app.innerHTML = `<main class="a-content"><a href="/">← Home</a><h1>${esc(policy?.title || 'Policy')}</h1><article class="policy-content">${esc(policy?.content || 'This policy has not been published by the venue yet.')}</article></main>`;
    return;
  }
  if (location.pathname.startsWith('/admin') && new URLSearchParams(location.search).has('reset')) {
    app.innerHTML = '<main class="a-content"><h1>Choose a new password</h1></main>';
    modal(
      'New password',
      field('Password', 'password', '', 'password', 'minlength="8" required'),
      async (v) => {
        await result(db.auth.updateUser({ password: v.password }));
        location.href = '/admin/login';
      },
    );
    return;
  }
  setAccess(await access());
  if (
    !currentAccess ||
    currentAccess.profile.role === 'customer' ||
    currentAccess.profile.is_blocked
  ) {
    await login();
    return;
  }
  if (!(await verifyMfa())) return;
  const path = location.pathname.replace(/^\/admin\/?/, '').replace(/\/$/, '');
  const page = path.split('/')[0];
  if (page === 'login' || page === 'dashboard') {
    location.replace(
      currentAccess.profile.role === 'scanner_operator' ? '/admin/scanner' : '/admin/',
    );
    return;
  }
  const permission = {
    bookings: 'bookings',
    payments: 'bookings',
    reports: 'reports',
    revenue: 'reports',
    venue: 'venue',
    pricing: 'pricing',
    maintenance: 'maintenance',
    staff: 'staff_management',
    customers: 'customers',
    gallery: 'customers',
    reviews: 'customers',
    announcements: 'customers',
    exports: 'reports',
    scanner: 'scanner',
    policies: 'venue',
    support: 'venue',
    faqs:'venue',
    settings:'venue',
  }[page];
  if (permission && !can(permission)) {
    layout(
      'Access restricted',
      'Your role does not have permission for this page.',
      '<a href="/admin/more">Return to More</a>',
      'more',
    );
    return;
  }
  if (!page) await dashboard();
  else if (page === 'revenue') location.replace('/admin/' + location.search + '#today-revenue');
  else if(page==='bookings' && path.split('/')[1]) await bookingDetailPage(path.split('/')[1],{editor:path.split('/')[2]||''});
  else if (page === 'bookings') await bookings();
  else if(page==='payments') {if(path.split('/')[2]==='confirmation')await paymentConfirmation(path.split('/')[1]);else await paymentsPage({id:path.split('/')[1]});}
  else if (page === 'reports') await reports();
  else if (page === 'more') await more();
  else if(page==='announcements' && new URLSearchParams(location.search).get('view')!=='messages') await adsPage();
  else if(page==='gallery') await galleryPage();
  else if(page==='customers') await customerPage(path.split('/')[1]);
  else if(page==='account') await accountPage();
  else if(page==='faqs')await faqsPage();
  else if(page==='settings')await settingsPage();
  else await management(page);
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-booking-id]');
  if (b) {
    try {
      await bookingDetails(b.dataset.bookingId);
    } catch (err) {
      message(err.message, true);
    }
  }
});
start().then(restoreScroll).catch((e) => {
  app.innerHTML =
    '<main class="a-content"><h1>Unable to load this page</h1><p class="error"></p><button onclick="location.reload()">Try again</button></main>';
  app.querySelector('.error').textContent = e.message;
});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
