begin;
alter table public.bookings add column customer_place jsonb;
alter table public.profiles add column location_details jsonb;

-- Customer wrapper preserves the existing admin booking RPC and allocation logic.
create function public.create_customer_booking(
 p_id uuid,p_date date,p_hours numeric[],p_name text,p_phone text,p_email text,
 p_players integer,p_location text,p_place jsonb default null
) returns jsonb language plpgsql security definer set search_path='' as $$
declare b jsonb; place_name text;
begin
 if p_place is not null then
  if jsonb_typeof(p_place)<>'object' or p_place->>'state' is distinct from 'Kerala'
   or p_place->>'country' is distinct from 'India'
   or coalesce(p_place->>'pincode','') !~ '^[1-9][0-9]{5}$'
   or length(coalesce(p_place->>'location_name','')) not between 2 and 180
   or length(coalesce(p_place->>'district','')) > 100
   then raise exception 'Please check your Kerala location and 6-digit PIN code'; end if;
  if (p_place->>'latitude')::numeric not between 8 and 13
    or (p_place->>'longitude')::numeric not between 74 and 78
    then raise exception 'Choose a location in Kerala'; end if;
  place_name := concat_ws(', ',p_place->>'location_name',nullif(p_place->>'district',''),'Kerala') || ' ' || (p_place->>'pincode');
 else place_name := p_location;
 end if;
 b := public.create_booking(p_id,p_date,p_hours,p_name,p_phone,p_email,p_players,place_name,null);
 if p_place is not null then
  update public.bookings set customer_place=p_place where id=p_id and customer_place is null;
  update public.profiles set location_details=p_place,pin_code=p_place->>'pincode' where id=(b->>'user_id')::uuid;
 end if;
 select to_jsonb(bookings) into b from public.bookings where id=p_id;
 return b;
end;$$;
revoke all on function public.create_customer_booking(uuid,date,numeric[],text,text,text,integer,text,jsonb) from public,anon;
grant execute on function public.create_customer_booking(uuid,date,numeric[],text,text,text,integer,text,jsonb) to authenticated;

-- Recovery requires the full unguessable UUID carried in the QR pass AND phone.
-- No personal details, phone-only search, ownership transfer, profile access or listing is exposed.
create function public.find_booking(p_id uuid,p_phone text) returns jsonb
 language sql stable security definer set search_path='' as $$
 select jsonb_build_object('id',b.id,'booking_date',b.booking_date,'hours',b.hours,
 'players',b.players,
 'total_amount',b.total_amount,'duration_minutes',b.duration_minutes,
 'slot_duration_minutes',b.slot_duration_minutes,'status',b.status,
 'payment_status',b.payment_status,'created_at',b.created_at)
 from public.bookings b where b.id=p_id and b.phone=p_phone and p_phone~'^[6-9][0-9]{9}$';
$$;
revoke all on function public.find_booking(uuid,text) from public;
grant execute on function public.find_booking(uuid,text) to anon,authenticated;
commit;
