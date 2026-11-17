# TURF — Codex-Ready Product Spec Bundle

This bundle is the complete product, UI/UX and backend specification for the TURF customer booking website and admin operations panel.

## Files

- **`TURF_FULL_PRD.md`** — main authoritative requirements document (screens, booking/payment/ad logic, permissions, data, API, tests).
- **`UI_COMPONENT_SPECS.md`** — concrete layout, fonts, sizes, colors and named icons for each screen.
- **`DESIGN_TOKENS.json`** — machine-readable design system; use this to define shared CSS/framework tokens.
- **`DESIGN_TOKENS.css`** — generated ready-to-import CSS variables and a couple of base helpers; adapt to existing architecture.
- **`UX_COPY.en-IN.json`** — user-facing text, action labels, statuses and error messages.
- **`CODEX_HANDOFF.md`** — instructions you can paste into Codex to implement this without replacing the current app.
- **`reference_screenshots/`** — 13 original and generated visual references. Original user images win where designs conflict; PRD rules win over bad mock data.

## Instructions

1. Extract/copy this directory into the current TURF project at `docs/turf-prd/`.
2. Open Codex at the **existing project root** (not the docs directory).
3. Give Codex `CODEX_HANDOFF.md` or paste its master instruction. Tell Codex to read all other files.
4. Keep Supabase environment keys in existing secure env files; never paste them into prompts or commit them.
5. Ask Codex for an audit, implementation plan, work and tests. Do not throw away the working booking backend.

### Important caution

This is a design and functional target constructed from screenshots and conversation, not a byte-for-byte extraction of a Figma file or existing repository. Target color hex codes, fonts and CSS measurements are **specific implementation recommendations**. Validate visually in the running app.
