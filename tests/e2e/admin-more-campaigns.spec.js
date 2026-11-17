import { test, expect } from '@playwright/test';
import fs from 'node:fs';

const preview = path => '/admin/' + path + (path.includes('?') ? '&' : '?') + 'preview=1';
const output = 'output/admin-more';

test('campaign draft, publish, both customer placements, pause, schedule and deletion', async ({ page, context }) => {
  test.setTimeout(90000);
  const errors=[], writes=[];
  page.on('pageerror',e=>errors.push(e.message));
  context.on('request',r=>{if(r.url().includes('supabase')&&r.method()!=='GET')writes.push(r.url());});
  await page.goto(preview('announcements'));
  await page.getByRole('link',{name:'Create Advertisement / Announcement'}).click();
  await page.getByRole('button',{name:'Publish Ad',exact:true}).click();
  await expect(page.locator('form [role="alert"]')).not.toBeEmpty();
  for(const placement of await page.locator('[name="placements"]').all())await placement.check();
  await page.getByLabel('Partner / Brand',{exact:true}).fill('Local test partner');
  await page.getByLabel('Title',{exact:true}).fill('Weekend football offer');
  await page.getByLabel('Short Description').fill('A local preview offer for testing campaign placement.');
  await page.getByLabel('CTA Button Label').fill('Book a slot');
  await page.getByLabel('Button action').selectOption('internal_route');
  await page.getByLabel('Button destination').fill('/date-time/');
  await page.getByLabel('Banner image',{exact:true}).setInputFiles('public/assets/images/admin-venue.jpg');
  await expect(page.locator('[data-image] img')).toBeVisible();
  await page.getByLabel('Image description').fill('Football turf');
  await page.getByRole('button',{name:'Save Draft',exact:true}).click();
  await expect(page.locator('.ad-list-item')).toContainText('draft');
  const customer=await context.newPage();
  await customer.goto('/?ad-preview=1');
  await expect(customer.locator('.customer-ad-slot')).toBeHidden();
  await page.getByRole('link',{name:'Edit',exact:true}).click();
  await page.getByRole('button',{name:'Publish Ad',exact:true}).click();
  await expect(page.locator('.ad-state')).toHaveText('active');
  await customer.reload();
  await expect(customer.locator('.customer-ad-slot')).toContainText('Weekend football offer');
  await expect(customer.locator('.ad-cta')).toHaveAttribute('href','/date-time/');
  await customer.goto('/date-time/?ad-preview=1');
  await expect(customer.locator('.ad-compact')).toContainText('Weekend football offer');
  await page.getByRole('button',{name:'Pause',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:'Save',exact:true}).click();
  await expect(page.locator('.ad-state')).toHaveText('inactive');
  await customer.reload();
  await expect(customer.locator('.customer-ad-slot')).toBeHidden();
  await page.getByRole('link',{name:'Edit',exact:true}).click();
  await page.getByLabel('Pause / unpublish').uncheck();
  await page.getByLabel('Display Start',{exact:true}).fill('2099-01-01T06:00');
  await page.getByRole('button',{name:'Publish Ad',exact:true}).click();
  await expect(page.locator('.ad-state')).toHaveText('scheduled');
  await page.getByRole('button',{name:'Delete',exact:true}).click();
  await page.getByRole('button',{name:'Delete campaign',exact:true}).click();
  await expect(page.locator('.ad-list-item')).toHaveCount(0);
  expect(writes).toEqual([]);expect(errors).toEqual([]);
});

test('all More destinations load at 360, 390 and 412 pixels with correct preview navigation', async({page},info)=>{
  test.setTimeout(120000);fs.mkdirSync(output,{recursive:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto(preview('more'));
  const paths=await page.locator('.mp-row').evaluateAll(links=>links.map(a=>a.getAttribute('href')));
  expect(paths.length).toBeGreaterThan(15);
  for(const path of [...new Set(paths)]){
    await page.goto(path);
    await expect(page.locator('#admin-app')).not.toBeEmpty();
    await expect(page.locator('body')).not.toContainText('Unable to load this page');
    await expect(page.locator('body')).not.toContainText('Page not found');
    expect(new URL(page.url()).searchParams.get('preview')).toBe('1');
  }
  for(const width of [360,390,412])for(const path of ['more','announcements','announcements?edit=new','venue','pricing','maintenance','staff','faqs','settings']){
    await page.setViewportSize({width,height:844});await page.goto(preview(path));
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),path+' at '+width).toBe(true);
    if(info.project.name==='mobile'&&width===390)await page.screenshot({path:`${output}/${path.replaceAll('?','-').replaceAll('=','-')}.png`,fullPage:true});
  }
  expect(errors).toEqual([]);
});
