import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
test('campaign RLS protects drafts, validates publishing and never changes bookings or maintenance',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,phone text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.user_id',true),'')::uuid$$;grant usage on schema public,auth to authenticated,anon;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid,name text,bucket_id text);alter table storage.objects enable row level security;grant usage on schema storage to authenticated,anon;grant select,insert on storage.objects to authenticated,anon;create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;create function public.rls_auto_enable() returns event_trigger language plpgsql as $$begin end;$$;`);
  for(const f of fs.readdirSync('supabase/migrations').filter(x=>x.endsWith('.sql')).sort())await db.exec(fs.readFileSync('supabase/migrations/'+f,'utf8'));
  const owner=randomUUID(),customer=randomUUID(),staff=randomUUID();
  for(const [id,role]of[[owner,'admin'],[customer,'customer'],[staff,'staff']]){await db.query('insert into auth.users values($1,$2,$3)',[id,role+'@example.test','']);await db.query('update profiles set role=$2 where id=$1',[id,role]);}
  await db.query("insert into staff_permissions values($1,'customers')",[staff]);
  const as=async(id,role='authenticated')=>{await db.exec('reset role');await db.query("select set_config('app.user_id',$1,false)",[id||'']);await db.exec('set role '+role);};
  const scalar=async(sql,args=[])=>Object.values((await db.query(sql,args)).rows[0])[0];
  await as(owner);
  const id=randomUUID();
  await db.query("insert into announcements(id,title,message,audience_type,content_kind) values($1,'Opening news','Come play at the turf','all_customers','notice')",[id]);
  await assert.rejects(db.query('update announcements set is_draft=false where id=$1',[id]),/Complete/);
  await db.query("update announcements set placements=array['customer_home_hero'],display_start_at=now()-interval '1 hour',display_end_at=now()+interval '1 hour',is_draft=false where id=$1",[id]);
  const draft=randomUUID();await db.query("insert into announcements(id,title,message,audience_type,content_kind) values($1,'Private draft','Not ready yet','all_customers','notice')",[draft]);
  await assert.rejects(db.query("update announcements set cta_kind='external_url',cta_label='Open',cta_target='javascript:alert(1)' where id=$1",[id]),/destination/);
  await as(null,'anon');
  let payload=await scalar("select public_campaigns('customer_home_hero')");assert.equal(payload.items.length,1);assert.ok(payload.server_now);assert.equal('created_by' in payload.items[0],false);
  assert.equal((await scalar("select public_campaigns('booking_top_banner')")).items.length,0);
  assert.equal(Number(await scalar('select count(id) from announcements')),1);
  await assert.rejects(db.query('select created_by from announcements'),/permission/);
  await as(customer);assert.equal(Number(await scalar('select count(*) from announcements where id=$1',[draft])),0);
  await assert.rejects(db.query("insert into announcements(title,message,audience_type,content_kind) values('Bad','Unauthorized','all_customers','notice')"),/access|row-level/i);
  await as(staff);assert.equal(Number(await scalar('select count(*) from announcements where id=$1',[draft])),0);
  await assert.rejects(db.query("insert into announcements(title,message,audience_type,content_kind) values('Bad','Unauthorized','all_customers','notice')"),/access|row-level/i);
  await as(owner);await db.query('update announcements set is_paused=true where id=$1',[id]);
  await as(null,'anon');assert.equal((await scalar("select public_campaigns('customer_home_hero')")).items.length,0);
  await as(owner);await db.query("update announcements set is_paused=false,display_end_at=now()-interval '1 minute' where id=$1",[id]);
  await as(null,'anon');assert.equal((await scalar("select public_campaigns('customer_home_hero')")).items.length,0);
  await as(owner);assert.equal(Number(await scalar('select count(*) from maintenance_blocks')),0);assert.equal(Number(await scalar('select count(*) from bookings')),0);assert.ok(Number(await scalar("select count(*) from staff_logs where record_id=$1",[id]))>=3);
 }finally{await db.close();}
});
