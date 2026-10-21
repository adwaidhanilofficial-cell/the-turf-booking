begin;

-- Existing payment rows remain the readable projection. Events are append-only audit records.
alter table public.bookings add column notes text not null default '', add column cancellation_reason text not null default '', add column checked_in_at timestamptz;
alter table public.bookings drop constraint bookings_payment_status_check;
alter table public.bookings add constraint bookings_payment_status_check check(payment_status in ('paid','not_paid','partially_paid','refunded'));
alter table public.payments drop constraint payments_status_check;
alter table public.payments add constraint payments_status_check check(status in ('paid','refunded','pending','needs_information','rejected'));
alter table public.payments add column recorded_by uuid references public.profiles(id), add column received_by uuid references public.profiles(id), add column verified_by uuid references public.profiles(id), add column verified_at timestamptz, add column reference text not null default '', add column request_id uuid unique, add column reconciled_by uuid references public.profiles(id), add column reconciled_at timestamptz;
create unique index payment_reference_unique on public.payments(lower(btrim(reference))) where reference<>'' and status in ('paid','pending','needs_information');
create table public.payment_events(id uuid primary key default gen_random_uuid(),payment_id uuid not null references public.payments(id),booking_id uuid not null references public.bookings(id),kind text not null,amount numeric(10,2) not null default 0,actor_id uuid references public.profiles(id),request_id uuid unique,notes text not null default '',created_at timestamptz not null default now());
create index payment_events_booking on public.payment_events(booking_id,created_at);
create table public.booking_events(id uuid primary key default gen_random_uuid(),booking_id uuid not null references public.bookings(id),actor_id uuid references public.profiles(id),action text not null,reason text not null default '',before_data jsonb,after_data jsonb,created_at timestamptz not null default now());
create index booking_events_booking on public.booking_events(booking_id,created_at);
alter table public.payment_events enable row level security;
alter table public.booking_events enable row level security;
revoke all on public.payment_events,public.booking_events from anon,authenticated;
grant select on public.payment_events,public.booking_events to authenticated;
create policy payment_events_read on public.payment_events for select to authenticated using(exists(select 1 from public.bookings b where b.id=booking_id and (b.user_id=auth.uid() or private.has_permission('bookings') or private.has_permission('reports') or private.has_permission('customers'))));
create policy booking_events_read on public.booking_events for select to authenticated using(exists(select 1 from public.bookings b where b.id=booking_id and (b.user_id=auth.uid() or private.has_permission('bookings') or private.has_permission('customers'))));
insert into public.payment_events(payment_id,booking_id,kind,amount,notes,created_at) select id,booking_id,'legacy_collection',amount,'Imported from existing payment record',paid_at from public.payments where status in ('paid','refunded');
insert into public.payment_events(payment_id,booking_id,kind,amount,notes,created_at) select id,booking_id,'legacy_refund',-refund_amount,'Imported from existing refund record',coalesce(refunded_at,paid_at) from public.payments where refund_amount>0;

create function private.is_finance_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=auth.uid() and role in ('admin','manager') and not is_blocked) $$;
revoke all on function private.is_finance_admin() from public,anon,authenticated;
create function private.refresh_financial_status(bid uuid) returns void language plpgsql security definer set search_path='' as $$ declare balance numeric; charge numeric; refunded numeric;begin
 select coalesce(sum(amount-refund_amount) filter(where status in ('paid','refunded')),0),coalesce(sum(refund_amount),0) into balance,refunded from public.payments where booking_id=bid;
 select total_amount into charge from public.bookings where id=bid;
 update public.bookings set payment_status=case when balance>=charge then 'paid' when balance>0 then 'partially_paid' when refunded>0 then 'refunded' else 'not_paid' end,updated_at=now() where id=bid;
end;$$;
revoke all on function private.refresh_financial_status(uuid) from public,anon,authenticated;

