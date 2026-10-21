# Supabase integration

The existing project `srdvbbnmkcymfejbnlzp` is connected through its browser publishable key. Never place a service-role key in a Vite variable.

## Configuration

- Local development: `.env.local` provides `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
- Vercel preview: the same two public settings are configured in the existing linked project.
- `.env.test` intentionally clears these settings for isolated demo flow tests. Admin browser tests intercept requests with fixtures.
- Customers can book without a visible login by creating a Supabase anonymous Auth session during Checking; existing customer accounts continue to work. Administrators use `/admin/login`. **Enable Anonymous Sign-Ins in Supabase Authentication → Providers → Anonymous** before publishing the guest flow. The connected hosted project returned `anonymous_provider_disabled` on 2026-09-29, so live guest reservations remain blocked until that setting is enabled.

## Schema and authorization

Apply all SQL migrations in `supabase/migrations` in filename order when provisioning a separate environment. There are ten local migrations. Live history could not be reverified on 2026-10-21 because the project reports INACTIVE; compare history before applying anything.

The baseline admin schema contains 24 public tables; later migrations add payment_events, booking_events and faqs. Review the full migration chain and DATABASE_GUIDE.md for current local definitions. Roles come from `profiles`, never untrusted auth metadata. `my_access` resolves the signed-in profile and permissions before restricted data is requested. Staff permissions are checked in routes and database functions/policies. Customers can read their own profile, bookings, payments and gameplay records; admin notes and staff management remain restricted.

`create_booking` validates availability, maintenance, profile status, slot duration and price on the server. Stable request UUIDs prevent duplicate retries. Slot allocation is transactional. `save_pricing` atomically changes pricing, duration and weekly availability; customer availability and totals use that same configuration. Payment, cancellation, scanning, profile management and announcement publication use permission-checked RPCs.

## Storage and invitations

- `avatars`: private, JPEG/PNG/WebP, 5 MB maximum.
- `gameplay-photos`: private, JPEG/PNG/WebP, 10 MB maximum. Customers upload under their own user folder. Authorized customer-management staff may view/delete, but cannot upload customer gameplay images.
- `venue-gallery`: public images, 10 MB maximum; management permissions required for writes.
- `exports`: private, CSV/XLSX/PDF, 50 MB maximum.

Private images use signed URLs. The existing `invite-staff` Edge Function is deployed with JWT verification and checks the inviter's management permissions. It requires its server-side Supabase credentials; these are never shipped to the browser.

## Validation

`npm test` replays every migration in PGlite and verifies customer isolation, denied role escalation, server pricing, slot conflicts, idempotent retries, gameplay permissions, maintenance blocking, payments and cancellation release. Live schema, migration history, buckets and security advisors were inspected during the continuation task.

A complete hosted Auth/storage/RPC acceptance run still requires a valid signed-in test customer and administrator session. Browser mutation tests use intercepted requests and do not prove hosted email delivery, invitation delivery, MFA enrolment or actual live uploads. Supabase's advisor reports leaked-password protection disabled; enable it in Auth settings if supported by the project plan. Availability RPCs intentionally execute as security definer and expose only public slot data; management RPCs authorize callers internally.

