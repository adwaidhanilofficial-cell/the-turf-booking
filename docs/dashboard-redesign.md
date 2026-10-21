# TURF admin dashboard redesign

> Historical first-pass notes, superseded by [the page repair report](admin-page-repair.md). Today now includes all of its lower sections. Reports and More have their own complete pages. `/admin/revenue` redirects to Today. Use `scripts/capture-admin-pages.mjs` for current screenshots.

The existing admin dashboard now follows the supplied mobile reference: dark green greeting header, date picker, four pastel KPI cards, availability strip, booking timeline with three status tabs, six action tiles, and a floating scanner navigation control. A new `/admin/revenue` route provides the daily revenue chart, payment methods, recent bookings, pending dues, peak hours, and summary. The existing `/admin/reports` page remains available through **View Details**.

## Preview and run

```sh
npm run dev -- --port 5176
```

- Dashboard preview: `http://127.0.0.1:5176/admin/?preview=1`
- Revenue preview: `http://127.0.0.1:5176/admin/?preview=1&screen=revenue`
- Signed-in dashboard: `http://127.0.0.1:5176/admin/`
- Reference comparison: `http://127.0.0.1:5176/docs/verification/dashboard-comparison.html`

The sample preview only exists in development, is explicitly labeled, and does not process payments or modify database records. It uses the same rendering components as the signed-in dashboard. Switching the sample date shows an empty day; local maintenance blocks last until reload. The screenshot's aggregate metrics are a presentation fixture, not totals calculated from its short example booking list.

## Implementation

- `src/admin/dashboard-view.js`: reusable header, KPI, timeline, action, chart, payment, and summary renderers; accessible tabs and chart tooltips.
- `src/admin/dashboard.css`: scoped mobile layout and design tokens.
- `src/admin/dashboard.js`: existing Supabase read helpers, date-based metrics, availability, and the existing payment RPC. Payments are recorded only after explicit submission; errors remain visible in the dialog.
- `src/admin/dashboard-preview.js`: isolated development fixture and local preview interactions.
- `src/admin/main.js`: route integration and development-only preview entry.

The project uses Vite and JavaScript DOM components. This implementation keeps that architecture rather than introducing a second React application. It reuses the existing Inter font and Lucide icons, with responsive SVG charts instead of an additional chart dependency. Authentication, permissions, and backend schema remain unchanged.

## Verification

```sh
npx playwright test tests/e2e/dashboard-redesign.spec.js --project=mobile --workers=1
node scripts/capture-dashboard-redesign.mjs
npm run build
```

All four focused browser checks passed. They cover 375, 390, 393, 414, and 430 px widths; KPI value fit; status tabs; booking details; date changes; local slot blocking; the revenue metric selector; preview payment isolation; API-backed rendering with mocked records; payment failure feedback; and rejection of customer access. The existing mobile regression test also passed across 20 admin routes at 360, 390, 412, and 430 px. The backend integration is verified with intercepted API fixtures, not by creating real payments. The production build passed, with the pre-existing warning about large dependency bundles.

## Visual review

Rendered both screens, inspected them beside the reference, refined the peak-hours tooltip and chart, and recaptured with full-height viewports so fixed navigation does not obscure summary content in exported screenshots. See `docs/verification/dashboard-redesign.png`, `revenue-redesign.png`, and `dashboard-comparison.html`.

Remaining differences: Inter and Lucide are close substitutes; the football logo is an emoji in the reference-style header; customer initials replace an unavailable portrait; browser navigation replaces the simulated iPhone status bar; the revenue screen retains bottom navigation. The live header does not show invented weather. Slot colors intentionally agree with booking occupancy, including unpaid bookings. The reference's inconsistent recent-booking times are normalized to the actual sample booking times. This is a close recreation, not a claim of an exact pixel match.
