# TURFF development instructions for Codex

## Project continuity

This is the existing private `adwaidhanilofficial-cell/the-turf-booking` project. Read `CODEX_HANDOFF.md` and `PROJECT_CONTEXT.md` when starting work; use `NEXT_STEPS.md` for priorities and the source code to verify documentation claims. Keep the Vite multipage structure, original design HTML, customer/admin routes, assets, Supabase migrations and Vercel configuration in place.

## Coding principles

Adapted for Codex from [Karpathy-inspired guidelines](https://github.com/multica-ai/andrej-karpathy-skills), reviewed at commit `2c606141936f1eeef17fa3043a72095b4765b9c2`.

- **Think before coding:** inspect the relevant implementation and state material assumptions. Resolve ambiguity that would change the outcome; use reasonable judgment for routine choices. Identify tradeoffs before consequential changes.
- **Prefer simple implementations:** solve the requested problem using existing patterns and dependencies where practical. Avoid speculative features and abstractions.
- **Make targeted changes:** preserve unrelated code, design, comments and formatting. Remove only code made obsolete by the current change. Review the diff for unintended edits.
- **Verify outcomes:** define observable success criteria, reproduce bugs before fixing them where practical, and run checks appropriate to the change. Distinguish tested behavior, historical results and remaining uncertainty. Do not add tests merely to mirror a trivial edit.

## Commands and boundaries

- Use Node 24 and npm with the existing `package-lock.json`. Install missing dependencies with `npm ci`; do not silently change package versions.
- Run `npm test` and `npm run build` for application changes. Use `npm run test:e2e -- --workers=2` for browser flows and `npm run format:check` when relevant. No dedicated lint/type-check scripts currently exist. Report existing failures separately; do not mass-format unrelated files.
- `.env.local`, credentials, customer records and generated output stay out of Git. Never print secrets or put server credentials in `VITE_*` variables.
- Preserve the existing GitHub, Supabase and Vercel projects and ownership. Do not reset production databases, replay migrations, create test customer records, or change deployments without explicit authorization. Never push or deploy without the owner's approval.
- Use the existing demo/mocked development modes for safe UI testing. A sample admin preview or mocked browser test does not establish live backend readiness.
- Keep independent utilities under `D:\Tools`, outside this repository. Agent Reach is an optional external CLI, not a TURFF runtime dependency. Do not give it project secrets, private browser sessions, cookies or account access. Its optional tools and account integrations require separate owner authorization.
