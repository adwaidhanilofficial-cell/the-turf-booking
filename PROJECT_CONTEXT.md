# Project context — same owner, new laptop

Last reviewed: 2026-10-22 (Asia/Calcutta). The owner is moving **the same TURFF booking project** from an old laptop to a new Lenovo LOQ. The owner retains their existing GitHub, Supabase and Vercel accounts and projects. Do not create a replacement repository, database or deployment, and do not transfer ownership.

## Identity and current state

| Service  | Existing asset                                                                                                                        | State last verified                                                                                                         |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| GitHub   | Private `https://github.com/adwaidhanilofficial-cell/the-turf-booking`, branch `main`                                                 | Original source commit `a1e056017e55eb2fbb19f862c00b25ec1daf686f` matched local and remote before this documentation update |
| Supabase | `Rapids`, project ref `srdvbbnmkcymfejbnlzp`, organization `nyuimgqyfnivmtrzfvvw`, region `ap-south-1`                                | API reported INACTIVE; live schema and data could not be verified                                                           |
| Vercel   | `the-turf-booking`, project `prj_eY6IKH0pnE3879z4avDcW6JVGQh6`, team `supportonflow-6268s-projects` (`team_xTQMGSgm3PSzEcv8KNzlfoSY`) | Existing public alias `https://the-turf-booking.vercel.app` returned HTTP 200; backend flows unverified                     |

The Git repository contains source, ten ordered SQL migrations and the `invite-staff` Edge Function, not an export or backup of the live Supabase database. The existing Vercel deployment may contain an older commit. No production data or service settings were changed during the upload.

## Architecture and product

This is a JavaScript ES-module, Vite multipage site using Tailwind 3. Vercel serves static built pages from `dist/`; browser code calls the existing Supabase Auth, PostgREST/RPC and Storage services. A Deno Supabase Edge Function handles staff invitations. There is no separate Node backend or card-payment gateway. Payments in source record venue collections.

The customer flow covers home, availability/date/time, customer details, review, booking submission, confirmation, QR/pass, location search and optional maps. Customer account pages show profile and booking history. Staff/admin pages cover sign-in, dashboard, bookings and calendar, check-in/cancellation, payment records, reports/exports, customers, venue, pricing, maintenance, staff, policies, FAQs, support and related settings. `ARCHITECTURE.md` maps routes and modules; `DATABASE_GUIDE.md` maps schema, RLS, Auth, Storage and functions.

Important source paths: `src/` application code; `design/original-pages/` original HTML needed by `scripts/design-pages.js` for builds; root route folders and `index.html` Vite entries; `public/` assets/data; `supabase/migrations/` database definitions; `supabase/functions/invite-staff/` server function; `tests/` unit and browser suites; `vercel.json` and `vite.config.js` deployment/build behavior. `package-lock.json` pins dependencies.

The only browser environment variables needed for connected development are `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (optional `VITE_MANAGER_PHONE` and `VITE_PUBLIC_MAP_LOOKUP`). They belong in ignored `.env.local` or Vercel settings. Never put a service-role key in `VITE_*` or Git. Supabase Function server secrets stay in Supabase. With blank Supabase values, only a local customer demo is usable; it does not make a real reservation.

## Verification and continuity

The initial private upload contained 191 tracked files. Unit/database tests passed 29/29; a normal build and a clean-install build passed. Full browser regression had 72 passes and 10 failures; eight repeated in a serial rerun. Supabase's inactive status blocks live acceptance. See `DEVELOPMENT_STATUS.md`, `docs/VERIFICATION_RESULTS.md`, `docs/DEPENDENCY_AUDIT.md` and `NEXT_STEPS.md` for details.

On the new laptop, clone this same private repository using the same GitHub account, restore only local configuration through a private channel, and continue with the existing Supabase/Vercel projects. Follow `NEW_LAPTOP_SETUP.md` and give Codex `CODEX_HANDOFF.md` as the first context document.
