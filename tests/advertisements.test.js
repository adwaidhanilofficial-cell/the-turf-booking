import test from 'node:test';
import assert from 'node:assert/strict';
import { adStatus, eligibleAds, validateAd, ctaUrl, fromIndiaInput, toIndiaInput } from '../src/lib/advertisements.js';
const base={id:'a',title:'Venue news',message:'The ground is open.',content_kind:'notice',placements:['customer_home_hero'],priority:1,created_at:'2026-10-01T00:00:00Z',display_start_at:'2026-10-22T00:00:00Z',display_end_at:'2026-10-23T00:00:00Z',is_draft:false,is_paused:false,cta_kind:'none',cta_label:'',cta_target:'',image_path:'',image_alt:'',sponsor_name:''};
const now=Date.parse('2026-10-22T12:00:00Z');
test('campaign state uses display times, draft and pause independently from event dates',()=>{
  assert.equal(adStatus(base,now),'active');
  assert.equal(adStatus({...base,event_start_at:'2026-11-30T00:00Z'},now),'active');
  assert.equal(adStatus({...base,is_draft:true},now),'draft');
  assert.equal(adStatus({...base,is_paused:true},now),'inactive');
  assert.equal(adStatus(base,Date.parse(base.display_end_at)),'expired');
  assert.equal(adStatus(base,Date.parse(base.display_start_at)-1),'scheduled');
  assert.equal(adStatus({...base,display_end_at:'2026-10-01T00:00Z'},now),'expired');
});
test('placements are independent and ordering is deterministic',()=>{
  const items=[base,{...base,id:'b',priority:5},{...base,id:'c',placements:['booking_top_banner']},{...base,id:'d',is_paused:true}];
  assert.deepEqual(eligibleAds(items,'customer_home_hero',now).map(a=>a.id),['b','a']);
  assert.deepEqual(eligibleAds(items,'booking_top_banner',now).map(a=>a.id),['c']);
  const urgent={...base,id:'urgent',content_kind:'notice',importance:'high',priority:0};
  const promotion={...base,id:'promotion',content_kind:'promotion',priority:100};
  assert.deepEqual(eligibleAds([promotion,urgent],'customer_home_hero',now).map(a=>a.id),['urgent','promotion']);
});
test('publishing validates media, CTA and schedule; incomplete drafts remain saveable',()=>{
  validateAd(base);
  assert.throws(()=>validateAd({...base,content_kind:'promotion'}),/partner/);
  assert.throws(()=>validateAd({...base,placements:[]}),/placement/);
  assert.throws(()=>validateAd({...base,display_end_at:base.display_start_at}),/after/);
  validateAd({...base,is_draft:true,title:'',message:'',placements:[],cta_kind:'external_url',cta_target:''});
  for(const bad of ['javascript:alert(1)','data:text/html,bad','http://example.test','https://name:pass@example.test','//evil.test','https:\\evil.test']) assert.equal(ctaUrl('external_url',bad),null);
  assert.equal(ctaUrl('internal_route','/admin/bookings'),null);
  assert.equal(ctaUrl('external_url','https://example.test/offer'),'https://example.test/offer');
  assert.equal(ctaUrl('call','+919876543210'),'tel:+919876543210');
  assert.equal(fromIndiaInput('2026-10-22T09:30'),'2026-10-22T04:00:00.000Z');
  assert.equal(toIndiaInput('2026-10-22T04:00:00Z'),'2026-10-22T09:30');
});
