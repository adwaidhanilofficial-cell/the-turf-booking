# TURF admin page repair

## Diagnosis and correction

The first implementation interpreted the right half of the Today reference as a separate revenue destination. It split the dashboard renderer into Today/revenue variants and pointed the Reports bottom tab at that revenue route. Reports retained an older implementation, and the development preview replaced More with a small actions dialog. This was incorrect: the reference panels are successive scroll positions of their respective pages.

Today now renders one continuous dashboard from its header to Today's Summary. Reports renders the full analytics reference, and More renders all three reference panels as one continuous menu. The original obsolete Reports/More implementations and preview popup branches were removed. `/admin/revenue` only remains as a compatibility redirect to Today's revenue section.

## Preview

- [Today](http://127.0.0.1:5176/admin/?preview=1)
- [Bookings](http://127.0.0.1:5176/admin/bookings?preview=1)
- [Reports](http://127.0.0.1:5176/admin/reports?preview=1)
- [More](http://127.0.0.1:5176/admin/more?preview=1)
- [Reference comparisons](http://127.0.0.1:5176/docs/verification/admin-repair/comparison.html)

The preview is development-only and labeled as sample data. Live routes retain authentication, role checks and existing Supabase services. Sample booking edits stay in session storage. Preview financial values never enter live records.

## Complete page contents

| Page    | Continuous section order                                                                                                                                                            |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Today   | Header and date, four KPIs, schedule and availability, booking timeline, More Actions, Today's Revenue, Recent Bookings, Pending Dues, Peak Hours, Today's Summary                  |
| Reports | Header and range, tabs, six KPIs, Revenue Trend, Bookings Overview, Peak Hours, Top Customers, Top Playing Days, Booking Status, Revenue Comparison, Payment Method, Export Reports |
| More    | Header, venue banner, Daily Operations, Management, Venue & Booking Setup, People & Access, Content & Communication, Reports & Data, Support & Policies, App Settings, Log Out      |

No requested section is omitted. Each main page uses document scrolling, starts at the top on normal navigation, and has one fixed bottom navigation. Bottom padding, safe-area navigation padding and document scroll padding keep final controls accessible. Bookings retains List, Calendar and Day views; the center control routes to the existing scanner.

## Source files

| Files in `src/admin/`                                                        | Responsibility                                                                                                 |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `main.js`                                                                    | Existing route dispatch, dedicated preview entries, legacy revenue redirect                                    |
| `dashboard-view.js`, `dashboard.js`, `dashboard-preview.js`, `dashboard.css` | Continuous Today renderer, live/sample adapters, corrected links, scroll clearance                             |
| `admin-shell.js`, `admin-pages.css`                                          | Shared page header, navigation, main-page styling and preview link handling                                    |
| `reports-page.js`, `reports-model.js`                                        | Complete Reports page, charts, filters, net payment/date aggregates and sample fixture                         |
| `more-page.js`                                                               | Complete menu and links to existing management features                                                        |
| `bookings-page.js`, `bookings-page.css`, `bookings-model.js`                 | List/Calendar/Day UI, valid calendar math, chronological slots, shared date/filter state, action forms         |
| `bookings-source.js`, `bookings-preview-data.js`                             | Existing booking/payment APIs and isolated sample mutations                                                    |
| `bookings.js`, `management.js`                                               | Retained detail/management features; obsolete page implementations removed; gallery and policy links connected |

## Verification and evidence

Final results on 10 October 2026:

- **26/26 Playwright tests passed** across desktop Chromium and iPhone 13 emulation: `npx playwright test tests/e2e/admin-pages-repair.spec.js tests/e2e/admin.spec.js tests/e2e/dashboard-redesign.spec.js --workers=1`. This includes the existing 20-route admin smoke checks and real file-content checks for fixture-backed CSV, Excel and PDF exports. [Final browser log](verification/admin-repair-all-tests.log).
- **3/3 model tests passed** for calendar boundaries, slot occupancy, recurring blocks, net receipts, cancellations and India payment dates. [Model test log](verification/admin-model-tests.log).
- **Production build passed**, with the existing large dependency-chunk warning. [Build log](verification/admin-repair-final-build.log).
- Screenshot capture recorded **zero browser errors**, no overflow and visible final sections for all six page/mode captures. [Capture assertions](verification/admin-repair/evidence.json).

Earlier verification runs caught and corrected scroll clearance, a test selector mismatch and overlapping test-output artifacts. The final test run above used a single worker and passed in full.

The top, middle, bottom and full page of Today, Reports and More were captured and visually inspected. The same evidence exists for the three Bookings modes in `verification/admin-repair/`. `evidence.json` records all final sections visible, no horizontal overflow and no browser page errors. `comparison.html` and the six `*-comparison.png` images pair each page with its correct uploaded reference.

Top/middle/bottom images preserve actual fixed navigation. Full-page overview images position that same bar at the bottom solely for an unobscured comparison; application behavior remains fixed.

Test commands and results are recorded in the adjacent verification logs. The focused browser suite asserts page ownership, every required heading, navigation isolation, widths 375/390/393/414/430, final content clearance, booking filters/search/calendar/day periods, add/block/collect/check-in/cancel workflows, conflict rejection, preview isolation, API errors and customer-role rejection. Existing API fixtures verify live rendering and payment/export integration without creating real records.

## Remaining differences and limits

- Inter/Lucide, an emoji football mark and customer initials replace unavailable original font/icon/logo/portrait assets. The existing turf photograph differs from the reference banner. Spacing and chart shapes are close recreations, not an exact pixel match.
- Browser pages omit fake iPhone status bars and repeated continuation headers. Navigation consistently uses **Reports**. More uses **Block Slot** and **Blocked Slots**, as requested.
- Calendar dates and chronological Day labels correct errors in the reference. Morning shows 6 AM–noon; Afternoon and Evening expose later hours. Unpaid bookings still occupy slots. Recent booking times match their actual sample slots. Percentages use correct rounding (112/128 = 88%).
- Reference aggregate totals are presentation fixtures; they are not implied to be sums of the small visible sample booking list. Live Reports calculates values from authorized records. Live weather is not fabricated.
- Live exports use the existing CSV/Excel/PDF export page; preview export downloads clearly labeled sample CSV. Deep management links in preview explain that sign-in is needed. Scanner camera and physical QR scanning require an authorized session/device and were not exercised against real bookings.
- Live manual booking uses an existing customer identity because the current backend does not provide an admin API for creating a new authentication identity. New customers can register in the existing public flow.
- Booking creation uses the existing server RPC and its conflict protection. Maintenance blocking rechecks current bookings/availability immediately before saving, but the existing maintenance API does not atomically lock against a simultaneous booking from another client. No database schema or production data was changed in this UI repair.
