const fs=require('fs');const p='src/admin/bookings-page.js';let s=fs.readFileSync(p,'utf8');
s="import { rangeSelection, outstanding, received } from './finance.js';\nimport { openBooking, adminUrl } from './navigation.js';\nimport './operations.css';\n"+s;
s=s.replace("let month = monthOf(date),","let selection={anchor:date,from:query.get('from')||date,to:query.get('to')||date,complete:query.has('to')}, limit=50;\n  let month = monthOf(date),");
s=s.replace("dateBookings(data, date, search).filter(","(mode==='calendar'? data.bookings.filter(b=>b.booking_date>=selection.from&&b.booking_date<=selection.to&&(!search||[b.customer_name,b.phone,bookingRef(b)].join(' ').toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>a.booking_date.localeCompare(b.booking_date)||a.hours[0]-b.hours[0]):dateBookings(data, date, search)).filter(");
s=s.replace("'aria-label=\"Next month\"')}</div>","'aria-label=\"Next month\"')}${command('range',icon('calendar-range'),'','aria-label=\"Choose date range\"')}</div>");
s=s.replace("${day === date ? 'selected' : ''} ${day.slice", "${day === selection.from || day === selection.to ? 'selected' : ''} ${day>selection.from&&day<selection.to?'in-range':''} ${day.slice");
const start=s.indexOf('}</div></div></section><div class="bk-selected-date">');
const end=s.indexOf('  function timeline()',start);
s=s.slice(0,start)+`}</div></div></section><div class="bk-selected-date">\${selection.from===selection.to?dateLabel(selection.from):dateLabel(selection.from)+' – '+dateLabel(selection.to)}</div>\${rangeSummary()}<section class="bk-calendar-list" aria-label="Bookings for selected date">\${rangeResults()}</section>\${listForDate().length>limit?command('more','Load more bookings','a-btn'):''}\`;
  }
  function rangeSummary() {
    const list=listForDate().filter(b=>b.status!=='cancelled'),ps=(data.payments||[]).filter(p=>list.some(b=>b.id===p.booking_id));
    const net=data.payments?received(ps):null;
    return '<div class="bk-range-summary">'+[['Bookings',list.length],['Paid',list.filter(b=>b.payment_status==='paid').length],['Unpaid',list.filter(b=>b.payment_status!=='paid').length],['Collected',net===null?'Unavailable':money(net)],['Outstanding',net===null?'Unavailable':money(list.reduce((n,b)=>n+outstanding(b,ps),0))]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+v+'</strong></div>').join('')+'</div>';
  }
  function rangeResults() {
    const list=listForDate().slice(0,limit);let last='';
    return list.map(b=>{const heading=b.booking_date!==last?'<h3 class="bk-group-date">'+dateLabel(b.booking_date)+'</h3>':'';last=b.booking_date;return heading+bookingCard(b,true);}).join('')||blank('No bookings in this date range.');
  }
  function advancedRange() {
    const d=dialog('Choose date range',field('From date','from',selection.from,'date','required')+field('To date','to',selection.to,'date','required')+'<button type="button" class="a-btn" data-clear-range>Clear</button>','Apply',async values=>{
      if(!validISODate(values.from)||!validISODate(values.to))throw Error('Choose valid dates');
      const [from,to]=[values.from,values.to].sort();selection={anchor:from,from,to,complete:true};date=from;month=monthOf(from);limit=50;render();d.close();
    });
    d.querySelector('[data-clear-range]').onclick=()=>{d.querySelector('[name="from"]').value='';d.querySelector('[name="to"]').value='';};
  }
`+s.slice(end);
const renderStart=s.indexOf('${mode === \'day\' ? `<div class="bk-heading">');
const renderEnd=s.indexOf('</header><main',renderStart);
s=s.slice(0,renderStart)+"${sharedHeader() + (mode==='list'?listHeader():mode==='day'?`<div class=\"bk-day-date\">${command('day:-1',icon('chevron-left'),'','aria-label=\"Previous day\"')}<span>${dateLabel(date)}</span>${command('day:1',icon('chevron-right'),'','aria-label=\"Next day\"')}</div>`:'')}"+s.slice(renderEnd);
s=s.replace("url.searchParams.delete('calendar');","url.searchParams.delete('calendar');\n    if(mode==='calendar'){url.searchParams.set('from',selection.from);url.searchParams.set('to',selection.to);}else{url.searchParams.delete('from');url.searchParams.delete('to');}\n    url.searchParams.set('payment',payment);url.searchParams.set('period',period);");
s=s.replace("payment = 'all',\n    period = 'morning',","payment = query.get('payment')||'all',\n    period = ['morning','afternoon','evening'].includes(query.get('period'))?query.get('period'):'morning',");
s=s.replace("if (['', 'reports', 'more'].includes(path))","if (['', 'reports', 'more','scanner'].includes(path))");
const a=s.indexOf('  function details(id) {'),b=s.indexOf('  function menu(id)',a);s=s.slice(0,a)+'  function details(id) { openBooking(id); }\n'+s.slice(b);
s=s.replace('await source[action](id, values.method);',"await source[action](id, values.reason);");
s=s.replace("} else if (type === 'date') changeDate(value);","} else if(type==='range') advancedRange();\n    else if(type==='more'){limit+=50;render();}\n    else if (type === 'date') {if(mode==='calendar'){selection=rangeSelection(selection,value);limit=50;}changeDate(value);}");
const c=s.indexOf("    else if (type === 'quick')"),d=s.indexOf("    else if (type === 'slot')",c);s=s.slice(0,c)+s.slice(d);
const e=s.indexOf("        if (source.preview)\n          dialog(\n            'Customer profile'");const f=s.indexOf('      } else {',e);s=s.slice(0,e)+"        location.href=adminUrl('customers/'+encodeURIComponent(b.user_id),source.preview);\n"+s.slice(f);
const g=s.indexOf("        if (type === 'collect')\n          dialog(");const h=s.indexOf("        else if (type === 'cancel')",g);s=s.slice(0,g)+"        if(type==='collect')location.href=adminUrl('payments?booking='+value+'&action=collect',source.preview);\n"+s.slice(h);
s=s.replace("${source.preview ? '<p class=\"muted\">Sample booking only.</p>' : ''}`,","${source.preview ? '<p class=\"muted\">Sample booking only.</p>' : ''}${field('Cancellation reason','reason','','text','required minlength=\"3\"')}`,");
s=s.replace("() => mutate('cancel', value)","values => mutate('cancel', value,values)");
// An unfinished selection survives month navigation, but switching from another view starts fresh.
s=s.replace('      mode = value;','      if(value===\'calendar\'&&mode!==\'calendar\')selection={anchor:null,from:date,to:date,complete:true};\n      mode = value;');
fs.writeFileSync(p,s);
const change=(p,fn)=>fs.writeFileSync(p,fn(fs.readFileSync(p,'utf8')));
change('src/admin/bookings-source.js',s=>s.replace('bookings, blocks, settings, hours, customers','bookings, blocks, settings, hours, customers, payments').replace("        can('customers') ? rows('profiles', (q) => q.eq('role', 'customer')) : [],","        can('customers') ? rows('profiles', (q) => q.eq('role', 'customer')) : [],\n        rows('payments'),").replace('        customers,','        customers,\n        payments,').replace("cancel: (id) => result(db.rpc('set_booking_status', { p_id: id, p_status: 'cancelled' }))","cancel: (id,reason) => result(db.rpc('cancel_reservation', { p_id: id, p_reason: reason }))").replace("checkIn: (id) => result(db.rpc('set_booking_status', { p_id: id, p_status: 'live' }))","checkIn: (id) => result(db.rpc('check_in_reservation', { p_id: id }))"));
