import { db, result } from '../services/supabase.js';
import {
  adminGameplayMedia, galleryPlacements, mediaUrl, reviewGameplayMedia,
  revokeGameplayMedia, setGameplayPlacements,
} from '../services/gallery.js';
import { esc, enhance, message } from './ui.js';
import { hourLabel } from '../lib/booking.js';
import './gallery-page.css';

const root = '/admin/gallery';
const href = (params = {}) => root + (Object.keys(params).length ? '?' + new URLSearchParams(params) : '');
const date = (value) => value ? new Date(value).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '';
const clean = (value) => String(value || '').trim();

function heading(title, subtitle, back = root) {
  return `<header class="tg-head"><a class="tg-back" href="${esc(back)}" aria-label="Back">‹</a><div><h1>${esc(title)}</h1><p>${esc(subtitle)}</p></div></header>`;
}
function media(item, url, large = false) {
  if (!url) return '<div class="tg-unavailable">Media unavailable</div>';
  return item.media_type === 'video'
    ? `<video src="${esc(url)}" ${large ? 'controls playsinline preload="metadata"' : 'muted playsinline preload="metadata"'} aria-label="${esc(item.caption || 'Customer video')}"></video>`
    : `<img src="${esc(url)}" alt="${esc(item.caption || 'Customer photo')}" loading="lazy">`;
}
function tabs(items, active, key, extra = {}) {
  return `<nav class="tg-tabs" aria-label="${esc(key)}">${items.map(([value, label, count]) => `<a href="${href({ ...extra, [key]: value })}" class="${active === value ? 'active' : ''}" aria-current="${active === value ? 'page' : 'false'}">${esc(label)} <span>${count}</span></a>`).join('')}</nav>`;
}
function sheet(title, body, actions = '') {
  return `<div class="tg-scrim" data-close-sheet></div><section class="tg-sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="tg-handle"></div><div class="tg-sheet-head"><h2>${esc(title)}</h2><button type="button" data-close-sheet aria-label="Close">×</button></div>${body}${actions}</section>`;
}
function count(items, status, type) {
  return items.filter(i => i.status === status && (!type || i.media_type === type)).length;
}

