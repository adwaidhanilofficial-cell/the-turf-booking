# Handover verification results

Date: 2026-10-21, Asia/Calcutta. Machine: Windows, Node 25.9.0, npm 11.12.1. Existing Vercel project uses Node 24.x. No production mutation was performed.

| Check                           | Observed result                                                                                | Limit                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| New repository                  | GitHub API confirms private visibility and current owner's admin permission                    | Recipient ownership pending                                      |
| Clean dependency installation   | `npm ci --prefix output/clean-install --no-audit --no-fund`: 254 packages installed            | Deprecation warnings; see dependency audit                       |
| Unit/database tests             | `npm test`: 29 passed, 0 failed                                                                | PGlite emulates hosted Auth/Storage primitives                   |
| Existing working-copy build     | `npm run build`: passed                                                                        | Large export-library chunks warned                               |
| Clean source-copy build         | `npm run build --prefix output/clean-install`: passed in 56.28 s                               | Demo configuration; not live backend acceptance                  |
| Development server              | Playwright started/used Vite servers on 5176 and 5177 and exercised routes                     | Local/mock testing                                               |
| Full browser suite              | `npm run test:e2e -- --workers=2`: 72 passed, 10 failed, 12.0 min                              | Desktop and mobile Chromium; not Safari                          |
| Failed-case serial rerun        | `npm run test:e2e -- --last-failed --workers=1`: 2 passed, 8 failed, 3.3 min                   | Eight repeatable failures remain; suite is not green             |
| Dependency audit                | 9 affected package entries: 7 high, 2 moderate, 0 critical                                     | All nine marked development-only in lockfile; no forced upgrades |
| Intended upload scan            | Zero matches in 190-file pre-report candidate; source ZIP HTML also checked                    | Pattern scan, not proof of no possible secret or image PII       |
| Existing public website         | `https://the-turf-booking.vercel.app`: HTTP 200 and Turf content                               | HTML response does not verify inactive backend                   |
| Supabase                        | Project INACTIVE; migration listing timed out                                                  | Live schema/Auth/storage/data acceptance not verified            |
| Edge Function                   | Metadata: invite-staff v1 ACTIVE, JWT verification enabled                                     | Execution, deployed-code parity and secret presence unverified   |
| Vercel                          | Correct team/project inspected; six Ready deployments, two aliases, zero listed custom domains | Git link, integrations and billing not fully verified            |
| Git upload/tree comparison      | Pending until reviewed push                                                                    | Update on upload                                                 |
| Friend clone/build/admin/deploy | Pending confirmed destination accounts and service transfers                                   | Must be done under recipient credentials                         |

## Browser failures from the full run

| Test                                          | Platforms       | Evidence                                                                                          |
| --------------------------------------------- | --------------- | ------------------------------------------------------------------------------------------------- |
| `booking-auth-return.spec.js:14`              | Desktop, mobile | Guest sign-in count expected 1, observed 2                                                        |
| `post-review.spec.js:95`                      | Desktop, mobile | Distant-location map minimum zoom expected >=12, observed 3.5                                     |
| `requested-flow.spec.js:33`                   | Desktop, mobile | Map minimum zoom expected >=11, observed about 9.2                                                |
| `requested-flow.spec.js:140`                  | Desktop, mobile | Conflict flow stayed on review or Confirm Booking remained disabled rather than reaching checking |
| `platform-actions.spec.js:162`                | Mobile          | Gallery selector missing after delete/navigation                                                  |
| `post-review.spec.js:9` customer-session case | Mobile          | Confirmation displayed fixture customer name rather than submitted name                           |

These are existing behavior/expectation mismatches in unchanged application/test source. Root causes are not established by this handover. Resolve them in a separate reviewed change before treating the browser suite as green. Raw traces/screenshots/logs remain under ignored local output directories and are not uploaded.

The single serial rerun passed mobile photo deletion and the mobile customer-session name case. The guest sign-in count, both map-limit assertions and conflict submission failures reproduced on both desktop and mobile (eight failures). Do not dismiss the two initially failing cases as definitively fixed; no source changes were made.

## Acceptance still required

Resume/restore the backend only after owner approval, compare hosted migrations, verify settings and secrets privately, test two-customer isolation and restricted staff permissions, test Auth invitation/recovery/MFA, confirm Storage object access and execute a controlled booking/collection/refund/cancellation flow. Then verify the recipient's independent clone, deployment, operational access and billing. Nothing here substitutes for that acceptance.
