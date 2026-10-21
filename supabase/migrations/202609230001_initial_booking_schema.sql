-- Run once in the Supabase SQL editor, or apply with `supabase db push`.
-- Prices and slot allocation are enforced here, never trusted from the browser.
begin;

create table public.venue_settings (
  id text primary key,
  hourly_rate integer not null check (hourly_rate > 0),
  open_hour integer not null check (open_hour between 0 and 22),
  close_hour integer not null check (close_hour between 1 and 24),
  check (close_hour > open_hour)
);
insert into public.venue_settings values ('the-turf', 500, 6, 23);

create table public.bookings (
  id uuid primary key,
  user_id uuid not null references auth.users(id),
  venue_id text not null references public.venue_settings(id),
  booking_date date not null,
  hours integer[] not null,
  customer_name text not null check (char_length(customer_name) between 2 and 100),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  email text check (email is null or char_length(email) <= 254),
  players integer not null check (players between 2 and 30),
  total_amount integer not null check (total_amount > 0),
  created_at timestamptz not null default now()
);
create index bookings_owner_created on public.bookings(user_id, created_at desc);

create table public.booking_slots (
  venue_id text not null references public.venue_settings(id),
  booking_date date not null,
  start_hour integer not null check (start_hour between 0 and 23),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  primary key (venue_id, booking_date, start_hour)
);
create index booking_slots_booking on public.booking_slots(booking_id);

alter table public.venue_settings enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_slots enable row level security;
revoke all on public.venue_settings, public.bookings, public.booking_slots from anon, authenticated;
grant select on public.bookings to authenticated;
create policy "Customers read only their own bookings"
  on public.bookings for select to authenticated
  using ((select auth.uid()) = user_id);

-- Only occupied hours are public. Customer details are never exposed.
create function public.get_booked_hours(p_date date)
returns table(start_hour integer)
language sql stable security definer set search_path = ''
as $$
  select s.start_hour from public.booking_slots s
  where s.venue_id = 'the-turf' and s.booking_date = p_date
    and p_date between (now() at time zone 'Asia/Kolkata')::date
                   and (now() at time zone 'Asia/Kolkata')::date + 60
  order by s.start_hour;
$$;
revoke all on function public.get_booked_hours(date) from public;
grant execute on function public.get_booked_hours(date) to anon, authenticated;

create function public.create_booking(
  p_id uuid, p_date date, p_hours integer[], p_name text,
  p_phone text, p_email text, p_players integer
)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_venue public.venue_settings;
  v_booking public.bookings;
  v_hours integer[];
  v_hour integer;
begin
  if v_user is null then raise exception 'Please start a booking session and try again.'; end if;
  if p_id is null then raise exception 'A booking request ID is required.'; end if;

  -- Serializes submissions by owner and makes a retry return the original result.
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select * into v_booking from public.bookings where id = p_id;
  if found then
    if v_booking.user_id <> v_user then raise exception 'Invalid booking request.'; end if;
    return to_jsonb(v_booking);
  end if;

  if p_date is null or p_date < v_today or p_date > v_today + 60 then
    raise exception 'Choose a date within the next 60 days.';
  end if;
  select * into strict v_venue from public.venue_settings where id = 'the-turf';
  if p_hours is null or cardinality(p_hours) < 1 or cardinality(p_hours) > 17
     or array_position(p_hours, null) is not null then
    raise exception 'Select valid hourly slots.';
  end if;
  select array_agg(distinct h order by h) into v_hours from unnest(p_hours) h;
  if cardinality(v_hours) <> cardinality(p_hours) then raise exception 'Duplicate slots are not allowed.'; end if;
  foreach v_hour in array v_hours loop
    if v_hour < v_venue.open_hour or v_hour >= v_venue.close_hour then
      raise exception 'The selected time is outside opening hours.';
    end if;
    if (p_date + make_time(v_hour, 0, 0)) at time zone 'Asia/Kolkata' <= now() then
      raise exception 'Your selected time has passed. Please choose another slot.';
    end if;
  end loop;
  p_name := btrim(p_name);
  p_phone := btrim(p_phone);
  p_email := nullif(btrim(p_email), '');
  if p_name is null or char_length(p_name) not between 2 and 100 then raise exception 'Enter a valid full name.'; end if;
  if p_phone is null or p_phone !~ '^[6-9][0-9]{9}$' then raise exception 'Enter a valid Indian mobile number.'; end if;
  if p_email is not null and (char_length(p_email) > 254 or p_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$') then
    raise exception 'Enter a valid email address.';
  end if;
  if p_players is null or p_players not between 2 and 30 then raise exception 'Choose between 2 and 30 players.'; end if;
  if (select count(*) from public.bookings where user_id = v_user and booking_date >= v_today) >= 10 then
    raise exception 'You have reached the limit of 10 upcoming bookings. Contact the venue for help.';
  end if;

  insert into public.bookings(id,user_id,venue_id,booking_date,hours,customer_name,phone,email,players,total_amount)
  values(p_id,v_user,v_venue.id,p_date,v_hours,p_name,p_phone,p_email,p_players,cardinality(v_hours)*v_venue.hourly_rate)
  returning * into v_booking;

  -- A unique key resolves simultaneous bookings. A conflict rolls back the entire function,
  -- including the booking row, so no partial reservation can remain.
  insert into public.booking_slots(venue_id,booking_date,start_hour,booking_id)
  select v_venue.id,p_date,h,p_id from unnest(v_hours) h;
  return to_jsonb(v_booking);
end;
$$;
revoke all on function public.create_booking(uuid,date,integer[],text,text,text,integer) from public, anon;
grant execute on function public.create_booking(uuid,date,integer[],text,text,text,integer) to authenticated;
commit;
