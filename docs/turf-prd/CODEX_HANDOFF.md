# Paste This Into Codex — TURF Project Implementation Runbook

> Attach or copy the whole `TURF_Codex_Handoff` folder **into the existing TURF repository**, ideally at `docs/turf-prd/`, including the PNG/JPG screenshot references. Do not include unrelated personal files or machine directories. Do not copy project secrets into Codex chat, issues or git.

## Master instruction to Codex

You are the senior full-stack engineer and design-system implementer for **TURF**, a customer-facing turf booking website and admin management panel used in Kerala, India. The existing project is built around **Supabase and Vercel**. Your task is to bring this existing repository into conformance with its exact project requirements, not to recreate it in a second folder and not to output only mockup HTML.

**Read fully and treat as authoritative, in this order:**

1. `TURF_FULL_PRD.md` — full business rules, data flows, functionality, roles, acceptance criteria and all screen requirements.
2. `DESIGN_TOKENS.json` — machine-readable color, font, size, spacing, icon, motion, radii, and component measurements.
3. `DESIGN_TOKENS.css` — CSS variable mappings that can be consumed/adapted into app.
4. `UI_COMPONENT_SPECS.md` — precise per-screen mobile dimensions and icon names.
5. `UX_COPY.en-IN.json` — canonical visible text/labels/errors where applicable.
6. `reference_screenshots/` — actual user references plus generated illustrative states. User originals and corrections override generated samples.

### Immutable visual requirements

- **Very dark `#061716` outside/page. PURE WHITE `#FFFFFF` cards, form content and bottom sheets.** Text inside cards black/dark; text on dark page white. Do not make inner cards black.
- Saturated green actions `#008F5B`, unpaid orange `#F97316`, cancellation red `#EF262D`, link blue `#1677F0`.
- Use Inter font/defined CSS fallbacks and Lucide named icons from design tokens.
- Mobile-first 390 CSS px baseline plus 360/412, while responsive on desktop.
- Booking Details **visible red Cancel Booking**, **real-time slot progress**, no redundant three-dot menus.
- Admin operations use **white rising bottom sheets with dim overlay**; consistent focus management.
- Customer Home hero and Booking Screen top area are **independently configurable ad placements**.

### Implementation constraints

1. **START BY INSPECTING THE REAL REPO.** Read package manifests, src tree, components, routes, env variable names (without printing values), Supabase migrations/RLS/functions, tests, CI/Vercel deployment. Make a short written gap report. Preserve original files and working flows. Do not clone broad unrelated skill repositories into the project root.
2. **Protect existing production data.** Plan additive migrations, backward compatibility, and RLS tests; don't drop/rename tables in production casually.
3. **Build shared components** with tokens and accessible interactions. Match reference appearance with real HTML/CSS/SVG, not a screenshot pasted into a background.
4. **Make backend authoritative** for slot overlap, ID verification, price, payment status, ad eligibility, customer access, staff permissions and rate limit.
5. **Never invent external links**, advertiser phone numbers, real bank promotional terms, venue geocoordinates, live UPI IDs/QR, confirmed payment receipts, analytics counts or legal policies.
6. **Separate distinct states:** booking confirmed/cancelled, money unpaid/partial/paid, time upcoming/ongoing/ended, ads draft/scheduled/active/paused/expired. Maintain timezone Asia/Kolkata.
7. After every stage, run tests, lint, type-check, responsive screenshots and validate no regressions. Report completed route/function and any unimplemented blockers.
8. When creating an ad, keep display schedule separate from event/maintenance period, and never make an announcement automatically block bookings unless the admin explicitly creates/links a real block.
9. Admin UPI is a manual **record received** workflow, not an automated bank verification without a real gateway integration.
10. Explicitly confirm that a cancelled reservation frees availability **only** if no separate block occupies it; a paid cancelled reservation retains payment/refund history.

### Work sequence

**Stage A — Audit:** document current architecture, old screenshots vs current rendering, known bugs, security gaps. Produce checklist by screen and feature. Do not accidentally delete users' real bookings, keys or folders.

**Stage B — Visual foundations:** install/match Inter appropriately, Lucide icon mapping, CSS vars, components, page shell, bottom nav, responsive card system and white sheet primitive. Add Storybook/dev showcase only if already in stack or low overhead.

**Stage C — P0 customer:** Home and two ad placement shells, booking date/time/duration, real-time availability, verification/contact details, correct submit pipeline, confirmation/My Booking.

**Stage D — P0 admin:** Today, Booking Calendar/range/search, Booking Details, unpaid/paid and slot progress states, Accept Payment, Cancel, Edit, Reschedule, Block, Customer Profile, basic report and scanner.

**Stage E — P0 ads and More:** exact More menu, Announcements & Ads listing, Create Advertisement form, partner/title/copy/CTA/media, separate placements, crop previews, date-based publication/pauses, RLS and public rendering.

**Stage F — Hardening/P1:** reports/export, content/policy admin, staff role controls, gallery/reviews if available, E2E and accessibility/performance/visual snapshots. Prepare deploy checklist.

### Important date/data sanity

- Today for PRD snapshot: **22 October 2026**. **1 October 2026 was a Thursday and is past.** Never label the old maintenance sample active today or show its reservation as Upcoming.
- The sample `Kannambra Bank Kuri Offers` is illustrative marketing copy, **not** proof of a real banking product, actual approved offer, destination URL or regulatory status. Prevent publishing without valid approved content and destination if CTA enabled.
- QR images are sample art; production uses server-issued verifiable check-in references.

### Definition of done

- Every displayed button/control has an implementation and correct feedback.
- All listed P0 acceptance tests in `TURF_FULL_PRD.md` pass.
- Booking and payment race tests pass; public users cannot access other customers or admin endpoints.
- Design matches original references, **especially dark background / white cards**.
- Correct relative time/ads statuses at real date/time.
- No destructive rewrite, no leaked secrets, no invented production data; deployment remains reliable.

**Now inspect the repository and report the smallest safe change plan, then implement it phase by phase in the current workspace.**
