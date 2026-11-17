# TURF — COMPLETE CODEX MASTER SPEC (ALL IN ONE)

> This file combines the full PRD, the UI component specifications, design tokens and UX copy. See the ZIP for the 13 referenced screenshots. All values below are target specs, not extracted exact source pixels.

# TURF — Full Product Requirements Document (Codex Implementation Contract)

**Version:** 1.0 · **Prepared:** 22 October 2026 · **Product:** TURF customer booking website + turf operations admin panel  
**Primary venue:** Panchayath Ground, Kannambra-I, Kerala 678686, India  
**Time zone:** `Asia/Kolkata` (IST) · **Currency:** INR (`₹`) · **Language:** English first; Malayalam-ready strings  
**Existing implementation:** Supabase + Vercel; inspect and extend the actual repository before selecting/modifying frontend framework.

> **Status:** This is a complete implementation specification derived from the user's screens and feedback, **not** an assertion that these features already exist. Where screenshots conflict with real-world behavior, this PRD's explicit rules win. The screenshots guide appearance; the database/server rules govern behavior. No screenshots provide reliable pixel-exact CSS values; the measurements below are **deliberate target tokens** Codex must implement and visually calibrate against the bundled references.

## 0. How Codex must use this document

1. Read **this PRD**, `DESIGN_TOKENS.json`, `UI_COMPONENT_SPECS.md`, `CODEX_HANDOFF.md` and all `reference_screenshots/` before any significant UI change.
2. Inspect the existing repo, branches, package manager, dependencies, routes, Supabase schema/migrations, RLS, Edge Functions, deployment variables and data. **Preserve working code, existing table IDs and live customer reservations.** Do not scaffold a second project or mix unrelated app/game directories into TURF.
3. Produce a gap analysis before implementation: `implemented`, `partial`, `missing`, `unsafe`, `blocked-by-unknown`. Implement P0 first, then P1; do not erase functional screens simply to recreate images.
4. Use design tokens, accessible components and consistent interactions; adapt visually at 360/390/412px phones as well as tablets/desktops. Never use screenshots as flattened background images to fake UI.
5. Never pretend static/mock values are live, or a payment is complete without a stored authorized event. Use real Supabase data and server-side checks.
6. For unclear content (e.g. real ad destination, live UPI account, exact turf geocoordinates, legal policy), expose admin-configurable inputs and safe placeholders; do not invent business data.
7. Do not change production data/schema destructively without a reviewed migration and a backup plan. Keep secrets out of chat, commits, browser bundles and PRD.
8. Ship unit, integration, E2E, responsive, RLS and booking-concurrency tests alongside features; provide an implementation summary of changed files and any remaining blockers.

### 0.1 User-confirmed non-negotiables

- **Visual identity:** almost-black/very-dark-green **PAGE background**, pure white rounded **CARD backgrounds**, near-black text **INSIDE cards**, saturated turf green primary actions, orange unpaid, red cancellation, blue/green links. Do **not** render the cards charcoal/dark merely because the page is dark. This was explicitly corrected multiple times.
- Customer website is easy to book without standard email/password signup. Staff/admin access requires authentication and permissions; customers cannot see admin controls.
- Customer Home hero/banner and the **previously empty white space at top of booking screen** are **two separate ad/announcement placement surfaces**. The admin can publish to either or both.
- Admin quick operations open a white **bottom sheet rising from the bottom to mid/high viewport**, with dimmed underlying page (not separate full pages unless large workflow demands it).
- Booking details include a **real-time slot progress bar** and a **clearly visible red Cancel Booking button**; unnecessary three-dot menus were rejected on this page.
- Booking confirmation and payment are separate states. An unpaid customer can still have a confirmed booking.
- Cash and UPI **pay at venue**; admin captures/accepts money via explicit flow. Online card checkout is not part of the required MVP.
- Customer-only identity/history must be protected; an admin viewing a customer profile can see extra admin notes and management actions, but customer-facing profiles must not expose these.

## 1. Product vision, users and scope

**Vision:** Let customers reserve a turf in minutes, while giving venue operators one accurate place to control slots, customers, payments, access, notices, offers and reporting.

**Personas:**
- **Customer:** wants quick availability, prices, clear slot selection, a trusted booking confirmation and easy access to their booking; may not want an account.
- **Owner:** needs full venue configuration, operational control, reports, ads, staff access and auditability.
- **Admin/Manager:** manages daily bookings, customers, payments, cancellations and maintenance according to granted permissions.
- **Staff:** checks bookings/QR, records payment or supports operations according to permission; cannot silently acquire owner powers.

**P0 / MVP:** Customer home, available-slot search/booking, guest verification, confirmation/My Booking, admin today/bookings/booking detail, payment and cancellation sheets, real-time blocking, customer profiles, admin More navigation, announcement/ad management, safe roles/RLS, core reports and audit logs.

**P1:** Gallery management, reviews where data exists, customer self-service limited cancellation, configurable policies, advanced reports/export, support pages, staff roles/permissions, multi-banner scheduling and impression/click tracking.

**P2 / explicitly future:** Repeat-weekly booking (show **Coming soon**, disabled); automated payment gateway/webhook; sophisticated multi-venue marketplace, loyalty, dynamically negotiated pricing or embedded ad billing. Avoid displaying unbuilt features as working.

**Non-goals:** Online financial product onboarding for advertisers, real bank integrations, selling Kuri/financial products, live payment settlement or KYC, games unrelated to booking, public access to internal customer records.

## 2. IA / Sitemap / Route contracts

Actual paths can adapt to existing routing; keep route meaning and access guarantees.

### 2.1 Customer routes

| Proposed route | Name | Content | Access |
|---|---|---|---|
| `/` | Customer Home | Nav, hero announcement/ad carousel, next verified booking, gallery, quick actions | Public, with private widgets gated |
| `/book` | Booking | Bottom-sheet or screen with date, daypart, start, duration, summary | Public; verified for submit |
| `/book/details` | Customer details | Name, phone, area+PIN, email optional, player count, terms | Booking flow |
| `/book/confirmation/:code` | Booking confirmation | Success state, reference/QR, date/time, venue, map/directions | Verified holder or one-time secure token |
| `/my-bookings` | My Booking | Identity verification and booking list | Verified phone/session |
| `/my-bookings/:code` | Booking detail | Relevant booking information and allowed actions | Verified booking owner |
| `/location` | Location | Venue details/directions/map | Public |
| `/contact` | Contact | Phone/WhatsApp/support and venue info | Public |
| `/gallery` | Gallery | Venue images and captions | Public |
| `/rules`, `/terms`, `/privacy`, `/cancellation-policy` | Policy/info | Published content | Public |
| `/offers/:id` (optional) | In-app ad destination | Approved, live promotional information | Public |

**Customer top navigation (from screenshot):** Book a Turf, Location, Contact, My Booking, hamburger Menu. On mobile, keep quick icons + captions; mark the active tab with green and small underline; menus must be keyboard/screen reader accessible.

### 2.2 Admin bottom navigation

Five persistent destinations: **Today**, **Bookings**, **Scanner** (raised green center scan icon), **Money/Reports** and **More**. Screenshots label the finance destination **Money**; preserve label unless existing implementation already standardizes on Reports. Do not create two identical competing tabs.

| Proposed route | Screen |
|---|---|
| `/admin` or `/admin/today` | Today dashboard |
| `/admin/bookings` | Bookings calendar & list |
| `/admin/bookings/:id` | Booking Details |
| `/admin/scan` | QR / booking-code scanner |
| `/admin/money` | Payment overview & unpaid |
| `/admin/reports` | Detailed reports |
| `/admin/more` | More menu index |

### 2.3 Admin More menu — exact groups from reference

1. **Venue summary card:** Panchayath Ground / Kannambra-I, Kerala 678686; turf photo with Call, Location and Edit.
2. **Daily Operations:** Today's Schedule; Add Booking; Scan Booking; Block Time.
3. **Management:** Customers; Payments.
4. **Venue & Booking Setup:** Venue Details; Pricing & Slots; Blocked Times.
5. **People & Access:** Staff & Access; Customer Profiles.
6. **Content & Communication:** Announcements (opens Announcements & Ads); Reviews; Gallery.
7. **Reports & Data:** Reports; Export Data.
8. **Support & Policies:** Terms & Conditions; Privacy Policy; Cancellation & Refund; FAQs.
9. **App Settings:** System Settings; Your Profile; Security; Log Out.

Keep grouped rounded white list cards with a colored icon tile at the left, title, one-line supporting text, and chevron-right at the right. The More landing page shows venue, Daily Operations and Management first; deeper sections scroll on the More details page(s) if needed. Menu entries must route to real functions or clearly state not yet available.

## 3. Design system: immutable implementation targets

**Primary visual reference priority:** (1) user's original screenshot and explicit correction; (2) later user-approved information architecture; (3) generated mockups as illustrative examples only. Generated screens sometimes show fake 60% progress before a slot starts, past-dated notices as active, incorrect dates and fake payments; **do not reproduce those logic errors**.

### 3.1 Foundational design decisions

- **Font family:** `Inter`, fallback `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Noto Sans', Arial, sans-serif`. This is an **implementation choice**, not a forensic claim about screenshot typography. Include only licensed/app-distributed font via approved means or system fallback. No extra display font.
- All typography uses `rem` or `px` mapped to CSS tokens; root `16px` at normal browser settings; respect user zoom/text scaling; body 14–16px in cards.
- **Main mobile reference viewport:** `390 × 844 CSS px` (plus 360 and 412). Treat screenshots at 768/864/941 widths as high-density raster examples, not CSS pixel dimensions.
- **Outer app page:** `#061716` (near-black green). Optional upper background gradient to `#07100F`; never replace white cards with dark ones.
- **Cards/sheets:** `#FFFFFF`; headings/text inside `#111827` or `#0B1320`.
- **Primary turf green:** `#008F5B`; pressed `#007449`; light green `#E7F7EF`.
- **Semantic statuses:** Confirmed/Paid green, Unpaid/Pending orange `#F97316`, Cancelled/destructive red `#EF262D`, optional informational blue `#1677F0`, disabled grey.
- **Mobile gutters:** 16px; between major sections 16–20px; inner card padding 16px; content row gap 12px; 8px grid.
- **Cards:** border radius 20–24px, subtle 1px border `#E7EAEE`, small neutral shadow. No massive blurred color glows.
- **Buttons:** primary height 48px, medium 44px, action/CTA 48–52px, icon taps min 44×44px; 12–14px radii. Delete/Cancel full contrast and explicit labels.
- **Touch:** all interactive controls at least 44×44px; focus visible, no color-only meaning, descriptive aria names; content keyboard navigable.
- **Icons:** `lucide-react` exact names (if React; other frameworks use equivalent Lucide SVGs with the same visual shape). 20–22px in content, 22–24px nav, strokes 1.8–2px; maintain consistency. Do not use an arbitrary mixture of Material/FontAwesome/emoji icons in UI.
- **Bottom-sheet:** white, fixed to bottom, radius `24px 24px 0 0`, handle 36×5px `#CBD0D7`, overlay rgba(0,0,0,.55), open/close 260ms ease-out, scroll inner content within max-height 88dvh, safe-area bottom padding. Closing via X, Cancel, Escape and backdrop only when no unsaved critical input; destructive actions need dedicated confirmation.
- **Sticky booking summary:** anchored at viewport bottom, dark/green gradient matching page, visible above safe area; start/end, players/duration, price, CTA.

### 3.2 Core palette

| Semantic token | Hex | Use |
|---|---|---|
| `color.page.bg` | `#061716` | outer app/page background |
| `color.page.bgDeep` | `#04100F` | lower/gradient |
| `color.surface.card` | `#FFFFFF` | booking/white forms, payment history, customer profile |
| `color.surface.soft` | `#F5F7F9` | inputs, tiles, rows |
| `color.surface.greenSoft` | `#E7F7EF` | successful chips and callouts |
| `color.text.primary` | `#101827` | headings and important text on white |
| `color.text.secondary` | `#697586` | metadata, helper lines |
| `color.text.inverse` | `#FFFFFF` | text on dark background |
| `color.border` | `#E5E9EF` | strokes, dividers |
| `color.green.main` | `#008F5B` | primary action, green selected |
| `color.green.dark` | `#006F46` | pressed/hover |
| `color.green.deep` | `#005A3A` | dark filled accents |
| `color.orange.main` | `#F97316` | unpaid/limited |
| `color.orange.soft` | `#FFF0DE` | orange badges |
| `color.red.main` | `#EF262D` | cancel/delete |
| `color.red.soft` | `#FFF0F0` | destructive card/button light fills |
| `color.blue.link` | `#1677F0` | contextual action link |
| `color.neutral.disabled` | `#A5ADBA` | disabled controls |
| `color.maintenance` | `#8E87C9` | maintenance legend |

All actual CSS numbers and component-specific measurements live in `DESIGN_TOKENS.json` and `UI_COMPONENT_SPECS.md`. Canonical logo assets from the existing repository take precedence over any placeholder football mark. The fallback admin brand header uses a 48px green circular football logo, `TURF` in 18px bold white and `Admin Panel` in 12px muted white. Treat this prose and machine-readable tokens as synchronized contracts.

### 3.3 Typography scale (all labels)

