import { validateAd, eligibleAds } from '../lib/advertisements.js';
const previewKey = 'turf.preview.campaigns.v1';
export const isAdPreview = () => import.meta.env.DEV && new URLSearchParams(location.search).get('ad-preview') === '1';
export function readPreviewAds() {
  try { return JSON.parse(localStorage.getItem(previewKey) || '[]'); } catch { return []; }
}
export async function adSource(preview = false) {
  if (preview && !import.meta.env.DEV) throw Error('Preview is unavailable.');
  const api = preview ? null : await import('./supabase.js');
  if (!preview && !api.db) throw Error('Restore the existing Supabase configuration to manage campaigns.');
  return {
    preview,
    async list() {
      if (preview) return readPreviewAds().filter(a => !a.deleted_at);
      return api.rows('announcements', q=>q.neq('content_kind','message').is('deleted_at',null).order('created_at',{ascending:false}));
    },
    async save(ad) {
      validateAd(ad);
      if (preview) {
        const items=readPreviewAds(), old=items.find(a=>a.id===ad.id);
        if (old && old.revision !== ad.revision) throw Error('This campaign changed. Reload it before saving.');
        const saved={...ad,id:ad.id||crypto.randomUUID(),created_at:old?.created_at||new Date().toISOString(),revision:(old?.revision||0)+1};
        localStorage.setItem(previewKey,JSON.stringify([...items.filter(a=>a.id!==saved.id),saved]));
        return saved;
      }
      const {id,revision,created_at,image_url,published_at,created_by,updated_at,...payload}=ad;
      const query=id ? api.db.from('announcements').update(payload).eq('id',id).eq('revision',revision) : api.db.from('announcements').insert(payload);
      const {data,error}=await query.select().maybeSingle();
      if(error) throw error;
      if(!data) throw Error('This campaign changed or access was revoked. Reload before saving.');
      return data;
    },
    async upload(file) {
      if(!file || !['image/jpeg','image/png','image/webp'].includes(file.type)) throw Error('Choose a JPG, PNG or WebP image.');
      if(file.size > 5*1024*1024) throw Error('Banner images must be at most 5 MB.');
      if(preview) {
        if(file.size > 1024*1024) throw Error('Local preview images must be at most 1 MB. Live uploads support 5 MB.');
        return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file);});
      }
      const {user}=await api.result(api.db.auth.getUser());
      if(!user) throw Error('Sign in to upload media.');
      return api.upload('ad-media',file,user.id);
    },
    async image(ad) {
      if(!ad.image_path) return '';
      if(preview) return ad.image_path;
      return api.imageUrl('ad-media',ad.image_path);
    },
  };
}
export async function publicAds(placement) {
  if(isAdPreview()) return {items:eligibleAds(readPreviewAds(),placement),server_now:new Date().toISOString(),preview:true};
  if(!import.meta.env.VITE_SUPABASE_URL) return {items:[]};
  const {db,result}=await import('./supabase.js');
  const data=await result(db.rpc('public_campaigns',{p_placement:placement}));
  const items=await Promise.all((data.items||[]).map(async ad=>{
    if(!ad.image_path) return ad;
    const ttl=ad.display_end_at ? Math.max(1,Math.min(60,Math.floor((Date.parse(ad.display_end_at)-Date.parse(data.server_now))/1000))) : 60;
    const signed=await result(db.storage.from('ad-media').createSignedUrl(ad.image_path,ttl));
    return {...ad,image_url:signed.signedUrl};
  }));
  return {...data,items};
}
