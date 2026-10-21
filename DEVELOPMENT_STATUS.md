# Development status

Audit date: 2026-10-21. Evidence is separated from historical claims.

## Implemented in source

Customer booking wizard, persistent draft/back navigation, Kerala area/PIN lookup, demo and authenticated guest booking, authoritative backend pricing/availability, idempotent reservation requests, confirmation/QR/pass/map; customer profile/history; staff login/MFA UI, role-gated dashboards, booking list/calendar/day/detail/edit/check-in/cancel; collection claims/review/refund/reconciliation; customer notes/tags/photos; reports/exports; venue/pricing/maintenance/staff management; announcements, notifications, policies, FAQs, support and account screens.

Implemented source does not establish hosted readiness. Browser previews and fixtures use sample records. Payment collection is bookkeeping for venue payments; no payment gateway integration was found.

## Verification

| Check                            | Result                                                            |
| -------------------------------- | ----------------------------------------------------------------- |
| Existing Git history             | None at initial inspection; new local main initialized            |
| Private repository               | Created and privacy/admin permission confirmed through GitHub API |
| Unit/database suite              | 29 passed, 0 failed on handover machine                           |
| Production build                 | Passed; large-chunk warning remains                               |
| Browser regression suite         | See final `docs/VERIFICATION_RESULTS.md`                          |
| Fresh dependency installation    | See final `docs/VERIFICATION_RESULTS.md`                          |
| Source credential patterns       | Initial candidate scan: no matches; final scope in upload review  |
| Supabase project                 | INACTIVE; live migration inspection timed out                     |
| Edge Function metadata           | `invite-staff` v1 ACTIVE, JWT verification true                   |
| Vercel project settings          | Read-only CLI inspection successful                               |
| Recipient clone/admin/deployment | Pending recipient identity and transfers                          |

## Known issues and unverified behavior

- **Browser regressions:** full run produced 72 passes and 10 failures covering guest-session count, map limits, conflict submission, mobile photo deletion and a customer-name mismatch. See `docs/VERIFICATION_RESULTS.md` for evidence and the serial rerun.
- **Dependency advisories:** npm audit reported 7 high and 2 moderate affected development-package entries. See `docs/DEPENDENCY_AUDIT.md`; no automatic major-version changes were made.

- **Hosted backend availability:** inactive project prevents live backend acceptance. Owner must review resumption and billing; no restart was performed.
- **Auth configuration:** historical guest sign-in blocker and disabled leaked-password protection need live rechecking. SMTP, recovery/invitation delivery, MFA, OAuth settings and secret presence remain unverified.
- **Access-policy mismatch:** `invite-staff` permits manager invitations and service-role updates while newest SQL limits access editing to admins. Decide policy and align the function before relying on the SQL restriction.
- **Invitation robustness:** permission/invite insert errors are not checked consistently; redirect validation checks only HTTP(S) protocol. Review allowlisting and failure recovery.
- **Offline scope:** blank Supabase values support customer demo, not all admin/profile/policy pages. Those eagerly initialize the Supabase client.
- **Test portability:** existing admin fixtures hard-code the original Supabase hostname/storage key; some date fixtures are fixed to September 2026. Browser success is not a live integration check.
- **Bundle size:** export libraries generate large chunks. Code splitting can improve load time; the build still succeeds.
- **Business defaults:** code identifies Kunnamkulam while seeded venue address/map refers to Kannambra. Confirm actual operating venue in configuration.
- **Missing operational records:** no committed Supabase CLI config, CI workflow, confirmed SMTP/domain/billing inventory, signed IP transfer, or recipient account details. These do not justify fabricating configuration.
- **Ownership:** none of the three services has been transferred. Existing owner access remains intact.

The handover changes documentation, ignore rules and environment templates; application behavior and production data are preserved. New defects found during verification are recorded rather than silently changing the product during an ownership transfer.
