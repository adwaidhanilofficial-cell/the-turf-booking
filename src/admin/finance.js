// Shared financial definitions. Claims do not count as money received.
export const verified = p => ['paid', 'refunded'].includes(p.status);
export const netPayment = p => verified(p) ? Number(p.amount) - Number(p.refund_amount || 0) : 0;
export const received = payments => payments.reduce((n, p) => n + netPayment(p), 0);
export const outstanding = (booking, payments) => booking.status === 'cancelled' ? 0 : Math.max(0, Number(booking.total_amount) - received(payments.filter(p => p.booking_id === booking.id)));
export const awaiting = p => ['pending', 'needs_information'].includes(p.status);
export const indiaDate = value => new Date(value).toLocaleDateString('en-CA', {timeZone:'Asia/Kolkata'});
export const bookingStart = b => new Date(b.booking_date+'T00:00:00+05:30').getTime()+Number(b.hours[0])*3600000;
export function startLabel(b, now = Date.now()) {
  const minutes=Math.ceil((bookingStart(b)-now)/60000);
  return minutes>0 ? `Starts in ${minutes<60?minutes+' min':Math.floor(minutes/60)+'h '+minutes%60+'m'}` : minutes===0 ? 'Starting now' : `Started ${Math.abs(minutes)} min ago`;
}

export function rangeSelection(current, date) {
  if (!current?.anchor || current.complete) return {anchor:date,from:date,to:date,complete:false};
  return {anchor:current.anchor,from:[current.anchor,date].sort()[0],to:[current.anchor,date].sort()[1],complete:true};
}