create function public.record_collection(p_request uuid,p_booking uuid,p_amount numeric,p_method text,p_receiver uuid default null,p_reference text default '',p_notes text default '',p_claim boolean default false) returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bookings;p public.payments;net numeric;state text;receiver uuid:=coalesce(p_receiver,auth.uid());begin
 if auth.uid() is null or not private.has_permission('bookings') then raise exception 'Not authorized to collect payments';end if;
 if p_request is null then raise exception 'A request identifier is required';end if;
 select * into strict b from public.bookings where id=p_booking for update;
 select * into p from public.payments where request_id=p_request;
 if found then if p.booking_id<>p_booking or p.amount<>p_amount or p.recorded_by<>auth.uid() then raise exception 'Request identifier already used';end if;return to_jsonb(p);end if;
 if b.status='cancelled' then raise exception 'Cannot collect for a cancelled booking';end if;
 if p_amount is null or p_amount<=0 or p_amount<>round(p_amount,2) or p_method not in ('cash','upi','card') then raise exception 'Enter a valid amount and payment method';end if;
 if not exists(select 1 from public.profiles where id=receiver and role in ('admin','manager','staff') and not is_blocked) then raise exception 'Choose an active staff receiver';end if;
 select coalesce(sum(amount-refund_amount),0) into net from public.payments where booking_id=b.id and status in ('paid','refunded');
 if p_amount>b.total_amount-net then raise exception 'Amount exceeds the outstanding balance';end if;
 state:=case when not p_claim and (private.is_finance_admin() or (p_method='cash' and receiver=auth.uid())) then 'paid' else 'pending' end;
 insert into public.payments(booking_id,customer_id,amount,status,method,recorded_by,received_by,verified_by,verified_at,reference,request_id,notes) values(b.id,b.user_id,p_amount,state,p_method,auth.uid(),receiver,case when state='paid' then auth.uid() end,case when state='paid' then now() end,btrim(coalesce(p_reference,'')),p_request,left(coalesce(p_notes,''),4000)) returning * into p;
 insert into public.payment_events(payment_id,booking_id,kind,amount,actor_id,notes) values(p.id,b.id,case when state='paid' then 'collection' else 'submission' end,case when state='paid' then p.amount else 0 end,auth.uid(),p.notes);
 perform private.refresh_financial_status(b.id);
 insert into public.notifications(user_id,type,title,message,data) select id,'payment',case when state='paid' then 'Payment recorded' else 'Payment awaiting verification' end,b.customer_name||' · '||p.amount::text,jsonb_build_object('payment_id',p.id,'booking_id',b.id) from public.profiles where role in ('admin','manager') and not is_blocked;
 return to_jsonb(p);
end;$$;

create function public.review_payment(p_id uuid,p_decision text,p_notes text default '') returns jsonb language plpgsql security definer set search_path='' as $$ declare p public.payments;b public.bookings;net numeric;begin
 if not private.is_finance_admin() then raise exception 'Only an administrator or manager may verify payments';end if;
 select * into strict p from public.payments where id=p_id;
 select * into strict b from public.bookings where id=p.booking_id for update;
 select * into strict p from public.payments where id=p_id for update;
 if p_decision not in ('paid','rejected','needs_information') then raise exception 'Invalid verification decision';end if;
 if p.status=p_decision then return to_jsonb(p);end if;
 if p.status not in ('pending','needs_information') then raise exception 'Payment is no longer awaiting verification';end if;
 if length(btrim(p_notes))<3 then raise exception 'Record the reconciliation evidence or reason';end if;
 if p_decision='paid' then
  if b.status='cancelled' then raise exception 'Cancelled booking requires separate reconciliation';end if;
  select coalesce(sum(amount-refund_amount),0) into net from public.payments where booking_id=b.id and status in ('paid','refunded');
  if net+p.amount>b.total_amount then raise exception 'Payment exceeds the remaining balance; reconcile the duplicate submission';end if;
 end if;
 update public.payments set status=p_decision,verified_by=auth.uid(),verified_at=now() where id=p.id returning * into p;
 insert into public.payment_events(payment_id,booking_id,kind,amount,actor_id,notes) values(p.id,b.id,p_decision,case when p_decision='paid' then p.amount else 0 end,auth.uid(),p_notes);
 perform private.refresh_financial_status(b.id);
 insert into public.notifications(user_id,type,title,message,data) values(b.user_id,'payment','Payment verification updated',p_decision,jsonb_build_object('payment_id',p.id,'booking_id',b.id));
 return to_jsonb(p);
end;$$;

