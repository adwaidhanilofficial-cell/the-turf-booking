begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon;
create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '', phone text not null default '', email text not null default '', address text not null default '', pin_code text not null default '', avatar_url text,
 role text not null default 'customer' check(role in ('customer','manager','admin','staff','scanner_operator')), is_blocked boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.staff_permissions(user_id uuid references public.profiles(id) on delete cascade,permission text check(permission in ('bookings','scanner','reports','pricing','customers','maintenance','venue','staff_management')),primary key(user_id,permission));
create function private.has_permission(wanted text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.profiles p where p.id=(select auth.uid()) and not p.is_blocked and (p.role in ('admin','manager') or (p.role='scanner_operator' and wanted='scanner') or (p.role='staff' and exists(select 1 from public.staff_permissions sp where sp.user_id=p.id and sp.permission=wanted))));
$$;
revoke all on function private.has_permission(text) from public;
grant execute on function private.has_permission(text) to authenticated,anon;
create function private.new_profile() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.profiles(id,email,phone) values(new.id,coalesce(new.email,''),coalesce(new.phone,''));return new;end;$$;
create trigger new_profile after insert on auth.users for each row execute function private.new_profile();
insert into public.profiles(id,email,phone) select id,coalesce(email,''),coalesce(phone,'') from auth.users on conflict do nothing;
create function private.touch_updated() returns trigger language plpgsql set search_path='' as $$ begin new.updated_at=now();return new;end;$$;
create table public.venues(id text primary key references public.venue_settings(id),name text not null,address text not null default '',phone text not null default '',email text not null default '',latitude numeric check(latitude between -90 and 90),longitude numeric check(longitude between -180 and 180),maps_url text,timezone text not null default 'Asia/Kolkata',features text[] not null default '{}',created_at timestamptz default now(),updated_at timestamptz default now());
insert into public.venues(id,name,address,latitude,longitude,maps_url) values('the-turf','The Turf','Panchayath Ground, Kannambra, Kerala 678686',10.6167335,76.4614601,'https://maps.app.goo.gl/TvWZdLjMohdovqy58');
create table public.venue_hours(venue_id text references public.venues(id),day_of_week integer check(day_of_week between 0 and 6),enabled boolean not null default true,open_time time not null,close_time time not null,primary key(venue_id,day_of_week),check(close_time>open_time));
insert into public.venue_hours select 'the-turf',i,true,'06:00'::time,'23:00'::time from generate_series(0,6)i;
create table public.pricing_rules(id uuid primary key default gen_random_uuid(),venue_id text not null references public.venues(id),name text not null,start_time time not null,end_time time not null,price_per_hour numeric(10,2) not null check(price_per_hour>0),enabled boolean not null default true,priority integer not null default 0,check(end_time>start_time));
insert into public.pricing_rules(venue_id,name,start_time,end_time,price_per_hour) values('the-turf','Morning','06:00','12:00',500),('the-turf','Evening','12:00','18:00',500),('the-turf','Night','18:00','24:00',500);
create table public.venue_booking_settings(venue_id text primary key references public.venues(id),slot_duration_minutes integer not null default 60 check(slot_duration_minutes in (30,60,90,120)),advance_booking_days integer not null default 60 check(advance_booking_days between 1 and 365),weekend_enabled boolean not null default false,weekend_surcharge numeric(10,2) not null default 0 check(weekend_surcharge>=0),peak_enabled boolean not null default false,peak_start time not null default '18:00',peak_end time not null default '22:00',peak_price numeric(10,2) not null default 500 check(peak_price>0),check(peak_end>peak_start));
insert into public.venue_booking_settings(venue_id) values('the-turf');
create table public.maintenance_blocks(id uuid primary key default gen_random_uuid(),venue_id text not null references public.venues(id),start_at timestamptz not null,end_at timestamptz not null,reason text not null,notes text not null default '',is_recurring boolean not null default false,status text not null default 'active' check(status in ('active','cancelled')),created_by uuid default auth.uid() references public.profiles(id),created_at timestamptz default now(),updated_at timestamptz default now(),check(end_at>start_at));
create index maintenance_venue_time on public.maintenance_blocks(venue_id,start_at,end_at);
create table public.venue_gallery(id uuid primary key default gen_random_uuid(),venue_id text not null references public.venues(id),storage_path text not null unique,position integer not null default 0,created_at timestamptz default now());
alter table public.bookings add column status text not null default 'confirmed' check(status in ('pending','confirmed','live','completed','cancelled')),add column payment_status text not null default 'not_paid' check(payment_status in ('paid','not_paid','refunded')),add column payment_method text not null default 'pay_at_venue',add column duration_minutes integer not null default 60,add column slot_duration_minutes integer not null default 60,add column created_by uuid references public.profiles(id),add column updated_at timestamptz default now(),add column cancelled_at timestamptz;
alter table public.bookings add constraint booking_profile_fk foreign key(user_id) references public.profiles(id);
create index bookings_date_status on public.bookings(booking_date,status);
create index bookings_payment on public.bookings(payment_status);
create table public.payments(id uuid primary key default gen_random_uuid(),booking_id uuid not null references public.bookings(id),customer_id uuid not null references public.profiles(id),amount numeric(10,2) not null check(amount>=0),status text not null check(status in ('paid','refunded')),method text not null,paid_at timestamptz not null default now(),refund_amount numeric(10,2) not null default 0 check(refund_amount>=0 and refund_amount<=amount),refunded_at timestamptz,notes text not null default '',created_at timestamptz default now());
create index payments_booking on public.payments(booking_id);create index payments_customer on public.payments(customer_id);
create table public.gameplay_photos(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),booking_id uuid references public.bookings(id),storage_path text not null unique,caption text,uploaded_by uuid not null default auth.uid() references public.profiles(id),created_at timestamptz default now());
create index photos_customer on public.gameplay_photos(customer_id);
create table public.admin_customer_notes(id uuid primary key default gen_random_uuid(),customer_id uuid not null references public.profiles(id),author_id uuid not null default auth.uid() references public.profiles(id),note text not null check(length(note) between 1 and 4000),created_at timestamptz default now(),updated_at timestamptz default now());
create index notes_customer on public.admin_customer_notes(customer_id);
create table public.reviews(id uuid primary key default gen_random_uuid(),customer_id uuid not null default auth.uid() references public.profiles(id),booking_id uuid not null unique references public.bookings(id),rating integer not null check(rating between 1 and 5),review_text text not null,admin_reply text,created_at timestamptz default now());
create index reviews_customer on public.reviews(customer_id);
create table public.announcements(id uuid primary key default gen_random_uuid(),title text not null,message text not null,audience_type text not null check(audience_type in ('all_customers','upcoming_customers','selected_customers')),created_by uuid not null default auth.uid() references public.profiles(id),published_at timestamptz,created_at timestamptz default now());
create table public.announcement_recipients(announcement_id uuid references public.announcements(id) on delete cascade,customer_id uuid references public.profiles(id),primary key(announcement_id,customer_id));
create table public.notifications(id uuid primary key default gen_random_uuid(),user_id uuid not null references public.profiles(id),type text not null,title text not null,message text not null,data jsonb not null default '{}',read_at timestamptz,created_at timestamptz default now());
create index notifications_owner_time on public.notifications(user_id,created_at desc);
create table public.support_settings(id boolean primary key default true check(id),support_phone text not null default '',support_email text not null default '',whatsapp_number text not null default '',help_message text not null default '',updated_by uuid references public.profiles(id),updated_at timestamptz default now());
insert into public.support_settings(id) values(true);
create table public.policy_documents(slug text primary key,title text not null,content text not null default '',version integer not null default 1,is_published boolean not null default false,updated_by uuid references public.profiles(id),updated_at timestamptz default now(),published_at timestamptz);
insert into public.policy_documents(slug,title) values('terms-and-conditions','Terms & Conditions'),('privacy-policy','Privacy Policy'),('cancellation-policy','Cancellation Policy'),('refund-policy','Refund Policy');
create table public.exports(id uuid primary key default gen_random_uuid(),requested_by uuid not null default auth.uid() references public.profiles(id),export_type text not null,format text not null check(format in ('csv','xlsx','pdf')),from_date date,to_date date,status text not null default 'pending' check(status in ('pending','completed','failed')),storage_path text,created_at timestamptz default now());
create table public.staff_invites(id uuid primary key default gen_random_uuid(),email text not null,role text not null check(role in ('staff','manager','scanner_operator')),permissions text[] not null default '{}',status text not null default 'pending' check(status in ('pending','accepted','revoked')),created_by uuid not null default auth.uid() references public.profiles(id),created_at timestamptz default now());
create unique index staff_invite_pending on public.staff_invites(lower(email)) where status='pending';
create table public.staff_logs(id uuid primary key default gen_random_uuid(),actor_id uuid default auth.uid() references public.profiles(id),action text not null,record_id text,created_at timestamptz default now());
create table public.qr_scans(id uuid primary key default gen_random_uuid(),booking_id uuid references public.bookings(id),scanned_by uuid not null default auth.uid() references public.profiles(id),result text not null,created_at timestamptz default now());
-- Explicit table privileges plus RLS. Profile role/block changes only through guarded RPC.
do $$ declare t text; begin foreach t in array array['profiles','staff_permissions','venues','venue_hours','pricing_rules','venue_booking_settings','maintenance_blocks','venue_gallery','payments','gameplay_photos','admin_customer_notes','reviews','announcements','announcement_recipients','notifications','support_settings','policy_documents','exports','staff_invites','staff_logs','qr_scans'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from anon, authenticated',t);execute format('grant select,insert,update,delete on public.%I to authenticated',t);end loop;end $$;
revoke insert,update,delete on public.profiles from authenticated;
grant update(full_name,phone,email,address,pin_code,avatar_url) on public.profiles to authenticated;
create policy profile_read on public.profiles for select to authenticated using(id=(select auth.uid()) or private.has_permission('customers') or private.has_permission('staff_management') or private.has_permission('bookings') or private.has_permission('reports'));
create policy profile_edit on public.profiles for update to authenticated using(id=(select auth.uid()) or private.has_permission('customers')) with check(id=(select auth.uid()) or private.has_permission('customers'));
create policy staff_read on public.staff_permissions for select to authenticated using(user_id=(select auth.uid()) or private.has_permission('staff_management'));
create policy staff_manage on public.staff_permissions for all to authenticated using(private.has_permission('staff_management')) with check(private.has_permission('staff_management'));
do $$ declare pair text[];begin foreach pair slice 1 in array array[['venues','venue'],['venue_hours','venue'],['venue_gallery','venue'],['pricing_rules','pricing'],['venue_booking_settings','pricing'],['support_settings','venue']] loop execute format('grant select on public.%I to anon',pair[1]);execute format('create policy public_read on public.%I for select to anon,authenticated using(true)',pair[1]);execute format('create policy admin_manage on public.%I for all to authenticated using(private.has_permission(%L)) with check(private.has_permission(%L))',pair[1],pair[2],pair[2]);end loop;end $$;
create policy maintenance_manage on public.maintenance_blocks for all to authenticated using(private.has_permission('maintenance')) with check(private.has_permission('maintenance'));
create policy booking_staff_read on public.bookings for select to authenticated using(private.has_permission('bookings') or private.has_permission('reports') or private.has_permission('customers') or private.has_permission('scanner'));
create policy payments_read on public.payments for select to authenticated using(customer_id=(select auth.uid()) or private.has_permission('reports') or private.has_permission('bookings') or private.has_permission('customers'));
revoke insert,update,delete on public.payments from authenticated;
create policy photos_read on public.gameplay_photos for select to authenticated using(customer_id=(select auth.uid()) or private.has_permission('customers'));
create policy photos_upload on public.gameplay_photos for insert to authenticated with check(customer_id=(select auth.uid()) and uploaded_by=(select auth.uid()) and exists(select 1 from public.profiles where id=(select auth.uid()) and role='customer' and not is_blocked) and (booking_id is null or exists(select 1 from public.bookings where id=booking_id and user_id=(select auth.uid()))) and split_part(storage_path,'/',1)=(select auth.uid())::text);
create policy photos_delete on public.gameplay_photos for delete to authenticated using(customer_id=(select auth.uid()) or private.has_permission('customers'));
create policy notes_staff_only on public.admin_customer_notes for all to authenticated using(private.has_permission('customers')) with check(private.has_permission('customers'));
create policy review_read on public.reviews for select to authenticated using(customer_id=(select auth.uid()) or private.has_permission('customers'));
create policy review_create on public.reviews for insert to authenticated with check(customer_id=(select auth.uid()) and exists(select 1 from public.bookings where id=booking_id and user_id=(select auth.uid()) and status='completed'));
create policy review_reply on public.reviews for update to authenticated using(private.has_permission('customers')) with check(private.has_permission('customers'));
revoke update on public.reviews from authenticated;grant update(admin_reply) on public.reviews to authenticated;
do $$ declare pair text[];begin foreach pair slice 1 in array array[['announcements','customers'],['announcement_recipients','customers'],['staff_invites','staff_management'],['exports','reports']] loop execute format('create policy permitted on public.%I for all to authenticated using(private.has_permission(%L)) with check(private.has_permission(%L))',pair[1],pair[2],pair[2]);end loop;end $$;
create policy notifications_own on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
revoke insert,delete,update on public.notifications from authenticated;grant update(read_at) on public.notifications to authenticated;
grant select on public.policy_documents to anon;
create policy policies_read on public.policy_documents for select to anon,authenticated using(is_published or private.has_permission('venue'));
create policy policies_manage on public.policy_documents for all to authenticated using(private.has_permission('venue')) with check(private.has_permission('venue'));
create policy logs_read on public.staff_logs for select to authenticated using(private.has_permission('staff_management') or private.has_permission('reports'));
create policy scans_read on public.qr_scans for select to authenticated using(private.has_permission('scanner') or private.has_permission('reports'));
revoke insert,update,delete on public.staff_logs,public.qr_scans from authenticated;
create function public.my_access() returns jsonb language sql stable security invoker set search_path='' as $$ select jsonb_build_object('profile',to_jsonb(p),'permissions',(select coalesce(jsonb_agg(permission),'[]') from public.staff_permissions where user_id=auth.uid())) from public.profiles p where p.id=auth.uid() $$;
revoke all on function public.my_access() from public;grant execute on function public.my_access() to authenticated;
create function public.manage_profile(p_id uuid,p_role text default null,p_blocked boolean default null) returns void language plpgsql security definer set search_path='' as $$ begin
 if p_role is not null and not private.has_permission('staff_management') then raise exception 'Not authorized';end if;
 if p_blocked is not null and not private.has_permission('customers') then raise exception 'Not authorized';end if;
 if p_id=auth.uid() then raise exception 'You cannot change your own access';end if;
 update public.profiles set role=coalesce(p_role,role),is_blocked=coalesce(p_blocked,is_blocked),updated_at=now() where id=p_id;
 insert into public.staff_logs(action,record_id) values('profile access changed',p_id::text);
 end;$$;
revoke all on function public.manage_profile(uuid,text,boolean) from public;grant execute on function public.manage_profile(uuid,text,boolean) to authenticated;
create function public.record_payment(p_booking uuid,p_method text default 'cash',p_refund boolean default false) returns void language plpgsql security definer set search_path='' as $$ declare b public.bookings;begin
 if not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 select * into strict b from public.bookings where id=p_booking for update;
 if p_refund then
 if b.payment_status<>'paid' then raise exception 'Booking is not paid';end if;
 update public.payments set status='refunded',refund_amount=amount,refunded_at=now() where booking_id=b.id and status='paid';
 update public.bookings set payment_status='refunded' where id=b.id;
 else
 if b.payment_status='paid' then return;end if;
 insert into public.payments(booking_id,customer_id,amount,status,method) values(b.id,b.user_id,b.total_amount,'paid',p_method);
 update public.bookings set payment_status='paid' where id=b.id;
 end if;
 insert into public.notifications(user_id,type,title,message) values(b.user_id,'payment','Payment updated','The venue updated your booking payment.');
 insert into public.staff_logs(action,record_id) values('payment updated',b.id::text);
 end;$$;
revoke all on function public.record_payment(uuid,text,boolean) from public;grant execute on function public.record_payment(uuid,text,boolean) to authenticated;
create function public.set_booking_status(p_id uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$ declare b public.bookings;begin
 select * into strict b from public.bookings where id=p_id for update;
 if not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 if b.status='cancelled' and p_status<>'cancelled' then raise exception 'Create a new booking to restore cancelled slots';end if;
 update public.bookings set status=p_status,cancelled_at=case when p_status='cancelled' then now() else cancelled_at end where id=p_id;
 if p_status='cancelled' then delete from public.booking_slots where booking_id=p_id;end if;
 insert into public.notifications(user_id,type,title,message) values(b.user_id,'booking','Booking updated','Your booking status is now '||p_status||'.');
 insert into public.staff_logs(action,record_id) values('booking '||p_status,p_id::text);
 end;$$;
revoke all on function public.set_booking_status(uuid,text) from public;grant execute on function public.set_booking_status(uuid,text) to authenticated;
create function public.scan_booking(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$ declare b public.bookings;begin
 if not private.has_permission('scanner') then raise exception 'Not authorized';end if;
 select * into strict b from public.bookings where id=p_id;
 insert into public.qr_scans(booking_id,result) values(b.id,case when b.status='cancelled' then 'cancelled' else 'verified' end);
 return to_jsonb(b);end;$$;
revoke all on function public.scan_booking(uuid) from public;grant execute on function public.scan_booking(uuid) to authenticated;
create function public.publish_announcement(p_id uuid,p_recipients uuid[] default '{}') returns void language plpgsql security definer set search_path='' as $$ declare a public.announcements;begin
 if not private.has_permission('customers') then raise exception 'Not authorized';end if;
 select * into strict a from public.announcements where id=p_id for update;
 if a.published_at is not null then return;end if;
 insert into public.announcement_recipients select a.id,p.id from public.profiles p where p.role='customer' and not p.is_blocked and (a.audience_type='all_customers' or (a.audience_type='selected_customers' and p.id=any(p_recipients)) or (a.audience_type='upcoming_customers' and exists(select 1 from public.bookings b where b.user_id=p.id and b.booking_date>=current_date and b.status='confirmed'))) on conflict do nothing;
 insert into public.notifications(user_id,type,title,message) select customer_id,'announcement',a.title,a.message from public.announcement_recipients where announcement_id=a.id;
 update public.announcements set published_at=now() where id=a.id;end;$$;
revoke all on function public.publish_announcement(uuid,uuid[]) from public;grant execute on function public.publish_announcement(uuid,uuid[]) to authenticated;
-- Image uploads remain private for customers; only venue photographs are public.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('avatars','avatars',false,5242880,array['image/jpeg','image/png','image/webp']),('gameplay-photos','gameplay-photos',false,10485760,array['image/jpeg','image/png','image/webp']),('venue-gallery','venue-gallery',true,10485760,array['image/jpeg','image/png','image/webp']),('exports','exports',false,52428800,array['text/csv','application/pdf','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);
create policy image_read on storage.objects for select to authenticated using((bucket_id in ('avatars','gameplay-photos') and ((storage.foldername(name))[1]=auth.uid()::text or private.has_permission('customers'))) or (bucket_id='venue-gallery') or (bucket_id='exports' and private.has_permission('reports')));
create policy image_insert on storage.objects for insert to authenticated with check((bucket_id='avatars' and (storage.foldername(name))[1]=auth.uid()::text) or (bucket_id='gameplay-photos' and (storage.foldername(name))[1]=auth.uid()::text and exists(select 1 from public.profiles where id=auth.uid() and role='customer' and not is_blocked)) or (bucket_id='venue-gallery' and private.has_permission('venue')) or (bucket_id='exports' and private.has_permission('reports') and (storage.foldername(name))[1]=auth.uid()::text));
create policy image_delete on storage.objects for delete to authenticated using((bucket_id in ('avatars','gameplay-photos') and ((storage.foldername(name))[1]=auth.uid()::text or private.has_permission('customers'))) or (bucket_id='venue-gallery' and private.has_permission('venue')) or (bucket_id='exports' and private.has_permission('reports')));
commit;
