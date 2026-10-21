import { icon, esc, modal, enhance } from './ui.js';
import { dashboardNavigation } from './dashboard-view.js';
import { adminUrl, backLink } from './navigation.js';
import './operations.css';
export function operationShell(title,body,{preview=false,page='bookings',subtitle=''}={}) {
  document.body.classList.add('turf-dashboard-body');const app=document.querySelector('#admin-app');app.className='td-app op-detail';
  app.innerHTML=`<header class="op-header"><a href="${esc(backLink(adminUrl(page,preview)))}" aria-label="Back">${icon('chevron-left')}Back</a><h1>${title}</h1><p class="op-subtitle">${esc(subtitle)}</p></header><main class="a-content">${body}${preview?'<p class="op-note">Design preview · Local sample data only</p>':''}</main>${dashboardNavigation(page)}`;enhance();
  if(preview)app.querySelectorAll('[data-dash-route]').forEach(a=>{a.href=adminUrl(a.dataset.dashRoute,true);});
  return app;
}
export function actionForm(title,body,label,submit) {
  const d=modal(title,body,submit);d.querySelector('[value="save"]').textContent=label;return d;
}
export const unavailable='<p class="op-notice" role="status">This action needs the connected admin database migration. Existing records are readable; no change has been submitted.</p>';
export function formAction(form,action) {
  form.onsubmit=async e=>{e.preventDefault();const button=e.submitter;button.disabled=true;form.querySelector('[role="alert"]').textContent='';try{await action(Object.fromEntries(new FormData(form)));}catch(error){form.querySelector('[role="alert"]').textContent=error.message;}finally{button.disabled=false;}};
}