create function public.refund_collection(p_request uuid,p_id uuid,p_amount numeric,p_reason text) returns void language plpgsql security definer set search_path='' as $$ declare p public.payments;begin
 if not private.is_finance_admin() then raise exception 'Only an administrator or manager may record refunds';end if;
 select * into strict p from public.payments where id=p_id;
 perform 1 from public.bookings where id=p.booking_id for update;
 select * into strict p from public.payments where id=p_id for update;
 if exists(select 1 from public.payment_events where request_id=p_request and payment_id=p.id and kind='refund' and amount=-p_amount) then return;end if;
 if p_request is null or p.status not in ('paid','refunded') or p_amount is null or p_amount<=0 or p_amount>p.amount-p.refund_amount or length(btrim(p_reason))<3 then raise exception 'Check refund amount and reason';end if;
 insert into public.payment_events(payment_id,booking_id,kind,amount,actor_id,request_id,notes) values(p.id,p.booking_id,'refund',-p_amount,auth.uid(),p_request,p_reason);
 update public.payments set refund_amount=refund_amount+p_amount,refunded_at=now(),status=case when refund_amount+p_amount=amount then 'refunded' else 'paid' end where id=p.id;
 perform private.refresh_financial_status(p.booking_id);
end;$$;
create function public.reconcile_collection(p_id uuid,p_notes text) returns void language plpgsql security definer set search_path='' as $$ declare p public.payments;begin
 if not private.is_finance_admin() then raise exception 'Only an administrator or manager may confirm a handover';end if;
 select * into strict p from public.payments where id=p_id for update;
 if p.reconciled_at is not null then return;end if;
 if p.status not in ('paid','refunded') or length(btrim(p_notes))<3 then raise exception 'Record received transfer details';end if;
 update public.payments set reconciled_at=now(),reconciled_by=auth.uid() where id=p.id;
 insert into public.payment_events(payment_id,booking_id,kind,actor_id,notes) values(p.id,p.booking_id,'handover',auth.uid(),p_notes);
end;$$;

-- Keep old callers safe while all admin entry points migrate to the explicit collection flow.
create or replace function public.record_payment(p_booking uuid,p_method text default 'cash',p_refund boolean default false) returns void language plpgsql security definer set search_path='' as $$ declare b public.bookings;net numeric;begin
 if not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 if p_refund then raise exception 'Use Payment Details to record a refund with its amount and reason';end if;
 select * into strict b from public.bookings where id=p_booking for update;
 select coalesce(sum(amount-refund_amount),0) into net from public.payments where booking_id=b.id and status in ('paid','refunded');
 if net>=b.total_amount then return;end if;
 perform public.record_collection(gen_random_uuid(),b.id,b.total_amount-net,p_method,auth.uid(),'','Legacy collection action',false);
end;$$;

-- All slot mutations share a venue lock. Trigger covers older clients as well as new RPCs.
create function private.slot_lock() returns trigger language plpgsql security definer set search_path='' as $$ begin perform pg_advisory_xact_lock(hashtextextended('the-turf:slot-mutation',0));return null;end;$$;
create trigger bookings_slot_lock before insert or update or delete on public.booking_slots for each statement execute function private.slot_lock();
create trigger blocks_slot_lock before insert or update or delete on public.maintenance_blocks for each statement execute function private.slot_lock();
create function private.block_conflict_guard() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.status='active' then
 if length(btrim(new.reason))<3 then raise exception 'A block reason is required';end if;
 if exists(select 1 from public.booking_slots s where s.venue_id=new.venue_id and ((not new.is_recurring and tstzrange(new.start_at,new.end_at,'[)') && tstzrange((s.booking_date+s.start_hour*interval '1 hour') at time zone 'Asia/Kolkata',(s.booking_date+(s.start_hour+0.5)*interval '1 hour') at time zone 'Asia/Kolkata','[)')) or (new.is_recurring and s.booking_date>=(new.start_at at time zone 'Asia/Kolkata')::date and extract(dow from s.booking_date)=extract(dow from new.start_at at time zone 'Asia/Kolkata') and s.start_hour<extract(epoch from (new.end_at at time zone 'Asia/Kolkata')::time)/3600 and s.start_hour+0.5>extract(epoch from (new.start_at at time zone 'Asia/Kolkata')::time)/3600))) then raise exception 'This interval contains a booking. Cancel or reschedule it first.';end if;
 end if;return new;
