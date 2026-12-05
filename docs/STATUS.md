# Foundation status

## Current task — F004: login, logout, and protected account page

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
Scope: this request covers authentication and the current user's account only;
institution membership is deferred to F005.

### What works

- No existing authentication provider or implementation was present. Added
  credential login within the existing Next.js/NestJS/Prisma stack, without
  adding dependencies or changing pnpm/lockfile versions.
- `/login` renders a labeled email/password form; `/account` checks the session
  on every request and shows only its owner's name/email. Home links to both.
  Signed-out/expired/revoked sessions redirect to `/login`.
- Next.js server actions connect the screens to `POST /api/auth/login`,
  `GET /api/auth/me`, and `POST /api/auth/logout`. The API derives account
  identity exclusively from the session; caller-supplied IDs cannot select
  another account. No institution or campus data is exposed here.
- Passwords are salted asynchronous scrypt hashes (N=32768, r=8, p=3), compared
  with timingSafeEqual. Unknown users run a dummy password check. Login errors
  are generic; database errors, hashes, passwords, and tokens are not logged.
- Random 256-bit session tokens are stored as SHA-256 hashes in PostgreSQL,
  with eight-hour expiry. Browser cookies are HttpOnly, SameSite=Lax, host-only,
  path `/`, and Secure in production. No localStorage or client-supplied user ID
  is trusted. Account/API responses are uncached.
- Logout deletes the current database session before clearing the cookie. If
  revocation is unavailable, it shows a retry message rather than claiming
  success. Account lookup fails closed during an API outage.
- Mutations use POST server actions with same-origin checks. The local API
  throttles sign-in attempts per email/source IP. The account screen requires
  authentication, not institution membership; membership remains F005.

### Migration and data preservation

Generated `20261205053151_auth_sessions` with Prisma migrate dev on a unique
temporary database, then removed only that temporary database. Reviewed SQL adds
User/Session tables, indexes, and a session-to-user foreign key. Applied it with
the existing `pnpm db:migrate` workflow and regenerated the client. No existing
Institution/Campus records, migrations, `.env`, or database services were changed.

The new `pnpm db:demo:user` command creates a user from privately supplied
DEMO_USER_EMAIL / DEMO_USER_PASSWORD environment variables. It refuses an existing
email; no default password or permanent demo user was installed by this task.
README includes a PowerShell secure-password prompt and manual testing steps.

### Checks actually run in F004

- Temporary-database `prisma migrate dev --name auth_sessions` and existing
  `pnpm db:migrate`: **passed**, migration applied; temporary database cleaned up.
- `pnpm typecheck` initially caught a test-only TypeScript header-union error;
  corrected it, then both `pnpm --filter @school/api typecheck` and
  `pnpm --filter @school/web typecheck` **passed**.
- `pnpm build`: **passed** for both apps. `/login` and `/account` are dynamic.
- Initial `pnpm test:auth` reached a running API with the pre-migration Prisma
  client and received a sanitized unavailable response. Restarting only the
  project dev servers after regeneration resolved it; `pnpm dev` **passed**.
- `pnpm test:auth`: **passed** using a unique synthetic demo user with a random
  password. Submitted the actual Next.js login/logout forms through HTTP and
  confirmed sign-in, account rendering, a second request (page refresh), sign-out,
  and redirect to login afterward. Also confirmed wrong-password denial, cookie
  flags, hashed session storage, identity scoping, cross-origin logout rejection,
  old-token replay denial, expired/forged session denial, and login throttling.
  Only this run's synthetic user and sessions were removed afterward. No secrets
  or pre-existing records were printed or overwritten.
- Browser inspection confirmed the login page exposes labeled Email/Password
  fields and a Sign in button. The credential flow itself was exercised through
  the real server-action HTTP forms, not manual browser credential entry.
- `git diff --check`: **passed** (line-ending notices only).

### How to test and remaining scope

With the existing configured PostgreSQL service available, use `pnpm db:migrate`,
`pnpm db:generate`, then `pnpm dev` (restart any older app instance after client
generation). Open <http://localhost:3000/login>. To test automatically in a second
terminal, run `pnpm test:auth`; it persists no demo account. To sign in manually,
create your own demo user using the private credential prompts in README.
Both dev apps are left running on 3000/3001. No Docker commands were used.

No unresolved blocker. Production HTTPS, multi-instance rate limiting, expired
session housekeeping, registration, password recovery, and institution membership
were not implemented or deployment-tested. The temporary database was used only
for authoring; auth verification used isolated synthetic records with exact-ID
cleanup in the configured local database.
Exact next action: **F005 — institution membership and server-side institution
authorization**, scoped at the end of this status. Do not add student records,
attendance, fees, Redis, or file storage in this task.

