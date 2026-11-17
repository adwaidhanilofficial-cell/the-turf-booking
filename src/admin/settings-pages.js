import * as liveServices from '../services/supabase.js';
let { db, rows, result, save, remove } = liveServices;
import { layout } from './context.js';
import { card, btn, field, area, esc, modal, message } from './ui.js';

export async function faqsPage(source=liveServices){
  ({db,rows,result,save,remove}=source);
  let records;
  try{records=await rows('faqs',q=>q.order('position'));}catch{layout('FAQs','Customer questions and answers.', '<section class="a-card"><p>FAQ publishing requires the connected admin database migration.</p><button class="a-btn" onclick="location.reload()">Retry</button></section>','more');return;}
  layout('FAQs','Published answers appear on the customer FAQ page.',btn('Add question','add-faq','primary')+records.map(r=>card(esc(r.question),`<p>${esc(r.answer)}</p><small>${r.is_published?'Published':'Draft'}</small>`,btn('Edit','edit:'+r.id)+btn('Delete','delete:'+r.id,'danger'))).join('')+'<a class="a-btn" href="/policies/?slug=faqs" target="_blank" rel="noopener">View customer FAQ page</a>','more');
  const edit=(r={})=>modal(r.id?'Edit FAQ':'Add FAQ',field('Question','question',r.question||'','text','required minlength="3" maxlength="250"')+area('Answer','answer',r.answer||'')+field('Position','position',r.position||0,'number','required min="0"')+`<label><input type="checkbox" name="published" ${r.is_published?'checked':''}> Publish on customer site</label>`,async v=>{if(v.answer.trim().length<3)throw Error('Enter an answer');await save('faqs',{...(r.id?{id:r.id}:{}),question:v.question.trim(),answer:v.answer.trim(),position:Number(v.position),is_published:!!v.published,updated_at:new Date().toISOString()});location.reload();});
  document.querySelector('[data-action="add-faq"]').onclick=()=>edit();records.forEach(r=>{document.querySelector(`[data-action="edit:${r.id}"]`).onclick=()=>edit(r);document.querySelector(`[data-action="delete:${r.id}"]`).onclick=()=>modal('Delete question?',`<p>${esc(r.question)}</p>`,async()=>{await remove('faqs',r.id);location.reload();});});
}
export async function settingsPage(source=liveServices){
  ({db,rows,result,save,remove}=source);
  const [s]=await rows('venue_booking_settings');
  layout('System Settings','Current venue configuration and account preferences.',card('Booking configuration',`<dl class="op-data"><div><dt>Slot duration</dt><dd>${s.slot_duration_minutes} minutes</dd></div><div><dt>Advance booking</dt><dd>${s.advance_booking_days} days</dd></div><div><dt>Timezone</dt><dd>Asia/Kolkata</dd></div><div><dt>Currency</dt><dd>INR</dd></div></dl><a class="a-btn" href="/admin/pricing">Edit Pricing & Slots</a>`)+card('Venue & customer information','<div class="op-actions"><a href="/admin/venue">Venue Details</a><a href="/admin/support">Support contacts</a><a href="/admin/policies">Policies</a><a href="/admin/faqs">FAQs</a></div>')+card('Account','<div class="op-actions"><a href="/admin/account">Your Profile</a><a href="/admin/security">Security</a><a href="/admin/notifications">Notifications</a><a href="/admin/staff">Staff & Access</a></div>'),'more');
}
