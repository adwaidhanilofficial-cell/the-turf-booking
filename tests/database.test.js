import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('database migration enforces privacy, authoritative price, idempotency, and atomic slot allocation', async (t) => {
  const db = new PGlite();
  const owner = '00000000-0000-4000-8000-000000000001';
  const other = '00000000-0000-4000-8000-000000000002';
  await db.exec(`
    create role anon;
    create role authenticated;
    create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('app.user_id',true),'')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    insert into auth.users values ('${owner}'),('${other}');
  `);
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/202609230001_initial_booking_schema.sql', import.meta.url),
      'utf8',
    ),
  );
  await db.exec(
    await readFile(
      new URL('../supabase/migrations/20260927074501_customer_location.sql', import.meta.url),
      'utf8',
    ),
  );
  const { rows: dateRows } = await db.query(
    "select ((now() at time zone 'Asia/Kolkata')::date + 1)::text as date",
  );
  const date = dateRows[0].date;
  async function asUser(user) {
    await db.exec('reset role');
    await db.query("select set_config('app.user_id',$1,false)", [user]);
    await db.exec('set role authenticated');
  }
  async function book(id, hours, bookingDate = date) {
    return db.query(
      'select public.create_booking($1::uuid,$2::date,$3::integer[],$4,$5,$6,$7,$8) as booking',
      [id, bookingDate, hours, 'Test Customer', '9876543210', null, 10, '678682'],
    );
  }
  const id = '10000000-0000-4000-8000-000000000001';
  try {
    await asUser(owner);
    await t.test('creates all slots and calculates price on the server', async () => {
      const { rows } = await book(id, [18, 19]);
      assert.equal(rows[0].booking.customer_location, '678682');
      assert.equal(rows[0].booking.total_amount, 1000);
      assert.deepEqual(rows[0].booking.hours, [18, 19]);
      assert.equal(rows[0].booking.user_id, owner);
    });
    await t.test('repeating a request returns the same booking', async () => {
      const { rows } = await book(id, [18, 19]);
      assert.equal(rows[0].booking.id, id);
      const count = await db.query('select count(*)::int as count from public.bookings');
      assert.equal(count.rows[0].count, 1);
    });
    await t.test('rejects a conflict and rolls back every slot and booking row', async () => {
      await assert.rejects(
        book('10000000-0000-4000-8000-000000000002', [19, 20]),
        (error) => error.code === '23505',
      );
      const { rows } = await db.query('select * from public.get_booked_hours($1::date)', [date]);
      assert.deepEqual(
        rows.map((row) => row.start_hour),
        [18, 19],
      );
      const count = await db.query('select count(*)::int as count from public.bookings');
      assert.equal(count.rows[0].count, 1);
    });
    await t.test('rejects invalid hours, duplicated hours, and past dates', async () => {
      const next = '10000000-0000-4000-8000-000000000003';
      for (const hours of [[], [5], [23], [20, 20], [null]])
        await assert.rejects(book(next, hours));
      await assert.rejects(book(next, [20], '2020-01-01'));
    });
    await t.test('another customer cannot read or replay the owner booking', async () => {
      await asUser(other);
      assert.equal((await db.query('select * from public.bookings')).rows.length, 0);
      await assert.rejects(book(id, [18, 19]), /Invalid booking request/);
      await assert.rejects(db.query('delete from public.bookings'), /permission denied/);
      await assert.rejects(db.query('select * from public.booking_slots'), /permission denied/);
    });
    await t.test('public availability exposes only occupied hours', async () => {
      await db.exec('reset role; set role anon');
      const { rows } = await db.query('select * from public.get_booked_hours($1::date)', [date]);
      assert.deepEqual(rows, [{ start_hour: 18 }, { start_hour: 19 }]);
      await assert.rejects(db.query('select * from public.bookings'), /permission denied/);
      await assert.rejects(book('10000000-0000-4000-8000-000000000004', [21]), /permission denied/);
    });
  } finally {
    await db.close();
  }
});
