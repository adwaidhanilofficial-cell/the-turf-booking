begin;
drop function public.create_booking(uuid,date,integer[],text,text,text,integer,text);
drop function public.get_booked_hours(date);
alter table public.bookings alter column hours type numeric[] using hours::numeric[];
alter table public.booking_slots alter column start_hour type numeric using start_hour::numeric;
alter table public.bookings alter column total_amount type numeric(10,2);
create function public.get_available_slots(p_date date) returns table(start_hour numeric,available boolean,price numeric,duration_minutes integer) language plpgsql stable security definer set search_path='' as $$
declare v public.venue_booking_settings;h public.venue_hours;t numeric;stop numeric;slot_end numeric;rate numeric;start_at timestamptz;end_at timestamptz;
begin
 select * into strict v from public.venue_booking_settings where venue_id='the-turf';
 if p_date<(now() at time zone 'Asia/Kolkata')::date or p_date>(now() at time zone 'Asia/Kolkata')::date+v.advance_booking_days then return;end if;
 select * into h from public.venue_hours where venue_id='the-turf' and day_of_week=extract(dow from p_date);
 if not h.enabled then return;end if;
 t=extract(epoch from h.open_time)/3600;stop=extract(epoch from h.close_time)/3600;
 while t+v.slot_duration_minutes/60.0<=stop loop
 slot_end=t+v.slot_duration_minutes/60.0;
 start_at=(p_date+t*interval '1 hour') at time zone 'Asia/Kolkata';end_at=(p_date+slot_end*interval '1 hour') at time zone 'Asia/Kolkata';
 select r.price_per_hour into rate from public.pricing_rules r where r.venue_id='the-turf' and r.enabled and t>=extract(epoch from r.start_time)/3600 and t<extract(epoch from r.end_time)/3600 order by r.priority desc limit 1;
 rate=coalesce(rate,(select hourly_rate from public.venue_settings where id='the-turf'));
 if v.peak_enabled and t>=extract(epoch from v.peak_start)/3600 and t<extract(epoch from v.peak_end)/3600 then rate=v.peak_price;end if;
 if v.weekend_enabled and extract(dow from p_date) in (0,6) then rate=rate+v.weekend_surcharge;end if;
 start_hour=t;duration_minutes=v.slot_duration_minutes;price=round(rate*v.slot_duration_minutes/60,2);
 available=start_at>now() and not exists(select 1 from public.booking_slots s where s.booking_date=p_date and s.venue_id='the-turf' and s.start_hour>=t and s.start_hour<slot_end) and not exists(select 1 from public.maintenance_blocks m where m.venue_id='the-turf' and m.status='active' and ((not m.is_recurring and tstzrange(m.start_at,m.end_at,'[)') && tstzrange(start_at,end_at,'[)')) or (m.is_recurring and p_date>=(m.start_at at time zone 'Asia/Kolkata')::date and extract(dow from m.start_at at time zone 'Asia/Kolkata')=extract(dow from p_date) and (start_at at time zone 'Asia/Kolkata')::time<(m.end_at at time zone 'Asia/Kolkata')::time and (end_at at time zone 'Asia/Kolkata')::time>(m.start_at at time zone 'Asia/Kolkata')::time)));
 return next;t=slot_end;
 end loop;
