# Development status

Updated 2026-10-22 (Asia/Calcutta). The project remains with its original owner; this is a move to the owner's new Lenovo LOQ. The source and cloud assets are not being transferred to another person.

## Implemented in source

Customer booking wizard, persistent draft/back navigation, Kerala area/PIN lookup, demo and authenticated guest booking, backend pricing/availability, idempotent reservation requests, confirmation/QR/pass/map and customer profile/history. Staff/admin source covers login/MFA UI, role-gated dashboards, booking list/calendar/day/detail/edit/check-in/cancel, collection claims/review/refund/reconciliation, customer notes/tags/photos, reports/exports, venue/pricing/maintenance/staff management, announcements, notifications, policies, FAQs, support and account screens. Collection is venue bookkeeping; no online payment gateway was found.

## Verified baseline

| Check                  | Result                                                                                                    |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| Initial Git upload     | Private 191-file `main` source commit matched local Git, GitHub remote/tree and a fresh private clone     |
| Unit/database tests    | `npm test`: 29 passed, 0 failed                                                                           |
| Build and installation | Normal build passed; isolated `npm ci` installed 254 packages and clean build passed                      |
| Browser regression     | Full run: 72 passed, 10 failed; serial rerun of failures: 2 passed, 8 failed                              |
| Dependency audit       | 7 high, 2 moderate affected dev-dependency entries; 0 critical                                            |
| Existing public site   | Vercel alias returned HTTP 200 and Turf HTML; live backend flows unverified                               |
| Supabase               | Existing project reported INACTIVE; migration listing timed out                                           |
| Edge Function          | `invite-staff` metadata ACTIVE, JWT verification enabled; execution and deployed-source parity unverified |

The documentation-only continuation does not alter application behavior or production data. `docs/VERIFICATION_RESULTS.md` records the original commands, limitations and browser cases. Retest on the new laptop after installing from the lockfile.

## Bugs, gaps and uncertainties

- Eight repeatable Playwright failures: duplicate guest sign-in call; two map zoom requirements; booking-conflict submission remaining on review/disabled. Each occurs on desktop and mobile. Mobile photo deletion and a customer-name assertion failed in the full run but passed serially.
- Existing admin fixtures hard-code the original Supabase hostname/session key and some fixed September 2026 dates. Mocked browser tests are not live integration proof.
- Supabase's inactive status blocks hosted acceptance. Auth settings, SMTP/invitation delivery, MFA, live Storage policies/objects, real migrations and customer isolation have not been verified live.
- `invite-staff` permits manager invitations while the newest SQL narrows staff-access editing to admins. Some write results and redirect allowlisting need review.
- Large build chunks remain. Dev dependencies have advisories; no automatic major-version upgrade was applied.
- Source venue defaults mention Kunnamkulam and Kannambra; confirm the actual operating venue. Existing Vercel deployment predates some local changes and its Git provenance needs checking before a release.
- No committed Supabase CLI config or CI workflow was found. Dashboard-only email, OAuth, SMS, domain, billing and integration details remain to be inventoried from the owner's own accounts.

Follow `NEXT_STEPS.md` in order. The old laptop's ignored environment/configuration and historical logs are not part of the Git upload; `NEW_LAPTOP_SETUP.md` identifies what to move privately.
