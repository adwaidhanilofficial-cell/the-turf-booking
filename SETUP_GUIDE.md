# Setup guide

## Requirements

Use Git, Node.js 24 LTS (the existing Vercel project uses 24.x), npm, and a browser. `package.json` allows Node >=22.12.0. The handover machine ran Node 25.9.0/npm 11.12.1; that does not prove every supported version. Install dependencies from `package-lock.json` with `npm ci`.

```sh
git clone https://github.com/adwaidhanilofficial-cell/the-turf-booking.git
cd the-turf-booking
npm ci
```

Use the same owner's existing private repository URL above on the new laptop. Private cloning requires that GitHub account, using Git Credential Manager, SSH or GitHub CLI. GitHub CLI was absent on the old laptop. On Windows, it can be installed with `winget install --id GitHub.cli --exact`; restart the terminal, then run `gh auth login` and `gh auth setup-git` if using it. Follow the official browser/device flow; never paste credentials into documentation or chat. See [NEW_LAPTOP_SETUP.md](NEW_LAPTOP_SETUP.md) for the complete Lenovo LOQ sequence.

## Environment

Copy `.env.example` to `.env.local` (`Copy-Item .env.example .env.local` in PowerShell, or `cp` on Unix). Configure both Supabase URL and browser publishable key for connected development. Obtain values from the intended project's dashboard. Restart Vite after editing environment files.

| Variable                        | Purpose                                   | Exposure                                                       |
| ------------------------------- | ----------------------------------------- | -------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Supabase project origin                   | Public                                                         |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser client key                        | Public; RLS enforces access                                    |
| `VITE_MANAGER_PHONE`            | Optional public business contact fallback | Public                                                         |
| `VITE_PUBLIC_MAP_LOOKUP`        | Enables Photon geocoding and OSRM routing | Default false; assess provider/data-sharing requirements first |

Do not use a service-role key as the publishable key. All `VITE_*` values enter the client bundle. The three server-side variables for `invite-staff` belong only in Supabase's function environment; see `DATABASE_GUIDE.md`.

With both Supabase values empty, the customer reservation flow uses local browser storage and explicitly marks demo bookings. It does not reserve the real venue. Admin, profile and policy entries import the Supabase client and require valid configuration; blank variables do not provide a full offline admin system.

```sh
npm run dev
npm test
npm run build
npm run preview
```

Open the URL Vite prints (development defaults to loopback). Do not open HTML files directly. The Vite plugin transforms original design HTML; serving route stubs without it will not produce the app.

## Browser tests

Copy `.env.test.example` to `.env.test` before testing. Test mode clears live Supabase settings for the demo server on port 5177. The second test server uses `.env.local` on port 5176. Existing admin fixtures intercept the specific host `srdvbbnmkcymfejbnlzp.supabase.co` and seed its corresponding session storage key. For an isolated test checkout, set that URL and a non-secret placeholder publishable-key string in `.env.local`; the mock supplies auth/API responses. Do not use this placeholder configuration for actual development or deployment. If changing the fixture host, update both the interception and auth-storage key in `tests/helpers/admin-fixture.js`.

```sh
npx playwright install chromium
npm run test:e2e -- --workers=2
```

Tests run desktop Chrome and an iPhone 13 viewport on Chromium, not real iOS Safari. Ports 5176 and 5177 must be free. Outside CI, Playwright may reuse an existing server: stop stale servers to avoid testing the wrong code/environment. Browser tests mock hosted operations; they do not establish live email, storage or payment correctness. Some fixtures use fixed September 2026 dates.

## Development and troubleshooting

`npm run format` rewrites the configured paths; `npm run format:check` checks them. Review broad formatting changes separately. There is no separate lint or typecheck script. Unit/database tests use Node's test runner and PGlite; they do not require a live PostgreSQL server. Supabase local full-stack development additionally needs the Supabase CLI and Docker; no committed `supabase/config.toml` currently exists. Generate/review one for a separate sandbox before using local Supabase commands.

Guest booking requires anonymous sign-ins enabled on the hosted backend. A paused/inactive backend, invalid key, missing migrations or wrong Auth redirect allowlist prevents connected flows even when Vite builds. Blank configuration causing an admin client initialization error is expected under the current implementation. Build output is `dist/`; large-bundle warnings currently exist for export libraries. Never resolve permission failures by disabling RLS.