## F003: institutions, campuses, and repeatable demo seed

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
Acceptance met: a demo SCHOOL and COLLEGE can each have a campus code `MAIN`;
repeating the seed preserves the same records. This request assigns F003 to
records/seeding; login and institution membership moves to **F004**.

### What exists and what changed

- Reused the existing Prisma Institution/Campus models and initial migration
  `20261129160302_init`. Institution types are SCHOOL/COLLEGE. The database has
  a unique institution code and a composite unique campus key
  `(institutionId, code)`, plus the institution foreign key. No schema change or
  new migration was needed.
- Extracted the existing seed logic into `apps/api/prisma/seed-demo.ts` and
  changed both upsert updates to `{}`. `apps/api/prisma/seed.ts` still runs via
  the existing `pnpm db:seed` / `prisma db seed` workflow and transaction.
  It creates missing DEMO-SCHOOL/DEMO-COLLEGE records and their MAIN campus codes
  (display name: Main Campus), but does not overwrite existing fields or bump
  timestamps on reruns. It intentionally does not repair edited existing values.
- Added `pnpm db:test:seed`, which calls the **same seed implementation** with
  random, isolated synthetic institution codes inside a transaction that always
  rolls back. It refuses an already-used fixture namespace, never targets the
  real DEMO codes, and prints only verification summaries, not records or errors.
- Documented the seed behavior and verification command in README. Existing
  database connection, `.env`, package versions, lockfile, running apps, schema,
  and migrations were preserved. No Docker operation or service restart ran.

### Checks actually run in F003

1. `pnpm db:test:seed` — **passed** against PostgreSQL with outside-sandbox
   access. Confirmed:
   - Exactly one synthetic SCHOOL and one synthetic COLLEGE, each with exactly
     one MAIN campus and the correct institution foreign key.
   - Both institutions can use MAIN, with distinct campus IDs.
   - A second MAIN within the same institution is rejected by PostgreSQL's
     unique constraint (Prisma P2002), verified inside a rolled-back savepoint.
   - A second seed leaves the complete record snapshots identical: IDs, codes,
     names, types, timestamps, counts, and relationships.
   - After editing only synthetic institution/campus names, another seed also
     preserves those complete snapshots.
   - All synthetic fixture writes were rolled back and no fixture institutions
     remained afterward. No existing records were overwritten.
2. `pnpm --filter @school/api typecheck` — **passed**, including the seed and
   verification scripts.
3. `git diff --check` — **passed** (line-ending notices only).

The mutating CLI `pnpm db:seed` was **not** run against the existing database.
Its shared implementation was exercised repeatedly on isolated fixtures instead.
No migration, reset, full build, or browser check was needed for this data-only
slice. The broader startup checks remain the historical F002 results below.

### How to test and next action

From the repository root, run `pnpm db:test:seed` with the existing PostgreSQL
service available. This requires the applied schema and permission to insert
synthetic records, but persists none. For read-only connectivity alone, use
`pnpm db:check`. Local app startup remains `pnpm dev` on ports 3000/3001.

No blocker. Real demo-record contents were not inspected or changed; the checks
prove behavior using synthetic records. A separate test database is still not
configured; the rollback-only fixture test does not establish one for later work.
Next: **F004 — login and institution membership**, scoped below.

## Previous task history

## F002 — verify local startup and database health

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
Acceptance met: the running web application reports a successful PostgreSQL check.
This request assigns F002 to startup verification; the previously proposed login
and membership task is now **F003** and was not started.

### What works and what changed

- Reused the existing `GET /api/health` handler in `apps/api/src/main.ts`. Every
  request executes `SELECT 1` through Prisma; success returns HTTP 200 with
  `{"status":"ok","database":"available"}`. The existing failure path returns
  a sanitized 503 without raw errors or credentials.
- Reused the dynamic Next.js home page in `apps/web/app/page.tsx`. It fetches the
  API with `cache: 'no-store'` and displays the actual response.
- No missing application implementation was found. Only README and this status
  were updated; application code, packages, lockfile, schema, migrations, records,
  and the existing `.env` were preserved.
- The initial `pnpm dev` attempt encountered `EADDRINUSE` on port 3000. Existing
  project servers were running and showed API 503 / **Database unavailable**.
  A fresh `pnpm db:check` passed. Process metadata showed those servers started
  before the root `.env` was last edited. Restarting only this project's web/API
  processes with the existing command restored health, consistent with stale
  process configuration. No PostgreSQL service was stopped or reconfigured.

### Actual local startup commands

