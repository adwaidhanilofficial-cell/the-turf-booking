# The Turf — booking and venue management

A Vite/JavaScript application for customer turf reservations and role-based venue administration, backed by Supabase Auth, PostgreSQL, Storage and one Edge Function. Static hosting is configured for Vercel.

Repository: https://github.com/adwaidhanilofficial-cell/the-turf-booking (private). The same owner is continuing this project on a new Lenovo LOQ; see [NEW_LAPTOP_SETUP.md](NEW_LAPTOP_SETUP.md).

## Start development

Use Node.js 24 LTS (minimum 22.12.0), Git and npm.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

On PowerShell use `Copy-Item .env.example .env.local`. Populate the Supabase URL and **publishable** browser key for connected development. Both blank enables the customer booking demo only; admin/profile/policy pages require configured Supabase. Never put a service-role key or private credential in a `VITE_*` variable.

```sh
npm test
cp .env.test.example .env.test
npx playwright install chromium
npm run test:e2e -- --workers=2
npm run build
npm run preview
```

Read [SETUP_GUIDE.md](SETUP_GUIDE.md) before browser tests: the existing admin fixtures expect the original Supabase hostname and mocked session. Production output is `dist/`. Open the Vite URL, not HTML files directly.

## Product

- Customer flow: home → date/time → customer details → review → checking → confirmation, QR and downloadable pass. Drafts survive navigation; booking only succeeds after backend acceptance. Kerala area/PIN search and optional map/directions are included.
- Operations: staff/admin sign-in, dashboard, bookings in list/calendar/day views, booking detail/edit/check-in/cancellation, collection review/refund/reconciliation, reports and exports.
- Management: customer profiles/notes/tags/photos, staff permissions, venue/gallery, pricing and hours, maintenance, announcements/notifications, policies, FAQs, support and account/security screens.
- Backend: authoritative price/availability, idempotent booking, role/ownership policies, protected storage and staff invitations. Collection records are venue bookkeeping; no online payment gateway is configured in source.

Source implementation is broader than verified live readiness. Supabase last reported INACTIVE; all three services remain under the same owner's accounts. [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) lists known defects and verification limits.

## Project layout

| Path                                         | Purpose                                                                      |
| -------------------------------------------- | ---------------------------------------------------------------------------- |
| `src/main.js`, `src/pages/`, `src/lib/`      | Customer controllers, route guards, draft state, validation and helpers      |
| `src/customer.js`                            | Customer account/profile entry                                               |
| `src/admin/`                                 | Admin views, models, data sources and permission-aware workflows             |
| `src/services/`                              | Supabase and booking service boundary                                        |
| `src/styles/`                                | Shared styles and local font integration                                     |
| `design/original-pages/`                     | Original customer HTML **required by the build** and admin visual references |
| `scripts/design-pages.js`                    | Vite adapter binding original documents to runtime controllers               |
| `design/previews/`, `design/stitch-exports/` | Supplied design references and original archives                             |
| Route folders and `index.html`               | Ten HTML build entry points                                                  |
| `public/`                                    | Static assets, Kerala postal data and attribution                            |
| `supabase/migrations/`                       | Ten ordered database migrations                                              |
| `supabase/functions/invite-staff/`           | Deno Edge Function source                                                    |
| `tests/`, `scripts/`                         | Unit/database/browser tests and developer utilities                          |
| `vercel.json`, `vite.config.js`              | Build, routing and deployment configuration                                  |

Keep all original design HTML: the app is built from those documents. Local `.env` files, service links, dependencies, build output, personal agent attachments and historical verification screenshots are excluded from Git. Original project notes are preserved in [docs/original-project-notes.md](docs/original-project-notes.md); treat dated claims there as historical.

## Project and laptop-continuity documentation

- [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), [CODEX_HANDOFF.md](CODEX_HANDOFF.md): project identity, architecture and context for Codex on the new laptop.
- [NEW_LAPTOP_SETUP.md](NEW_LAPTOP_SETUP.md), [NEXT_STEPS.md](NEXT_STEPS.md): exact Lenovo LOQ setup and development priorities.
- [PROJECT_HANDOVER.md](PROJECT_HANDOVER.md): existing assets and same-owner continuity.
- [SETUP_GUIDE.md](SETUP_GUIDE.md): installation, environment, test setup and troubleshooting.
- [ARCHITECTURE.md](ARCHITECTURE.md): modules, routes, APIs, authentication and integrations.
- [DATABASE_GUIDE.md](DATABASE_GUIDE.md): schema, migrations, RLS, Auth, storage and functions.
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md): existing Vercel settings and release checks.
- [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md): implemented features, defects and limits.
- [OWNERSHIP_TRANSFER_CHECKLIST.md](OWNERSHIP_TRANSFER_CHECKLIST.md): historical filename retained as a same-owner continuity checklist.
- [docs/UPLOAD_REVIEW.md](docs/UPLOAD_REVIEW.md), [docs/VERIFICATION_RESULTS.md](docs/VERIFICATION_RESULTS.md): upload scope and measured checks.
- [docs/SOURCE_INVENTORY.md](docs/SOURCE_INVENTORY.md), [docs/DATABASE_OBJECTS.md](docs/DATABASE_OBJECTS.md), [docs/DEPENDENCY_VERSIONS.md](docs/DEPENDENCY_VERSIONS.md), [docs/HOSTING_INVENTORY.md](docs/HOSTING_INVENTORY.md): source and service indexes.

## Rights and attribution

No new open-source license or IP assignment is granted by this documentation. Retain existing QR, font, icon and library notices, `public/credits.html`, and GeoNames CC BY 4.0 attribution in `public/data/README.md`.
