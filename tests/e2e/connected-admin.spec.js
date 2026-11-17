import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { mock, tables } from '../helpers/admin-fixture.js';
const origin='http://127.0.0.1:5176';
const preview=path=>origin+'/admin/'+path+(path.includes('?')?'&':'?')+'preview=1';

// The complete payment/customer flow is covered by mobile-booking-flow.spec.js.

test('automatic calendar ranges cross months and advanced cancel preserves selection',async({page})=>{
  await page.goto(preview('bookings?view=calendar'));
  await page.locator('[data-calendar-date="2026-09-01"]').click();await expect(page.locator('.bk-booking')).toHaveCount(0);await page.locator('[data-calendar-date="2026-09-29"]').click();await expect(page.locator('.bk-booking')).toHaveCount(6);
  await page.locator('[data-calendar-date="2026-09-25"]').click();await page.getByRole('button',{name:'Next month',exact:true}).click();await page.locator('[data-calendar-date="2026-10-05"]').click();await expect(page.locator('.bk-booking')).toHaveCount(6);await expect(page.locator('.bk-calendar-days .in-range')).not.toHaveCount(0);
  const before=page.url();await page.getByRole('button',{name:'Choose date range',exact:true}).click();await page.getByLabel('From date').fill('2025-01-01');await page.getByRole('button',{name:'Close',exact:true}).click();expect(page.url()).toBe(before);
  await page.getByRole('button',{name:'Choose date range',exact:true}).click();await page.getByLabel('From date').fill('2026-09-01');await page.getByLabel('To date').fill('2026-09-29');await page.getByRole('button',{name:'Apply',exact:true}).click();await expect(page.locator('.bk-booking')).toHaveCount(6);await expect(page.locator('.bk-range-summary')).toContainText('₹2,000');
  await page.getByRole('tab',{name:'Day',exact:true}).click();await expect(page.getByRole('button',{name:'Add Booking',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Block Slot',exact:true})).toBeVisible();await expect(page.locator('.bk-lightning')).toHaveCount(0);
});

test('all connected preview screens fit requested widths and capture actual screenshots',async({page},info)=>{
  test.setTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const directory='docs/verification/connected-admin';fs.mkdirSync(directory,{recursive:true});
  for(const [name,path,selector] of [['today','','.td-stats'],['list','bookings','.bk-list'],['calendar','bookings?view=calendar','.bk-calendar'],['day','bookings?view=day','.bk-day-timeline'],['details','bookings/sample-1','.flow-reference'],['customer','customers/customer-1','.cp-header'],['payments','payments?filter=verification','.op-filter'],['reports','reports','.rp-kpis'],['more','more','.mp-operations'],['account','account','.op-data']]){
    await page.goto(preview(path));await page.locator(selector).waitFor();
    for(const width of [375,390,393,414,430]){await page.setViewportSize({width,height:844});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),name+' width '+width).toBe(true);await expect(page.getByRole('navigation',{name:'Admin navigation'})).toHaveCount(['details','customer'].includes(name)?0:1);}
    if(info.project.name==='mobile'){await page.setViewportSize({width:390,height:844});await page.screenshot({path:directory+'/'+name+'.png',fullPage:true});}
  }
  expect(errors).toEqual([]);
});

test('backend failure does not show payment confirmation or mark paid',async({page})=>{
  await mock(page);await page.route('**/rest/v1/bookings*',r=>r.fulfill({json:[{...tables.bookings[0],notes:'',updated_at:'2026-10-01T00:00:00Z'}]}));
  await page.route('**/rpc/record_collection',r=>r.fulfill({status:409,json:{message:'Payment rejected by ledger'}}));
  await page.goto(origin+'/admin/bookings/'+tables.bookings[0].id);await page.getByRole('button',{name:'Add Payment',exact:true}).click();await page.locator('[name=\"verified_receipt\"]').check();
  await page.getByRole('button',{name:'Confirm Payment',exact:true}).click();await expect(page.getByRole('dialog')).toContainText('Payment rejected by ledger');await expect(page.getByRole('heading',{name:'Payment Confirmed'})).toHaveCount(0);
});
