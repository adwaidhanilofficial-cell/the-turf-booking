# Database and backend guide

## Verified scope

Ten migrations and one Edge Function exist locally. The Supabase management API identified `Rapids` (`srdvbbnmkcymfejbnlzp`) in organization `nyuimgqyfnivmtrzfvvw`, `ap-south-1`, PostgreSQL 17.6.1.166, status INACTIVE on 2026-10-21. Live migration listing timed out. The local schema must not be represented as a verified snapshot of the current hosted database. No production customer data was exported.

Use `docs/DATABASE_OBJECTS.md` as a generated navigation index into SQL. Migrations themselves are the authoritative definitions, including constraints, grants and superseded functions. PGlite tests emulate Auth and Storage primitives and exercise migrations; they are not full hosted Supabase acceptance tests.

## Data model

`auth.users` owns `profiles` (same UUID). Profiles hold role, blocked status and customer details; `staff_permissions` links users to named operational permissions. `venue_settings` is the base venue record, with `venues`, `venue_hours`, `pricing_rules`, `venue_booking_settings`, `maintenance_blocks` and `venue_gallery` controlling availability and presentation.

`bookings` links to the customer profile and venue, stores authoritative booking snapshots, amount, date, hours and status. `booking_slots` provides allocated time slots. `payments` links booking and customer; `payment_events` and `booking_events` retain operation histories. The latest migration adds collection verification, partial refunds, reconciliation, concurrency checks and slot/maintenance conflict guards.

`gameplay_photos`, `admin_customer_notes` and `reviews` link customer activity to profiles/bookings. `announcements` link through `announcement_recipients`; `notifications` are user-specific. `policy_documents`, `support_settings` and `faqs` supply public content. `exports`, `staff_invites`, `staff_logs` and `qr_scans` record administration and operational activity. Storage object paths are separate from metadata rows; copying only SQL does not migrate files or Auth identities.

## Migration order

1. `202609230001_initial_booking_schema.sql`: venue settings, booking/slot foundation and reservation RPCs.
2. `20260927074501_customer_location.sql`: customer location capture.
3. `20260927172954_admin_platform.sql`: profiles, staff, operational tables, RLS, storage policies and RPCs.
4. `20260927174320_live_availability.sql`: availability, pricing and configurable durations.
5. `20260927175511_availability_permissions_fixes.sql`: availability/permission corrections.
6. `20260927181001_access_revocation.sql`: invite revocation.
7. `20260927181753_staff_identity_lookup.sql`: revised identity/revocation logic.
8. `20260929060507_guest_booking_location_lookup.sql`: guest booking and phone-checked receipt lookup.
9. `20260929130000_public_daily_booking_limit.sql`: normalized phone and daily booking limits.
10. `20261010194535_connected_admin_operations.sql`: payment/event ledger, booking changes, role hardening, FAQs, notifications and customer tags.

For a fresh, approved sandbox: initialize Supabase CLI configuration, link only that sandbox, inspect migration help/history, review SQL, then apply in filename order. For the existing service: first resume/restore access with owner approval, compare remote migration history with these files, and apply only reviewed missing migrations. Do not replay all files against an existing database or use reset against production. Preserve backups through Supabase or encrypted private storage, never GitHub. Restoration/backup retention is unverified.

## Authentication and authorization

The `new_profile` Auth trigger creates profiles. Normal customer writes cannot set role or blocked status. Bootstrap the first trusted administrator by verifying their Auth UUID and deliberately updating only that profile through an authorized dashboard/SQL session; never grant admin based on a customer-supplied email or metadata. Subsequent roles use guarded admin operations. Current app roles are customer, staff, scanner_operator, manager and admin.

RLS protects application tables; policies distinguish ownership, publication and operational permission. `private.has_permission`, `private.is_access_admin` and finance helpers support guarded RPCs. Functions declared SECURITY DEFINER require explicit review of authorization, search paths and execute grants. Public availability/booking-limit/phone-based lookup RPCs have intentional public surfaces; assess enumeration/rate limiting before broad production use. The tests cover representative isolation, escalation denial, pricing, double booking, cancellation and collection cases; a comprehensive security audit is not implied.

Configure and verify: Site URL, allowed local/preview/production redirect URLs, email confirmation/recovery templates, SMTP ownership and sender DNS, anonymous sign-ins for guest booking, enabled OAuth providers (if any), MFA and password protections. Historical documentation reported anonymous sign-ins and leaked-password protection disabled; current values could not be confirmed while inactive.

## Storage and Edge Function

| Bucket          | Visibility / intended contents        | Configured size limit |
| --------------- | ------------------------------------- | --------------------- |
| avatars         | Private profile images                | 5 MB                  |
| gameplay-photos | Private customer images               | 10 MB                 |
| venue-gallery   | Public venue images; protected writes | 10 MB                 |
| exports         | Private CSV/XLSX/PDF                  | 50 MB                 |

Images accept JPEG/PNG/WebP. User paths and policies restrict uploads/access. Private images use signed URLs. Validate bucket definitions and policies live, then test two-user isolation. Preserve both objects and metadata during any migration; object counts and current contents were not inspected.

`invite-staff` is a Deno function importing Supabase JS 2.117.1. It handles OPTIONS/CORS, verifies the caller, checks admin/manager role, validates requested role, calls Auth admin invitations, and records profile permissions/invites. Required server variables: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`; the hosted runtime normally supplies these. No values belong in Git or Vite. Deployed metadata reports version 1 ACTIVE with `verify_jwt=true`; code parity, secret presence and delivery were not verified. Source allows manager invitations although the newest SQL narrows access editing to admins; reconcile that policy before relying on the new access restriction. It also does not check every insert result and only checks the redirect URL's protocol; review exact redirect allowlisting and transactional/error recovery behavior.

Use an explicitly targeted command after approval, for example `supabase functions deploy invite-staff --project-ref <approved-project-ref>`. Do not disable JWT verification to bypass an authentication problem. No database or function changes were deployed during this handover preparation.

## Same-owner laptop continuity

Keep using project `srdvbbnmkcymfejbnlzp` in the owner's existing Supabase account and organization. A new laptop needs the same project URL and browser publishable key in its ignored `.env.local`; it does not need a new database or a database export. The project last reported INACTIVE, so inspect its health and live migration history read-only before attempting any change. Do not replay these migrations against production, reset data, or copy Auth/Storage/customer records to GitHub. Function secrets and database credentials stay in Supabase or a private credential manager.
