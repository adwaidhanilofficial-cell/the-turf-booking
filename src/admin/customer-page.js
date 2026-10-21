import { mountCustomerProfile } from './customer-profile.js';
import { operationsSource } from './operations-source.js';
import { operationShell, actionForm } from './operations-ui.js';
import { esc, money, field, area } from './ui.js';
import { adminUrl, openBooking } from './navigation.js';
import { received, outstanding } from './finance.js';
import { bookingRef, timeRange, bookingEnd } from './bookings-model.js';
import { bookingStatus } from './bookings.js';
import { db, result } from '../services/supabase.js';

export async function customerPage(id,{preview=false}={}) {
  if(id)return mountCustomerProfile(id,{preview});
  const source=await operationsSource(preview),data=await source.load(),route=p=>adminUrl(p,preview);
  if(!id){
    let search='';let limit=50;
    const render=()=>{const list=data.profiles.filter(p=>p.role==='customer'||preview&&p.id.startsWith('customer-')).filter(p=>[p.full_name,p.phone,p.email].join(' ').toLowerCase().includes(search.toLowerCase()));
      const app=operationShell('Customers',`<section class="op-panel"><label class="a-field">Search customers<input type="search" value="${esc(search)}" placeholder="Name or mobile"></label><p>${list.length} customers</p>${list.slice(0,limit).map(p=>`<a class="op-person" href="${route('customers/'+p.id)}"><span class="op-avatar">${esc((p.full_name||'C').slice(0,1))}</span><span><strong>${esc(p.full_name||'Customer')}</strong><small>${esc(p.phone||'Phone not provided')}</small></span> →</a>`).join('')||'<p>No matching customers.</p>'}${list.length>limit?'<button class="a-btn" data-more>Load more</button>':''}</section>`,{preview,page:'more'});
      app.querySelector('input').oninput=e=>{search=e.target.value;render();const input=app.querySelector('input');input.focus();input.setSelectionRange(search.length,search.length);};app.querySelector('[data-more]')?.addEventListener('click',()=>{limit+=50;render();});};render();return;
  }
}
