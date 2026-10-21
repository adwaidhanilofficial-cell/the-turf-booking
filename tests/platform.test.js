import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
test('platform enforces customer and admin permissions, pricing, and maintenance', async () => {
  const db = new PGlite();
  await db.exec(
    `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,email text,phone text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('app.user_id',true),'')::uuid$$;grant usage on schema public,auth to authenticated,anon;create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(id uuid,name text,bucket_id text);alter table storage.objects enable row level security;create function storage.foldername(text) returns text[] language sql as $$select string_to_array($1,'/')$$;create function public.rls_auto_enable() returns event_trigger language plpgsql as $$begin end;$$;`,
  );
  for (const file of fs
    .readdirSync('supabase/migrations')
    .filter((f) => f.endsWith('.sql'))
    .sort())
    await db.exec(fs.readFileSync('supabase/migrations/' + file, 'utf8'));
  const admin = '00000000-0000-4000-8000-000000000001',
    one = '00000000-0000-4000-8000-000000000002',
    two = '00000000-0000-4000-8000-000000000003';
  await db.exec(
    `insert into auth.users values('${admin}','admin@example.test',''),('${one}','one@example.test',''),('${two}','two@example.test','');update public.profiles set role='admin' where id='${admin}';`,
  );
  const user = async (id) => {
    await db.exec('reset role');
    await db.query("select set_config('app.user_id',$1,false)", [id]);
    await db.exec('set role authenticated');
  };
  const date = (await db.query("select ((now() at time zone 'Asia/Kolkata')::date+2)::text as day"))
    .rows[0].day;
  await user(one);
  assert.equal((await db.query('select * from public.profiles')).rows.length, 1);
  await assert.rejects(db.exec(`update public.profiles set role='admin' where id='${one}'`));
  assert.equal((await db.query('select * from public.admin_customer_notes')).rows.length, 0);
  await assert.rejects(db.query('select public.manage_profile($1,$2,null)', [two, 'admin']));
  await db.query('insert into public.gameplay_photos(customer_id,storage_path) values($1,$2)', [
    one,
    one + '/own.png',
  ]);
  await assert.rejects(
    db.query('insert into public.gameplay_photos(customer_id,storage_path) values($1,$2)', [
      two,
      two + '/other.png',
    ]),
  );
  await user(admin);
  assert.equal((await db.query('select * from public.gameplay_photos')).rows.length, 1);
  await assert.rejects(
    db.query('insert into public.gameplay_photos(customer_id,storage_path) values($1,$2)', [
      admin,
      admin + '/admin.png',
    ]),
  );
  await db.exec('delete from public.gameplay_photos');
  await db.exec(
    'update public.pricing_rules set price_per_hour=700;update public.venue_booking_settings set slot_duration_minutes=30;',
  );
  await user(one);
  const slots = (await db.query('select * from public.get_available_slots($1)', [date])).rows;
  assert.equal(Number(slots[0].price), 350);
  assert.equal(Number(slots[1].start_hour), 6.5);
  const id = '10000000-0000-4000-8000-000000000001';
  const args = [id, date, [18, 18.5], 'Customer One', '9876543210', null, 10, '678682'];
  const book = () =>
    db.query('select public.create_booking($1,$2,$3,$4,$5,$6,$7,$8) as booking', args);
  const made = (await book()).rows[0].booking;
  assert.equal(Number(made.total_amount), 700);
  assert.equal(made.duration_minutes, 60);
  assert.equal((await book()).rows[0].booking.id, id);
  const place = { location_name: 'Kunnamkulam', district: 'Thrissur', state: 'Kerala', country: 'India', pincode: '680503', latitude: 10.697, longitude: 76.0648 };
  const structured = await db.query('select public.create_customer_booking($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb) as booking', [...args, JSON.stringify(place)]);
  assert.equal(structured.rows[0].booking.customer_place.pincode, '680503');
  await assert.rejects(db.query('select public.create_customer_booking($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)', [...args, JSON.stringify({ ...place, state: 'Tamil Nadu' })]));
  await db.exec('reset role; set role anon');
  assert.equal((await db.query('select public.find_booking($1,$2) as booking', [id, '9876543210'])).rows[0].booking.id, id);
  assert.equal((await db.query('select public.find_booking($1,$2) as booking', [id, '9999999999'])).rows[0].booking, null);
  await assert.rejects(db.query('select public.create_customer_booking($1,$2,$3,$4,$5,$6,$7,$8)', args));
  await user(two);
  await assert.rejects(
    db.query('select public.create_booking($1,$2,$3,$4,$5,$6,$7,$8)', [
      '10000000-0000-4000-8000-000000000002',
      ...args.slice(1),
    ]),
  );
  assert.equal((await db.query('select * from public.bookings')).rows.length, 0);
  await user(admin);
  await db.query(
    "insert into public.maintenance_blocks(venue_id,start_at,end_at,reason) values('the-turf',$1,$2,'Test')",
    [date + 'T20:00:00+05:30', date + 'T21:00:00+05:30'],
  );
  await user(one);
  assert.equal(
    (
      await db.query('select available from public.get_available_slots($1) where start_hour=20', [
        date,
      ])
    ).rows[0].available,
    false,
  );
  await assert.rejects(db.query('select public.record_payment($1)', [id]));
  await user(admin);
  await db.query('select public.record_payment($1)', [id]);
  assert.equal(
    (await db.query('select payment_status from public.bookings where id=$1', [id])).rows[0]
      .payment_status,
    'paid',
  );
  await db.query('select public.cancel_reservation($1,$2)', [id, 'Customer requested cancellation']);
  assert.equal(
    (
      await db.query('select available from public.get_available_slots($1) where start_hour=18', [
        date,
      ])
    ).rows[0].available,
    true,
  );
  await db.exec('reset role;set role anon');
  await assert.rejects(db.query('select public.manage_profile($1,$2,null)', [one, 'admin']));
  await db.close();
});
