import { escapeHtml as esc } from '../lib/booking.js';
import { ctaUrl, adDate } from '../lib/advertisements.js';
import { publicAds } from '../services/advertisements.js';
import { mediaUrl, publicGameplayMedia, publicOfficialMedia } from '../services/gallery.js';
import '../styles/ads.css';

export function bannerMarkup(ad, placement, { preview=false }={}) {
  if(ad.kind==='gallery') return `<article class="ad-banner ad-gallery-banner ${placement==='booking_top_banner'?'ad-compact':''}" aria-label="Approved turf gallery media">${ad.media_type==='video'?`<video src="${esc(ad.media_url)}" controls muted playsinline preload="metadata" aria-label="${esc(ad.caption||'Turf match video')}"></video>`:`<img src="${esc(ad.media_url)}" alt="${esc(ad.caption||'Turf match photo')}">`}${ad.caption?`<div class="ad-gallery-caption">${esc(ad.caption)}</div>`:''}</article>`;
  const image=ad.image_url || (preview ? ad.image_path : '');
  const focal=placement==='customer_home_hero' ? ad.home_focal : ad.booking_focal;
  const href=ctaUrl(ad.cta_kind,ad.cta_target);
  return `<article class="ad-banner ${placement==='booking_top_banner'?'ad-compact':''}" aria-label="${esc(ad.title||'Banner preview')}">${image?`<img src="${esc(image)}" alt="${esc(ad.image_alt||'')}" style="object-position:50% ${Number.isFinite(Number(focal))?Math.max(0,Math.min(100,Number(focal))):50}%">`:''}<div class="ad-overlay"><span class="ad-badge">${ad.content_kind==='promotion'?'Sponsored':'Announcement'}</span>${ad.sponsor_name?`<small>${esc(ad.sponsor_name)}</small>`:''}<h2>${esc(ad.title||'Your title')}</h2><p>${esc(ad.message||'Your description')}</p>${ad.event_start_at?`<small>${esc(adDate(ad.event_start_at))}${ad.event_end_at?' – '+esc(adDate(ad.event_end_at)):''}</small>`:''}${href && !(placement==='customer_home_hero' && ad.hide_hero_cta)?`<a class="ad-cta" href="${esc(href)}" ${href.startsWith('https:')?'target="_blank" rel="noopener noreferrer"':''}>${esc(ad.cta_label)} <span aria-hidden="true">→</span></a>`:''}${ad.disclaimer?`<small>${esc(ad.disclaimer)}</small>`:''}</div></article>`;
}

export async function mountCustomerAds(page, { offline = false } = {}) {
  if(!['home','date-time'].includes(page)) return;
  const placement=page==='home'?'customer_home_hero':'booking_top_banner';
  const stitchHome=page==='home' && Boolean(document.querySelector('.stitch-announcement'));
  const anchor=page==='home'?document.querySelector(stitchHome?'.stitch-announcement':'.hero'):document.querySelector('header');
  if(!anchor) return;
  const bookingHero=page==='date-time';
  const slot=document.createElement('section');slot.className=bookingHero?'booking-hero-media':'customer-ad-slot';slot.hidden=!bookingHero;
  slot.setAttribute('aria-label','Venue announcements and offers');
  if(bookingHero) anchor.append(slot); else if(stitchHome) anchor.replaceWith(slot); else anchor.after(slot);
  let selected=0, data=[], version='', expiryTimer, disposed=false;
  const render=()=>{
    slot.hidden=!bookingHero && !stitchHome && !data.length;
    if(!bookingHero) anchor.classList.toggle('has-campaign',data.length>0);
    if(!data.length) {
      slot.innerHTML=bookingHero?'<img class="booking-hero-fallback" src="/assets/images/admin-venue.jpg" alt="Floodlit turf at night">':stitchHome?'<img class="stitch-ad-fallback" src="/assets/images/admin-venue.jpg" alt="Floodlit turf at night">':'';
      return;
    }
    selected%=data.length;
    const item=data[selected];
    slot.innerHTML=bannerMarkup(item,placement,{preview:new URLSearchParams(location.search).has('ad-preview')})+(data.length>1?`<div class="ad-pagination" aria-label="Choose banner">${data.map((a,i)=>`<button aria-label="Show banner ${i+1}: ${esc(a.title)}" aria-pressed="${i===selected}" data-banner="${i}"><span></span></button>`).join('')}</div>`:'')+(new URLSearchParams(location.search).get('ad-preview')==='1'&&import.meta.env.DEV?'<p class="ad-preview-label">Local preview · Not published</p>':'');
    slot.querySelector('.ad-banner > img')?.addEventListener('error',event=>event.currentTarget.remove(),{once:true});
    slot.querySelectorAll('[data-banner]').forEach(b=>b.onclick=()=>{selected=Number(b.dataset.banner);render();});
  };
  render();
  if (offline) return;
  let touchStart=0;
  slot.addEventListener('touchstart',e=>{touchStart=e.changedTouches[0].screenX;},{passive:true});
  slot.addEventListener('touchend',e=>{if(data.length<2)return;const delta=e.changedTouches[0].screenX-touchStart;if(Math.abs(delta)>50){selected=(selected+(delta<0?1:data.length-1))%data.length;render();}},{passive:true});
  const load=async()=>{
    try {
      const response=await publicAds(placement);if(disposed)return;
      let gallery=[];
      if (new URLSearchParams(location.search).get('ad-preview') !== '1') {
        try {
          const [approved,official]=await Promise.all([publicGameplayMedia(),publicOfficialMedia()]);
          gallery=await Promise.all([...approved,...official.map(item=>({...item,official:true}))].filter(item=>item.placements?.includes(placement)).map(async item=>({
            ...item,kind:'gallery',title:item.caption||'Turf gallery',media_url:await mediaUrl(item.storage_path,item.official?'venue-gallery':undefined),
          })));
        } catch { /* An unavailable gallery must not hide published announcements. */ }
      }
      clearTimeout(expiryTimer);
      const next=[...(response.items||[]),...gallery], signature=JSON.stringify(next.map(item=>({id:item.id,kind:item.kind,display_end_at:item.display_end_at,placements:item.placements})));
      data=next;
      if(signature!==version){version=signature;render();}
      const now=Date.parse(response.server_now)||Date.now();
      const expiry=Math.min(...data.filter(a=>a.display_end_at).map(a=>Date.parse(a.display_end_at)-now));
      if(Number.isFinite(expiry)) expiryTimer=setTimeout(()=>{data=data.filter(a=>!a.display_end_at||Date.parse(a.display_end_at)>now+expiry);render();load();},Math.max(1,Math.min(expiry,2147483647)));
    } catch { data=[];version='';render(); }
  };
  // Explicit selection is deterministic and does not interrupt reading or reduced-motion users.
  await load();
  const poll=setInterval(()=>{if(!document.hidden)load();},30000);
  window.addEventListener('storage',load);
  const refresh=()=>{if(!document.hidden)load();};document.addEventListener('visibilitychange',refresh);
  window.addEventListener('pagehide',()=>{disposed=true;clearInterval(poll);clearTimeout(expiryTimer);window.removeEventListener('storage',load);document.removeEventListener('visibilitychange',refresh);},{once:true});
}
