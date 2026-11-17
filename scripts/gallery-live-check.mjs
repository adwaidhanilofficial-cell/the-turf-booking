// Development-only end-to-end gallery check. Requires a temporary staff role to be
// granted to the printed anonymous user ID in the separate dev project.
import { loadEnv } from 'vite';
import { createClient } from '@supabase/supabase-js';
import { chromium } from 'playwright';
import { mkdir, writeFile, readFile } from 'node:fs/promises';

const env = loadEnv('development', process.cwd(), 'VITE_');
const project = 'uxazvxztstxdrrfvjwzx';
if (new URL(env.VITE_SUPABASE_URL).hostname.split('.')[0] !== project)
  throw new Error('This check may run only against the separate TURF development project.');
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const makeClient = () => createClient(env.VITE_SUPABASE_URL, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const customer = makeClient(), staff = makeClient(), publicClient = makeClient();
const auth = async client => {
  const { data, error } = await client.auth.signInAnonymously();
  if (error) throw error;
  return data;
};
const customerAuth = await auth(customer);
const staffAuth = await auth(staff);
const out = 'D:/TURF_Gallery_Implementation_2026-10-31';
await mkdir(out,{recursive:true});
await writeFile(`${out}/qa-ids.json`,JSON.stringify({customerId:customerAuth.user.id,staffId:staffAuth.user.id},null,2));
console.log(`PROMOTE_DEV_STAFF_ID ${staffAuth.user.id}`);
let promoted = false;
for (let attempt=0;attempt<60;attempt++) {
  const {data} = await staff.from('profiles').select('role').eq('id',staffAuth.user.id).single();
  if (data?.role === 'admin') { promoted=true;break; }
  await new Promise(resolve=>setTimeout(resolve,2000));
}
if (!promoted) throw new Error('Temporary dev staff role was not granted.');

const browser = await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_EXECUTABLE_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'});
const origin='http://127.0.0.1:5177';
const sessionKey=`sb-${project}-auth-token`;
const context = async (session) => {
  const browserContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
  await browserContext.addInitScript(({sessionKey,session})=>localStorage.setItem(sessionKey,JSON.stringify(session)),{sessionKey,session});
  return browserContext;
};
const customerContext=await context(customerAuth.session);
const staffContext=await context(staffAuth.session);
const publicContext=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
const customerPage=await customerContext.newPage(), staffPage=await staffContext.newPage(), publicPage=await publicContext.newPage();
const errors=[];
for(const page of [customerPage,staffPage,publicPage])page.on('pageerror',error=>errors.push(error.message));
const image='public/assets/images/admin-venue.jpg';
const ids=[];
const paths=[];
let officialId, officialPath;
const check=(condition,message)=>{if(!condition)throw Error(message);};
const screenshot=async (page,n)=>{
  await page.waitForFunction(()=>[...document.images].every(image=>image.complete),null,{timeout:10000}).catch(()=>{});
  const visual=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,broken:[...document.images].filter(image=>image.offsetWidth&&image.complete&&!image.naturalWidth).length}));
  check(!visual.overflow&&visual.broken===0,`Screen ${n} has visual overflow or broken images.`);
  await page.screenshot({path:`${out}/screen-${String(n).padStart(2,'0')}.png`,fullPage:true});
};
const upload=async (caption,file=image,share=true)=>{
  await customerPage.goto(`${origin}/my-gallery/`);
  await customerPage.locator('#cg-upload-form').waitFor();
  await customerPage.locator('input[name=files]').setInputFiles(file);
  await customerPage.locator('input[name=caption]').fill(caption);
  if(share) await customerPage.locator('input[name=share]').check();
  await customerPage.locator('#cg-upload-form button[type=submit]').click();
  await customerPage.getByText(caption,{exact:true}).waitFor();
  const {data,error}=await customer.from('gameplay_photos').select('id,storage_path,status,share_public').eq('customer_id',customerAuth.user.id).eq('caption',caption).single();
  if(error)throw error;
  ids.push(data.id);paths.push(data.storage_path);
  check(data.status==='pending'&&data.share_public===share,'Upload did not remain pending with the chosen sharing setting.');
  return data;
};
try {
  const first=await upload('Gallery QA approval test');
  await publicPage.goto(`${origin}/gallery/`);
  await publicPage.getByText('No approved media has been shared yet.').waitFor();
  const blocked=await publicClient.storage.from('gameplay-photos').createSignedUrl(first.storage_path,60);
  check(!!blocked.error,'Anonymous client could sign a pending object URL.');
  await staffPage.goto(`${origin}/admin/gallery`);
  await staffPage.locator('.tg-item').first().waitFor();
  check((await staffPage.locator('.tg-item').count())===1,'Pending queue did not show one upload.');
  await screenshot(staffPage,1);
  await staffPage.locator('.tg-item').first().click();
  await staffPage.getByRole('heading',{name:'Review Media'}).waitFor();
  await screenshot(staffPage,2);
  await staffPage.locator('[data-approve]').click();
  await staffPage.getByRole('heading',{name:'Media Approved'}).waitFor();
  await screenshot(staffPage,3);
  await publicPage.goto(`${origin}/gallery/`);
  await publicPage.getByText('Gallery QA approval test',{exact:true}).waitFor();
  await staffPage.goto(`${origin}/admin/gallery?tab=approved`);
  await staffPage.locator('.tg-item').first().waitFor();
  await screenshot(staffPage,4);
  await staffPage.locator('.tg-item').first().click();
  await staffPage.getByRole('heading',{name:'Media Details'}).waitFor();
  await screenshot(staffPage,5);
  await staffPage.getByRole('link',{name:'Manage Media'}).click();
  await staffPage.locator('.tg-sheet').waitFor();
  await screenshot(staffPage,6);
  await staffPage.getByRole('link',{name:'Set Hero Placement'}).click();
  await staffPage.locator('#tg-placement-form').waitFor();
  await screenshot(staffPage,7);
  await staffPage.locator('input[value=customer_home_hero]').check();
  await staffPage.locator('input[value=booking_top_banner]').check();
  await staffPage.getByRole('button',{name:'Save Placement'}).click();
  await staffPage.getByRole('heading',{name:'Homepage Hero Updated!'}).waitFor();
  await screenshot(staffPage,8);
  const {data:placed,error:placementError}=await staff.from('gameplay_photos').select('placements').eq('id',first.id).single();
  if(placementError)throw placementError;
  check(placed.placements.includes('customer_home_hero'),'Placement did not persist.');
  check(placed.placements.includes('booking_top_banner'),'Booking placement did not persist.');
  await publicPage.goto(origin+'/');
  await publicPage.locator('.ad-gallery-banner').waitFor();
  await publicPage.goto(origin+'/date-time/');
  await publicPage.locator('.booking-hero-media .ad-gallery-banner').waitFor();
  await upload('Gallery QA rejection test');
  await staffPage.goto(`${origin}/admin/gallery`);
  await staffPage.locator('.tg-item').first().click();
  await staffPage.getByRole('link',{name:'Reject'}).click();
  await staffPage.locator('#tg-reject-form').waitFor();
  await screenshot(staffPage,9);
  await staffPage.locator('input[value="Not related to turf"]').check();
  await staffPage.locator('#tg-reject-form button[type=submit]').click();
  await staffPage.getByRole('heading',{name:'Rejected Media'}).waitFor();
  await staffPage.goto(`${origin}/admin/gallery?tab=rejected`);
  await staffPage.locator('.tg-item').first().waitFor();
  await screenshot(staffPage,10);
  for(const width of [360,430]) {
    await staffPage.setViewportSize({width,height:844});
    await screenshot(staffPage,`10-${width}`);
  }
  await staffPage.setViewportSize({width:390,height:844});
  await customerPage.goto(`${origin}/my-gallery/`);
  await customerPage.locator(`[data-consent="${first.id}"]`).uncheck();
  await customerPage.locator(`[data-consent="${first.id}"]`).waitFor();
  await publicPage.goto(`${origin}/gallery/`);
  await publicPage.getByText('No approved media has been shared yet.').waitFor();
  const {data:revoked}=await staff.from('gameplay_photos').select('placements,share_public').eq('id',first.id).single();
  check(!revoked.share_public&&revoked.placements.length===0,'Consent revocation did not remove public placement.');
  const officialBytes=await readFile(image);
  officialPath=`${staffAuth.user.id}/${crypto.randomUUID()}.jpg`;
  const officialUpload=await staff.storage.from('venue-gallery').upload(officialPath,new Blob([officialBytes],{type:'image/jpeg'}),{contentType:'image/jpeg'});
  if(officialUpload.error)throw officialUpload.error;
  const officialInsert=await staff.from('venue_gallery').insert({venue_id:'the-turf',storage_path:officialPath,is_published:false,media_type:'photo',caption:'Gallery QA official test',placements:[]}).select('id').single();
  if(officialInsert.error)throw officialInsert.error;
  officialId=officialInsert.data.id;
  let officialPublic=await publicClient.from('venue_gallery').select('id').eq('id',officialId);
  check(!officialPublic.data?.length,'Unpublished official media was visible.');
  const officialPublish=await staff.from('venue_gallery').update({is_published:true,placements:['booking_top_banner']}).eq('id',officialId);
  if(officialPublish.error)throw officialPublish.error;
  officialPublic=await publicClient.from('venue_gallery').select('id').eq('id',officialId);
  check(officialPublic.data?.length===1,'Published official media was not visible.');
  await publicPage.goto(origin+'/date-time/');
  await publicPage.locator('.booking-hero-media .ad-gallery-banner').waitFor();
  const officialUnpublish=await staff.from('venue_gallery').update({is_published:false,placements:[]}).eq('id',officialId);
  if(officialUnpublish.error)throw officialUnpublish.error;
  const blockedOfficial=await publicClient.storage.from('venue-gallery').createSignedUrl(officialPath,60);
  check(!!blockedOfficial.error,'Unpublished official object could be signed anonymously.');
  check(errors.length===0,`Browser page errors: ${errors.join('; ')}`);
  console.log(JSON.stringify({result:'pass',screenshots:10,pendingPrivate:true,approvalPublic:true,placementPersisted:true,rejectionPrivate:true,consentRevocation:true,officialPrivacy:true,pageErrors:errors.length}));
} finally {
  if(paths.length)await staff.storage.from('gameplay-photos').remove(paths);
  if(ids.length)await staff.from('gameplay_photos').delete().in('id',ids);
  if(officialPath)await staff.storage.from('venue-gallery').remove([officialPath]);
  if(officialId)await staff.from('venue_gallery').delete().eq('id',officialId);
  await browser.close();
}
