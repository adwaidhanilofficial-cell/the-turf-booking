# Deployment and hosting handover

## Existing project

CLI inspection confirmed Vercel `the-turf-booking` in `supportonflow-6268s-projects` (`team_xTQMGSgm3PSzEcv8KNzlfoSY`), ID `prj_eY6IKH0pnE3879z4avDcW6JVGQh6`. Root is `.`, preset Vite, Node 24.x, build `npm run build`, output `dist`. The Vercel connector lacks a grant to this team; the separately authenticated CLI can inspect it. `.vercel/project.json` is a local link and intentionally excluded from Git.

`vercel.json` supplies commands, admin/customer rewrites and security headers. `.vercelignore` excludes backend source, tests, environment files and various local artifacts from CLI deployment. Keep original design HTML in build uploads; the Vite adapter reads it. Git deployments must use the repository root and have access to that directory.

## Release workflow

1. Clone and install from lockfile. Run unit/database tests, applicable browser tests and `npm run build`.
2. Confirm the intended Vercel team/project and Git commit. After ownership transfer, relink the local checkout to the recipient's team; never reuse an old `.vercel` link blindly.
3. Import/connect the private GitHub repository using the recipient's authorized Vercel GitHub integration. Repository connection is pending; do not assume creation of the GitHub repository connected hosting automatically.
4. Configure public frontend variables in Development, Preview and Production as appropriate. Production/Preview should use intentionally chosen Supabase environments. Variable changes require a new build because Vite embeds them.
5. Create a preview with `vercel deploy` or a Git branch push only after verifying its target. Check customer booking, admin authorization, deep links, maps, pass download and failure states.
6. Promote/deploy production only with approval. Record prior deployment, new commit, environment and URL. Keep a rollback deployment available and separately assess database compatibility; rolling back static hosting does not roll back SQL/data.

There is no committed CI workflow. Build/test scripts are available but do not run automatically on GitHub. A new production release was not part of this preparation.

## Variables and integrations

Browser settings: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, optional `VITE_MANAGER_PHONE`, optional `VITE_PUBLIC_MAP_LOOKUP`. Keep real values in service settings and ignored local files. Supabase service-role credentials belong in the Edge Function environment only. A frontend publishable key does not grant backend ownership.

Inventory actual deployments, aliases/domains, environment **names and target scopes**, Git link, protection settings, integrations, webhooks, build hooks and billing before transfer. Never commit environment values, deployment bypass links or credentials. See `docs/HOSTING_INVENTORY.md` for verified metadata and remaining checks.

## Ownership transfer

After explicit recipient-team and billing approval, open Project Settings → General → Transfer Project, select the recipient team, and review the transfer summary. Review domains, aliases and variables, then transfer. Verify completion from the destination team's own session. Deployments, settings and Git links generally move; integrations and some associated products require separate work. Root-domain ownership and delegated subdomains must be checked separately. Follow [Vercel's current transfer documentation](https://vercel.com/docs/projects/transferring-projects).

Afterwards, reauthorize the GitHub integration for the repository's new owner, check Preview/Production variables, Auth redirects, domain DNS/TLS and a controlled end-to-end flow. Confirm the recipient can deploy and roll back. Retain original access until acceptance; then rotate/reissue deployment tokens and review webhooks. No hosting ownership, production deployment, domain or billing change has been performed.