| Role | Size / weight / line height | Examples |
|---|---|---|
| Page title | `24px / 700 / 30px` | Booking Details; Customer Profile |
| Page section title | `20px / 700 / 26px` | Payment History, Booking History |
| Card major title | `18px / 700 / 24px` | More category, profile name in compact view |
| Hero heading | `32px / 800 / 38px` | Ground Closed; booking code may use 28–32px |
| Large amount | `26px / 700 / 32px` | money highlights |
| Standard body | `15px / 400 / 22px` | content copy |
| Body strong / control | `15px / 600 / 22px` | input values, buttons |
| Small/metadata | `13px / 400 / 18px` | dates, supporting text |
| Caption / tab | `12px / 500 / 16px` | nav captions, helper text |
| Micro | `11px / 500 / 14px` | badges and minimal dense hints |

Ensure large text and dynamic typography remain readable; no text smaller than 11px, and never shrink essential booking/payment details to fit decorative art.

### 3.4 UI component catalog (normative)

`PageShell`, `AdminHeader`, `CustomerTopNav`, `AdminBottomNav`, `WhiteCard`, `SectionHeading`, `VenueHero`, `StatusBadge`, `IconTile`, `IconButton`, `PrimaryButton`, `SecondaryButton`, `DangerButton`, `GhostLink`, `TextField`, `SelectField`, `DatePicker`, `TimeSlotChip`, `DaypartCard`, `DurationSelector`, `BookingRow`, `SlotProgress`, `PaymentSummary`, `CustomerSummaryStats`, `QRCard`, `BottomSheet`, `ConfirmDialog`, `Toast`, `EmptyState`, `ErrorState`, `Skeleton`, `BannerCarousel`, `AnnouncementBanner`, `AdCard`, `ImageUpload`, `PlacementSelector`, `ScheduleSelector`, `DataTable`, `ReviewCard`, `PolicyEditor`, `RoleChip`.

Variants must be driven by data/state, not duplicated per page. See `UI_COMPONENT_SPECS.md` for explicit heights/padding/slots/icons and `DESIGN_TOKENS.json` for CSS values.

## 4. Customer application — screen-level product requirements

### C-01 Home `/`

**Structure from top to bottom:** compact white top nav → full-width media hero/banner → (when verified) upcoming reservation strip → gallery carousel → Quick Actions → information/policy footer. On mobile, hero media ratio is ideally 16:9 or approx 1.8:1; use safe area for headline/logo and avoid covering faces with text; overlay gradient ensures legibility. Showcase real turf imagery stored in admin Gallery.

**Hero behavior:**
- If one or more currently eligible items match `customer_home_hero`, show a carousel; type can be `announcement` or `promotion`.
- `announcement` may include red announcement badge, title, description, relevant *event* date; `promotion` may show sponsor label, CTA, and sponsor identity when provided.
- If multiple items, order by admin priority then deterministic rotation; dots represent number of banners. Do not auto-rotate aggressively (recommended >=6s, pause on user interaction/reduced-motion).
- If none eligible, show venue's configured default hero (turf photo/name/Book a Turf button).
- An announcement **does not by itself block slots**. If linked to a maintenance block affecting the selected date, show informational state and unavailable booking dates. `hide_hero_booking_cta` hides the hero booking CTA for that specific configured banner, not all site navigation by default.
- Do not replace whole customer Home with an unrelated admin screen.

**Upcoming booking:** Only reveal after verified customer session; show closest confirmed future booking (venue, date, start-end, duration, players, status, View Details). Never show someone else's booking based on name alone.

**Gallery:** Horizontal tiles from published venue photos (e.g. Turf View, Goal Post, Night Play, Facilities). View All to full gallery. Lazy load, alt text.

**Quick actions:** Check Availability -> Booking; Book for Group -> booking with players focus; Saved Slots only if implemented (else disabled/Coming soon); Turf Rules -> published page. Avoid duplicate fake features.

### C-02 Booking date/time selection `/book`

Display as a white scrollable booking sheet over the page (or full-screen at short viewport) with small top drag handle, while the top hero/ad slot remains visible in its designated region if the selected layout allows it. The screenshot shows an empty white top region: use it as `booking_top_banner`, **not** as a giant blank spacer when no ad exists. In that case show compact venue header or collapse the slot gracefully.

**Sequence:**
1. Choose `One-time` (selected); `Repeat weekly` clearly disabled with Coming soon.
2. Date picker/calendar with month arrows, weekdays, visible selection, status dots and date legend: Available green, Limited yellow, Fully Booked red, Maintenance purple/blocked. Date's status calculated from real available slot count.
3. Choose daypart: **Morning 6:00–12:00**, **Afternoon 12:00–18:00**, **Evening 18:00–22:00**, **Night 22:00–23:00**. These labels and cuts are venue-configurable, with defaults matching the screenshot. Times are half-open intervals; a slot starting 22:00 and ending 23:00 is valid.
4. Available start-time cards for selected date/daypart; render local HH:mm with AM/PM. Only show starts that can fit chosen duration entirely in venue operating hours and free slots. Orange Limited may mean fewer remaining starts, not a reservation guarantee.
5. Duration selection: **1, 2, 3, 4 hours** configurable per venue. If actual current product only supports 2–4 hours, respect stored rules. Initially screenshot showed 1-hour ₹500 example; do not disable it without explicit venue configuration.
6. Review the turf mini card, location, perks (only true features), and sticky bottom summary: date, time range, duration, computed total, **Pay at venue**, Continue.

**Booking capacity/slot rules:** Default operating hours 06:00–23:00 local venue time, 60-minute base intervals, up to 4 consecutive hours where enabled; never allow a 22:00 start for a two-hour booking ending after 23:00. Cross-day reservation is out-of-scope unless configured. A booking is a contiguous interval `[start_at, end_at)`; overlapping intervals are forbidden for the same turf. As booking start approaches, availability must be refreshed and server rechecked.

**Pricing:** Use server-side venue price rules. Default illustrative ₹500/hour, so 2h = ₹1000 absent override, never trust client total. Support future price overrides by date/time, but do not invent discount logic. Clearly disclose taxes/fees if configured; otherwise display total.

**CTA:** On Continue, block if no date/start/duration; preserve selection if network failed; provide actionable inline errors for a slot taken in the meantime.

### C-03 Customer booking details

Fields: full name (required), mobile (required, Indian validation), location/area and PIN (required if existing business rule), email (optional unless venue config requires), number of players (required), optional notes, acceptance of published venue terms and cancellation policy (where legally appropriate). Use OTP/secure verification before a guest can see/modify protected booking records. For public guest creation, use short-lived challenge/verified token, not direct anonymous unrestricted DB writes.

**Booking submission states (shown in customer flow):** Checking availability → Checking your details → Creating reservation → Finalizing booking → Confirmed. Each step has bounded timeout and recoverable error state. Do not get stuck in a perpetual Creating reservation / Try Again loop. Use idempotency key so retry cannot create duplicate reservations. No success animation until server transaction commits.

**Rate limit:** Maximum **5 successfully created reservations per verified mobile number per day** (venue timezone). Failed attempts and edits should not count; use server-side atomic/locked computation and anti-abuse throttling on requests separately. Decide whether cancelled bookings count toward the daily limit: safest default **yes** (limit successful creations, prevents abuse), admin overrides auditable.

### C-04 Booking confirmation

Fullscreen success animation only after server confirms commit; show booking reference, QR/check-in token, confirmed reservation badge, turf name/address, date and time, players, amount due and **Pay at venue** unless settled. Route map should fit venue + user-provided origin markers and actual road route **when a geocoding/route service is configured**; if not available, show address and Open Directions. Do not fabricate distance, travel time or route lines. Map interaction constrained enough for readability, but accessible manual directions.

### C-05 My Booking / Customer booking detail

Access by verified phone + OTP or secure booking code association, with server authorization. Show upcoming first, then past/cancelled; relevant payment status and booking status separately. View reference, time, venue, notes, QR, directions, policy and support. Customer editing/cancellation limited by configured policy and verified identity; no admin-only payment mutation, blocking or notes.

### C-06 Venue, contact, gallery, policies

Venue address, validated maps link, public contact phone and WhatsApp configured by owner; venue photos and rules; terms/privacy/cancellation policy read from published admin content. Support an accurate maintenance notice. Proper empty states when gallery/reviews not available.

## 5. Admin app — screen-level product requirements

### A-01 Today dashboard

Header with venue identity and notifications, date-local Today schedule, clear ongoing/upcoming/completed labels, quick-actions and KPI tiles. Operational counters include Total, Collected, Cancelled and Unpaid; optionally current Ongoing. Counters derive from SQL, with date window and timezone explicit. A booking marked Paid is not necessarily time-completed. Primary controls: View More, Add Booking, Block Slot, Scanner. Do not put all content into one unscrollable viewport; keep page scrollable.

### A-02 Bookings calendar/list

Month calendar with arrows, selected day, and **Select Range** mode spanning months; Search, Add and Blocks controls. Booking list displays start-end, customer, players, reservation badge, payment badge and amount. Filter by date/date range, Paid/Unpaid/Partial, Confirmed/Cancelled, checked in and search by booking reference/phone/name. Cards use **green progress for paid and orange for unpaid** only if progress is describing payment; **time progress** is separate and uses neutral/green/orange per semantics (do not conflate them). Tapping a card opens A-03.

### A-03 Booking Details (critical reference screen)

**Page:** Near-black background; white large booking card; header `Booking Details` with Back. **No unnecessary three-dot overflow on page header or payment row.** The card contains:
- `Confirmed` (reservation status) badge or Cancelled state, top; small `Edit` pill can appear if authorized.
- Large booking code e.g. `TRF1234`, real scannable QR linked to secure booking-check-in token (not screenshot art).
- Customer avatar, name, phone, Call and WhatsApp actions; clicking identity opens A-04 full customer profile.
- Icon detail rows: calendar date, clock time range and duration, users player count, Indian Rupee payment summary, file-text special notes.
- Paid example: `Paid · ₹500 (UPI)` with `View Payments`; unpaid example: `Unpaid · ₹500 due` plus prominent `Mark as Paid`/`Accept Payment`. **Never show `(UPI)` for an unpaid booking because payment method is unknown.**
- **Slot Progress:** actual time calculation plus start/end labels, Upcoming countdown or Ongoing elapsed duration or Ended; color treatment accessible. `progress = clamp((now - start)/(end - start), 0,1)` but do not show nonzero fill for Upcoming.
- Clear 2-column actions `Edit Booking`, `Reschedule`, **`Cancel Booking` (red, prominent)**, `Block This Time` with permissions. Keep cancel visible on white card (not hidden in overflow).
- Separate below: Payment History (timestamped amount, Cash/UPI, notes, Add Payment); Customer History KPI strip (Total Bookings, Pending Dues, Total Spent) and View Profile deep link.

**Default example fields in design refs are demo only, not real records:** Rohan Sharma, TRF1234, 29 Sep 2026, ₹500. Replace with database values.

### A-03a Accept Payment bottom sheet

Tap `Mark as Paid`/`Accept Payment` → dim background → white bottom sheet rises 260ms. Header `Accept Payment`, close X and handle; summary (customer, booking ID, booking time, **outstanding** amount). Select **Cash** or **UPI**; default Cash if prior screenshot selected, but persist only after explicit confirmation. Cash path: optional amount (default due), reference/note and `Confirm Payment`. UPI path: show venue's configured QR/UPI ID **only if actually configured**, and provide `Mark Received` after staff visually verifies transaction; do not claim automated verification. Record payment ledger entry, staff ID, method, time, amount, optional reference, idempotency key and audit event. Allow partial payments if enabled. Prevent overpay unless an explicit authorized policy exists; update outstanding and badges atomically. Cancellation of sheet does not write anything.

### A-03b Cancel Booking bottom sheet

Tap prominent red Cancel Booking → white bottom sheet with handle, X, booking summary, reason radio choices: Customer requested, Not showing up, Wrong booking, Other (requires text). If booking has money paid, show policy/refund warning and **separate** recorded refund state; don't imply immediate bank refund. Require explicit red `Confirm Cancellation` and secondary `Keep Booking`. On confirm: validate permissions and current status; persist cancellation reason/timestamp/actor; release interval for availability unless an independent maintenance block applies; update metrics and audit. Don't auto-block slot when cancelled.

### A-03c Edit Booking bottom sheet

White medium/tall sheet, handle, X, booking summary, editable **non-scheduling details** (player count, notes, customer contact/name only if authorized and identity-safe). Save Changes / Discard. Validation on every field, dirty-state warning. For date/time, prefer explicit `Reschedule` flow, not redundant date & start selectors in both editors. If UI retains editable time here, it must invoke the **same server-side reschedule transaction** and availability check; no direct update bypass.

### A-03d Reschedule bottom sheet

Select new date, start, duration; display original time, new time, price difference and any refund/collection requirement **before** save. Server transaction excludes *this same booking* while checking overlap and persists audit history. Recalculate venue price at new time. Cannot move into blocks or occupied intervals; don't silently refund or charge money.

### A-03e Block This Time

Different from cancelling. Shows start/end and an explicit confirmation: `Block this interval after cancelling/moving existing booking?` Do not create a conflicting maintenance block without clear policy/handling. Record independent `slot_blocks` entry and reason. Show Block Time as a standalone action when no booking exists.

### A-04 Customer Profile (admin view)

