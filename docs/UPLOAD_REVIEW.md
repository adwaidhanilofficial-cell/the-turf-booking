# Upload review

Prepared 2026-10-21 and updated 2026-10-22 for the existing private repository `adwaidhanilofficial-cell/the-turf-booking`. The same owner is moving development to a new Lenovo LOQ; no ownership transfer is planned.

## Included

Application JavaScript/CSS, all HTML route entries, original build-time design HTML and references, source design ZIPs, static images and Kerala postal dataset, GeoNames attribution/source archive, package manifest/lockfile, Vite/Tailwind/PostCSS/Prettier/Playwright/Vercel configuration, ten SQL migrations, the invite-staff function, tests, developer scripts and documentation.

## Excluded, preserved locally

- `.env.local`, `.env.test` and all real `.env*` files; only example templates are included.
- `.vercel/` project links and preview/share records, Supabase temporary CLI state.
- `node_modules/`, `dist/`, `output/`, test results, browser reports and logs.
- `.agents/`, `.codex/`, `.codex-remote-attachments/`, `skills-lock.json`.
- `docs/verification/` historical screenshots/logs: potential personal/customer details and access-link content have not been cleared for redistribution. Historical documents referencing them are retained as historical notes, not current evidence.

The exclusions do not remove any required build HTML, migrations, application asset or dependency lockfile. No customer database rows, Auth users, object exports, service-role key, database password or personal account credentials are included.

## Review method and limitations

The first proposed 176-file set was scanned for private-key headers, GitHub/AWS/Supabase secret-token formats, JWTs, credentials in connection URLs and token-bearing access links: zero matches. `.env.local` was checked by variable name and presence without printing values; it holds browser configuration. Source ZIP entry lists contained design HTML/screenshots and the public GeoNames source only. No file approached GitHub's large-file limit. Final staged scope must be checked before each push.

There was no existing local Git repository/history before the initial upload. The 191-file source commit was pushed and matched against the remote tree and a fresh clone. Pattern scans cannot prove absence of every possible secret, and image pixels were not exhaustively audited. Public venue location/business defaults and synthetic test fixtures are included. Review included source-design imagery and archives as part of the private upload approval; do not add excluded screenshots or credentials later with force-add.
