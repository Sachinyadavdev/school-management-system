# Foundation status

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
  in the inspected application entry points and schema. These belong to F002.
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

## Exact next action — F002: login and institution membership

On the next request, inspect only authentication/membership-relevant code and
confirm the login/bootstrap requirements and an isolated verification database.
Then implement login and institution membership using the existing stack and
Prisma migration workflow, connect the screen/API/database, and enforce institution
scope and record permissions on the server. Use isolated synthetic identities for
verification. Run focused checks per slice, update this status after each slice,
and run typecheck/build plus scoped authorization checks at the F002 milestone gate.
Do not begin student records, attendance, fees, Redis, or file storage in F002.