end;$$;
create trigger blocks_conflict before insert or update on public.maintenance_blocks for each row execute function private.block_conflict_guard();
create function private.booking_slot_guard() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if exists(select 1 from public.maintenance_blocks m where m.venue_id=new.venue_id and m.status='active' and ((not m.is_recurring and tstzrange(m.start_at,m.end_at,'[)') && tstzrange((new.booking_date+new.start_hour*interval '1 hour') at time zone 'Asia/Kolkata',(new.booking_date+(new.start_hour+0.5)*interval '1 hour') at time zone 'Asia/Kolkata','[)')) or (m.is_recurring and new.booking_date>=(m.start_at at time zone 'Asia/Kolkata')::date and extract(dow from new.booking_date)=extract(dow from m.start_at at time zone 'Asia/Kolkata') and new.start_hour<extract(epoch from (m.end_at at time zone 'Asia/Kolkata')::time)/3600 and new.start_hour+0.5>extract(epoch from (m.start_at at time zone 'Asia/Kolkata')::time)/3600))) then raise exception 'This interval is blocked';end if;return new;
end;$$;
create trigger booking_slot_block_check before insert or update on public.booking_slots for each row execute function private.booking_slot_guard();

create function public.update_booking(p_id uuid,p_expected timestamptz,p_name text,p_players integer,p_notes text,p_date date default null,p_hours numeric[] default null,p_reason text default '') returns jsonb language plpgsql security definer set search_path='' as $$
declare b public.bookings;after_b public.bookings;v public.venue_booking_settings;r record;charge numeric:=0;n integer:=0;h numeric;begin
 if not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 perform pg_advisory_xact_lock(hashtextextended('the-turf:slot-mutation',0));
 select * into strict b from public.bookings where id=p_id for update;
 if p_expected is null or b.updated_at<>p_expected then raise exception 'This booking changed. Refresh before editing.';end if;
 if b.status not in ('confirmed','pending') then raise exception 'Only upcoming reservations can be edited';end if;
 if length(btrim(p_name)) not between 2 and 100 or p_players not between 2 and 30 or length(p_notes)>4000 then raise exception 'Check the booking details';end if;
 if p_date is not null or p_hours is not null then
  if p_date is null or p_hours is null or cardinality(p_hours)<1 or cardinality(p_hours)>48 or array_position(p_hours,null) is not null or cardinality(p_hours)<>(select count(distinct x) from unnest(p_hours)x) or length(btrim(p_reason))<3 then raise exception 'Choose slots and give a rescheduling reason';end if;
  select * into strict v from public.venue_booking_settings where venue_id=b.venue_id;
  select array_agg(x order by x) into p_hours from unnest(p_hours)x;
  if exists(select 1 from (select x,lag(x) over(order by x) prev from unnest(p_hours)x) q where prev is not null and x-prev<>v.slot_duration_minutes/60.0) then raise exception 'Choose consecutive slots';end if;
  delete from public.booking_slots where booking_id=b.id;
  for r in select * from public.get_available_slots(p_date) where start_hour=any(p_hours) loop
   if not r.available then raise exception 'A selected slot is no longer available';end if;charge:=charge+r.price;n:=n+1;
  end loop;
  if n<>cardinality(p_hours) then raise exception 'Choose available opening hours';end if;
  foreach h in array p_hours loop insert into public.booking_slots(venue_id,booking_date,start_hour,booking_id) select b.venue_id,p_date,x,b.id from generate_series(h,h+v.slot_duration_minutes/60.0-0.5,0.5)x;end loop;
  update public.bookings set booking_date=p_date,hours=p_hours,total_amount=charge,duration_minutes=n*v.slot_duration_minutes,slot_duration_minutes=v.slot_duration_minutes where id=b.id;
 end if;
 update public.bookings set customer_name=btrim(p_name),players=p_players,notes=p_notes,updated_at=clock_timestamp() where id=b.id returning * into after_b;
 perform private.refresh_financial_status(b.id);
 insert into public.booking_events(booking_id,actor_id,action,reason,before_data,after_data) values(b.id,auth.uid(),case when p_date is null then 'edit' else 'reschedule' end,p_reason,to_jsonb(b),to_jsonb(after_b));
 insert into public.notifications(user_id,type,title,message,data) values(b.user_id,'booking','Booking updated','Your reservation details have changed.',jsonb_build_object('booking_id',b.id));
 return (select to_jsonb(x) from public.bookings x where id=b.id);
