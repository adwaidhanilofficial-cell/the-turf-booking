# Ownership transfer checklist

Unchecked items are pending. Do not remove the original owner's access until independent acceptance is recorded.

## GitHub

- [x] Create a new repository under the authenticated owner; verify private visibility and administrator permission.
- [ ] Finish reviewed upload and compare local/remote Git commit and tree.
- [ ] Obtain explicit confirmation of the recipient's exact GitHub username.
- [ ] Verify the account exists, the recipient controls it, and it has no conflicting repository name/fork.
- [ ] Review the repository's Settings → General → Danger Zone → Transfer ownership. Confirm repository name and destination only after authorization.
- [ ] Recipient accepts the emailed transfer request within its validity window (currently one day for personal-account transfers).
- [ ] Verify the repository's owner, private visibility and recipient admin access; have the recipient clone using their own login.
- [ ] Update local remote URLs, badges/docs and Vercel Git integration; verify original owner's retained collaborator access until acceptance.

See [GitHub transfer documentation](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository). The connected GitHub toolset lacks ownership-transfer administration; use the official UI when necessary. Private repository plan changes can affect available features. Transferring a repository does not transfer a personal GitHub account.

## Supabase

- [ ] Recipient supplies an organization they own and approves its plan/billing.
- [ ] Confirm source owner rights and target membership, current project status and backup/restore readiness.
- [ ] Obtain approval before resuming the inactive project or changing billing/access.
- [ ] Compare ten local migrations with live schema/history; inspect RLS, grants, functions/triggers and advisors.
- [ ] Inventory Auth provider/redirect/SMTP/MFA settings, buckets and object counts, Edge Function version/config/secrets names, integrations, log drains and project roles; store no customer records or secrets in Git.
- [ ] Resolve official transfer prerequisites, review and approve exact project/organization transfer, then execute.
- [ ] Verify recipient ownership/access, database, Auth users, storage objects, function execution and live acceptance.

See [Supabase transfer documentation](https://supabase.com/docs/guides/platform/project-transfer). Prefer transferring the existing project to preserve identities and data. If a migration to a new project is required, plan Auth/storage/data/secret migration separately with private encrypted backups.

## Vercel

- [ ] Recipient supplies the target team, has owner/admin rights and approves billing.
- [ ] Review project, domains/aliases, deployment history, variable names/scopes, Git connection, integrations and protection settings.
- [ ] Explicitly approve ownership/billing change for `the-turf-booking` before final transfer.
- [ ] Transfer through Project Settings → General; verify completion and recipient access.
- [ ] Reinstall/reassign integrations as necessary, reauthorize the moved GitHub repository, and relink local tooling.
- [ ] Verify production domain/TLS, preview deployment, environment settings, Auth redirects and controlled end-to-end behavior.

See [Vercel transfer documentation](https://vercel.com/docs/projects/transferring-projects).

## Remaining account dependencies

| Dependency                | Required handover evidence/action                                                                                                                        |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GitHub                    | Recipient repo ownership, app installations, deploy keys, Actions secrets, webhooks, billing                                                             |
| Supabase                  | Recipient organization ownership, database credentials, secret rotation plan, SMTP, backup retention and billing                                         |
| Vercel                    | Recipient team ownership, Git integration, variables, tokens, integrations, domains and billing                                                          |
| Domain/DNS                | Identify registrar and DNS owner; transfer registration/account-scoped access separately; verify renewals and sender DNS                                 |
| Email/OAuth/SMS           | Inventory actual dashboard providers; transfer applications/domains or issue recipient-owned credentials; none confirmed here                            |
| Maps/location data        | Confirm tile/geocoding/routing terms, attribution and capacity; GeoNames attribution is retained                                                         |
| Business contact channels | Update manager phone, support email, WhatsApp and venue settings with approved business-owned channels                                                   |
| Source/design/IP          | Confirm the right to transfer code, supplied designs, fonts, icons and photos; obtain any separate agreement needed; no new software license was granted |
| Local-only artifacts      | Reviewed runtime source is in Git; keep excluded personal screenshots, attachments and credential-bearing files off Git                                  |

## Acceptance, then credential rotation

- [ ] Recipient clones on a separate machine, installs, tests and builds.
- [ ] Recipient administers Supabase and deploys a working preview from their own Vercel team.
- [ ] Controlled live booking, customer isolation, staff permissions, payment record/refund, cancellation, email and storage checks pass.
- [ ] Record commit, URLs, timestamp and recipient acceptance without sensitive customer data.
- [ ] Issue recipient-owned provider/API/deployment credentials, update consumers, redeploy and verify before revoking old credentials. Coordinate database password/key changes to avoid outage.
- [ ] Remove original owner's collaborators/team memberships and obsolete tokens only after explicit final approval and acceptance.
- [ ] Confirm no remaining operational dependency on original laptop or personal accounts.
