# Project continuity record

Updated 2026-10-22 (Asia/Calcutta). The owner is moving the existing TURFF booking project from an old laptop to a new Lenovo LOQ. There is no ownership transfer. The same person retains GitHub, Supabase, Vercel, billing and project control.

The private source repository is `https://github.com/adwaidhanilofficial-cell/the-turf-booking`. The existing Supabase project is `Rapids` (`srdvbbnmkcymfejbnlzp`, organization `nyuimgqyfnivmtrzfvvw`); it last reported INACTIVE. The existing Vercel project is `the-turf-booking` (`prj_eY6IKH0pnE3879z4avDcW6JVGQh6`, team `supportonflow-6268s-projects`), with alias `https://the-turf-booking.vercel.app`. No cloud ownership, billing, production data or deployment was changed during the source upload.

The repository contains runtime source, original design HTML needed by the build, route documents, static assets and public postal data with attribution, dependency lockfile, ten SQL migrations, the `invite-staff` Edge Function, tests and deployment configuration. Its SQL is source definition, not a backup of hosted Auth users, database rows or Storage objects. The original 191-file commit matched the GitHub tree and a fresh private clone.

Ignored local files remain on the old laptop unless privately moved: real `.env.local`, `.vercel/` link metadata, dependencies/build outputs, test traces/screenshots, local agent tooling and Supabase temporary files. Only actually needed private configuration should be moved. Never upload customer records or service-role/database secrets to GitHub. See `docs/UPLOAD_REVIEW.md` and `NEW_LAPTOP_SETUP.md`.

On the Lenovo LOQ, clone this exact private repository with the owner's GitHub login; install from `package-lock.json`; configure `.env.local` for the same Supabase project; run tests/build; then sign into the same Supabase and Vercel accounts to verify access. Keep the old laptop available until the new one can pull/push and develop against the existing services. Read `PROJECT_CONTEXT.md`, `CODEX_HANDOFF.md`, `DEVELOPMENT_STATUS.md` and `NEXT_STEPS.md` before further changes.
