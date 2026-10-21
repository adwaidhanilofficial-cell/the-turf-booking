begin;
alter table public.bookings add column booking_source text not null default 'public' check (booking_source in ('public','admin'));
update public.bookings set booking_source='admin' where created_by is not null and created_by<>user_id;
create index bookings_phone_created_public on public.bookings(phone,created_at) where booking_source='public' and status in ('confirmed','live','completed');
create function private.normalize_mobile(value text) returns text language sql immutable set search_path='' as $$
 select case when n ~ '^91[6-9][0-9]{9}$' then substring(n from 3) else n end from (select regexp_replace(value,'[[:space:]()+-]','','g') n) normalized;
$$;
revoke all on function private.normalize_mobile(text) from public,anon,authenticated;
create or replace function public.create_booking(p_id uuid,p_date date,p_hours numeric[],p_name text,p_phone text,p_email text,p_players integer,p_location text,p_customer uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=coalesce(p_customer,auth.uid());b public.bookings;v public.venue_booking_settings;slot record;h numeric;price numeric:=0;cnt integer:=0; public_booking boolean; used integer; day_start timestamptz := ((statement_timestamp() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata');
begin
 if auth.uid() is null then raise exception 'Booking session unavailable. Please try again.';end if;
 p_phone := private.normalize_mobile(p_phone);
 if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a valid Indian mobile number'; end if;
 public_booking := not (p_customer is not null and private.has_permission('bookings'));
 perform pg_advisory_xact_lock(hashtextextended('public-booking-mobile:'||p_phone,0));
 if p_customer is not null and p_customer<>auth.uid() and not private.has_permission('bookings') then raise exception 'Not authorized';end if;
 if not exists(select 1 from public.profiles where id=owner_id and not is_blocked) then raise exception 'This account cannot make bookings';end if;
 perform pg_advisory_xact_lock(hashtextextended('the-turf:'||p_date::text,0));
 select * into b from public.bookings where id=p_id;
 if found then if b.user_id<>owner_id then raise exception 'Invalid request';end if;return to_jsonb(b);end if;
 if p_id is null or p_hours is null or cardinality(p_hours)<1 or cardinality(p_hours)>48 or array_position(p_hours,null) is not null or cardinality(p_hours)<>(select count(distinct x) from unnest(p_hours)x) then raise exception 'Select valid slots';end if;
 if char_length(btrim(coalesce(p_name,''))) not between 2 and 100 or p_phone!~'^[6-9][0-9]{9}$' or p_phone is null or char_length(btrim(coalesce(p_location,''))) not between 3 and 250 or (p_location~'^[0-9]+$' and p_location!~'^[1-9][0-9]{5}$') or p_players is null or p_players not between 2 and 30 then raise exception 'Please check your customer details';end if;
 if nullif(p_email,'') is not null and (length(p_email)>254 or p_email!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') then raise exception 'Enter a valid email';end if;
 select * into strict v from public.venue_booking_settings where venue_id='the-turf';
 for slot in select * from public.get_available_slots(p_date) where start_hour=any(p_hours) loop
 if not slot.available then raise exception 'One of those slots is no longer available';end if;
 price=price+slot.price;cnt=cnt+1;end loop;
 if cnt<>cardinality(p_hours) then raise exception 'Slot settings changed. Please choose your slots again.';end if;
 select array_agg(x order by x) into p_hours from unnest(p_hours)x;
 if exists(select 1 from (select x,lag(x) over(order by x) prev from unnest(p_hours)x) q where prev is not null and x-prev<>v.slot_duration_minutes/60.0) then raise exception 'Choose consecutive available slots';end if;
 if public_booking then
  select count(*) into used from public.bookings where phone=p_phone and booking_source='public' and status in ('confirmed','live','completed') and created_at>=day_start and created_at<day_start+interval '1 day';
  if used>=5 then raise exception 'You have reached the daily booking limit of 5 bookings for this mobile number. Please try again tomorrow.';end if;
 end if;
 update public.profiles set full_name=btrim(p_name),phone=p_phone,address=btrim(p_location),pin_code=coalesce(substring(p_location from '[0-9]{6}'),'') where id=owner_id;
 insert into public.bookings(id,user_id,venue_id,booking_date,hours,customer_name,phone,email,players,total_amount,customer_location,duration_minutes,slot_duration_minutes,created_by,booking_source) values(p_id,owner_id,'the-turf',p_date,p_hours,btrim(p_name),p_phone,nullif(p_email,''),p_players,price,btrim(p_location),cnt*v.slot_duration_minutes,v.slot_duration_minutes,auth.uid(),case when public_booking then 'public' else 'admin' end) returning * into b;
 foreach h in array p_hours loop insert into public.booking_slots(venue_id,booking_date,start_hour,booking_id) select 'the-turf',p_date,x,p_id from generate_series(h,h+v.slot_duration_minutes/60.0-0.5,0.5)x;end loop;
 insert into public.notifications(user_id,type,title,message,data) values(owner_id,'booking','Booking confirmed','Your turf booking is confirmed.',jsonb_build_object('booking_id',b.id));
 insert into public.notifications(user_id,type,title,message,data) select id,'booking','New booking',b.customer_name||' booked the turf.',jsonb_build_object('booking_id',b.id) from public.profiles where role in ('admin','manager') and not is_blocked;
 return to_jsonb(b);
end;$$;

-- Numeric totals only: no booking identities or customer information are exposed.
create function public.booking_daily_limit(p_phone text,p_id uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare used integer; day_start timestamptz := ((statement_timestamp() at time zone 'Asia/Kolkata')::date::timestamp at time zone 'Asia/Kolkata'); already_created boolean;
begin
 if auth.uid() is null then raise exception 'Booking session unavailable';end if;
 p_phone := private.normalize_mobile(p_phone);
 if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a valid Indian mobile number';end if;
 select count(*) into used from public.bookings where phone=p_phone and booking_source='public' and status in ('confirmed','live','completed') and created_at>=day_start and created_at<day_start+interval '1 day';
 select exists(select 1 from public.bookings where id=p_id and user_id=auth.uid() and phone=p_phone and status in ('confirmed','live','completed')) into already_created;
 return jsonb_build_object('used',used,'remaining',greatest(0,5-used),'already_created',already_created);
end;$$;
revoke all on function public.booking_daily_limit(text,uuid) from public,anon;
grant execute on function public.booking_daily_limit(text,uuid) to authenticated;
commit;