end;$$;
create function public.cancel_reservation(p_id uuid,p_reason text) returns void language plpgsql security definer set search_path='' as $$ declare b public.bookings;begin
 if not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 perform pg_advisory_xact_lock(hashtextextended('the-turf:slot-mutation',0));
 select * into strict b from public.bookings where id=p_id for update;
 if b.status='cancelled' then return;end if;
 if length(btrim(p_reason))<3 then raise exception 'A cancellation reason is required';end if;
 update public.bookings set status='cancelled',cancellation_reason=p_reason,cancelled_at=now(),updated_at=clock_timestamp() where id=b.id;
 delete from public.booking_slots where booking_id=b.id;
 insert into public.booking_events(booking_id,actor_id,action,reason,before_data) values(b.id,auth.uid(),'cancel',p_reason,to_jsonb(b));
 insert into public.notifications(user_id,type,title,message,data) values(b.user_id,'cancellation','Booking cancelled',p_reason,jsonb_build_object('booking_id',b.id));
end;$$;
create function public.check_in_reservation(p_id uuid) returns jsonb language plpgsql security definer set search_path='' as $$ declare b public.bookings;begin
 if not (private.has_permission('bookings') or private.has_permission('scanner')) then raise exception 'Not authorized';end if;
 select * into strict b from public.bookings where id=p_id for update;
 if b.checked_in_at is not null then return to_jsonb(b);end if;
 if b.status<>'confirmed' or b.booking_date<>(now() at time zone 'Asia/Kolkata')::date or (b.booking_date+(b.hours[cardinality(b.hours)]+b.slot_duration_minutes/60.0)*interval '1 hour') at time zone 'Asia/Kolkata'<now() then raise exception 'Only a current confirmed booking can be checked in';end if;
 update public.bookings set status='live',checked_in_at=now(),updated_at=clock_timestamp() where id=b.id returning * into b;
 insert into public.booking_events(booking_id,actor_id,action) values(b.id,auth.uid(),'check_in');return to_jsonb(b);
end;$$;

do $$ declare fn text;begin foreach fn in array array['record_collection(uuid,uuid,numeric,text,uuid,text,text,boolean)','review_payment(uuid,text,text)','refund_collection(uuid,uuid,numeric,text)','reconcile_collection(uuid,text)','update_booking(uuid,timestamptz,text,integer,text,date,numeric[],text)','cancel_reservation(uuid,text)','check_in_reservation(uuid)'] loop execute 'revoke all on function public.'||fn||' from public,anon';execute 'grant execute on function public.'||fn||' to authenticated';end loop;end $$;
revoke all on function private.slot_lock(),private.block_conflict_guard(),private.booking_slot_guard() from public,anon,authenticated;

-- A legacy status endpoint cannot bypass cancellation reasons or secure check-in.
create or replace function public.set_booking_status(p_id uuid,p_status text) returns void language plpgsql security definer set search_path='' as $$ declare b public.bookings;begin
 if not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 if p_status='live' then perform public.check_in_reservation(p_id);return;end if;
 if p_status='cancelled' then raise exception 'Use cancellation with a reason';end if;
 select * into strict b from public.bookings where id=p_id for update;
 if p_status<>'completed' or b.status not in ('confirmed','live') or (b.booking_date+(b.hours[cardinality(b.hours)]+b.slot_duration_minutes/60.0)*interval '1 hour') at time zone 'Asia/Kolkata'>now() then raise exception 'Only ended bookings can be completed';end if;
 update public.bookings set status='completed',updated_at=clock_timestamp() where id=p_id;
 insert into public.booking_events(booking_id,actor_id,action) values(p_id,auth.uid(),'completed');
end;$$;

