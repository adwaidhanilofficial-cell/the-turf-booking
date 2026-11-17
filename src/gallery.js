import { db, result } from './services/supabase.js';
import {
  mediaUrl, myGameplayMedia, publicGameplayMedia, publicOfficialMedia, uploadGameplayMedia,
  setMyGameplayConsent, removeMyGameplayMedia,
} from './services/gallery.js';
import './styles/gallery.css';

const app = document.querySelector('#gallery-app');
const mine = location.pathname.startsWith('/my-gallery');
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date = value => new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium' });
const visual = (item,url) => item.media_type === 'video'
  ? `<video src="${escape(url)}" controls playsinline preload="metadata" aria-label="${escape(item.caption || 'Turf video')}"></video>`
  : `<img src="${escape(url)}" alt="${escape(item.caption || 'Turf photo')}" loading="lazy">`;

async function load() {
  app.innerHTML = '<main class="cg-page"><p role="status">Loading gallery…</p></main>';
  let items, bookings = [];
  if (mine) {
    const user = (await result(db.auth.getUser())).user;
    if (!user) { location.href='/profile/'; return; }
    [items, bookings] = await Promise.all([
      myGameplayMedia(),
      result(db.from('bookings').select('id,booking_date,status').eq('user_id',user.id).neq('status','cancelled').order('booking_date',{ascending:false})),
    ]);
  } else {
    const [customer, official] = await Promise.all([publicGameplayMedia(),publicOfficialMedia()]);
    items = [...official.map(item=>({...item,official:true,caption:item.caption||item.alt_text})),...customer];
  }
  const signed = await Promise.all(items.map(async item => {
    try { return [item.id,await mediaUrl(item.storage_path,item.official?'venue-gallery':undefined)]; } catch { return [item.id,'']; }
  }));
  const urls=Object.fromEntries(signed);
  app.innerHTML = `<main class="cg-page"><header><a href="${mine?'/profile/':'/'}" aria-label="Back">‹</a><div><h1>${mine?'My Match Uploads':'The Turf Gallery'}</h1><p>${mine?'Share your match moments with the venue':'Photos and videos shared with permission'}</p></div></header>${mine?`<section class="cg-upload"><h2>Upload Match Media</h2><p>Photos and videos are reviewed before anyone else can see them. You can remove sharing permission at any time.</p><form id="cg-upload-form"><label>Choose photos or MP4 videos<input name="files" type="file" accept="image/jpeg,image/png,image/webp,video/mp4" multiple required></label><label>Caption<input name="caption" maxlength="240" placeholder="Tell us about your match"></label><label>Related booking<select name="bookingId"><option value="">No booking selected</option>${bookings.map(b=>`<option value="${escape(b.id)}">${escape(date(b.booking_date))}</option>`).join('')}</select></label><label class="cg-consent"><input type="checkbox" name="share"> I allow approved media to appear publicly in the Turf gallery. Hero placement still requires an admin action.</label><button type="submit">Submit for Review</button><p id="cg-upload-status" role="status"></p></form></section>`:''}<div class="cg-toolbar"><h2>${mine?'Your Uploads':'Gallery'}</h2><div role="group" aria-label="Media type"><button data-type="all" aria-pressed="true">All</button><button data-type="photo" aria-pressed="false">Photos</button><button data-type="video" aria-pressed="false">Videos</button></div></div><div class="cg-grid" id="cg-grid">${items.map(item=>`<article class="cg-item" data-media-type="${escape(item.media_type)}"><div class="cg-visual">${urls[item.id]?visual(item,urls[item.id]):'<p>Media unavailable</p>'}</div><div class="cg-info"><p>${escape(item.caption || (item.media_type==='video'?'Match video':'Match photo'))}</p><small>${escape(date(item.created_at))}</small>${mine?`<span class="cg-status ${escape(item.status)}">${escape(item.status)}</span><label class="cg-consent"><input type="checkbox" data-consent="${escape(item.id)}" ${item.share_public?'checked':''}> Allow public sharing if approved</label><button class="cg-remove" data-remove="${escape(item.id)}">Remove upload</button>`:''}</div></article>`).join('') || `<p class="cg-empty">${mine?'You have not uploaded match media yet.':'No approved media has been shared yet.'}</p>`}</div></main>`;
  app.querySelectorAll('[data-type]').forEach(button=>button.onclick=()=>{
    const type=button.dataset.type;
    app.querySelectorAll('[data-type]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    app.querySelectorAll('.cg-item').forEach(row=>row.hidden=type!=='all'&&row.dataset.mediaType!==type);
  });
  app.querySelector('#cg-upload-form')?.addEventListener('submit',async event=>{
    event.preventDefault();
    const button=event.submitter,status=app.querySelector('#cg-upload-status'),form=event.target;
    button.disabled=true;
    const values=new FormData(form), files=[...form.elements.files.files];
    let completed=0;
    try {
      for(const file of files){
        status.textContent=`Uploading ${completed+1} of ${files.length}: ${file.name}`;
        await uploadGameplayMedia({file,caption:String(values.get('caption')||''),bookingId:values.get('bookingId'),sharePublic:values.has('share')});
        completed++;
      }
      status.textContent=`${completed} upload${completed===1?'':'s'} submitted for review.`;
      await load();
    } catch(error){status.textContent=`${completed} uploaded. ${error.message}`;button.disabled=false;}
  });
  app.querySelectorAll('[data-consent]').forEach(input=>input.onchange=async()=>{
    input.disabled=true;
    try {await setMyGameplayConsent(input.dataset.consent,input.checked);await load();}
    catch(error){alert(error.message);input.checked=!input.checked;input.disabled=false;}
  });
  app.querySelectorAll('[data-remove]').forEach(button=>button.onclick=async()=>{
    if(!confirm('Remove this upload? It will stop appearing publicly.'))return;
    button.disabled=true;
    try {await removeMyGameplayMedia(button.dataset.remove);await load();}
    catch(error){alert(error.message);button.disabled=false;}
  });
}
load().catch(error=>{app.innerHTML=`<main class="cg-page"><a href="/">← Home</a><h1>Unable to load gallery</h1><p role="alert">${escape(error.message)}</p><button onclick="location.reload()">Try again</button></main>`;});