end;$$;
revoke all on function public.get_available_slots(date) from public;grant execute on function public.get_available_slots(date) to anon,authenticated;
create function public.get_booked_hours(p_date date) returns table(start_hour numeric) language sql stable security definer set search_path='' as $$select s.start_hour from public.get_available_slots(p_date)s where not s.available$$;
revoke all on function public.get_booked_hours(date) from public;grant execute on function public.get_booked_hours(date) to anon,authenticated;
create function public.create_booking(p_id uuid,p_date date,p_hours numeric[],p_name text,p_phone text,p_email text,p_players integer,p_location text,p_customer uuid default null) returns jsonb language plpgsql security definer set search_path='' as $$
declare owner_id uuid:=coalesce(p_customer,auth.uid());b public.bookings;v public.venue_booking_settings;slot record;h numeric;price numeric:=0;cnt integer:=0;
begin
 if auth.uid() is null then raise exception 'Please sign in to confirm your booking';end if;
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
 update public.profiles set full_name=btrim(p_name),phone=p_phone,address=btrim(p_location),pin_code=coalesce(substring(p_location from '[0-9]{6}'),'') where id=owner_id;
 insert into public.bookings(id,user_id,venue_id,booking_date,hours,customer_name,phone,email,players,total_amount,customer_location,duration_minutes,slot_duration_minutes,created_by) values(p_id,owner_id,'the-turf',p_date,p_hours,btrim(p_name),p_phone,nullif(p_email,''),p_players,price,btrim(p_location),cnt*v.slot_duration_minutes,v.slot_duration_minutes,auth.uid()) returning * into b;
 foreach h in array p_hours loop insert into public.booking_slots(venue_id,booking_date,start_hour,booking_id) select 'the-turf',p_date,x,p_id from generate_series(h,h+v.slot_duration_minutes/60.0-0.5,0.5)x;end loop;
 insert into public.notifications(user_id,type,title,message,data) values(owner_id,'booking','Booking confirmed','Your turf booking is confirmed.',jsonb_build_object('booking_id',b.id));
 insert into public.notifications(user_id,type,title,message,data) select id,'booking','New booking',b.customer_name||' booked the turf.',jsonb_build_object('booking_id',b.id) from public.profiles where role in ('admin','manager') and not is_blocked;
 return to_jsonb(b);
end;$$;
revoke all on function public.create_booking(uuid,date,numeric[],text,text,text,integer,text,uuid) from public;grant execute on function public.create_booking(uuid,date,numeric[],text,text,text,integer,text,uuid) to authenticated;


create function public.save_pricing(p_settings jsonb,p_rules jsonb,p_hours jsonb) returns void language plpgsql security definer set search_path='' as $$ declare r jsonb;begin
 if not private.has_permission('pricing') then raise exception 'Not authorized';end if;
 perform pg_advisory_xact_lock(hashtextextended('the-turf:settings',0));
 update public.venue_booking_settings set slot_duration_minutes=(p_settings->>'slot_duration_minutes')::integer,advance_booking_days=(p_settings->>'advance_booking_days')::integer,weekend_enabled=(p_settings->>'weekend_enabled')::boolean,weekend_surcharge=(p_settings->>'weekend_surcharge')::numeric,peak_enabled=(p_settings->>'peak_enabled')::boolean,peak_start=(p_settings->>'peak_start')::time,peak_end=(p_settings->>'peak_end')::time,peak_price=(p_settings->>'peak_price')::numeric where venue_id='the-turf';
 for r in select * from jsonb_array_elements(p_rules) loop update public.pricing_rules set price_per_hour=(r->>'price_per_hour')::numeric where id=(r->>'id')::uuid and venue_id='the-turf';end loop;
 for r in select * from jsonb_array_elements(p_hours) loop update public.venue_hours set enabled=(r->>'enabled')::boolean,open_time=(r->>'open_time')::time,close_time=(r->>'close_time')::time where venue_id='the-turf' and day_of_week=(r->>'day_of_week')::integer;end loop;
 insert into public.staff_logs(action) values('pricing and availability updated');end;$$;
revoke all on function public.save_pricing(jsonb,jsonb,jsonb) from public,anon;grant execute on function public.save_pricing(jsonb,jsonb,jsonb) to authenticated;
revoke all on function public.manage_profile(uuid,text,boolean),public.record_payment(uuid,text,boolean),public.set_booking_status(uuid,text),public.scan_booking(uuid),public.publish_announcement(uuid,uuid[]),public.my_access(),public.create_booking(uuid,date,numeric[],text,text,text,integer,text,uuid) from anon;
revoke all on function public.rls_auto_enable() from anon,authenticated,public;

commit;
