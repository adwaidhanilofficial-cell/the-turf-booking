// Development-only presentation uses shared booking records and isolated session storage.
import { dashboardModel } from './dashboard.js';
import { renderDashboard } from './dashboard-view.js';
import { operationsSource } from './operations-source.js';
import { adminUrl, openBooking } from './navigation.js';
import { bookingStart } from './finance.js';
export async function startDashboardPreview(){
  const source=await operationsSource(true),data=await source.load();
  const date=new URLSearchParams(location.search).get('date')||'2026-09-29';
  const model=dashboardModel({all:data.bookings,payments:data.payments,slots:await source.availability(date),hours:data.hours,profile:source.profile,date});
  const clockNow=new Date('2026-09-29T05:45:00+05:30').getTime();
  model.preview=true;model.clockNow=clockNow;model.isToday=date==='2026-09-29';
  model.bookings=model.bookings.map(b=>({...b,phase:b.status==='cancelled'?'cancelled':bookingStart(b)>clockNow?'upcoming':bookingStart(b)+b.duration_minutes*60000>clockNow?'live':'completed'}));
  model.next=model.bookings.find(b=>b.phase==='upcoming'||b.phase==='live');
  // Reference-only amounts may not reconcile; live amounts always derive from the ledger.
  if(model.isToday&&!sessionStorage.getItem('turf.preview-payments.v2'))Object.assign(model.metrics,{collected:8400,booked:12000,pending:3200,verify:1000,dueCount:3,verifyCount:2,bookedChange:8,changes:[12,8,0,0]});
  renderDashboard(model,{
    navigate:path=>location.href=adminUrl((path==='dues'?'payments?filter=dues':path)+(path.includes('?')||path==='dues'?'&':'?')+'date='+date,true),
    booking:openBooking,
    collect:id=>location.href=adminUrl('payments?booking='+id+'&action=collect',true),
    date:value=>location.href=adminUrl('?date='+value,true),
    slot:hour=>location.href=adminUrl('bookings?view=day&date='+date+'&period='+(hour<12?'morning':hour<17?'afternoon':'evening'),true),
  });
}
