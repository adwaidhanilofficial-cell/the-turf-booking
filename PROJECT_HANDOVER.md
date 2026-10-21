# Project handover

Audit date: 2026-10-21 (Asia/Calcutta). This document records preparation, not a claim that ownership has transferred.

## Assets and current control

| Asset                     | Verified identity                                               | Status                                                                        |
| ------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Private GitHub repository | https://github.com/adwaidhanilofficial-cell/the-turf-booking    | Created under the current owner's account; destination owner pending          |
| Supabase project          | `srdvbbnmkcymfejbnlzp`, name `Rapids`, region `ap-south-1`      | API reports INACTIVE; migration listing timed out                             |
| Supabase organization     | `nyuimgqyfnivmtrzfvvw`                                          | Destination organization and approval pending                                 |
| Supabase Edge Function    | `invite-staff`, version 1                                       | Management API reports ACTIVE, JWT verification enabled; execution unverified |
| Vercel project            | `the-turf-booking`, `prj_eY6IKH0pnE3879z4avDcW6JVGQh6`          | CLI inspected successfully                                                    |
| Vercel team               | `supportonflow-6268s-projects`, `team_xTQMGSgm3PSzEcv8KNzlfoSY` | Destination team and approval pending                                         |

The GitHub source transfer alone does not transfer backend, hosting, billing, domain registration, or intellectual-property rights. Preserve the current owner's access until the recipient independently completes the acceptance checks below.

## What is included

The upload includes application source, all route entry documents, the original design HTML required by the build, reference images/source archives, static assets, the public GeoNames-derived location dataset and attribution, dependency manifests and lockfile, ten SQL migrations, one Edge Function, test fixtures and regression tests, development scripts, deployment configuration, and handover documentation.

Real environment files, installed dependencies, compiled output, local service links, agent tooling/attachments, and historical screenshots/logs are excluded through `.gitignore`. They remain locally. Historical verification artifacts may contain personal details or access links and are not an operational dependency. Refer to `docs/UPLOAD_REVIEW.md` and `docs/SOURCE_INVENTORY.md` for the reviewed scope.

There was no Git repository at inspection, so no pre-existing local commit history existed to scan. No production rows, Auth users, or Storage objects were exported. Source migrations initialize structure and business defaults; they are not a backup of the hosted service.

## Reading order

1. `README.md`: product, commands and entry points.
2. `SETUP_GUIDE.md`: independent local setup and test requirements.
3. `ARCHITECTURE.md`: routes, modules and request boundaries.
4. `DATABASE_GUIDE.md`: schema, authorization, migrations and operational settings.
5. `DEPLOYMENT_GUIDE.md`: Vercel and backend deployment.
6. `DEVELOPMENT_STATUS.md`: measured verification and outstanding issues.
7. `OWNERSHIP_TRANSFER_CHECKLIST.md`: transfer sequence, approvals and acceptance.

## Independent-owner acceptance

The recipient must use their own GitHub identity to clone the private repository on a different machine, install from the lockfile, run the tests and build, sign into the transferred Supabase organization, inspect the schema and storage, administer a test staff account, and deploy a verified preview from their Vercel team. Then perform a controlled customer booking, staff check-in, payment-record/refund and cancellation workflow with test records in an approved environment. Confirm isolation between two customers and a restricted staff role. Verify email invitation/recovery, MFA and storage uploads independently of mocked browser tests.

Record the commit SHA, preview URL, test date, recipients' account identifiers, approvals and results in this document when completed. Do not insert passwords, tokens, real customer records or backup files. Recipient acceptance, billing consent and any required IP agreement must come from the humans involved.
