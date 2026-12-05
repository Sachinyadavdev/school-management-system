# Project working rules

1. Work on one numbered task per request. Inspect only the files needed for that
   task. If no ID is supplied, assign the next foundation ID recorded in
   `docs/STATUS.md` and state its scope before making changes.
2. Reuse existing code. If a feature already exists, verify its acceptance
   condition and implement only the missing part. Preserve the installed stack,
   pnpm, existing features, and working database connection.
3. Use the existing Prisma migration workflow. Schema and migrations belong in
   `apps/api/prisma`; `pnpm db:migrate` applies committed migrations using
   `prisma migrate deploy`. Author migrations only against an isolated development
   database using `pnpm --filter @school/api exec prisma migrate dev --name NAME`.
   Use an isolated test database or isolated synthetic fixtures for verification.
   A read-only connectivity probe may use the configured database. Never reset
   the database or overwrite existing records. Never run seeds against existing
   data as a connectivity test. Keep credentials out of source control and logs;
   never print `.env`, connection URLs, or raw database errors.
4. For user-facing features, connect the relevant screen, backend action, and
   database. Enforce institution scope and record permissions on the server.
   Every user or administrator feature must include a reachable UI for performing
   and verifying its normal workflow, including necessary management/setup actions.
   Reuse existing screens where possible and add navigation to new screens.
   A backend endpoint, CLI command, or automated test alone does not complete a
   feature unless the user explicitly requests a non-UI task. Provide clear
   success, empty, validation, error, and permission-denied states as applicable.
   Verify the workflow through the running browser UI as well as the relevant
   backend checks; report any browser-verification blocker explicitly.
5. Run the smallest relevant checks after each task. Run broader checks at
   milestone gates; document the gate and commands actually run. Do not claim
   historical checks were rerun.
6. Maintain `docs/STATUS.md` with the current task ID, what works, checks actually
   run, blockers, explicit unknowns, and the exact next action. Update it after
   each working slice if a task is larger than expected.
7. Keep the final response short: what changed, how the user can test it, and the
   next task ID.
   For a feature, include its screen URL or navigation path, the user actions to
   try, and the expected result. Record these UI verification steps and the checks
   actually performed in `docs/STATUS.md`.

## Local operation

- Keep the project Docker-free. Do not introduce or invoke Docker or Compose.
  Use the existing PostgreSQL connection; do not stop, replace, or reconfigure
  database services as part of verification.
- Preserve the root `.env`. The API runtime, Prisma CLI, and scripts load it
  through `apps/api/src/environment.ts`; Next.js loads it via `next.config.ts`.
  Existing shell environment values take precedence. Use root pnpm commands or
  package filters to preserve the expected package working directory.
- Follow any additional instructions in nested `AGENTS.md` files when changing
  files in their scope.
