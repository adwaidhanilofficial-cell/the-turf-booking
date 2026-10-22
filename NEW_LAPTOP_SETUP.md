# Set up the existing project on a new Lenovo LOQ

Use the **same owner accounts** for GitHub, Supabase and Vercel. This process clones the existing private source and connects it to the existing backend; it does not create or transfer any cloud resource.

## 1. Install and sign in

On Windows, install Git for Windows and Node.js 24 LTS. GitHub CLI and Codex are optional tools; install/sign into them with the same GitHub/Codex identity you already use. Restart PowerShell and confirm:

```powershell
git --version
node --version
npm --version
```

If Git prompts for private-repository access, complete Git Credential Manager's browser sign-in with `adwaidhanilofficial-cell`. Do not type your password into Codex, a terminal command, or a document.

## 2. Clone and install

Choose a development folder, then run:

```powershell
cd $HOME\Documents
git clone https://github.com/adwaidhanilofficial-cell/the-turf-booking.git
cd the-turf-booking
git switch main
git pull --ff-only origin main
git status --short
git rev-parse HEAD
npm ci
```

`git status --short` should be empty before local configuration. `npm ci` reads the committed lockfile. The exact commit hash should match the latest hash shown on the GitHub repository after the final upload.

## 3. Restore local configuration privately

Create a local file that Git ignores:

```powershell
Copy-Item .env.example .env.local
notepad .env.local
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` using the **existing** Supabase project `srdvbbnmkcymfejbnlzp` in your same account, or copy the old laptop's `.env.local` directly through a secure device-to-device method. The URL and publishable key are browser-facing values, but keeping the actual configuration out of Git avoids accidental mixing with private secrets. Do not copy a `service_role` key into any `VITE_*` variable. Optional `VITE_MANAGER_PHONE` and `VITE_PUBLIC_MAP_LOOKUP` are documented in `.env.example`.

If you need other local-only material, copy it privately only after identifying its purpose: `.vercel/project.json` is an old-machine Vercel link (prefer relinking with the same account/project); `.env.test` is a blank/local browser-test file; `docs/verification/`, `output/`, `test-results/`, `.agents/`, `.codex/`, `.codex-remote-attachments/`, `skills-lock.json` and `supabase/.temp/` are historical or machine-specific and are not needed to build. Do not upload customer exports, Auth users, Storage objects, database passwords, service-role keys, provider tokens or unreviewed screenshots to GitHub. A Git clone does **not** copy the hosted database; continue using the existing Supabase project.

## 4. Verify local operation

```powershell
npm test
npm run build
npm run dev
```

Open the loopback URL printed by Vite. With the existing Supabase configuration, inspect customer pages and staff sign-in without creating real bookings until the existing backend's health is confirmed. With blank values, customer booking is a local demo only, and admin/profile/policy pages may not work. Use `Ctrl+C` to stop the dev server.

For browser regression tests, read `SETUP_GUIDE.md` first. They use mocked APIs, require Chromium, and currently contain known failures:

```powershell
Copy-Item .env.test.example .env.test
npx playwright install chromium
npm run test:e2e -- --workers=2
```

Do not interpret a browser-test pass as proof of live Supabase behavior. See `docs/VERIFICATION_RESULTS.md` for the baseline.

## 5. Continue cloud development

Sign into the **same** Supabase account and open project `Rapids` (`srdvbbnmkcymfejbnlzp`); check its INACTIVE status before live testing. Sign into the **same** Vercel account/team and open existing project `the-turf-booking` (`prj_eY6IKH0pnE3879z4avDcW6JVGQh6`). If using the Vercel CLI, install/sign in and link this checkout to that exact existing project; verify the selected team/project before any deployment. Do not import or create another project. Existing Preview/Production variable names were verified, but values and deployment source commit were not.

Open this cloned folder in Codex on the new laptop. Ask it to read `CODEX_HANDOFF.md` and `PROJECT_CONTEXT.md` before making changes. Continue working on `main` or a feature branch of this repository and push only reviewed, safe source; never commit `.env.local` or customer data. Keep the old laptop as a fallback until tests, Git push/pull and existing cloud sign-ins work from the Lenovo LOQ.