create function public.update_customer_details(p_id uuid,p_name text,p_email text,p_address text,p_pin text) returns void language plpgsql security definer set search_path='' as $$ begin
 if not private.has_permission('customers') then raise exception 'Not authorized';end if;
 if not exists(select 1 from public.profiles where id=p_id and role='customer') then raise exception 'Customer unavailable';end if;
 if length(btrim(coalesce(p_name,''))) not between 2 and 100 or length(coalesce(p_address,''))>250 or (coalesce(p_pin,'')<>'' and p_pin!~'^[1-9][0-9]{5}$') or (coalesce(p_email,'')<>'' and (length(p_email)>254 or p_email!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')) then raise exception 'Check name, email, address and PIN';end if;
 update public.profiles set full_name=btrim(p_name),email=coalesce(p_email,''),address=coalesce(p_address,''),pin_code=coalesce(p_pin,''),updated_at=clock_timestamp() where id=p_id;
 insert into public.staff_logs(action,record_id) values('customer details updated',p_id::text);
end;$$;

create function public.lookup_booking_reference(p_reference text) returns jsonb language plpgsql security definer set search_path='' as $$ declare bid uuid;matches integer;begin
 if not (private.has_permission('scanner') or private.has_permission('bookings')) then raise exception 'Not authorized';end if;
 p_reference:=lower(btrim(p_reference));
 if p_reference!~'^[0-9a-f-]{8,36}$' then raise exception 'Enter a full booking UUID or the eight-character booking reference';end if;
 select count(*),min(id::text)::uuid into matches,bid from public.bookings where id::text=p_reference or replace(left(id::text,8),'-','')=p_reference;
 if matches<>1 then raise exception 'Booking not found or reference ambiguous. Use the complete QR code.';end if;
 return public.scan_booking(bid);
end;$$;

-- Permission-management delegation must never allow a staff account to promote itself.
create function private.is_access_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin' and not is_blocked) $$;
revoke all on function private.is_access_admin() from public,anon;grant execute on function private.is_access_admin() to authenticated;
drop policy staff_manage on public.staff_permissions;
create policy staff_manage on public.staff_permissions for all to authenticated using(private.is_access_admin()) with check(private.is_access_admin());
create or replace function public.manage_profile(p_id uuid,p_role text default null,p_blocked boolean default null) returns void language plpgsql security definer set search_path='' as $$ declare p public.profiles;begin
 select * into strict p from public.profiles where id=p_id for update;
 if p_id=auth.uid() then raise exception 'You cannot change your own access';end if;
 if p_role is not null and not private.is_access_admin() then raise exception 'Only an administrator may change roles';end if;
 if p_blocked is not null and not (private.is_access_admin() or (p.role='customer' and private.has_permission('customers'))) then raise exception 'Not authorized';end if;
 update public.profiles set role=coalesce(p_role,role),is_blocked=coalesce(p_blocked,is_blocked),updated_at=clock_timestamp() where id=p_id;
 insert into public.staff_logs(action,record_id) values('profile access changed',p_id::text);
end;$$;

create table public.faqs(id uuid primary key default gen_random_uuid(),question text not null check(length(question) between 3 and 250),answer text not null check(length(answer) between 3 and 4000),position integer not null default 0,is_published boolean not null default false,updated_at timestamptz not null default now());
alter table public.faqs enable row level security;revoke all on public.faqs from anon,authenticated;grant select on public.faqs to anon,authenticated;grant insert,update,delete on public.faqs to authenticated;
create policy faq_read on public.faqs for select to anon,authenticated using(is_published or private.has_permission('venue'));
create policy faq_manage on public.faqs for all to authenticated using(private.has_permission('venue')) with check(private.has_permission('venue'));

alter table public.notifications add column event_key text;
create unique index notification_event_unique on public.notifications(user_id,event_key) where event_key is not null;
create function public.refresh_operational_notifications() returns void language plpgsql security definer set search_path='' as $$ begin
 if not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 insert into public.notifications(user_id,type,title,message,data,event_key)
 select auth.uid(),'booking','Booking starting soon',b.customer_name,jsonb_build_object('booking_id',b.id),'soon:'||b.id||':'||b.booking_date||':'||b.hours[1]
 from public.bookings b where b.status='confirmed' and (b.booking_date+b.hours[1]*interval '1 hour') at time zone 'Asia/Kolkata' between now() and now()+interval '30 minutes' on conflict do nothing;
 insert into public.notifications(user_id,type,title,message,data,event_key)
 select auth.uid(),'payment','Payment overdue',b.customer_name,jsonb_build_object('booking_id',b.id),'due:'||b.id
 from public.bookings b where b.status<>'cancelled' and (b.booking_date+(b.hours[cardinality(b.hours)]+b.slot_duration_minutes/60.0)*interval '1 hour') at time zone 'Asia/Kolkata'<now() and b.total_amount>(select coalesce(sum(p.amount-p.refund_amount),0) from public.payments p where p.booking_id=b.id and p.status in ('paid','refunded')) on conflict do nothing;
end;$$;
create function private.notify_maintenance() returns trigger language plpgsql security definer set search_path='' as $$ begin
 if new.status='active' then insert into public.notifications(user_id,type,title,message,data,event_key) select id,'maintenance','Maintenance scheduled',new.reason,jsonb_build_object('maintenance_id',new.id),'block:'||new.id from public.profiles where role in ('admin','manager') and not is_blocked on conflict do nothing;end if;return new;
end;$$;
create trigger maintenance_notice after insert on public.maintenance_blocks for each row execute function private.notify_maintenance();
revoke all on function private.notify_maintenance() from public,anon,authenticated;
alter table public.profiles add column tags text[] not null default '{}';
create function public.set_customer_tags(p_id uuid,p_tags text[]) returns void language plpgsql security definer set search_path='' as $$ begin
 if not private.has_permission('customers') then raise exception 'Not authorized';end if;
 if p_tags is null or cardinality(p_tags)>10 or exists(select 1 from unnest(p_tags)t where t is null or length(btrim(t)) not between 1 and 30) then raise exception 'Use up to ten short tags';end if;
 update public.profiles set tags=p_tags,updated_at=clock_timestamp() where id=p_id and role='customer';
 if not found then raise exception 'Customer unavailable';end if;
 insert into public.staff_logs(action,record_id) values('customer tags updated',p_id::text);
end;$$;
create function public.customer_communications(p_id uuid) returns setof public.notifications language plpgsql stable security definer set search_path='' as $$ begin
 if not private.has_permission('customers') or not exists(select 1 from public.profiles where id=p_id and role='customer') then raise exception 'Not authorized';end if;
 return query select * from public.notifications where user_id=p_id order by created_at desc;
end;$$;
revoke all on function public.set_customer_tags(uuid,text[]),public.customer_communications(uuid) from public,anon;
grant execute on function public.set_customer_tags(uuid,text[]),public.customer_communications(uuid) to authenticated;
do $$ declare fn text;begin foreach fn in array array['update_customer_details(uuid,text,text,text,text)','lookup_booking_reference(text)','refresh_operational_notifications()'] loop execute 'revoke all on function public.'||fn||' from public,anon';execute 'grant execute on function public.'||fn||' to authenticated';end loop;end $$;
create function public.configure_staff_access(p_id uuid,p_role text,p_permissions text[]) returns void language plpgsql security definer set search_path='' as $$ begin
 if not private.is_access_admin() then raise exception 'Only an administrator may configure staff access';end if;
 if p_id=auth.uid() then raise exception 'You cannot change your own access';end if;
 if p_role is null or p_role not in ('customer','staff','manager','admin','scanner_operator') or p_permissions is null or exists(select 1 from unnest(p_permissions)p where p is null or p not in ('bookings','scanner','reports','pricing','customers','maintenance','venue','staff_management')) then raise exception 'Invalid role or permissions';end if;
 perform 1 from public.profiles where id=p_id for update;if not found then raise exception 'Account unavailable';end if;
 update public.profiles set role=p_role,updated_at=clock_timestamp() where id=p_id;
 delete from public.staff_permissions where user_id=p_id;
 if p_role<>'customer' then insert into public.staff_permissions(user_id,permission) select p_id,p from (select distinct unnest(p_permissions)p)s;end if;
 insert into public.staff_logs(action,record_id) values('staff access configured',p_id::text);
end;$$;
revoke all on function public.configure_staff_access(uuid,text,text[]) from public,anon;
grant execute on function public.configure_staff_access(uuid,text,text[]) to authenticated;
commit;