export async function galleryPage({ preview = false } = {}) {
  const app = document.querySelector('#admin-app');
  app.className = 'tg-app';
  app.innerHTML = '<main class="tg-loading" role="status">Loading gallery…</main>';
  const params = new URLSearchParams(location.search);
  const tab = ['pending', 'approved', 'rejected'].includes(params.get('tab')) ? params.get('tab') : 'pending';
  const type = ['all', 'photo', 'video'].includes(params.get('type')) ? params.get('type') : 'all';
  const sort = params.get('sort') === 'oldest' ? 'oldest' : 'latest';
  const view = params.get('view') || '';
  const id = params.get('id');
  const items = preview ? [] : await adminGameplayMedia();
  const owners = [...new Set(items.map(i => i.customer_id))];
  const profiles = owners.length ? await result(db.from('profiles').select('id,full_name,phone').in('id', owners)) : [];
  const nameOf = item => profiles.find(p => p.id === item.customer_id)?.full_name || 'Customer';
  const phoneOf = item => profiles.find(p => p.id === item.customer_id)?.phone || '';
  const selected = items.find(i => i.id === id);
  const booking = selected?.booking_id ? await result(db.from('bookings').select('booking_date,hours,slot_duration_minutes,venue_id,customer_name,phone').eq('id',selected.booking_id).maybeSingle()) : null;
  const venue = booking?.venue_id ? await result(db.from('venues').select('name').eq('id',booking.venue_id).maybeSingle()) : null;
  if (selected && view === 'review' && selected.status !== 'pending') { location.replace(href({view:'details',id})); return; }
  if (selected && view === 'details' && selected.status === 'pending') { location.replace(href({view:'review',id})); return; }
  const signed = await Promise.all((view && selected ? [selected] : items).map(async i => {
    try { return [i.id, await mediaUrl(i.storage_path)]; } catch { return [i.id, '']; }
  }));
  const urls = Object.fromEntries(signed);
  if (view === 'success' && ['approved', 'placed'].includes(params.get('action'))) {
    await import('../styles/tailwind.css');
    const { renderStitchGallerySuccess } = await import('./stitch-gallery-success.js');
    renderStitchGallerySuccess({ app, action: params.get('action'), where: params.get('where') });
    return;
  }
  if (view === 'review' && selected?.status === 'pending') {
    await import('../styles/tailwind.css');
    const { renderStitchGalleryReview } = await import('./stitch-gallery-review.js');
    renderStitchGalleryReview({
      app, item: selected, url: urls[id],
      name: nameOf(selected) === 'Customer' && booking?.customer_name ? booking.customer_name : nameOf(selected),
      phone: phoneOf(selected) || booking?.phone || '', booking, venue,
      showReject: params.get('sheet') === 'reject',
    });
    return;
  }
  if (view === 'details' && selected?.status === 'approved') {
    await import('../styles/tailwind.css');
    const { renderStitchGalleryDetails } = await import('./stitch-gallery-details.js');
    renderStitchGalleryDetails({
      app, item: selected, url: urls[id], name: nameOf(selected),
      phone: phoneOf(selected) || booking?.phone || '',
      sheet: params.get('sheet'), target: params.get('target'),
    });
    return;
  }
  if (!view) {
    await import('../styles/tailwind.css');
    const { renderStitchGalleryList } = await import('./stitch-gallery-lists.js');
    renderStitchGalleryList({ app, items, profiles, urls, tab, type, sort, preview });
    return;
  }
  let content = '';
  if (view && !selected && view !== 'success') {
    content = heading('Media unavailable', 'This upload may have been removed.') + `<p class="tg-empty">Return to the gallery to continue.</p><a class="tg-button" href="${root}">Back to Gallery</a>`;
  } else if (view === 'success') {
    const approved = params.get('action') === 'approved';
    const placed = params.get('action') === 'placed';
    const where = params.get('where') === 'booking' ? 'Booking Flow' : 'Homepage';
    content = `<div class="tg-success-layout"><a class="tg-back" href="${href({tab:placed?'approved':'pending'})}" aria-label="Back">‹</a><section class="tg-success-hero"><div class="tg-success-mark" aria-hidden="true">✓</div><h1>${placed ? `${where} Hero Updated!` : approved ? 'Media Approved!' : 'Placement Cleared'}</h1><p>${placed ? `This media is now set as the ${where.toLowerCase()} hero.` : approved ? 'This upload is in the approved collection. Public display still requires customer sharing permission.' : 'This media is no longer featured.'}</p></section><div class="tg-success-actions">${placed ? `<a class="tg-button" href="${where==='Homepage'?'/':'/date-time/'}">View on ${where} ›</a>` : approved ? `<a class="tg-button" href="${href({tab:'approved'})}">View in Approved ›</a>` : ''}<a class="tg-outline" href="${href({tab:placed?'approved':'pending'})}">${approved ? 'Back to Pending' : 'Back to Gallery'}</a></div></div>`;
  } else if (view === 'review' || view === 'details') {
    const pending = view === 'review';
    const phone = phoneOf(selected) || booking?.phone || '';
    content = heading(pending ? 'Review Media' : 'Media Details', pending ? 'Review this upload before approval' : 'Full details and current usage', href({tab:pending?'pending':'approved'})) +
      `<div class="tg-viewer">${media(selected, urls[id], true)}</div><article class="tg-detail-card"><div class="tg-owner"><span class="tg-avatar">${esc(nameOf(selected).split(' ').map(n=>n[0]).slice(0,2).join(''))}</span><div><h2>${esc(nameOf(selected)==='Customer'&&booking?.customer_name?booking.customer_name:nameOf(selected))}</h2>${phone ? `<p>${esc(phone)}</p>` : ''}</div>${phone ? `<a href="https://wa.me/${esc(phone.replace(/\D/g,''))}" target="_blank" rel="noopener noreferrer">WhatsApp</a>` : ''}</div>${booking ? `<div class="tg-fact"><small>BOOKING SLOT</small><strong>${esc(new Date(booking.booking_date+'T12:00:00+05:30').toLocaleDateString('en-IN',{dateStyle:'medium'}))}, ${esc(hourLabel(Number(booking.hours[0])))} – ${esc(hourLabel(Number(booking.hours.at(-1))+Number(booking.slot_duration_minutes||60)/60))}</strong></div>${venue ? `<div class="tg-fact"><small>VENUE</small><strong>${esc(venue.name)}</strong></div>` : ''}` : ''}<div class="tg-fact"><small>CAPTION</small><strong>${esc(selected.caption || 'No caption')}</strong></div><div class="tg-fact"><small>UPLOADED ON</small><strong>${esc(date(selected.created_at))}</strong></div>${!pending ? `<div class="tg-fact"><small>STATUS</small><strong>${esc(selected.status)}</strong></div><div class="tg-fact"><small>CURRENT USAGE</small><strong>${selected.placements.length ? selected.placements.map(p=>esc(galleryPlacements[p] || p)).join(', ') : 'Not Featured'}</strong></div><div class="tg-fact"><small>SHARING PERMISSION</small><strong>${selected.share_public ? 'Allowed' : 'Not allowed'}</strong></div>` : ''}</article>` +
      (pending ? `<div class="tg-sticky"><a class="tg-reject" href="${href({view:'review',id,sheet:'reject'})}">Reject</a><button class="tg-button" data-approve="${esc(id)}">Approve</button></div>` : selected.status === 'approved' ? `<div class="tg-sticky"><a class="tg-button" href="${href({view:'details',id,sheet:'manage'})}">Manage Media</a></div>` : `<div class="tg-fact"><small>REJECTION REASON</small><strong>${esc(selected.rejection_reason || 'Not specified')}</strong></div>`);
    if (params.get('sheet') === 'reject' && pending) {
      content += sheet('Reject Media', `<p>Choose a reason (optional)</p><form id="tg-reject-form"><div class="tg-reasons">${['Not related to turf','Low quality','Inappropriate content','Duplicate','Other'].map((r,i)=>`<label><input type="radio" name="reason" value="${esc(r)}" ${i===0?'checked':''}>${esc(r)}</label>`).join('')}</div><textarea name="note" maxlength="200" placeholder="Add a reason..."></textarea><div class="tg-sheet-actions"><a class="tg-outline" href="${href({view:'review',id})}">Cancel</a><button class="tg-danger" type="submit">Reject</button></div></form>`);
    }
    if (params.get('sheet') === 'manage' && selected.status === 'approved') {
      content += sheet('Approved Media', `<div class="tg-manage-item">${media(selected, urls[id])}<p>${esc(nameOf(selected))}<small>${esc(date(selected.created_at))}<br>${selected.placements.length ? selected.placements.map(p=>galleryPlacements[p]).join(', ') : 'Not featured yet'}</small></p></div><div class="tg-manage-actions"><a href="${href({view:'details',id})}">View Details ›</a>${selected.share_public ? `<a href="${href({view:'details',id,sheet:'placement'})}">Set Hero Placement ›</a>` : '<p>Customer sharing permission is required before placement.</p>'}${selected.placements.length ? `<button data-remove-placement="${esc(id)}">Remove from Featured</button>` : ''}<button class="danger" data-revoke="${esc(id)}">Remove Approval</button></div>`);
    }
    if (params.get('sheet') === 'placement' && selected.status === 'approved' && selected.share_public) {
      content += sheet('Select Hero Placement', `<div class="tg-placement-preview">${media(selected, urls[id])}</div><p>Choose where this approved media appears. Approval alone does not feature it.</p><form id="tg-placement-form">${Object.entries(galleryPlacements).map(([value,label])=>`<label class="tg-placement-row"><input type="checkbox" name="placement" value="${value}" ${selected.placements.includes(value)?'checked':''}>${label}</label>`).join('')}<div class="tg-sheet-actions"><a class="tg-outline" href="${href({view:'details',id,sheet:'manage'})}">Cancel</a><button class="tg-button" type="submit">Save Placement</button></div></form>`);
    }
  } else {
    const list = items.filter(i => i.status === tab && (type === 'all' || i.media_type === type))
      .sort((a,b)=>sort==='oldest'?Date.parse(a.created_at)-Date.parse(b.created_at):Date.parse(b.created_at)-Date.parse(a.created_at));
    const subtitle = tab === 'rejected' ? 'Uploads rejected during review' : tab === 'approved' ? 'Manage approved photos and videos' : 'Review customer uploads';
    content = heading(tab === 'approved' ? 'Approved Media' : tab === 'rejected' ? 'Rejected Media' : 'Media Gallery', subtitle, '/admin/more') +
      (tab === 'pending' ? tabs([['pending','Pending',count(items,'pending')],['approved','Approved',count(items,'approved')],['rejected','Rejected',count(items,'rejected')]],tab,'tab') : '') +
      (tab !== 'pending' ? tabs([['all','All',count(items,tab)],['photo','Photos',count(items,tab,'photo')],['video','Videos',count(items,tab,'video')]],type,'type',{tab,sort}) : '') +
      `<div class="tg-search"><label><span aria-hidden="true">⌕</span><input id="tg-search" type="search" placeholder="Search ${tab} media..." aria-label="Search ${tab} media"></label><button id="tg-filter" aria-label="Sort ${sort==='latest'?'oldest':'latest'} first" title="${sort==='latest'?'Latest':'Oldest'} first">☷</button></div><div class="${tab==='approved'?'tg-grid':'tg-list'}" id="tg-results">${list.map(i=>`<a class="tg-item" href="${href({view:i.status==='pending'?'review':'details',id:i.id})}" data-search="${esc((nameOf(i)+' '+i.caption+' '+date(i.created_at)+' '+i.rejection_reason).toLowerCase())}"><div class="tg-thumb">${media(i,urls[i.id])}${i.media_type==='video'?'<span>▶ Video</span>':''}</div><div class="tg-item-copy"><h2>${esc(nameOf(i))}</h2><time>${esc(date(i.created_at))}</time>${i.caption&&tab==='pending'?`<p>“${esc(i.caption)}”</p>`:''}${tab==='rejected'?`<p class="tg-reason">Reason: ${esc(i.rejection_reason || 'Not specified')}</p>`:''}</div><span class="tg-chevron">›</span></a>`).join('') || `<p class="tg-empty">No ${tab} uploads yet.</p>`}</div>`;
  }
  app.innerHTML = `<div class="tg-page"><main>${preview?'<p class="tg-preview-note">Local preview · No live records</p>':''}${content}</main></div>`;
  enhance();
  app.querySelectorAll('[data-close-sheet]').forEach(el => el.onclick = () => location.href = href({view,id}));
  app.querySelector('#tg-search')?.addEventListener('input', e => {
    const term = e.target.value.trim().toLowerCase();
    app.querySelectorAll('.tg-item').forEach(item => item.hidden = !item.dataset.search.includes(term));
  });
  app.querySelector('#tg-filter')?.addEventListener('click', () => {
    location.href = href({tab,type,sort:sort==='latest'?'oldest':'latest'});
  });
  const busy = async (button, task) => { button.disabled=true; try { await task(); } catch(e) { message(e.message,true); button.disabled=false; } };
  app.querySelector('[data-approve]')?.addEventListener('click', e => busy(e.currentTarget, async () => {
    await reviewGameplayMedia(id,'approved'); location.href=href({view:'success',action:'approved'});
  }));
  app.querySelector('#tg-reject-form')?.addEventListener('submit', e => { e.preventDefault(); busy(e.submitter || e.target.querySelector('button[type=submit]'),async()=>{
    const form=new FormData(e.target); await reviewGameplayMedia(id,'rejected', clean(form.get('note')) || clean(form.get('reason')));
    location.href=href({tab:'rejected'});
  }); });
  app.querySelector('#tg-placement-form')?.addEventListener('submit', e => { e.preventDefault(); busy(e.submitter || e.target.querySelector('button[type=submit]'),async()=>{
    const placements=[...new FormData(e.target).getAll('placement')];
    await setGameplayPlacements(id,placements);
    location.href=href({view:'success',action:placements.length?'placed':'cleared',where:placements.includes('customer_home_hero')?'home':'booking'});
  }); });
  app.querySelector('[data-remove-placement]')?.addEventListener('click', e => busy(e.currentTarget,async()=>{
    await setGameplayPlacements(id,[]); location.href=href({view:'details',id});
  }));
  app.querySelector('[data-revoke]')?.addEventListener('click', e => {
    if (!confirm('Remove approval? This media will disappear from public gallery and hero placements.')) return;
    busy(e.currentTarget,async()=>{await revokeGameplayMedia(id);location.href=href({tab:'approved'});});
  });
}