Header + white profile identity card with avatar, full name, phone, email; four quick actions Call, WhatsApp, Email, Location. A compact KPI row shows **total bookings, total players (aggregate), total spent (paid ledger), and verified review rating only when reviews exist**. Do not fabricate a score like 4.6 without review records; otherwise replace tile with outstanding balance or omit rating.

**Tab/panel model:** `Bookings`, `Payments`, `Photos`, `Notes`, optionally `Details` (as needed). In screenshot initial versions include separate Details; choose 4 clear tabs with Details accessible via Edit/View Details rather than overpopulating top row. Bookings list latest first, each entry date/time/duration, players, payment amount + state, chevron to A-03. Payments shows chronological ledger and dues. Photos shows permitted gallery uploads only. Notes are **admin-only**, with author/date and Add Note. Personal details page or edit sheet includes customer full name, verified phone, email, area+PIN, default player count; only admins can edit.

**Actions:** Add Booking prominent green CTA; restricted menu for Block Customer and Delete Profile (owner only for delete). Do not scatter block/delete buttons into ordinary customer view; destructive actions require confirmation, reason and audit. Blocking customer prevents new reservations according to policy, but does not erase their existing payment history or silently cancel existing bookings.

### A-05 Money / Payments / Unpaid

Payments overview with date-range filters and KPIs: collected, outstanding, refunds due/refunded, Cash, UPI, number of paid/partial/unpaid; use settlement/ledger semantics explicitly. Unpaid dedicated list, search/sort/date range; tapping row opens the same Booking Details and payment sheet. Payment detail/edit/reversal (if permitted) must be audited, not ordinary SQL deletes. Payments row actions should be relevant and consistently located; no decorative three-dot if only one action.

### A-06 Scanner / check-in

QR camera permission with clear fallback to booking code/manual phone+OTP, protected by staff role. Verify signed short-lived or unguessable check-in token server side; do not accept any arbitrary visual QR. Show matched booking/customer/date/time/payment and a `Check In` action; block duplicate check-ins with clear message; capture actor, local time and audit. Staff cannot reveal private customer history to public scanner users.

### A-07 Reports & Export

Full vertical scroll, date range, consistent financial definitions, daily/weekly/monthly totals, reservations by status, completed sessions, occupancy by hour/daypart, collected vs unpaid, cancellations with reasons, payment methods, customer repeats. CSV/XLSX/PDF as supported by existing code; export behind permissions, validate date limits, avoid leaking phone/email to unauthorized roles. Charts must use actual records, with empty states and clear legend. Don't label gross booking face value as collected cash.

### A-08 More menu pages

- **Venue Details:** name, full address, optional verified map pin, phone, pictures, opening hours, facilities, business information.
- **Pricing & Slots:** base rate ₹500/hr illustrative (configured), valid durations, step size, start/end hours, special prices/advance booking days, max bookings/day per verified phone, booking cutoff/cancellation policy link.
- **Blocked Times:** maintenance blocks, date/time range, reason, creator, creation history; prevent overlaps/booking conflicts; unblock with owner permission.
- **Staff & Access:** invite/add permitted staff accounts and roles; role-based permission matrix, revoke sessions/access, audit.
- **Customer Profiles:** searchable list with bookings, pending dues, blocked status; click to A-04.
- **Announcements:** open A-09 Announcements & Ads management.
- **Reviews:** genuine customer feedback only; moderations and reply where policy allows; never fake ratings.
- **Gallery:** upload/tags/order/publish/unpublish venue photos; image optimization and alt text.
- **Terms & Conditions / Privacy / Cancellation & Refund / FAQs:** admin edits versioned content, preview, publish, customer routes show latest published version; legal accuracy remains owner responsibility.
- **System Settings:** notification and app preferences; no exposed service-role secrets.
- **Your Profile:** authorized staff identity, roles, logout.
- **Security:** password/session management, 2FA if supported, access logs.
- **Log Out:** invalidate admin session, return to admin sign-in, don't leave cached protected data accessible.

### A-09 Announcements & Ads — listing and composer (very high priority)

**Admin path:** More → Content & Communication → Announcements → `Announcements & Ads`.

**Listing screen:** Dark outer background, `Announcements & Ads` header, green `+ Create Advertisement / Announcement`, white rounded list card. Segmented filters: `All`, `Active`, `Scheduled`, `Inactive`, `Expired` (and Draft if needed). Each row/card: image thumbnail, title, content type, sponsor name for ads, effective status, scheduled display range, selected placements, enabled state, action `Edit` and `Preview`; duplicate/delete behind explicit action and permissions. **Do not duplicate three-dot icons on one row.** A paused/scheduled item is not “Active” merely because its publish toggle is green.

**Create/Edit screen — precise ordering:**

1. **Placement:** Select one/both tiles: `Customer Home Page Banner` (`customer_home_hero`); `Booking Page Top Banner` (`booking_top_banner`). Both unselected is invalid. Each tile has location icon, descriptive subtitle, outlined/selected green border, checkmark.
2. **Ad Type:** `Announcement` (information/closure/update) or `Promotion / Ad` (partner/offer). Mutually exclusive cards; require type before publishing.
3. **Partner / Brand:** For Promotion, display input/select partner, e.g. **Kannambra Bank Kuri** (illustrative campaign only; real legal entity, permissions and content unverified). For Announcement, may show venue owner as sender; partner optional.
4. **Content:** Required title; concise description; optional overline/badge; accessible image alt text; CTA optional for Announcement, required for clickable Promotion. CTA label e.g. `Learn More` (2–30 characters) and *validated* action type (`external_url`, `internal_route`, `call`, `whatsapp`, `none`). Require corresponding destination if CTA exists. No hidden magic URL or fabricated bank details.
5. **Banner Media:** Upload image with preview, replace/delete; at least one image for a visual promotional banner. Recommended **home 16:9 / ~1200×675**, booking **wider 2.3–3:1 mobile-safe crop**. Store one master and two per-placement focal crop settings (or upload variants); text must remain readable at 360 CSS px. Text should ideally be renderable as actual HTML over media, not permanently baked into an inaccessible image.
6. **Schedule & Status:** Visibility start/end **datetime** in Asia/Kolkata; optional `No end date`; draft vs publish; `Pause` flag; priority; selected placements. **Display window** is separate from **event/offer validity dates**, and both are separate from linked maintenance slot-block intervals. Display behavior uses server time, not device clock. Future-dated published item is `Scheduled`, not Active.
7. **Live preview:** Separate customer Home preview and Booking Top preview, using actual layout rules and crop sizes; show controls to switch or full-screen preview.
8. **Sticky footer:** `Save Draft` secondary, `Publish Ad` or `Publish Announcement` green primary. On success return to list with state; on failure retain edits and show field errors.

