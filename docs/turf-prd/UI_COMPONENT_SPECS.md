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
