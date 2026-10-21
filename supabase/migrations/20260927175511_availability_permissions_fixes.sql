create or replace function public.get_available_slots(p_date date) returns table(start_hour numeric,available boolean,price numeric,duration_minutes integer) language plpgsql stable security definer set search_path='' as $$
declare v public.venue_booking_settings;h public.venue_hours;t numeric;stop numeric;slot_end numeric;rate numeric;v_start_at timestamptz;v_end_at timestamptz;
begin
 select * into strict v from public.venue_booking_settings where venue_id='the-turf';
 if p_date<(now() at time zone 'Asia/Kolkata')::date or p_date>(now() at time zone 'Asia/Kolkata')::date+v.advance_booking_days then return;end if;
 select * into h from public.venue_hours where venue_id='the-turf' and day_of_week=extract(dow from p_date);
 if not h.enabled then return;end if;
 t=extract(epoch from h.open_time)/3600;stop=extract(epoch from h.close_time)/3600;
 while t+v.slot_duration_minutes/60.0<=stop loop
 slot_end=t+v.slot_duration_minutes/60.0;
 v_start_at=(p_date+t*interval '1 hour') at time zone 'Asia/Kolkata';v_end_at=(p_date+slot_end*interval '1 hour') at time zone 'Asia/Kolkata';
 select r.price_per_hour into rate from public.pricing_rules r where r.venue_id='the-turf' and r.enabled and t>=extract(epoch from r.start_time)/3600 and t<extract(epoch from r.end_time)/3600 order by r.priority desc limit 1;
 rate=coalesce(rate,(select hourly_rate from public.venue_settings where id='the-turf'));
 if v.peak_enabled and t>=extract(epoch from v.peak_start)/3600 and t<extract(epoch from v.peak_end)/3600 then rate=v.peak_price;end if;
 if v.weekend_enabled and extract(dow from p_date) in (0,6) then rate=rate+v.weekend_surcharge;end if;
 start_hour=t;duration_minutes=v.slot_duration_minutes;price=round(rate*v.slot_duration_minutes/60,2);
 available=v_start_at>now() and not exists(select 1 from public.booking_slots s where s.booking_date=p_date and s.venue_id='the-turf' and s.start_hour>=t and s.start_hour<slot_end) and not exists(select 1 from public.maintenance_blocks m where m.venue_id='the-turf' and m.status='active' and ((not m.is_recurring and tstzrange(m.start_at,m.end_at,'[)') && tstzrange(v_start_at,v_end_at,'[)')) or (m.is_recurring and p_date>=(m.start_at at time zone 'Asia/Kolkata')::date and extract(dow from m.start_at at time zone 'Asia/Kolkata')=extract(dow from p_date) and (v_start_at at time zone 'Asia/Kolkata')::time<(m.end_at at time zone 'Asia/Kolkata')::time and (v_end_at at time zone 'Asia/Kolkata')::time>(m.start_at at time zone 'Asia/Kolkata')::time)));
 return next;t=slot_end;
 end loop;
end;$$;