From the repository root, with the existing PostgreSQL service available and
the existing root `.env` intact:

```powershell
pnpm db:check
pnpm dev
```

`pnpm dev` runs `pnpm --parallel --filter @school/web --filter @school/api dev`:
Next.js binds to `127.0.0.1:3000`; NestJS runs through `tsx watch src/main.ts`
and binds to `127.0.0.1:3001`. For separate terminals, use
`pnpm --filter @school/web dev` and `pnpm --filter @school/api dev` instead.

Open <http://localhost:3000>. Expected text: **All systems operational** and
**The API successfully queried PostgreSQL.** In another terminal,
`curl.exe -i http://localhost:3001/api/health` should report HTTP 200 and the
JSON shown above. Keep the dev terminal running; Ctrl+C stops both apps.
Restart both after editing `.env`. Do not launch duplicate instances on the same
ports. No database startup, migration, seed, or install command was needed.

### Checks actually run in F002

- `pnpm db:check` outside the execution sandbox: **passed** using the existing
  connection and a READ ONLY transaction. Migration metadata still shows
  `20261129160302_init` applied and not rolled back.
- `pnpm dev` after restarting the identified project processes: **passed**;
  Next.js ready and NestJS health route registered on the expected ports.
- Two successive HTTP checks: API **200**, `status=ok`, `database=available`;
  web **200**, expected title, healthy status, and PostgreSQL success detail.
- Browser inspection of <http://127.0.0.1:3000/>: confirmed the visible system
  health section displays **All systems operational** and **The API successfully
  queried PostgreSQL.**
- `git diff --check`: **passed**. No typecheck/build rerun was necessary because
  only documentation changed. The live startup and browser/HTTP checks directly
  verified this task's acceptance condition.

### Handoff and limits

- No unresolved blocker. Both restarted development apps are left running for
  inspection; PostgreSQL was left untouched. The execution environment needed
  outside-sandbox access to inspect the host processes and reach the database.
- No failure injection, service stop, production build, or record inspection was
  performed. The old API's 503 and the page's unavailable state were observed
  before restart; no new outage was induced.
- Next action: **F003 — login and institution membership**, scoped below.

## F001 — Inspect the existing foundation and verify connectivity

Status: **complete**. Updated 2026-12-05 (Asia/Calcutta).
Acceptance met: current stack, existing features, migration workflow, read-only
connectivity result, unknowns, and the exact next task are recorded here.

### Existing stack and entry points

| Component | Actual configuration |
| --- | --- |
| Frontend | Next.js 16.4.6 App Router, React 19.2.0, TypeScript 5.9.3; `apps/web/app/layout.tsx` and `apps/web/app/page.tsx` |
| Backend | NestJS 12.6.3 with Express, TypeScript 5.9.3; `apps/api/src/main.ts` |
| Database tooling | PostgreSQL via Prisma Client/CLI 7.10.1 and `@prisma/adapter-pg` 7.10.1; `apps/api/src/database.ts` |
| Package manager | pnpm 11.5.1, workspace `apps/*`, committed `pnpm-lock.yaml`; exact dependency versions preserved |
| Node | Installed 24.16.0; `.node-version` pins 24.16.0; manifest accepts >=24.16.0 <25 |
| Environment | Existing root `.env`, ignored by Git and unchanged in F001; no credentials reproduced here |
| ORM configuration | `apps/api/prisma.config.ts` loads `src/environment.ts`; all API/Prisma scripts resolve the root `.env` from the API package directory |
| Frontend configuration | `apps/web/next.config.ts` loads the root `.env`; server-side `API_URL` defaults to localhost port 3001 |

Installed package versions were checked directly from local package metadata,
not inferred only from the manifests. Shell environment variables take precedence
over `.env`. `DATABASE_URL` controls the actual API and Prisma connection; old
`POSTGRES_*` variables do not provision or configure PostgreSQL in this project.
The database connection was preserved without printing its URL or credentials.

### What already exists

- A dynamic home page titled “School and College Management System” fetches the
  health endpoint on each request with caching disabled. It distinguishes healthy,
  database unavailable, API unreachable, and unexpected response states.
- `GET /api/health` executes `SELECT 1` through Prisma and returns 200 or a
  sanitized 503. This endpoint exists in source; it was not started in F001.
- Institution and Campus models have UUID IDs, timestamps, a unique institution
  code, and a campus code unique within its institution. Types are SCHOOL/COLLEGE.
- Existing demo seed and verification scripts remain. The seed performs upserts
  and can update existing demo records; it was **not run** and must only be used
  on an isolated test database. The old `db:verify` prints demo rows/raw errors;
  it was not used for this inspection. Prefer the new safe `db:check` for connectivity.
