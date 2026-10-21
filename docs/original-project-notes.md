# The Turf — original-design booking application

The customer booking pages reuse the supplied documents in `design/original-pages`. Admin pages use the approved screenshots 07–16 as their visual reference. This is the existing Vite application, continued in place.

The project already uses **Vite**, not Next.js. Its working application foundation, Supabase service, database migration, environment configuration, and tests have been retained.

## Run

```sh
npm install
npm run dev
npm test
npm run test:e2e
npm run build
npm run preview
```

Open the URL printed by Vite. Do not double-click the HTML route stubs. Production output is `dist/`.

## Connected routes

1. `/` — original home page
2. `/date-time/` — original date and time selector
3. `/customer-details/` — original customer form
4. `/review-booking/` — original booking review
5. `/booking-checking/` — backend-gated progress and full-screen success transition
6. `/booking-confirmed/` — original map, confirmation cards, QR code, and booking pass
7. `/auth/`, `/profile/`, `/policies/` — customer account and published policies
8. `/admin/login` and `/admin/*` — authenticated, role-authorized management routes

Selections and form fields survive back navigation, edits, and refreshes. Review submits once and only opens confirmation after the booking service succeeds. Invalid direct links return to the necessary prior step.

## One source of UI

```text
design/
  original-pages/       Supplied customer documents and admin screenshot references
  previews/             Supplied screenshots and original preview file
  stitch-exports/       Untouched source ZIP files
scripts/design-pages.js Small Vite adapter that renders those source documents
index.html              Home route entry, with no alternate UI
date-time/              Route entry
customer-details/       Route entry
review-booking/          Route entry
booking-confirmed/      Route entry
src/
  main.js               Route guards, startup, and shared navigation handlers
  pages/                Controllers attached to the existing page elements
  lib/                  Booking validation, draft storage, and route helpers
  services/bookings.js  Existing local-demo/Supabase booking service
  styles/               Original Tailwind compilation, fonts, functional states
public/assets/          Recovered original image asset
supabase/migrations/    Existing database schema and reservation functions
tests/                  Booking, database, design-preservation, and browser checks
```

The previous generated page templates, header, design CSS, icons, and preview screenshots were removed. There is no second website or design system.

`design-pages.js` adds binding attributes and the application entry script. It does not replace page shells, spacing, cards, colors, SVG curves, or artwork. It compiles the original Tailwind utilities locally and supplies the original Inter and Plus Jakarta Sans font families locally. Embedded fonts and artwork in the home and confirmation documents remain as supplied.

The date controller retains the original calendar, SVG animation, and slot-button markup. The confirmation controller retains the original map, journey effects, customer cards, dialogs, and PNG booking-pass generator. Customer and review controllers update the existing elements and clone their supplied slot rows; they contain no replacement page templates.

## Technical fixes

- Corrected the original SVG time-tab handler, which incorrectly treated SVG `className` as a string.
- Replaced sample dates, totals, and customer details with the active booking.
- Changed the customer-page action to **Review booking**, matching the requested order.
- Retained the date page’s sticky footer on desktop as well as mobile.
- Fixed the expired remote turf thumbnail by recovering that same thumbnail from the supplied date-page screenshot. No replacement artwork was generated.
- Kept zoom available without changing the mobile layout.
- Used the original home dialogs for My Booking and retained the existing gallery/contact behavior.

## Backend status

With empty Supabase variables the service runs locally in demo mode. The original review notice and confirmation label identify demo reservations; they do not reserve the real ground. There is no added demo banner that changes page spacing.

The existing Supabase project is connected. Its seven migrations provide booking, venue, customer, staff, pricing, storage, support and policy functionality. See [backend setup](docs/backend-setup.md) and the [continuation verification report](docs/verification/continuation-report.md).

The supplied confirmation design includes an address/map workflow, while the supplied customer form has no address field. A real address is therefore shown only when entered through **Edit starting point**. Example customer addresses and coordinates are not assigned to actual bookings. External map tiles require internet; public geocoding remains disabled unless an approved provider is configured. **Get Directions** works with the source destination and the optional entered address. Authorized scanner operators can verify booking UUIDs through the protected scanner RPC.

Venue details, support contacts, pricing, weekly availability and published policies are managed in Supabase through the admin pages. Customer pages read this configuration.

## Deployment

The existing Vercel project is linked in `.vercel/project.json`. `vercel deploy` builds a preview; `vercel.json` provides admin/account rewrites. Only the generated `dist/` output is served. Preview URL and verification details are in the continuation report.

Do not add service-role keys to frontend variables. The publishable key is the only browser-side Supabase key needed.
