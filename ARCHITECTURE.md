# Architecture

## Runtime boundaries

This is a Vite multipage application using JavaScript ES modules and Tailwind CSS 3, not a React/Next.js application. Static pages and bundled code are served by Vercel. Browser code talks directly to Supabase Auth, PostgREST RPC/table endpoints and Storage under user sessions. The only repository-hosted server function is the Deno `supabase/functions/invite-staff/index.ts` Edge Function. No Vercel API routes or separate Node backend are present.

The build adapter `scripts/design-pages.js` loads the six HTML files in `design/original-pages/`, binds selectors and injects controllers. These HTML files are essential source, even though they live under `design/`. Vite route stubs and `vite.config.js` select the ten entry points. CSS, font packages and assets are bundled locally where configured. Map tile/routing services still require network access.

## Routes

| Route                                                                                                                                                                          | Entry/controller                      | Behavior                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------- | ----------------------------------------------------- |
| `/`                                                                                                                                                                            | `src/main.js`, `src/pages/home.js`    | Venue, contacts, gallery, booking lookup              |
| `/date-time/`                                                                                                                                                                  | `src/pages/date-time.js`              | Availability, date/time selections, pricing           |
| `/customer-details/`                                                                                                                                                           | matching page controller              | Name, mobile, Kerala area/PIN, player count           |
| `/review-booking/`                                                                                                                                                             | matching page controller              | Review/edit draft and submit                          |
| `/booking-checking/`                                                                                                                                                           | matching page controller              | Wait for successful booking and transition            |
| `/booking-confirmed/`                                                                                                                                                          | matching page controller              | Receipt, QR/pass, map and directions                  |
| `/auth/`, `/profile/`                                                                                                                                                          | `src/customer.js`                     | Customer access resolution, profile/bookings          |
| `/policies/`                                                                                                                                                                   | `src/admin/main.js`                   | Published policies; `?slug=faqs` reads FAQs           |
| `/admin/login`                                                                                                                                                                 | `src/admin/main.js`                   | Staff login, recovery and MFA checks                  |
| `/admin/`                                                                                                                                                                      | `dashboard.js`, dashboard view/styles | Operations dashboard                                  |
| `/admin/bookings`                                                                                                                                                              | bookings page/model/source            | List/calendar/day views and filtering                 |
| `/admin/bookings/:id[/edit]`                                                                                                                                                   | booking-detail page/view              | Detail, edit, check-in, cancel                        |
| `/admin/payments[/id[/confirmation]]`                                                                                                                                          | payments page/payment workflow        | Collection, claims, review, refund and reconciliation |
| `/admin/reports`                                                                                                                                                               | reports page/model                    | Reporting, unpaid and revenue calculations            |
| `/admin/customers[/id]`                                                                                                                                                        | customer page/profile modules         | Profiles, history, notes, tags and images             |
| `/admin/more`                                                                                                                                                                  | more-page                             | Management navigation                                 |
| `/admin/account`, `/admin/security`, `/admin/notifications`                                                                                                                    | account/management modules            | Staff account, security and notices                   |
| `/admin/venue`, `/pricing`, `/maintenance`, `/staff`, `/reviews`, `/announcements`, `/exports`, `/scanner`, `/policies`, `/support`, `/faqs`, `/settings` (all under `/admin`) | management/settings modules           | Permission-gated operational screens                  |

`/admin/dashboard` redirects to the dashboard; `/admin/revenue` redirects to the revenue section. The legacy `/06-booking-confirmed.html` path is rewritten to the confirmation entry in Vite and Vercel. Vercel rewrites `/admin/:path*` to the admin entry and provides account/policy rewrites.

## State, requests and authorization

`src/lib/store.js` persists booking drafts and receipts. `booking.js` implements selection, input, total and India-time helpers; `navigation.js` handles route navigation/guards. `request.js` bounds booking requests. `kerala-location.js` searches the static postal dataset; `qr.js` supplies the QR generator and retains its license notice.

`src/services/bookings.js` switches between local demo and Supabase operations. Connected booking creates/reuses an anonymous or existing Auth session, sends a stable request UUID to `create_customer_booking`, and only produces confirmation after success. The database recalculates availability, price and limits. Browser validation is a usability aid, not the authority. Cancellation releases slots transactionally; payment operations maintain events and computed balances.

`src/services/supabase.js` creates the client, handles remembered/session storage, applies a 20-second fetch timeout, fetches the authenticated user and calls `my_access`. It provides paginated rows, mutations, image uploads and signed URLs. `src/admin/context.js` mirrors permissions for UI visibility; database RLS and guarded functions are the enforcement boundary. Roles reside in `profiles`, not user-editable metadata. The newest migration narrows staff-access configuration to administrators; older migration definitions are superseded.

`src/admin/*-source.js` separates queries from view models. `operations-source.js` connects current business operations. Preview modules generate sample data under `import.meta.env.DEV` and `?preview=1`; this is a local development feature. Export code uses ExcelJS/jsPDF and storage metadata. Payment records represent venue collection bookkeeping, not a connected card-payment gateway.

## API surface

Supabase supplies `/auth/v1/*`, `/rest/v1/<table>`, `/rest/v1/rpc/<function>`, `/storage/v1/*` and `/functions/v1/invite-staff`. `docs/DATABASE_OBJECTS.md` lists migration-defined tables, relationships, functions and triggers. Check the final definition in migration order when changing signatures. Do not duplicate business rules solely in browser code.

## Dependencies and external services

Direct dependencies: Supabase JS 2.117.1, Leaflet 1.9.4, jsPDF 4.2.1; ranged versions of ExcelJS, Lucide, Inter and Plus Jakarta Sans. Development uses Vite 7, Tailwind 3, PostCSS, Autoprefixer, Cheerio, Playwright, PGlite and Prettier. `package-lock.json` pins the exact installed graph; `docs/DEPENDENCY_VERSIONS.md` records resolved direct versions.

External links/services include ArcGIS map tiles, optional Photon/OSRM, Google Maps directions, telephone/email/WhatsApp links, and the GeoNames-derived Kerala dataset. There is no evidence in source of a configured payment processor, SMS provider, webhooks, or OAuth provider credentials; dashboard-only integrations remain an audit item. Venue defaults mention both Kunnamkulam and Kannambra; confirm the real business location in live settings before release.
