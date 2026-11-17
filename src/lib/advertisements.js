export const placements = {
  customer_home_hero: 'Customer Home Page Banner',
  booking_top_banner: 'Booking Flow Hero',
};
export function adStatus(ad, now = Date.now()) {
  if (ad.is_draft) return 'draft';
  if (ad.is_paused || ad.deleted_at) return 'inactive';
  if (Date.parse(ad.display_start_at) > now) return 'scheduled';
  if (ad.display_end_at && Date.parse(ad.display_end_at) <= now) return 'expired';
  return 'active';
}
export function eligibleAds(ads, placement, now = Date.now()) {
  return ads.filter(a => a.placements?.includes(placement) && adStatus(a, now) === 'active')
    .sort((a,b) => Number(b.content_kind==='notice' && b.importance==='high')-Number(a.content_kind==='notice' && a.importance==='high') || b.priority-a.priority || a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
}
export function ctaUrl(kind, target = '') {
  const value = target.trim();
  if (kind === 'none') return '';
  if (kind === 'internal_route') return /^\/(?!\/)(?:date-time\/?|policies\/\?slug=[a-z-]+|profile\/?|)$/.test(value) ? value : null;
  if (kind === 'call') return /^\+[1-9]\d{7,14}$/.test(value) ? 'tel:'+value : null;
  if (kind === 'whatsapp') return /^\+[1-9]\d{7,14}$/.test(value) ? 'https://wa.me/'+value.slice(1) : null;
  if (kind !== 'external_url') return null;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && !/[\s\\]/.test(value) ? url.href : null; } catch { return null; }
}
export function validateAd(ad, publishing = !ad.is_draft) {
  if (ad.title.length > 100 || ad.message.length > 200) throw Error('Use at most 100 title characters and 200 description characters.');
  if (!Number.isInteger(ad.priority) || ad.priority < 0 || ad.priority > 100) throw Error('Priority must be between 0 and 100.');
  if (ad.display_end_at && (!ad.display_start_at || Date.parse(ad.display_end_at) <= Date.parse(ad.display_start_at))) throw Error('Display end must be after display start.');
  if (ad.event_end_at && (!ad.event_start_at || Date.parse(ad.event_end_at) <= Date.parse(ad.event_start_at))) throw Error('Event end must be after event start.');
  if (ad.cta_kind !== 'none' && (publishing || ad.cta_target) && !ctaUrl(ad.cta_kind, ad.cta_target)) throw Error('Add a valid, approved button destination.');
  if (!publishing) return;
  if (!ad.placements.length || ad.placements.some(p => !placements[p])) throw Error('Choose at least one placement.');
  if (ad.title.trim().length < 3 || ad.message.trim().length < 3) throw Error('Add a title and description before publishing.');
  if (!Number.isFinite(Date.parse(ad.display_start_at))) throw Error('Choose a display start date and time.');
  if (ad.content_kind === 'promotion' && (!ad.sponsor_name.trim() || !ad.image_path || ad.cta_kind === 'none')) throw Error('Promotions need a partner, banner image and approved button destination.');
  if (ad.image_path && !ad.image_alt.trim()) throw Error('Describe the banner image for accessibility.');
  if (ad.cta_kind !== 'none' && (ad.cta_label.trim().length < 2 || ad.cta_label.length > 30)) throw Error('Use a button label between 2 and 30 characters.');
}
export function fromIndiaInput(value) { return value ? new Date(value+':00+05:30').toISOString() : null; }
export function toIndiaInput(value) { return value ? new Date(Date.parse(value)+19800000).toISOString().slice(0,16) : ''; }
export const adDate = value => value ? new Intl.DateTimeFormat('en-IN', { timeZone:'Asia/Kolkata',dateStyle:'medium',timeStyle:'short' }).format(new Date(value)) : 'No end date';
