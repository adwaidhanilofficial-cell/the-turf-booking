import { db, result } from './supabase.js';

const bucket = 'gameplay-photos';
const imageTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
const videoTypes = new Set(['video/mp4']);
export const galleryPlacements = {
  customer_home_hero: 'Customer Homepage Hero',
  booking_top_banner: 'Booking Flow Hero',
};

function client() {
  if (!db) throw new Error('Gallery needs the existing Supabase connection.');
  return db;
}

async function validateFile(file) {
  if (!file) throw new Error('Choose a photo or MP4 video.');
  const image = imageTypes.has(file.type), video = videoTypes.has(file.type);
  if (!image && !video) throw new Error('Use JPG, PNG, WebP or MP4.');
  if (file.size > (video ? 50 : 10) * 1024 * 1024)
    throw new Error(video ? 'Videos must be under 50 MB.' : 'Photos must be under 10 MB.');
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const signature = image
    ? (file.type === 'image/jpeg' && bytes[0] === 0xff && bytes[1] === 0xd8) ||
      (file.type === 'image/png' && bytes.slice(0, 8).join(',') === '137,80,78,71,13,10,26,10') ||
      (file.type === 'image/webp' && String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP')
    : String.fromCharCode(...bytes.slice(4, 8)) === 'ftyp';
  if (!signature) throw new Error('The selected file does not match its format.');
  return video ? 'video' : 'photo';
}

export async function uploadGameplayMedia({ file, caption = '', bookingId = null, sharePublic = false }) {
  const mediaType = await validateFile(file);
  const user = (await result(client().auth.getUser())).user;
  if (!user) throw new Error('Sign in before uploading.');
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' }[file.type];
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
  await result(client().storage.from(bucket).upload(path, file, { contentType: file.type, upsert: false }));
  try {
    return await result(client().from('gameplay_photos').insert({
      customer_id: user.id, uploaded_by: user.id, booking_id: bookingId || null,
      storage_path: path, caption: caption.trim().slice(0, 240), media_type: mediaType,
      mime_type: file.type, file_size: file.size, status: 'pending',
      share_public: Boolean(sharePublic),
    }).select().single());
  } catch (error) {
    await client().storage.from(bucket).remove([path]);
    throw error;
  }
}

export async function uploadOfficialMedia({ file, venueId, position = 0 }) {
  const mediaType = await validateFile(file);
  const user = (await result(client().auth.getUser())).user;
  if (!user) throw new Error('Staff sign-in is required.');
  const ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4' }[file.type];
  const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
  await result(client().storage.from('venue-gallery').upload(path,file,{contentType:file.type,upsert:false}));
  try {
    return await result(client().from('venue_gallery').insert({
      venue_id:venueId,storage_path:path,position,media_type:mediaType,
      is_published:false,alt_text:'Venue media',placements:[],
    }).select().single());
  } catch(error) {
    await client().storage.from('venue-gallery').remove([path]);
    throw error;
  }
}

export async function myGameplayMedia() {
  const user = (await result(client().auth.getUser())).user;
  if (!user) return [];
  return result(client().from('gameplay_photos').select('*').eq('customer_id', user.id).is('removed_at', null).order('created_at', { ascending: false }));
}

export async function adminGameplayMedia() {
  return result(client().from('gameplay_photos').select('*').is('removed_at', null).order('created_at', { ascending: false }));
}

export async function publicGameplayMedia() {
  return result(client().rpc('public_gallery_media', undefined, { get: true }));
}

export async function mediaUrl(path, mediaBucket = bucket) {
  if (!path) return '';
  return (await result(client().storage.from(mediaBucket).createSignedUrl(path, 60))).signedUrl;
}

export async function publicOfficialMedia() {
  return result(client().from('venue_gallery').select('id,caption,alt_text,media_type,storage_path,position,placements,featured_order,created_at').eq('is_published',true).order('position'));
}

export const reviewGameplayMedia = (id, decision, reason = null) =>
  result(client().rpc('review_gameplay_media', { p_id: id, p_decision: decision, p_reason: reason }));

export const setGameplayPlacements = (id, placements) =>
  result(client().rpc('set_gameplay_placements', { p_id: id, p_placements: placements }));

export const revokeGameplayMedia = (id) =>
  result(client().rpc('revoke_gameplay_media', { p_id: id }));

export const setMyGameplayConsent = (id, consent) =>
  result(client().rpc('set_own_gameplay_consent', { p_id: id, p_consent: consent }));

export async function removeMyGameplayMedia(id) {
  const item = await result(client().from('gameplay_photos').select('storage_path').eq('id',id).single());
  await result(client().rpc('remove_own_gameplay_media', { p_id: id }));
  const { error } = await client().storage.from(bucket).remove([item.storage_path]);
  if (error) throw new Error('The upload is hidden, but its stored file could not be removed. Contact the venue.');
}
