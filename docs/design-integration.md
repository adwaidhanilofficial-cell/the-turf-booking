# Design integration record

The source of truth is `design/original-pages`. The input includes five standalone HTML pages, three preview screenshots, one original preview wrapper, and three ZIP exports. There are no React/Next.js components or admin screens in those inputs.

The application foundation found in the workspace is Vite 7 with JavaScript modules, Supabase integration, and tests. It has been preserved.

The source HTML files have not been edited. At build/development time the Vite adapter renders their original markup and styles directly. The only adaptations are routing/data attributes, locally compiled dependencies, a recovered image path, accessible viewport settings, and functional copy where the old mocks claimed an unavailable service.

All original CSS blocks and SVG markup are checked against the rendered source by `tests/design-preservation.test.js`. Browser tests cover all five routes, backward edits, form persistence, slot conflicts, and the original PNG pass download.

Previous generated UI removed: `src/components/ui.js`, `src/styles/main.css`, the former page template functions, the generated favicon, copied assets used only by those templates, and `docs/previews`. Required booking/database utilities and environment/build files remain.

The original date thumbnail URL returns HTTP 403. The replacement file at `public/assets/images/venue-original.png` is a crop of that same thumbnail from `design/previews/02-date-time.png` (coordinates 28,648 to 81,701). It is not a new turf image.

## Requested booking-flow fixes (27 September 2026)

The supplied 05 checking export is unwrapped from its preview iframe by the existing HTML adapter. Its artwork, fonts, progress card and loader are retained. The 06 confirmation export is the final screen. Only the checking controller creates a reservation; refresh retries use the same request ID.

Customer location/PIN is required and preserved in draft, receipt, and the customer_location database column. Apply migrations in filename order. Existing receipt records can have an empty location. Customer and review footers stay fixed with safe-area padding. Payment and terms reuse the existing customer modal container.

Map implementation remains Leaflet with the original markers, animation, tiles and route styling. Public geocoding is gated by VITE_PUBLIC_MAP_LOOKUP until provider approval. The map accepts the existing injected geocode/route callbacks. No customer coordinate fixture is shipped. Failed lookup preserves the address and provides Google Directions; a failed road lookup is explicitly displayed as a direct-line fallback.

Automated map tests inject test-only provider responses and verify pins, route, pan bounds and zoom limits. They do not establish external provider uptime. VITE_MANAGER_PHONE still needs the real business number.
