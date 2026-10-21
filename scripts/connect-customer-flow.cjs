const fs=require('fs');const change=(p,fn)=>fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));
change('src/admin/customer-page.js',s=>{s="import { mountCustomerProfile } from './customer-profile.js';\n"+s;s=s.replace("export async function customerPage(id,{preview=false}={}) {","export async function customerPage(id,{preview=false}={}) {\n  if(id)return mountCustomerProfile(id,{preview});");return s.slice(0,s.indexOf('  let person='))+'}\n';});
change('src/admin/payments-page.js',s=>{s="import { recordPayment } from './payment-workflow.js';\n"+s;const a=s.indexOf('  const collect='),b=s.indexOf('  if(id){',a);return s.slice(0,a)+"  const collect=bid=>recordPayment(source,data,data.bookings.find(b=>b.id===bid));\n"+s.slice(b);});
change('src/admin/main.js',s=>"import { paymentConfirmation } from './payment-workflow.js';\n"+s.replace("if(parts[0]==='payments') {await paymentsPage({preview:true,id:parts[1]});return;}","if(parts[0]==='payments') {if(parts[2]==='confirmation')await paymentConfirmation(parts[1],{preview:true});else await paymentsPage({preview:true,id:parts[1]});return;}").replace("else if(page==='payments') await paymentsPage({id:path.split('/')[1]});","else if(page==='payments') {if(path.split('/')[2]==='confirmation')await paymentConfirmation(path.split('/')[1]);else await paymentsPage({id:path.split('/')[1]});}"));
change('src/admin/booking-detail-page.js',s=>{
 s="import { recordPayment } from './payment-workflow.js';\nimport { bookingStart } from './finance.js';\nimport './customer-profile.css';\n"+s;
 s=s.replace("  const profile=route('customers/'+b.user_id)+'&return='+encodeURIComponent(returnPath);",'');
 s=s.replace("  const app=operationShell('Booking Details'", "  const start=bookingStart(b),end=start+(b.duration_minutes||b.hours.length*60)*60000;\n  const elapsed=Math.max(0,Math.min(100,(Date.now()-start)/(end-start)*100));\n  const progressState=b.status==='cancelled'?'Cancelled':Date.now()<start?'Upcoming':Date.now()>=end?'Slot ended':Math.floor((Date.now()-start)/60000)+' min elapsed';\n  const progress=`<section class=\"booking-progress\"><h3>Slot Progress</h3><progress max=\"100\" value=\"${b.status==='cancelled'?0:elapsed}\" aria-label=\"Slot progress\"></progress><div><span>${timeRange(b.hours[0],bookingEnd(b))}</span><strong>${progressState}</strong></div></section>`;\n  const app=operationShell('Booking Details'");
 s=s.replace('<span class="op-status">${esc(b.status)}</span><button class="a-btn" data-menu', '<span class="op-status ${balance?\'unpaid\':\'\'}">${balance===0&&b.status!==\'cancelled\'?\'Paid\':net>0?\'Part paid\':\'Unpaid\'}</span><span class="op-status">${esc(b.status)}</span><a class="op-link" href="${editUrl(\'edit\')}">Edit</a><button class="a-btn" data-menu');
 s=s.replace("${b.notes?`<p>${esc(b.notes)}</p>`:''}<a class=\"op-link\"", "<p class=\"op-note\">${esc(b.notes||'No special notes')}</p>${progress}${balance>0&&source.can('bookings')?'<button class=\"a-btn primary\" style=\"width:100%;margin:14px 0\" data-add-payment>＋ Add Payment</button>':''}<a class=\"op-link\"");
 s=s.replace("  app.querySelector('[data-cancel]')", "  app.querySelector('[data-add-payment]')?.addEventListener('click',()=>recordPayment(source,data,b));\n  app.querySelector('[data-cancel]')");
 return s;
});
change('src/admin/operations-source.js',s=>{
 s=s.replace("const {bookings}=await sample.load();return bookings.filter(b=>b.payment_status==='paid').map", "const {bookings}=await createBookingsPreviewSource().load();return bookings.map");
 s=s.replace("status:'paid',method:i%2?", "status:b.payment_status==='paid'?'paid':'pending',method:i%2?");
 s=s.replace("profiles:[...data.customers,{id:'preview-admin'", "profiles:[...data.customers.map(p=>({...p,...JSON.parse(sessionStorage.getItem('turf.preview-customer.'+p.id)||'{}')})),{id:'preview-admin'");
 s=s.replace("ps.push({id:crypto.randomUUID()", "const payment={id:crypto.randomUUID()");
 s=s.replace("refund_amount:0});await storePayments(ps);", "refund_amount:0};ps.push(payment);await storePayments(ps);return payment;");
 s=s.replace("if(ps.some(p=>p.request_id===values.requestId))return;", "if(ps.some(p=>p.request_id===values.requestId))return ps.find(p=>p.request_id===values.requestId);");
 s=s.replace("p.status=decision;await storePayments(ps);", "if(decision==='paid'){const data=await this.load();const b=data.bookings.find(b=>b.id===p.booking_id);if(p.amount>outstanding(b,ps))throw Error('Payment exceeds the remaining balance');}p.status=decision;await storePayments(ps);");
 return s;
});
change('src/admin/bookings-preview-data.js',s=>{
 s="import { blockOnDate } from './bookings-model.js';\n"+s;
 s=s.replace("load: async () => structuredClone(data),","load: async () => {try{const stored=JSON.parse(sessionStorage.getItem(key));if(stored?.bookings)data={...data,...stored};}catch{}const copy=structuredClone(data);copy.payments=JSON.parse(sessionStorage.getItem('turf.preview-payments')||'null')||copy.bookings.filter(b=>b.payment_status==='paid').map(b=>({booking_id:b.id,amount:b.total_amount,refund_amount:0,status:'paid'}));return copy;},");
 s=s.replace('availability: async () =>','availability: async (date) =>').replace('        available: true,',"        available:!data.bookings.some(b=>b.booking_date===date&&b.status!=='cancelled'&&b.hours.includes(i+6))&&!data.blocks.some(b=>{const block=blockOnDate(b,date);return block&&block.start<i+7&&block.end>i+6;}),");
 s=s.replace("    total_amount: 500,","    total_amount: 500,\n    notes:'',\n    created_at:'2026-09-25T10:00:00Z',\n    updated_at:'2026-09-25T10:00:00Z',");
 return s;
});
change('src/admin/bookings-page.js',s=>s.replace("if (query.get('action') === 'add') add();","if (query.get('action') === 'add') add(undefined,{customer:query.get('customer')||''});").replace("const datePicker =", "const datePicker =").replace("role=\"tab\" aria-selected=\"false\"","aria-label=\"Return to List\""));