**Announcement type-specific fields:** Event date/date range (optional unless notice concerns a date); notice importance (`normal`, `high`); toggle `Hide hero CTA` (only the banner's CTA) and optional **Link to existing maintenance block / Create maintenance block** with explicit review. Publishing the notice alone **never blocks bookings**.

**Promotion-specific fields:** Partner/sponsor required, CTA route required if button displayed, any legally appropriate disclaimer/offer validity period, optional impression/click metrics. **Do not claim the promotional financial product is verified or regulated.** Only publish content supplied and approved by authorized owner.

**Customer Home placement (`customer_home_hero`):** The large hero region directly below white customer navigation. If promotional image, show sponsorship badge/offer title/CTA while preserving nav and upcoming booking below. If maintenance, show red announcement badge and closure copy. Use `heroFocalPoint` and readable gradient overlay. Home hero may rotate eligible items; if zero, use default venue hero. A homepage placement is not automatically a booking screen placement.

**Booking Top placement (`booking_top_banner`):** The user-indicated **blank white region above the booking selection sheet**, after menu/call icons. Render active matching ad as image/banner in this reserved surface with rounded lower corners; the booking sheet remains below and functional. On narrow screens target visible banner height approx 160–220px; crop without squashing. If no eligible ad, collapse/reduce blank area to normal compact venue masthead; do not leave a huge white empty block. Banner may link via CTA, but selecting dates/slots must not cause accidental ad clicks. Add carousel dots only when >1 eligible item.

**Ad eligibility pseudo-code:**

```ts
function effectiveAdStatus(ad, now) {
  if (ad.isDraft) return 'draft';
  if (ad.isPaused) return 'inactive';
  if (now < ad.displayStartAt) return 'scheduled';
  if (ad.displayEndAt && now >= ad.displayEndAt) return 'expired';
  return 'active';
}
function eligibleAds(all, placement, now) {
  return all.filter(a => a.placements.includes(placement)
    && effectiveAdStatus(a, now) === 'active')
    .sort((a,b) => b.priority-a.priority || a.createdAt.localeCompare(b.createdAt));
}
```

Remember: **1 October 2026 is Thursday**, not Wednesday as erroneously printed on one older mockup. As of this PRD (22 October 2026), a campaign with display end 1 October is expired. It may be retained as a historical/sample record but must not be a live item in production. Client display dates are generated with Intl locale/timezone, not hardcoded labels.

**Example: Kannambra Bank Kuri offer (DEMO, not real bank content).** Placement both; Promotion/Ad; brand `Kannambra Bank Kuri`; title `Kuri Offers Now Available`; short description `Ask the partner about its current plans and terms.`; CTA `Learn More`; destination *not publishable until admin provides a legitimate approved URL/page*; display range configured by admin; mock creative uses green + gold illustrative imagery; never imply guaranteed returns/safety or invented product promises. Published state only after required validation.

**Banner analytics (P1):** `ad_impressions` when rendered in actual viewport (dedupe appropriately), `ad_clicks` on deliberate CTA; no invented counters. Aggregate visible only to authorized admins; sampling/privacy limitations disclosed.

### A-10 Manual booking / manual check-in

Admin Add Booking uses the same availability and pricing validation as customer booking. Admin may select known customer by verified lookup or enter a new customer; record `source=admin`, `created_by`. Walk-in bookings cannot override existing reservations unless explicit owner override is implemented with high-risk audit. Quick Check-in uses scanner/OTP/booking code; avoid exposing secrets.

## 6. Booking, payment, time and availability state machines

**Never collapse unrelated state dimensions into one `status` string.**

### 6.1 Canonical states

```ts
type BookingStatus = 'confirmed' | 'cancelled';
// 'pending_create' is an API operation state, not a bookable persisted reservation.
type TimeStatus = 'upcoming' | 'ongoing' | 'ended';   // DERIVED from now and start/end
type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refund_due' | 'refunded'; // DERIVED from ledger, refund context
type CheckInStatus = 'not_checked_in' | 'checked_in';
type SlotAvailability = 'available' | 'limited' | 'fully_booked' | 'maintenance';
type AdStatus = 'draft' | 'scheduled' | 'active' | 'inactive' | 'expired'; // DERIVED
```

**Booking record:** A confirmed booking reserves interval even if unpaid, until cancelled. `TimeStatus` is derived from `start_at` and `end_at` relative to server/current clock in venue timezone; ended time does not implicitly mean payment received. If separate `no_show`, `completed_session` business flags are required, model them explicitly, not by blindly overwriting booking confirmation.

### 6.2 Slot progress

| Condition | Label | Visual |
|---|---|---|
| Cancelled booking | `Cancelled` | Red/neutral cancelled notice; no animated progress |
| `now < start` | `Starts in Xh Ym` (or date/time) | 0% filled, start/end annotated |
| `start <= now < end` | `In progress · Xm of Ym` | Fraction elapsed; animation not deceptive |
| `now >= end` | `Time ended` / `Completed session` when checked | 100% static |

Progress uses local-time formatting but UTC timestamps under the hood. If `start_at === end_at`, reject invalid booking, avoid divide by zero. Recalculate at least each minute when visible; server validates actual status for actions. A date in Sep 2026 is **past** on 22 Oct 2026; mock text must not say starts in 2h.

### 6.3 Availability and transactional concurrency

For one turf, reject overlapping `[start,end)` for confirmed reservations and active independent slot blocks. Overlap test: `candidateStart < existingEnd AND candidateEnd > existingStart`. Enforce at database level as possible (Postgres `tstzrange` exclusion constraint with GiST, conditioned on status) or via a serializable transaction/locked interval ledger with unique occupancy rows. API-side check alone is not enough. Reservation and block writes must be atomic with collision errors and safe retry.

Slot state available/limited/full/maintenance is computed from candidate durations and free intervals. `limited` threshold must be configurable; it is not an invented real-time crowd metric.

### 6.4 Money and ledger correctness

- `booking.total_amount`: charged face value after any configured pricing rules, stored as integer paise to avoid floating-point rupee precision errors.
- `payments`: append-only payment entries, positive money received, actual method `cash`/`upi`, authorized actor, reference if provided, `received_at`.
- `refunds`: separate lifecycle/ledger records, not a negative fake Cash payment or automatic promise; supported refund methods and state must reflect what owner has actually done.
- `paid_amount`: sum valid received payments less reversed/adjusted entries if applicable. `outstanding = max(booking.total_amount - net_paid,0)` with refunds handled transparently according to cancellation ledger.
- `unpaid` if net paid = 0 and total >0; `partial` if 0 < paid < total; `paid` if paid >= total (subject to outstanding refund state on cancellations).
- Cancellation does not automatically erase or refund money; show `refund_due` only when configured policy/rules determine owed amount, and record manual action separately.
- Payment method for unpaid bookings is `Not paid` / `Due at venue`, never `(UPI)` by assumption.
- Reporting: **Collected** is ledger amount received during selected date window; **Booked Value** is value of reservations; **Outstanding** is unpaid balance. Keep distinct.

### 6.5 Rate limits, limits and no-show

Max 5 successful bookings per verified phone **per IST calendar day**, server-enforced; a cancelled creation still counts per abuse-resistant default. Additional endpoint throttling by IP/device/phone to prevent OTP abuse, without allowing easy denial of service. Player-count min/max configured, e.g. min 1; never invent a fixed upper limit without venue settings. No-show may be explicitly marked by staff after configurable grace period; do not automatically cancel a paid past booking just because time elapsed.

## 7. Data model (Supabase/Postgres — logical contract)

Before migration, map these fields onto current existing schema; **do not create duplicate tables merely because names differ**. Use UUID IDs internally and separate public booking reference. All `*_at` are UTC `timestamptz`; all money integer paise (or migrate with safe compatibility).

### 7.1 Required tables / entities

| Entity | Core fields / constraints | Important indexes / RLS |
|---|---|---|
| `venues` | id, name, public_address, locality, pin, lat, lon, phone, timezone, is_active, default_hero_media_id | owner/staff can update by role; public sanitized read |
| `turf_spaces` | id, venue_id, name, active, timezone override optional | FK venue; reserve per space |
| `venue_hours` | id, venue_id, weekday, local_open, local_close, exceptions | venue/time query |
| `pricing_rules` | id, venue_id/space_id, date_range/daypart/days, duration rules, price_paise, priority | indexed applicability; admin-only write |
| `customers` | id, name, verified_phone_e164 unique where valid, email, area, pin, default_players, is_blocked, created_at | phone lookup restricted; PII behind RLS |
| `phone_verifications` | id, phone hash, challenge code hash (not raw), expiry, attempt counters, verified_at | short retention; never public read |
| `bookings` | id, public_code unique (e.g. TRF1235), venue_id, space_id, customer_id, start_at, end_at, players, total_paise, notes, booking_status, source, created_by, idempotency_key, cancelled_at/reason | composite space/time index; DB overlap enforcement; customer owner/staff RLS |
| `slot_blocks` | id, venue_id, space_id, start_at, end_at, reason, source (`maintenance`,`manual`), created_by, cancelled_at | range/index; enforce conflict rules |
| `payments` | id, booking_id, amount_paise, method `cash`/`upi`, received_at, reference, notes, recorded_by, idempotency_key, voided_at | booking/time; restricted inserts/read |
| `refunds` | id, booking_id, payment_id optional, amount_paise, method, status, processed_at, recorded_by, reason | admin/owner only; audit |
| `booking_checkins` | booking_id unique, checked_in_at, checked_in_by, source | authorized staff only |
| `customer_notes` | id, customer_id, note, author_id, created_at, updated_at | **admin-only**, never customer RLS read |
| `venue_media` | id, venue_id, storage_path, alt, type, ordering, published | public published read, owner/staff write |
| `announcements_ads` | id, venue_id, type, title, description, sponsor_name, badge, cta_label, cta_kind, cta_target, draft, paused, priority, display_start_at, display_end_at, event_start_at, event_end_at, importance, hero_cta_hidden, maintenance_block_id, image_id, image_crops, created_by | status index; public eligible read sanitized; admin write |
| `ad_placements` | ad_id, placement enum `customer_home_hero`/`booking_top_banner` | PK compound; public eligible list |
| `ad_events` (P1) | id, ad_id, placement, event_type impression/click, time, privacy-safe session hash | aggregate; bot/rate protections |
| `staff_accounts` | auth_user_id, venue_id, role, active, last_seen | **verified auth only**, no self-escalation |
| `role_permissions` (optional) | role, permission code, allowed | owner controls, immutable defaults |
| `audit_logs` | id, actor_user_id, action, entity_type, entity_id, before_json, after_json, occurred_at, request_id | append-only, owner read |
| `policy_documents` | id, venue_id, type, version, body, is_published, published_at | published public read |
| `reviews` (P1) | id, venue_id, customer_id, booking_id, score, text, moderation_status, created_at | only approved public read, verified data |
| `system_settings` | venue_id, key, JSON validated value, updated_by, updated_at | admin only |

Store images in private/public Supabase Storage buckets with correct object access; avoid publicly exposing unapproved match photos or confidential ad drafts. Only expose sanitized published versions through signed or public URLs as appropriate.

### 7.2 Postgres constraints/invariants

- `end_at > start_at`; price and received/refunded amounts >=0; players positive within policy.
- UUID internal PKs, public code high-entropy or randomly generated with uniqueness; QR token separate, non-enumerable/signed.
- Foreign keys and soft deletion where needed. **Never hard-delete the sole record of collected cash or a legally retained invoice due to a profile deletion click.** PII deletion/anonymization separately controlled.
- Booking collision enforced DB-side. `CREATE EXTENSION btree_gist` only after checking deployment permissions and current indexes. Include `status='confirmed'` partial exclusion if supported; test cancellation clears conflict.
- `slot_blocks` overlap with bookings is checked transactionally; separate tables' exclusion checks alone do not cross-check each other.
- Idempotency key unique per operation/scope; repeated requests return original result rather than duplicating payments/bookings.
- RLS enabled and tested on every private table; public session cannot `SELECT * FROM customers` or update payments/ads.
- Ad display/end validation: end strictly later than start; priority bounded; type-specific required fields and targets validated before publish.

### 7.3 Suggested permission matrix

| Capability | Customer/Guest | Staff | Manager/Admin | Owner |
|---|---|---|---|---|
| Browse public venue/eligible ads | Yes | Yes | Yes | Yes |
| Create own verified booking | Yes | Yes | Yes | Yes |
| View own protected booking | Verified own only | Assigned venue | Assigned venue | All owned venues |
| View customer PII / internal notes | No | Limited to job role | Yes assigned venue | Yes |
| Accept cash/UPI received | No | If granted | Yes | Yes |
| Cancel/reschedule booking | Own only if policy grants | If granted | Yes | Yes |
| Block times / set prices | No | Usually No | If granted | Yes |
| Publish ads / edit policy | No | No | If granted | Yes |
| Manage staff and roles | No | No | No (unless granted by owner) | Yes |
| Delete/anonymize customer | Own privacy request route only | No | No | Yes, constrained/audited |
| Export PII/financial reports | No | No | If granted | Yes |

**No customer admin sign-in:** Allow guests via secure token-based customer endpoints, not by reusing admin role. Supabase anonymous auth may be enabled, but anonymous identities are *not* permission to read arbitrary customer PII or write payment records.

## 8. Server/API contracts and event processing

Implement through existing framework + Supabase Postgres functions/Edge Functions/server routes as appropriate. Every mutation performs authorization, validation, anti-race handling and audit. Endpoint names are suggested; preserve current routes if equivalent.

| Action / RPC | Input | Successful output | Required safeguards |
|---|---|---|---|
| `GET /api/public/venue` | venue slug/id | sanitized name, hours, images, policies | no private data |
| `GET /api/availability` | space, local date, duration | free intervals, day statuses, server price | timezone, overlap & blocks |
| `POST /api/booking/verify-phone` | phone + challenge | challenge/verified session | OTP throttling/expiry |
| `POST /api/bookings` | verified token, customer details, space, start, duration, idempotency key | code, booking, final price, success | atomic conflict check, rate limit, no price injection |
| `GET /api/my-bookings` | verified session | only own bookings | no phone enumeration |
| `GET /api/admin/bookings` | filters, page | paginated authorized records | staff role, indexed |
| `POST /api/admin/bookings/:id/payments` | method, amount, note/reference, idempotency | ledger entry, totals/status | staff permission, amount constraints, audit |
| `POST /api/admin/bookings/:id/cancel` | reason, optional refund-plan | updated booking | idempotent, history, availability release |
| `POST /api/admin/bookings/:id/reschedule` | new start/end, price acknowledgment | updated booking | transactional no-overlap, blocked dates, audit |
| `PATCH /api/admin/bookings/:id` | allowed profile/notes fields | updated booking | field whitelist, no silent reschedule |
| `POST /api/admin/slot-blocks` | space, interval, reason | block | conflict prevention, actor logged |
| `POST /api/admin/checkins` | QR token or verified booking code | check-in receipt | no double check-in |
| `POST /api/admin/ads` | complete creative, placements, schedule | draft/published record | permissions, URLs, media, date validation |
| `PATCH /api/admin/ads/:id` | editable fields/pause | updated creative/status | optimistic lock to avoid overwriting others |
| `GET /api/public/ads?placement=...` | allowed placement | sanitized active creatives | **server time** eligibility |
| `GET /api/admin/reports` | date range, filters | aggregates | financially correct and permission checked |

**Server error taxonomy:** `SLOT_UNAVAILABLE` (409), `BLOCKED_FOR_MAINTENANCE` (409), `PAST_START_TIME` (422), `RATE_LIMIT_REACHED` (429), `PHONE_UNVERIFIED` (401/403), `CUSTOMER_BLOCKED` (403), `PAYMENT_ALREADY_RECORDED` (409/idempotent return), `UNAUTHORIZED_ROLE` (403), `VALIDATION_ERROR` (422), `NETWORK_RETRY` (503). Client maps these to clear, actionable text. Do not catch all exceptions and display an endless spinner.

**Real-time updates:** Subscribe to venue slot/booking changes and new payment/slot-block events where useful, and refetch after mutations. Real-time websockets improve UX; DB transaction always final authority. Avoid broadcast of private PII to public subscribers.

## 9. UI states, responsiveness and accessibility

### 9.1 Required states for all interactive pages

- Loading skeleton/placeholder with `aria-busy` when content fetches, timeout/retry.
- Empty state with meaningful next action (no bookings, no payments, no ads, no gallery).
- API failure state that preserves form inputs.
- Stale data/conflict state requiring refresh or reselection (especially slot taken).
- Success confirmation toast/status, only after server response.
- Disabled state explains why unavailable (Repeat weekly Coming soon; block when pending conflicts; expired coupon/ad).

### 9.2 Breakpoints

- **Mobile <=599px:** 16px gutters; full-width cards; 2-column action buttons where labels fit, else stack; customer booking bottom sheet almost fullscreen; fixed CTA safe-area; admin bottom nav; full-scroll views.
- **Tablet 600–1023px:** 24px gutters; 2-column cards where suitable, profile detail main+aside; nav adaptable.
- **Desktop >=1024px:** centered max content ~1200px, optional admin sidebar rather than scaling mobile icons huge, calendar/table richer; retain exact semantic components and colors.
- Safe area `env(safe-area-inset-top/bottom)` and `100dvh` to avoid phone browser chrome cutoffs. Avoid horizontal scrolling at 320–390px except intended carousels.

### 9.3 Accessibility and performance

Meet WCAG 2.2 AA principles (contrast, labels, focus, reachable touch targets, reduced motion). Icon-only actions must have labels; paid/unpaid status also text, not just colors. Bottom sheet trap focus and restore focus to trigger; screen readers announce modal title/status. Validate date picker keyboard use. Lazy load hero/gallery/media; image variants AVIF/WebP with fallback; avoid huge video backgrounds by default. Optimize for midrange Android devices and throttled networks; don't block first paint on ad analytics.

### 9.4 Security, privacy and trust

Never store Supabase service-role key in client. Verify admin JWT/role on every privileged API call, with venue scope. Protect PII; purpose-limited contact use and opt-in where needed. Phone numbers and email should not appear in public booking-reference lookups. OTP must be rate-limited and hashed, valid briefly, not logged. Ad links: validate protocols (`https:`, `tel:`, approved WhatsApp deep link), block `javascript:`; safe open external with `noopener noreferrer`. File upload MIME/size validation and image sanitization; signed/private storage for restricted assets. CSRF considerations for cookie-based admin sessions. Audit all money and destructive operations. Define data-retention and customer privacy process rather than silently deleting financial history.

## 10. QA / Acceptance criteria (release gates)

### 10.1 Design matching

- [ ] Admin body/background dark green-black `#061716`, **every content card WHITE**, text inside readable dark; user references matched visually within responsive layouts.
- [ ] Main admin header, primary green buttons, green/amber/red badges, border-radius, font weights, icon family consistent in all screens.
- [ ] Admin Booking Details shows QR, slot progress, Paid/Unpaid states, Payment History, Customer History, Edit/Reschedule/Cancel/Block; red Cancel Booking visible without menu.
- [ ] Admin Accept Payment / Cancel / Edit bottom sheets slide upward, stop mid/high screen based on content, preserve page context and work with keyboard.
- [ ] Customer Home hero and booking top ad surface render independently; booking input is never displaced under fixed ad overlay.
- [ ] Buttons are real controls; no inert demo controls remaining in production.

### 10.2 Booking/payment correctness

- [ ] Two simultaneous attempts for exact same turf/time result in **one success, one conflict**, no overbooking.
- [ ] Different non-overlapping adjacent intervals permitted; a 2h booking checks both hours and any blocks.
- [ ] A 22:00 2h booking invalid if turf closes 23:00; 22:00–23:00 1h booking valid if allowed.
- [ ] ₹500/hr for 2h displays ₹1000 unless configured override; server price not client input.
- [ ] Confirmed/unpaid booking remains reserved; paid status only after ledger record.
- [ ] Cash and manually verified UPI flows create exactly one ledger record on double tap/network retry.
- [ ] Cancel records reason, does not fake refund, releases slot unless another independent block exists.
- [ ] Reschedule checks conflicts, updates dates/pricing, prompts for extra amount/refund implications.
- [ ] Slot progress accurately Upcoming/Ongoing/Ended; before slot filled 0%, during proportional, after 100%; no contradictory countdown.
- [ ] Max 5 successful booking creations per verified mobile/day enforced server-side.
- [ ] Admin/customer data permissions: user A cannot view user B bookings with guessed ID/code; guests cannot change payments or ads.

### 10.3 Ads and content

- [ ] Owner can create draft, select both placements, upload creative/crops, set title+description+CTA, preview and publish.
- [ ] Future start is Scheduled, display-window current is Active, past end Expired, paused Inactive, draft Draft.
- [ ] Expired 1 Oct 2026 maintenance sample does not show as active on 22 Oct 2026; weekdays correct from calendar/timezone.
- [ ] When neither eligible ad exists, Home shows default hero and Booking top area collapses rather than blank 300px.
- [ ] Home-only ad does not appear in booking screen and vice versa; two-placement ad appears in both with appropriate crop.
- [ ] Publishing an announcement without a linked maintenance block leaves booking availability unchanged.
- [ ] Publishing a linked maintenance block makes only its real covered dates/intervals unavailable; ad display period is separate.
- [ ] CTA opens configured verified destination; no invented offer link or blank action.
- [ ] Ad access rules protect unpublished creatives; public API returns eligible sanitized records only.

### 10.4 E2E scenarios

1. Public user lands Home → taps Book a Turf → selects 29 Oct 2026, 07:00–08:00 (subject to venue config/availability) → fills details → verifies phone → gets confirmation and QR → My Bookings shows it.
2. Admin views same booking → sees Unpaid/₹500 due → opens Accept Payment bottom sheet → records Cash → badge becomes Paid; Payment History has timestamped Cash transaction; reporting increases Collected by ₹500.
3. Admin cancels another reservation → chooses Customer requested → confirm → Booking Details red Cancelled + reason; availability reopens; financial ledger preserved.
4. Admin creates all-day maintenance block → availability shows maintenance for date → linked announcement communicates closure; removing notice alone leaves block until explicitly unblocked.
5. Admin creates promotional ad → selects Home and Booking Top → sets real future display window → publishes → both customer placements show banner with verified CTA; expires automatically at end.
6. Admin opens customer profile from booking → sees booking history, payments, authorized private notes; another unrelated customer cannot inspect profile.
7. Any API 500, expired OTP, retry, double-click or stale time does not create duplicate bookings/payments or infinite spinner.

## 11. Analytics / definitions

**KPI definitions:**
- `total_bookings`: count of bookings created in period (or sessions scheduled in period; label metric explicitly).
- `confirmed`: current confirmed reservations.
- `cancelled`: status cancelled, optionally sliced by cancelled_at or scheduled start date — label basis.
- `collected`: sum ledger payments with received_at within period, excluding reversals.
- `outstanding`: sum positive remaining balances on applicable bookings.
- `completed_sessions`: confirmed bookings whose end time elapsed; differentiate check-in status.
- `total_spent` per customer: sum net received money for that customer, not sum booked prices.
- `total_players` per customer: sum players from included bookings (specify if cancelled excluded; default exclude cancelled).
- `occupancy`: booked time / available operating time excluding maintenance, venue-space/date range scoped.
- `ad impressions/clicks`: real event counts, never examples typed into production.

## 12. Delivery sequence and definition of done

**Phase 0: Audit first:** inventory current app/data, screenshots, routes, CSS, auth, Supabase RLS and deployed environment. Capture screenshots on test devices before changing layout.

**Phase 1: Shared foundations:** design tokens, components, routing, role guards, date/time utilities, fixture environment, standardized status derivations, typed DB/API access, a11y primitives.

**Phase 2: Customer reservation P0:** Home/nav and banner slot shell, calendar/time slots/duration, price rules, verified guest details, idempotent booking, confirmation and My Bookings.

**Phase 3: Admin operations P0:** Today, Bookings calendar/search/filter, Booking Details, time progress, cash/UPI payment sheet, cancel, edit, reschedule, blocks, scanner.

**Phase 4: Profiles / More / Ads P0:** Customer Profiles, More navigation and venue settings, Announcements & Ads list/composer, two customer placements and scheduling.

**Phase 5: Extended features and hardening:** reports, policies, gallery, reviews, exports, P1 analytics, security/RLS regression, performance and launch tests.

**Done means:** Every implemented button has correct feedback, every mutation is authorized and audited, all state labels are truthful, all P0 acceptance checks pass, admin and customer UI match screenshots and documented tokens, production secrets remain protected, and no existing reservations/payments are lost.

## 13. Explicitly unresolved configuration values (do not make up)

- Actual live project/repo IDs, existing route/table names and whether React/Next/Vite currently installed: **inspect repo**.
- Actual venue phone, map coordinates, UPI receiver ID/QR, customer support destination and opening-hours exceptions: **read venue settings**, not illustrative screenshots.
- Exact legally approved Terms & Conditions, cancellations/refunds, data retention, opt-in photography, ad compliance: **owner must supply/publish**.
- Max players, allowed durations, booking advance window and limited-availability threshold: expose admin config, default only when documented.
- Real Kannambra Bank Kuri company identity, offer terms, destination and brand permissions: demo only until approved details entered.
- Actual text font in images: cannot be mathematically recovered from compressed mockup alone; **use the defined Inter typography spec** and visual regression tests rather than claiming perfect source matching.

## Appendix A — Original and generated reference map

All relative to this document inside the ZIP; **original user screenshots have priority over generated images**.

| File | Source type | Use |
|---|---|---|
| `reference_screenshots/01_customer_home_user_reference.jpg` | User screenshot | customer Home navigation, hero, upcoming booking, gallery, quick actions |
| `reference_screenshots/02_customer_booking_flow_user_reference.png` | User screenshot | date/daypart/time selection, blank booking-top ad region, sticky footer |
| `reference_screenshots/03_admin_more_navigation_user_reference.jpg` | User screenshot | exact More sections, venue card, bottom nav structure |
| `reference_screenshots/04_admin_booking_details_original_user_reference.png` | User screenshot | **white booking card on dark page**, detail hierarchy; progress missing and must be added |
| `reference_screenshots/05_customer_profile_original_user_reference.png` | User screenshot | profile info/content coverage; restructure for better UX |
| `reference_screenshots/06_admin_booking_unpaid_visual_example.png` | Generated reference | unpaid view; ignore inaccurate time countdown if inconsistent with dates |
| `reference_screenshots/07_admin_accept_payment_bottom_sheet.png` | Generated reference | payment selection modal; backend verification rules win |
| `reference_screenshots/08_admin_cancel_booking_bottom_sheet.png` | Generated reference | cancellation reason bottom sheet |
| `reference_screenshots/09_admin_edit_booking_bottom_sheet.png` | Generated reference | editing sheet; normalize editing vs reschedule as PRD specifies |
| `reference_screenshots/10_customer_profile_redesign.png` | Generated reference | customer profile grouping, stats, tabs and booking list |
| `reference_screenshots/11_announcements_ads_list_and_create.png` | Generated reference | ads listing, composer fields; outdated dates/status are illustrative only |
| `reference_screenshots/12_ad_create_editor_single_screen.png` | Generated reference | single-page creation form and green-white admin visual system |
| `reference_screenshots/13_ad_admin_to_customer_placements.png` | Generated reference | placement relationship and illustrative Kannambra Bank Kuri demo |

## Appendix B — Implementation time and display rules

1. Store UTC timestamps and format with `Intl.DateTimeFormat('en-IN',{timeZone:'Asia/Kolkata', ...})`. Date-only operating rules use an explicit ISO `YYYY-MM-DD` local date, not device UTC substring.
2. Use robust timezone-safe date calculation library already installed if available; do not introduce redundant date libs.
3. A customer booking at 6 AM IST displays 6:00 AM locally regardless of server timezone.
4. Sample screenshot dates/months **must not** be hardcoded into navigation; real current months and production schedules prevail.
5. An ad can be visible today for an event next month; expiration is about **display range**, not event date.
6. Any payment or availability metric is fetched/calculated, not recomputed only from cached mock customer rows.

---

**End of primary PRD.** Machine-readable tokens: `DESIGN_TOKENS.json`. Precise UI component/layout rules: `UI_COMPONENT_SPECS.md`. Codex runbook: `CODEX_HANDOFF.md`.


---

# TURF UI Component + Pixel/Token Implementation Specifications

**Read together with** `TURF_FULL_PRD.md` and `DESIGN_TOKENS.json`. These are **target CSS logical pixel** measurements, not claims that generated images are pixel-exact. Prefer consistent components across all pages over arbitrary per-screen size tweaks. Default reference mobile is `390px` CSS width. Use `box-sizing: border-box`, responsive `minmax()`, CSS variables, normal zoom and touch/keyboard accessibility.

## 1. Spacing and dimensions — canonical

| Element | Target |
|---|---|
| Body background | `#061716` with optional subtle gradient `linear-gradient(180deg,#071C19 0%,#061716 30%,#04100F 100%)` |
| Main mobile content | `width:100%; max-width:480px; padding-inline:16px` for admin; responsive customer booking sheet layout |
| View header bar | `min-height:56px; padding:0 16px; color:white` on dark |
| Section top gap | `20px` between cards/headers |
| Card to card gap | `12px` or `16px` for main sections |
| White card | `background:#FFF; border:1px solid #E5E9EF; radius:24px; padding:16px; box-shadow:0 4px 20px rgba(0,0,0,0.07)` |
| Small card/tile | `radius:16px; padding:12px` |
| Input | `height:46px; radius:12px; padding-inline:12px; font-size:15px; border:1px solid #D9E0E8` |
| Standard button | `height:48px; radius:12px; font-size:15px; font-weight:600; icon:20px; gap:8px` |
| Large CTA | `height:52px; radius:14px; font-size:16px; font-weight:700` |
| Status pill | `height:30px; min-width:fit-content; padding:6px 12px; radius:999px; text:12–13px/600` |
| Standard info row | `min-height:52px; gap:12px; padding-block:6px; label:14px; value:15px` |
| Icon background circle | `40px` diameter, soft `#F3F6F9`, actual icon 20px |
| QR | `88×88px` mobile; never screenshot QR fake |
| Customer avatar | `58×58px` booking detail, `72×72px` profile header; fallback initials |
| Grid booking actions | `grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px`; if label wraps badly, stack |
| Main card title | 20px/700/26px; booking ref 28px/800/34px |
| Bottom sheet | `border-radius:24px 24px 0 0; max-height:88dvh; width:min(100%,480px)` centered mobile; safe-area padding |
| Bottom sheet grab handle | `36×5px`, `#CBD0D7`, top margin `10px`, bottom margin `14px` |
| Modal backdrop | `rgba(0,0,0,0.56)`; do not blacken actual sheet |
| Green | primary `#008F5B`, hover `#007449`, mint `#E7F7EF` |
| Orange | `#F97316`; orange-soft `#FFF0DE` |
| Red | `#EF262D`; red-soft `#FFF0F0` |
| Blue link | `#1677F0` |
| Dark-on-white heading | `#101827`; body `#111827`; muted `#697586` |
| Bottom navigation | `height:68px + safe-area bottom`; active main green, icon 22px, caption 11px |
| Animation | sheet open/close 260ms ease-out; buttons 120ms; skeleton pulse <=1.5s; respect reduced-motion |

## 2. Typography — use the same roles everywhere

| Role | CSS font declaration | Example |
|---|---|---|
| `display-hero` | `800 32px/38px Inter` | hero closure text |
| `page-title` | `700 24px/30px Inter` | Booking Details, Customer Profile, Announcements & Ads |
| `section-heading` | `700 20px/26px Inter` | Payment History, Announcements and Ads |
| `card-heading` | `700 18px/24px Inter` | Venue & Booking Setup |
| `booking-code` | `800 28px/34px Inter`, tracking `-0.5px` | TRF1234 |
| `name` | `700 18px/24px Inter` | Aarav Nair |
| `currency-large` | `700 26px/32px Inter` | ₹2,500 |
| `currency-row` | `700 16px/22px Inter` | ₹500 |
| `body` | `400 15px/22px Inter` | description rows |
| `body-strong` | `600 15px/22px Inter` | form value/button label |
| `body-small` | `400 13px/18px Inter` | phones, date, helper |
| `label` | `600 13px/18px Inter` | Date, Time Slot, Number of players |
| `caption` | `500 12px/16px Inter` | bottom-nav label, microcopy |
| `badge` | `600 12px/16px Inter` | Unpaid, Paid, Confirmed |
| `micro` | `500 11px/14px Inter` | tiny optional qualifiers |

Text colors: primary on white `#101827`, secondary `#697586`, hints `#909AAA`, on dark `#FFFFFF`, dark muted text `#CEDAD7`. Use visible ellipses sparingly; essential booking reference/date/price never truncate.

## 3. Icons — `lucide-react` names and exact mapping

Do **not** substitute visually unrelated glyphs/emoji. Canonical size 20px strokeWidth=2; header and nav 22–24px; input icon 18px. For filled brand contact icons (e.g. WhatsApp), use licensed SVG/brand icons consistently with `aria-label`; if unavailable, use Lucide `message-circle` with textual `WhatsApp` label rather than pretending Lucide has official brand icon.

| Element / action | Lucide icon name | Size | Semantic color |
|---|---|---:|---|
| Back | `arrow-left` | 24 | inverse on black header |
| Overflow (only when multiple options needed) | `ellipsis` | 20 | primary |
| Close sheet | `x` | 22 | primary |
| Edit booking/profile/venue | `pencil` | 20 | primary |
| Bookings/My Booking | `calendar-days` | 22 | green when active |
| Date row | `calendar-days` | 20 | primary |
| Time row / slot progress | `clock-3` | 20 | primary/green |
| Duration/hour | `timer` | 20 | primary |
| Person/profile | `user-round` | 20 | primary |
| Players/group | `users-round` | 20 | primary |
| Call | `phone` | 20 | blue or green |
| WhatsApp fallback | `message-circle` | 20 | green |
| Email | `mail` | 20 | primary |
| Location | `map-pin` | 20 | green |
| Directions | `navigation` | 20 | primary |
| Rupee / payment | `indian-rupee` | 20 | green/orange status |
| Cash | `banknote` | 22 | green |
| UPI / show QR | `qr-code` | 22 | primary |
| Customer booking QR | `qr-code` | 20 | primary |
| Confirmation | `circle-check` | 20 | green |
| Pending status | `clock-3` | 18 | orange |
| Warning | `circle-alert` | 20 | orange |
| Cancel / delete | `trash-2` | 20 | red |
| Booking cancellation | `ban` | 20 | red |
| Block time | `calendar-off` | 20 | primary/red |
| Reschedule | `calendar-clock` | 20 | primary |
| Text notes | `notebook-pen` | 20 | primary |
| Customer history | `history` | 20 | primary |
| Add | `plus` | 20 | green |
| Navigate row | `chevron-right` | 18 | muted |
| Expand dropdown | `chevron-down` | 18 | primary |
| Previous month | `chevron-left` | 18 | primary |
| Next month | `chevron-right` | 18 | primary |
| Search | `search` | 20 | primary |
| Filters | `sliders-horizontal` | 20 | primary |
| Scanner | `scan-qr-code` | 24 | white on green |
| Today | `house` | 22 | selected green |
| More | `menu` | 22 | selected green |
| Money/Reports | `chart-no-axes-column` | 22 | green |
| Reports | `chart-column-increasing` | 20 | blue |
| Export | `download` | 20 | purple |
| More Venue Details | `store` | 20 | green |
| Pricing | `tags` | 20 | purple |
| Blocked Times | `calendar-x` | 20 | blue |
| Staff access | `users` | 20 | pink |
| Customer profiles | `contact-round` | 20 | green |
| Announcements | `megaphone` | 20 | amber |
| Ads/promotions | `tag` | 20 | green |
| Reviews | `star` | 20 | pink/yellow |
| Gallery/photo | `images` | 20 | cyan |
| Terms/policy | `file-text` | 20 | amber |
| Privacy | `shield` | 20 | blue |
| Cancellation policy | `info` | 20 | green |
| FAQ | `circle-help` | 20 | purple |
| Settings | `settings` | 20 | muted |
| Security | `lock-keyhole` | 20 | red/pink |
| Logout | `log-out` | 20 | red |
| Banner image change | `image-plus` | 20 | green |
| Live preview | `eye` | 20 | primary |
| Schedule | `calendar-range` | 20 | primary |
| Status pause | `pause-circle` | 20 | muted |
| Advertiser/brand | `building-2` | 20 | green |
| Add link | `link` | 20 | blue |
| External link | `external-link` | 18 | blue |
| Night daypart | `moon` | 22 | primary |
| Morning | `sunrise` | 22 | primary |
| Afternoon | `sun` | 22 | primary |
| Evening | `sunset` | 22 | primary |
| 4-star/review indicator | `star` | 20 | amber, ONLY if actual data |

## 4. Admin Booking Details — full element specification

Outer main page: `background:#061716; padding-inline:16px; padding-bottom:28px`; header 56px with back 44×44 and centered/left-aligned 24px title. White card begins 10–16px below header; radius24 and 16px padding.

**Card content top-to-bottom:**
1. Status row: `Confirmed` green pill 30px height, `Edit` small pill 44px height at right; no three-dot.
2. 8px gap; large booking ID 28px/800 on left; QR image 88px right (retain quiet zone).
3. Customer row: 58px avatar, 18px bold name, 14px muted phone; right Call and WhatsApp 44px touch circles.
4. Divider optional, 12px gap.
5. Icon information rows (min 48–52px): date, time+duration, players, payment, special notes; left circle40 and 20px icon, content aligned 12px right.
6. Payment row: `₹` status icon 32px; `Paid` or `Unpaid` 15px bold; second line `₹500 (UPI)` only when payment exists / `₹500 due` when not; action `View payments` or `Mark as Paid` aligned to right.
7. Slot Progress region: divider margin 14px 0, label 15px/700, status at right 13px/600, track 8px tall with rounded corners; start and end time below. Use time-state colors and live math. Do not use a 60% orange line while label says future starts.
8. Action grid: Edit Booking, Reschedule, Cancel Booking (red outline / red pale fill), Block This Time. Each button 48px+ high, 12px radius, 10px gap, icon20. Cancel occupies predictable bottom-left position and is NOT hidden.

Then **Payment History** section (20px white heading on dark background, right inline `+ Add Payment` link), white card with green accent line and each payment's time, amount/method and note. Unpaid no payments: orange icon `No payments yet / Payment is pending from customer.` and Add Payment CTA.

Then **Customer History** section, right View Profile link, white 3-column summary strip 95–115px tall: Total Bookings, Pending Dues, Total Spent; three cells with subtle divider and large bold numbers.

## 5. Admin bottom sheets — precise layout and interaction

**Shared:** `position:fixed; inset:0; z-index:modal; background:rgba(0,0,0,.56)` and bottom aligned sheet; scroll inner; title 22px bold; X 44x44; handle 36x5; sheets open translateY(100%)→0. `max-height:88dvh`; button footer may be sticky on long contents. Respect safe-area, do not let keyboard hide Save/Confirm.

| Sheet | Minimum contents | CTA / behavior |
|---|---|---|
| Accept Payment | booking summary, ₹ due, Cash vs UPI cards; optional amount/note; UPI QR if configured | green Confirm Payment / Mark Received, optional Cancel text |
| Cancel Booking | booking summary, radio reasons: Customer requested / No-show / Wrong booking / Other; refund notice when applicable | red Confirm Cancellation, secondary Keep Booking |
| Edit Booking | short summary, players stepper (min enforced), notes, authorized customer contact editing | green Save Changes, Discard |
| Reschedule | old/new date time, available slots, duration, repricing notice | green Confirm Reschedule, Back |
| Block Time | interval, reason, affected reservations warning | red/amber Confirm Block, Cancel |
| Add Booking | customer identity, date/time/duration, price summary | green Confirm Booking |
| Add Note | note text, internal-only tag | green Save Note |
| New ad content / crop | image preview, crop controls and destination | Save |

Use real form validation, disable submission while in flight, update page on success. Destructive actions use confirming language and a second confirmation for unusually high-risk permanent account deletion, not a single accidental tap.

## 6. Customer Home — layout details

White rounded customer navbar height approx 72–88px depending safe area; icon navigation items min44px and 12px labels, active underline 2px turf green. Outer page behind hero black/green. Hero `aspect-ratio:16/9; min-height:200px` on 390px mobile, overlay text with left 20px and top/bottom comfortable padding; badge red for announcement 12px, hero title 28–32px, descriptive text 14–15px, event date with calendar icon 16px. Gallery 4 tiles visible horizontally as 112–128px square cards; rounded14; caption on image backed by dark gradient. Upcoming booking card near `#EFFAF6` with date tile. Quick action soft mint cards 2 columns, icon green22, title14px bold, description12px muted.

## 7. Customer Booking — panel details

Booking panel white with rounded top corners24px (page below banner), horizontal padding16; header `How would you like to book?` 18–20px bold. One-time and Repeat weekly cards two columns, height70px, selected green fill with white text, Coming soon pale disabled. Date carousel day tiles width45–54px, 72–80px height; selected solid green, weekday11px, day17px bold, small 6px dot. Date section with month arrows icon20 and 15px month name. Dayparts 4 evenly spaced cards width~80px at 390 width, height96px; selected green, rest white gray border. Slots grid 3 columns `minmax(0,1fr)` 10px gap; each chip min60px with 14–15px bold time and 12px state text. Limited orange soft state, booked red/pale disabled, maintenance violet disabled. Sticky footer dark height >=105px + safe area: summary text left, total price right (22px bold mint/white), full-width white Continue CTA 48px.

**Booking banner slot:** separate from panel; `width:100%`, `height:auto` based on ratio, usually max ~180–220px on small screens, with responsive crop; expose placement `booking_top_banner` and hide/collapse if empty. The blank white panel shown in original screenshot is NOT to remain blank permanently.

## 8. Customer Profile/Admin view — structure and sizing

Header dark, white profile card with 72px avatar + identity; four action tiles in one 4-col row, heights60–66px; below separate compact stats strip either white or dark-soft based on original/profile reference (recommended white to preserve white-card preference), 4 equal columns, numbers 20px bold, labels 12px; if no real rating, show dues, not fake stars. Tabs inside main white card, 4 pills Bookings/Payments/Photos/Notes (selected green), horizontally scroll if needed; section header Booking History 20px; sort dropdown Latest First; each booking row approx 88px min with 52px date tile, venue/time/players and right state+amount+chevron; high contrast paid green, unpaid orange, cancelled red. Green full-width Add Booking CTA bottom of list. Extra admin actions separated from normal viewing; customer-facing self-profile never includes Block Customer/Delete Profile/Internal Notes.

## 9. More navigation — individual entries style

Venue hero dark/photo card with overlay venue name 18px bold and address 13px; three white action buttons Call, Location, Edit 44px; daily ops grouped in white cards with 2x2 quick tiles. More subsections on scroll or detail page have group header 18px bold on dark background and white rounded list block. Standard row height 70px (icon tile 40, title14px/600, subtitle12px, right chevron18). Groups:
- Venue & Booking Setup: Venue Details (`store` green), Pricing & Slots (`tags` purple), Blocked Times (`calendar-x` blue).
- People & Access: Staff & Access (`users` pink), Customer Profiles (`contact-round` green).
- Content & Communication: Announcements (`megaphone` yellow), Reviews (`star` pink), Gallery (`images` cyan).
- Reports & Data: Reports (`chart-column-increasing` blue), Export Data (`download` violet).
- Support & Policies: Terms & Conditions (`file-text` orange), Privacy Policy (`shield` blue), Cancellation & Refund (`info` green), FAQs (`circle-help` purple).
- App Settings: System Settings (`settings` gray), Your Profile (`user-round` blue), Security (`lock-keyhole` red), Logout (`log-out` red bordered full width).

## 10. Ad listing + Create Advertisement — detailed admin UI

### Ad list

Admin header dark, 24px title and `+ Create` filled green button. White list card with filter pills (`All`, `Active`, `Scheduled`, `Inactive`, `Expired`, optional Draft), 38px tall. Items height114–144px and flexible, 100×90px thumbnail on left, title15px bold, status badge12px, date/placements13px, right pause toggle44px width and single overflow menu only if multiple meaningful actions; tapping row opens Edit; explicit Preview. Pagination/infinite load not enormous static list.

### Create form — six steps from final screenshot

**Header:** back, title `Create Advertisement` 22px bold, helper `Create and publish promotional content` 12–13px; optional top Publish button must not duplicate bottom Publish unnecessarily on narrow screen (prefer sticky footer only).

**Cards:** white, radius18–20px, padding16px, separation10–12px; each numbered green circle 28×28px, title16px/700, subtitle12px muted.

1. `Placement` : 2 equal tiles min118px height, icon24 in mint bubble, title13px/600, subtitle12px gray, green border selected with check top-right. Both can be selected.
2. `Ad Type` : Promotion/Ad and Announcement tiles same pattern. One selected only. Use actual semantic `Megaphone` for Announcement, `Tag` for Promotion.
3. `Partner / Brand` : labeled 46px select/input, e.g. `Kannambra Bank Kuri`. If announcement by venue, may default venue identity.
4. `Ad Content` : labeled title (46px), description textarea (min76px), CTA Button Label (46px), CTA destination type + verified URL/route/contact input; character limits visibly tracked when near limit. For Promotion, publishing requires working CTA if button rendered.
5. `Banner Media` : recommended master ~1200×675 px, preview media container full card width / ratio about 16:9, image replaced via `Change Image` icon; cross-placement live crop view and safe overlay. Image text should not be only source of meaning.
6. `Schedule & Status` : Start Date/time and End Date/time controls 2 columns at 390px if accessible, otherwise stacked; `Publish`/Paused states, preview of effective state (Draft/Scheduled/Active/etc); selected placements chips; help for event vs display interval.

**Footer:** sticky two equal buttons `Save Draft` (dark transparent/white outlined on dark surface) and `Publish Ad` (green). Buttons height48px. Disable Publish until validation passes; saving incomplete draft allowed.

**Customer preview:** separate toggle Home / Booking. Home shows image directly under navbar; Booking shows same campaign adapted to reserved top slot, then booking form remains usable. If image contains baked text and crops hide copy, warn and require alternate crop/upload.

## 11. Tables and charts + empty/loading states

Data tables responsive stacked mobile rows with label/value; at desktop use aligned header columns with 44px row min and sort/filter. Empty customer: `No bookings yet` + `Add Booking` if admin. Empty payments: `No payments yet` + amount due if applicable. Empty announcements: `No announcements or ads yet` + `Create`. Skeleton cards mimic layout; never use misleading fake KPIs. Errors in red text under field, not generic floating alert only. Toast top/bottom unobtrusive, dismissible and announced.

## 12. CSS contract and visual regression

Use `DESIGN_TOKENS.json` to generate or map CSS variables in `DESIGN_TOKENS.css`. Prefer CSS `var()` not handwritten hex values per component. Add visual regression at mobile 360/390/412px with screenshots for these route states:
- Customer Home (with/without announcement/ad)
- Booking (with/without booking-top ad; open schedule)
- Admin More page
- Booking Details paid, unpaid, cancelled, ongoing, past
- Accept Payment (Cash selected, UPI selected), Cancel, Edit, Reschedule sheets
- Customer Profile Bookings and Payments tabs
- Ad list with active/scheduled/expired
- Create Advertisement with selected placements and live previews

Golden references are attached, but their incorrect historical timestamps and status labels must be updated with deterministic **test clocks**, not copied into live screens.

## 13. Brand, venue identity and asset requirements

- **Admin More landing masthead:** Logo circle **48×48px** on dark header (`#007F53` to `#005D3E` green gradient) with white simple football mark or the project's **actual existing approved TURF logo asset**; primary brand word `TURF` 18px/700 white; secondary `Admin Panel` 12px/400 `#CEDAD7`. Notification bell icon22 in 44px circle with an optional real unread dot. Profile initials/avatar 40px.
- **Do not regenerate or replace the real project logo** if a canonical SVG/PNG already exists. Use existing logo and align it to these dimensions; football glyph is fallback only.
- **Venue photo cards:** must use venue-owned media from storage; apply dark gradient with `background:linear-gradient(180deg, transparent 35%, rgba(0,0,0,.72) 100%)`; name 18px white bold; address 12–13px white opacity0.85; photo border radius16px; icon links to actual venue phone/map settings.
- **Customer top nav:** white capsule/card on dark background, active `Book a Turf` filled green circular icon 44px with white Lucide `calendar-days`, inactive pale mint 44px circles with green icons; label 12px; active underline 2px by 28px. Full nav accessible and horizontally adaptable.
- **Financial advertisement images:** assets uploaded from owner-approved media; any generated sample with brand bank logo/financial claims is only a draft and not permission to use a bank trademark or fabricate a real promotion.

## 14. Format, date and content correctness

- Display prices in Indian format: `Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0})`, with sensible decimal precision if paisa amounts exist. Example `₹500` or `₹1,000`, not `500 INR` inconsistently.
- Date captions: `Thu, 29 Oct 2026` or abbreviated day/month; select one consistent component locale. Event's weekday **computed**, never typed independently of date.
- Time: 12-hour local format `6:00 AM – 7:00 AM`; includes time zone India for ambiguous settings/admin reports.
- Future countdown from actual time using safe minute rounding; avoid showing a fixed countdown from a mockup. "Started" / "Time ended" use correct comparison with current server/client time.
- QR: Generate actual authenticated booking token SVG on demand, with high contrast and quiet zone; protect customer information inside QR, never include plaintext phone, email or secret admin token.
- Icon brand: Use the user's actual logo/media assets; do not manufacture fake scores, payments or ad impressions.


---

# Machine-readable design tokens

```json
{
  "$schema": "https://design-tokens.github.io/community-group/format/",
  "name": "TURF Dark Page White Card UI Design System",
  "version": "1.0.0",
  "interpretation": "Targets selected for consistent implementation, not reverse-engineered pixel-exact screenshot samples. Render black/dark-green page BACKGROUND and WHITE cards/panels/sheets.",
  "font": {
    "family": {
      "ui": "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Noto Sans, Arial, sans-serif"
    },
    "rootPx": 16,
    "weights": {
      "regular": 400,
      "medium": 500,
      "semibold": 600,
      "bold": 700,
      "extrabold": 800
    },
    "sizesPx": {
      "micro": 11,
      "caption": 12,
      "small": 13,
      "body": 15,
      "bodyStrong": 15,
      "button": 15,
      "cardHeading": 18,
      "sectionHeading": 20,
      "pageTitle": 24,
      "bookingCode": 28,
      "heroTitle": 32,
      "currencyLarge": 26
    },
    "lineHeightsPx": {
      "micro": 14,
      "caption": 16,
      "small": 18,
      "body": 22,
      "bodyStrong": 22,
      "button": 22,
      "cardHeading": 24,
      "sectionHeading": 26,
      "pageTitle": 30,
      "bookingCode": 34,
      "heroTitle": 38,
      "currencyLarge": 32
    },
    "letterSpacingPx": {
      "normal": 0,
      "pageTitle": -0.35,
      "bookingCode": -0.5,
      "heroTitle": -0.6
    },
    "roles": {
      "pageTitle": {
        "fontSizePx": 24,
        "fontWeight": 700,
        "lineHeightPx": 30,
        "colorToken": "textPrimaryInverse"
      },
      "sectionOnDark": {
        "fontSizePx": 20,
        "fontWeight": 700,
        "lineHeightPx": 26,
        "colorToken": "textPrimaryInverse"
      },
      "sectionOnWhite": {
        "fontSizePx": 20,
        "fontWeight": 700,
        "lineHeightPx": 26,
        "colorToken": "textPrimary"
      },
      "cardHeading": {
        "fontSizePx": 18,
        "fontWeight": 700,
        "lineHeightPx": 24,
        "colorToken": "textPrimary"
      },
      "body": {
        "fontSizePx": 15,
        "fontWeight": 400,
        "lineHeightPx": 22,
        "colorToken": "textPrimary"
      },
      "bodyStrong": {
        "fontSizePx": 15,
        "fontWeight": 600,
        "lineHeightPx": 22,
        "colorToken": "textPrimary"
      },
      "helper": {
        "fontSizePx": 13,
        "fontWeight": 400,
        "lineHeightPx": 18,
        "colorToken": "textSecondary"
      },
      "caption": {
        "fontSizePx": 12,
        "fontWeight": 500,
        "lineHeightPx": 16,
        "colorToken": "textSecondary"
      },
      "bookingCode": {
        "fontSizePx": 28,
        "fontWeight": 800,
        "lineHeightPx": 34,
        "colorToken": "textPrimary"
      },
      "currencyKpi": {
        "fontSizePx": 26,
        "fontWeight": 700,
        "lineHeightPx": 32,
        "colorToken": "textPrimary"
      }
    }
  },
  "color": {
    "pageBg": "#061716",
    "pageBgDeep": "#04100F",
    "pageBgTop": "#071C19",
    "surfaceCard": "#FFFFFF",
    "surfaceSoft": "#F5F7F9",
    "surfaceInput": "#FAFBFC",
    "surfaceIcon": "#F3F6F9",
    "surfaceGreenSoft": "#E7F7EF",
    "surfaceOrangeSoft": "#FFF0DE",
    "surfaceRedSoft": "#FFF0F0",
    "surfaceBlueSoft": "#EBF4FF",
    "textPrimary": "#101827",
    "textSecondary": "#697586",
    "textHint": "#909AAA",
    "textPrimaryInverse": "#FFFFFF",
    "textSecondaryInverse": "#CEDAD7",
    "border": "#E5E9EF",
    "borderStrong": "#D9E0E8",
    "divider": "#E7EAEE",
    "green": "#008F5B",
    "greenHover": "#007449",
    "greenDark": "#006F46",
    "greenDeep": "#005A3A",
    "orange": "#F97316",
    "orangeDark": "#C85A02",
    "red": "#EF262D",
    "redDark": "#C81922",
    "blueLink": "#1677F0",
    "blueDark": "#0F5BC0",
    "white": "#FFFFFF",
    "black": "#000000",
    "disabled": "#A5ADBA",
    "maintenance": "#8E87C9",
    "limited": "#E5B700",
    "paid": "#008F5B",
    "unpaid": "#F97316",
    "cancelled": "#EF262D",
    "confirmed": "#008F5B"
  },
  "spacingPx": {
    "0": 0,
    "1": 4,
    "2": 8,
    "3": 12,
    "4": 16,
    "5": 20,
    "6": 24,
    "7": 28,
    "8": 32,
    "9": 36,
    "10": 40,
    "11": 44,
    "12": 48,
    "14": 56,
    "16": 64,
    "18": 72,
    "20": 80
  },
  "radiiPx": {
    "xs": 6,
    "sm": 10,
    "button": 12,
    "input": 12,
    "tile": 16,
    "card": 24,
    "sheetTop": 24,
    "full": 999
  },
  "borderWidthPx": {
    "hairline": 1,
    "selected": 1.5,
    "progress": 0
  },
  "sizePx": {
    "pageMaxMobile": 480,
    "pageMaxDesktop": 1200,
    "mobileGutter": 16,
    "tabletGutter": 24,
    "headerMinHeight": 56,
    "navBottomHeight": 68,
    "buttonMinHeight": 48,
    "buttonLargeHeight": 52,
    "buttonMediumHeight": 44,
    "iconTapMin": 44,
    "inputHeight": 46,
    "statusPillHeight": 30,
    "iconContent": 20,
    "iconHeader": 22,
    "iconNav": 22,
    "iconInput": 18,
    "iconTile": 40,
    "avatarBooking": 58,
    "avatarProfile": 72,
    "bookingQr": 88,
    "progressTrackHeight": 8,
    "sheetHandleWidth": 36,
    "sheetHandleHeight": 5,
    "sheetMaxDvh": 88,
    "dayCardWidthMin": 45,
    "dayCardWidthMax": 54,
    "dayCardHeight": 76,
    "daypartHeight": 96,
    "timeSlotMinHeight": 60,
    "galleryCardWidth": 120,
    "galleryCardHeight": 120,
    "adListThumbnailWidth": 100,
    "adListThumbnailHeight": 90,
    "adHomeAspectWidth": 16,
    "adHomeAspectHeight": 9,
    "adBookingTopMaxHeightMobile": 220,
    "adBookingTopMinHeightMobile": 160,
    "statsBarMinHeight": 95,
    "statsBarMaxHeight": 115
  },
  "shadow": {
    "card": "0 4px 20px rgba(0,0,0,0.07)",
    "float": "0 12px 32px rgba(0,0,0,0.16)",
    "sheet": "0 -10px 35px rgba(0,0,0,0.15)",
    "none": "none"
  },
  "motion": {
    "sheetOpenMs": 260,
    "sheetCloseMs": 260,
    "buttonMs": 120,
    "carouselAutoRotateMinMs": 6000,
    "easing": "cubic-bezier(0.2,0.8,0.2,1)",
    "reducedMotion": "disable nonessential transitions/auto rotation"
  },
  "zIndex": {
    "base": 0,
    "stickyFooter": 30,
    "bottomNav": 35,
    "popover": 40,
    "backdrop": 80,
    "modal": 90,
    "toast": 100
  },
  "breakpointsPx": {
    "phoneMax": 599,
    "tabletMin": 600,
    "desktopMin": 1024
  },
  "opacity": {
    "disabled": 0.55,
    "backdrop": 0.56
  },
  "iconSystem": {
    "library": "lucide-react or equivalent Lucide SVGs",
    "strokeWidth": 2,
    "sizesPx": {
      "compact": 18,
      "normal": 20,
      "header": 22,
      "nav": 22,
      "large": 24
    },
    "useBrandLogoSVGForWhatsAppWhenLicensed": true
  },
  "icons": {
    "back": "arrow-left",
    "close": "x",
    "edit": "pencil",
    "moreOptions": "ellipsis",
    "calendar": "calendar-days",
    "time": "clock-3",
    "duration": "timer",
    "profile": "user-round",
    "players": "users-round",
    "phone": "phone",
    "whatsappFallback": "message-circle",
    "email": "mail",
    "location": "map-pin",
    "directions": "navigation",
    "currency": "indian-rupee",
    "cash": "banknote",
    "upi": "qr-code",
    "qr": "qr-code",
    "confirmed": "circle-check",
    "pending": "clock-3",
    "warning": "circle-alert",
    "cancelBooking": "trash-2",
    "cancelled": "ban",
    "blockTime": "calendar-off",
    "reschedule": "calendar-clock",
    "notes": "notebook-pen",
    "history": "history",
    "add": "plus",
    "next": "chevron-right",
    "prev": "chevron-left",
    "expand": "chevron-down",
    "search": "search",
    "filter": "sliders-horizontal",
    "scanner": "scan-qr-code",
    "today": "house",
    "moreNav": "menu",
    "money": "chart-no-axes-column",
    "reports": "chart-column-increasing",
    "export": "download",
    "venue": "store",
    "pricing": "tags",
    "blockedTimes": "calendar-x",
    "staff": "users",
    "customerProfiles": "contact-round",
    "announcement": "megaphone",
    "promotion": "tag",
    "reviews": "star",
    "gallery": "images",
    "terms": "file-text",
    "privacy": "shield",
    "refundPolicy": "info",
    "faq": "circle-help",
    "settings": "settings",
    "security": "lock-keyhole",
    "logout": "log-out",
    "changeImage": "image-plus",
    "preview": "eye",
    "schedule": "calendar-range",
    "pause": "pause-circle",
    "brand": "building-2",
    "link": "link",
    "externalLink": "external-link",
    "night": "moon",
    "morning": "sunrise",
    "afternoon": "sun",
    "evening": "sunset",
    "star": "star"
  },
  "component": {
    "whiteCard": {
      "background": "surfaceCard",
      "radius": "card",
      "paddingPx": 16,
      "borderColor": "border",
      "borderWidthPx": 1,
      "shadow": "card"
    },
    "greenButton": {
      "heightPx": 48,
      "radiusPx": 12,
      "bg": "green",
      "text": "textPrimaryInverse",
      "fontRole": "bodyStrong",
      "iconPx": 20
    },
    "dangerButton": {
      "heightPx": 48,
      "radiusPx": 12,
      "bg": "surfaceRedSoft",
      "border": "red",
      "text": "red",
      "fontRole": "bodyStrong"
    },
    "input": {
      "heightPx": 46,
      "radiusPx": 12,
      "bg": "surfaceInput",
      "border": "borderStrong",
      "text": "textPrimary",
      "fontRole": "body"
    },
    "bottomSheet": {
      "background": "surfaceCard",
      "radiusTopPx": 24,
      "backdropOpacity": 0.56,
      "maxHeightDvh": 88,
      "handle": "#CBD0D7"
    },
    "statusBadge": {
      "heightPx": 30,
      "radiusPx": 999,
      "fontSizePx": 12,
      "fontWeight": 600
    },
    "bookingActionGrid": {
      "columnsMobile": 2,
      "gapPx": 10,
      "buttonMinHeightPx": 48
    },
    "slotProgress": {
      "heightPx": 8,
      "background": "border",
      "upcomingFill": 0,
      "ongoingFill": "elapsedFraction",
      "endedFill": 1
    },
    "customerActionTile": {
      "minHeightPx": 64,
      "radiusPx": 16,
      "columnsMobile": 4
    },
    "adPlacementTile": {
      "minHeightPx": 118,
      "radiusPx": 16,
      "selectedBorder": "green",
      "columnsMobile": 2
    }
  },
  "semantics": {
    "bookingStatus": {
      "confirmed": "green",
      "cancelled": "red"
    },
    "paymentStatus": {
      "unpaid": "orange",
      "partial": "orange",
      "paid": "green",
      "refund_due": "red",
      "refunded": "green"
    },
    "dayAvailability": {
      "available": "green",
      "limited": "limited",
      "fully_booked": "red",
      "maintenance": "maintenance"
    },
    "adStatus": {
      "active": "green",
      "scheduled": "blueLink",
      "inactive": "disabled",
      "expired": "textSecondary",
      "draft": "textSecondary"
    }
  }
}
```


---

# English UI strings

```json
{
  "meta": {
    "locale": "en-IN",
    "timeZone": "Asia/Kolkata",
    "currency": "INR",
    "purpose": "Canonical visible text. Text strings can be polished only with user approval; maintain same semantics."
  },
  "nav": {
    "today": "Today",
    "bookings": "Bookings",
    "scanner": "Scan",
    "money": "Money",
    "more": "More",
    "bookATurf": "Book a Turf",
    "location": "Location",
    "contact": "Contact",
    "myBooking": "My Booking",
    "menu": "Menu"
  },
  "common": {
    "back": "Back",
    "edit": "Edit",
    "save": "Save",
    "saveChanges": "Save Changes",
    "saveDraft": "Save Draft",
    "publish": "Publish",
    "cancel": "Cancel",
    "continue": "Continue",
    "confirm": "Confirm",
    "close": "Close",
    "retry": "Try Again",
    "viewAll": "View All",
    "viewDetails": "View Details",
    "viewProfile": "View Profile",
    "search": "Search",
    "latestFirst": "Latest First",
    "add": "Add",
    "addBooking": "Add Booking",
    "create": "Create",
    "loading": "Loading…",
    "noResults": "No results found",
    "comingSoon": "Coming soon",
    "openDirections": "Open Directions",
    "call": "Call",
    "whatsapp": "WhatsApp",
    "email": "Email",
    "location": "Location",
    "noSpecialNotes": "No special notes"
  },
  "customerHome": {
    "upcomingTitle": "Your Upcoming Booking",
    "gallery": "Gallery",
    "quickActions": "Quick Actions",
    "quickSubtitle": "Everything you need in one place",
    "checkAvailability": "Check Availability",
    "bookForGroup": "Book for Group",
    "savedSlots": "Saved Slots",
    "turfRules": "Turf Rules",
    "defaultHeroCta": "Book a Turf",
    "defaultVenue": "Panchayath Ground"
  },
  "bookingFlow": {
    "howBook": "How would you like to book?",
    "oneTime": "One-time",
    "oneTimeHint": "Book for a single day",
    "repeatWeekly": "Repeat weekly",
    "selectDate": "Select Date",
    "selectTimeOfDay": "Select Time of Day",
    "selectStartTime": "Select Start Time",
    "selectDuration": "Duration",
    "morning": "Morning",
    "afternoon": "Afternoon",
    "evening": "Evening",
    "night": "Night",
    "available": "Available",
    "limited": "Limited",
    "fullyBooked": "Booked",
    "maintenance": "Maintenance",
    "payAtVenue": "Pay at venue",
    "selectSlot": "Choose a date and time to continue",
    "checkingAvailability": "Checking availability",
    "checkingDetails": "Checking your details",
    "creatingReservation": "Creating reservation",
    "finalizing": "Finalizing booking",
    "bookingConfirmed": "Booking Confirmed",
    "timeTaken": "That slot has just been booked. Please choose another.",
    "bookingRateLimit": "You've reached today's booking limit for this phone number."
  },
  "bookingDetails": {
    "title": "Booking Details",
    "bookingCode": "Booking reference",
    "confirmed": "Confirmed",
    "cancelled": "Cancelled",
    "pendingPayment": "Pending Payment",
    "paid": "Paid",
    "unpaid": "Unpaid",
    "partial": "Partially Paid",
    "viewPayments": "View payments",
    "markAsPaid": "Mark as Paid",
    "acceptPayment": "Accept Payment",
    "slotProgress": "Slot Progress",
    "upcomingPrefix": "Starts in",
    "inProgress": "In progress",
    "ended": "Time ended",
    "editBooking": "Edit Booking",
    "reschedule": "Reschedule",
    "cancelBooking": "Cancel Booking",
    "blockThisTime": "Block This Time",
    "paymentHistory": "Payment History",
    "customerHistory": "Customer History",
    "totalBookings": "Total bookings",
    "pendingDues": "Pending dues",
    "totalSpent": "Total spent",
    "addPayment": "Add Payment",
    "noPaymentsYet": "No payments yet",
    "noPaymentsDesc": "Payment is pending from the customer.",
    "players": "players"
  },
  "paymentSheet": {
    "title": "Accept Payment",
    "outstanding": "Outstanding amount",
    "paymentMethod": "Payment Method",
    "cash": "Cash",
    "cashHint": "Paid in person",
    "upi": "UPI",
    "upiHint": "Verify received UPI payment",
    "confirmPayment": "Confirm Payment",
    "markReceived": "Mark Received",
    "confirmPaymentWarning": "Only confirm after receiving the payment.",
    "paymentRecorded": "Payment recorded successfully",
    "alreadyRecorded": "This payment was already recorded."
  },
  "cancelSheet": {
    "title": "Cancel Booking",
    "reason": "Reason for cancellation",
    "customerRequested": "Customer requested",
    "notShowingUp": "Not showing up",
    "wrongBooking": "Wrong booking",
    "other": "Other",
    "otherReasonPlaceholder": "Enter cancellation reason",
    "confirmCancellation": "Confirm Cancellation",
    "keepBooking": "Keep Booking",
    "refundNotice": "Cancelling a paid booking does not automatically issue a refund.",
    "cancelSuccess": "Booking cancelled."
  },
  "editSheet": {
    "title": "Edit Booking",
    "players": "Players",
    "specialNotes": "Special notes",
    "discard": "Discard",
    "unsaved": "You have unsaved changes. Discard them?",
    "saved": "Booking updated successfully."
  },
  "profile": {
    "title": "Customer Profile",
    "bookingHistory": "Booking History",
    "totalPlayers": "Total players",
    "rating": "Rating",
    "payments": "Payments",
    "photos": "Photos",
    "notes": "Notes",
    "addNote": "Add Note",
    "blockCustomer": "Block Customer",
    "deleteProfile": "Delete Profile",
    "personalInformation": "Personal Information",
    "fullName": "Full Name",
    "phoneNumber": "Phone Number",
    "address": "Address",
    "defaultPlayers": "Default Players",
    "noBookings": "No bookings yet"
  },
  "more": {
    "title": "More",
    "subtitle": "Manage your turf, team and settings.",
    "dailyOperations": "Daily Operations",
    "dailySubtitle": "Quick access to common tasks",
    "todaySchedule": "Today's Schedule",
    "scanBooking": "Scan Booking",
    "blockTime": "Block Time",
    "management": "Management",
    "customers": "Customers",
    "payments": "Payments",
    "venueSetup": "Venue & Booking Setup",
    "venueDetails": "Venue Details",
    "pricingSlots": "Pricing & Slots",
    "blockedTimes": "Blocked Times",
    "peopleAccess": "People & Access",
    "staffAccess": "Staff & Access",
    "customerProfiles": "Customer Profiles",
    "contentCommunication": "Content & Communication",
    "announcements": "Announcements",
    "reviews": "Reviews",
    "gallery": "Gallery",
    "reportsData": "Reports & Data",
    "reports": "Reports",
    "exportData": "Export Data",
    "supportPolicies": "Support & Policies",
    "terms": "Terms & Conditions",
    "privacy": "Privacy Policy",
    "cancellationRefund": "Cancellation & Refund",
    "faqs": "FAQs",
    "appSettings": "App Settings",
    "systemSettings": "System Settings",
    "yourProfile": "Your Profile",
    "security": "Security",
    "logOut": "Log Out"
  },
  "adAdmin": {
    "title": "Announcements & Ads",
    "createTitle": "Create Advertisement",
    "createAnnouncement": "Create Announcement",
    "createAd": "Create Advertisement",
    "adHelper": "Create and publish promotional content",
    "placement": "Placement",
    "placementHelp": "Where do you want to show this content?",
    "homePlacement": "Customer Home Page Banner",
    "homePlacementDesc": "Show on the customer home page",
    "bookingPlacement": "Booking Page Top Banner",
    "bookingPlacementDesc": "Show above the booking form",
    "adType": "Ad Type",
    "promotion": "Promotion / Ad",
    "announcement": "Announcement",
    "partner": "Partner / Brand",
    "adContent": "Ad Content",
    "adTitle": "Title",
    "description": "Short Description",
    "ctaLabel": "CTA Button Label",
    "ctaDestination": "Button destination",
    "bannerMedia": "Banner Media",
    "changeImage": "Change Image",
    "removeImage": "Remove Image",
    "scheduleStatus": "Schedule & Status",
    "startDate": "Start Date",
    "endDate": "End Date",
    "displayStart": "Display Start",
    "displayEnd": "Display End",
    "status": "Status",
    "active": "Active",
    "scheduled": "Scheduled",
    "inactive": "Inactive",
    "expired": "Expired",
    "draft": "Draft",
    "publishAd": "Publish Ad",
    "publishAnnouncement": "Publish Announcement",
    "preview": "Live Preview",
    "homePreview": "Home Page Preview",
    "bookingPreview": "Booking Page Preview",
    "eventDate": "Event Date",
    "linkMaintenance": "Link to Maintenance Block",
    "hideHeroBookingCta": "Hide hero booking button",
    "priority": "Priority",
    "noAds": "No announcements or ads yet",
    "validationPlacement": "Choose at least one placement.",
    "validationDestination": "Add a valid destination before publishing a clickable ad.",
    "validationRange": "End date must be after start date.",
    "adPublished": "Advertisement published.",
    "adSaved": "Draft saved."
  },
  "error": {
    "generic": "Something went wrong. Your changes were not saved.",
    "network": "Connection lost. Check your internet and try again.",
    "unauthorized": "You don't have permission to perform this action.",
    "sessionExpired": "Your session has expired. Please sign in again.",
    "invalidPhone": "Enter a valid mobile number.",
    "invalidPin": "Enter a valid PIN code.",
    "invalidPlayers": "Enter a valid number of players.",
    "pastTime": "This slot is in the past. Please choose another.",
    "blocked": "This time is unavailable due to maintenance.",
    "slotConflict": "This slot is no longer available. Choose another time.",
    "paymentAmount": "Payment amount must be greater than zero and not exceed the outstanding balance.",
    "adNotReady": "Complete all required ad fields before publishing.",
    "saveFailed": "Couldn't save changes. Please try again."
  }
}
```
