export function adminUrl(path, preview = new URLSearchParams(location.search).get('preview')==='1') {
  const url = new URL('/admin/'+path, location.origin);
  if(preview)url.searchParams.set('preview','1');
  return url.pathname+url.search+url.hash;
}
export function openBooking(id) {
  sessionStorage.setItem('turf.return:'+location.pathname+location.search,String(scrollY));
  const next=new URL(adminUrl('bookings/'+encodeURIComponent(id)),location.origin);
  next.searchParams.set('return',location.pathname+location.search);
  location.href=next.pathname+next.search;
}
export function backLink(fallback='/admin/bookings') {
  const target=new URLSearchParams(location.search).get('return');
  return target?.startsWith('/admin/') && !target.includes('://') ? target : fallback;
}
export function restoreScroll() {
  const key='turf.return:'+location.pathname+location.search;
  const top=sessionStorage.getItem(key);
  if(top!==null){sessionStorage.removeItem(key);requestAnimationFrame(()=>scrollTo(0,Number(top)));}
}