- No login, membership model, authenticated screen, or record authorization exists
  in the inspected application entry points and schema. These now belong to F004.
- Root `AGENTS.md` now records the seven working rules and Docker-free operation.
  Existing `apps/web/AGENTS.md` remains unchanged.
- Removed legacy `compose.yaml` and Docker-backed `db:up`/`db:down` scripts;
  README now describes use of the existing PostgreSQL service. No Docker command
  ran and no database service, stored record, schema, or migration was changed.

### Connectivity and migration history

**Verified:** `pnpm db:check` executed `SELECT 1 AS value` successfully through the
existing Prisma factory and configuration, within a transaction set to READ ONLY.
It returned 1 and read only migration metadata. No fixtures or record writes were
needed. This is repeatable without seeding, starting containers, or applying migrations.

| Migration | Repository | Configured database |
| --- | --- | --- |
| `20261129160302_init` | SQL plus PostgreSQL migration lock present under `apps/api/prisma/migrations` | Applied; finished; not rolled back |

The read-only query returned exactly this one migration-history row. It did not
perform a full schema drift check or inspect institution/campus records.

Existing migration workflow (documented, **not run in F001**):

- Apply checked-in migrations: `pnpm db:migrate` →
  `pnpm --filter @school/api db:migrate` → `prisma migrate deploy`.
- Author a future migration on an isolated development database:
  `pnpm --filter @school/api exec prisma migrate dev --name descriptive_name`.
- Regenerate client when needed: `pnpm db:generate`.
- Do not use reset, `db push`, or a seed to verify the existing database.

### Local commands

Run these from the repository root with the existing PostgreSQL service available.
Do not replace the existing `.env` or install another database.

| Purpose | Command |
| --- | --- |
| Read-only connectivity and migration-history check | `pnpm db:check` |
| Start both development apps | `pnpm dev` |
| Start frontend only | `pnpm --filter @school/web dev` |
| Start backend only | `pnpm --filter @school/api dev` |
| Start built frontend | `pnpm --filter @school/web start` |
| Start built backend | `pnpm --filter @school/api start` |
| Small API TypeScript check | `pnpm --filter @school/api typecheck` |
| Milestone checks | `pnpm typecheck` and `pnpm build` |

Web: <http://localhost:3000>. API health: <http://localhost:3001/api/health>.
Both apps bind to 127.0.0.1. Production start commands require an existing build.

### Checks actually run in F001

- Inspected applicable instructions, manifests, package-manager configuration,
  environment loader (without printing `.env`), Prisma configuration/schema,
  initial SQL migration, seed/verification scripts, and app entry points.
- `node --version` → 24.16.0; `pnpm --version` → 11.5.1.
- Local installed-package metadata → versions listed above.
- `git check-ignore .env` → ignored.
- `pnpm db:check` in the sandbox failed with a sanitized message; the approved
  retry outside the sandbox **passed**, including the migration-history read.
- `pnpm --filter @school/api typecheck` → passed.
- `pnpm list -r --depth 0` was blocked by pnpm store SQLite access in the sandbox;
  direct local package-metadata reads supplied the installed versions instead.
- `git diff --check` → passed (line-ending notices only).

No migration, seed, database reset, record overwrite, dependency install/upgrade,
Docker operation, or broad build was run. The previous 2026-11-29 status reported
successful builds and healthy/outage/recovery checks against the then-configured
connection; those are historical results, not checks rerun today. Its old connection
mismatch is superseded by today's successful probe; no environment repair was made.

### Unknowns and blockers

- No unresolved blocker for F001. The connectivity probe needed access outside
  the execution sandbox.
- PostgreSQL server version, service owner/start command, and hosting mechanism
  were not queried. Removing legacy Docker wiring does not establish how the
  existing server is hosted; no service migration or stop was attempted.
- Current record contents, full schema drift, browser appearance, running app
  availability, and end-to-end behavior were not checked today.
- An isolated test database and credentials have not been identified or created.
  Do not use the configured database for future mutating tests.

## Exact next action — F005: institution membership and authorization

On the next request, inspect the existing session authentication and institution
models, confirm membership/bootstrap rules, and implement institution membership
with server-side institution scope and record permissions. Reuse F004 login;
do not replace it. Connect the relevant screen/API/database and use isolated
synthetic identities for cross-institution authorization checks. Follow the
existing Prisma migration workflow on an isolated development database. Update
this status per working slice, then run typecheck/build and authorization checks
at the F005 milestone gate. Student records, attendance, fees, Redis, and file
storage remain deferred.
