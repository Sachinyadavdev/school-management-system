# School and College Management System

Existing TypeScript pnpm workspace: Next.js App Router (`apps/web`, port 3000),
NestJS/Prisma (`apps/api`, port 3001), and an existing PostgreSQL connection.
The project is Docker-free; database service management stays outside the app.

## Requirements

- Node 24.16.0 (supported range >=24.16.0 <25).
- pnpm 11.5.1; dependencies are pinned in `pnpm-lock.yaml`.
- Access to the existing PostgreSQL service through the root `.env`.

## Local development

Preserve the existing root `.env`. On a new checkout only, copy `.env.example`
and privately configure `DATABASE_URL` for an authorized PostgreSQL database.
PowerShell example that will not overwrite an existing environment file:

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

If dependencies are missing, run `pnpm install --frozen-lockfile` followed by
`pnpm db:generate`. With the existing installation:

```powershell
pnpm db:check
pnpm dev
```

Run these commands from the repository root. Keep the `pnpm dev` terminal open;
it starts both the web app and API. Wait for Next.js to report ready and NestJS
to report that the application started, then open the web URL below. A successful
check displays **All systems operational** and **The API successfully queried
PostgreSQL.** Refreshing the page checks again.

- Web: <http://localhost:3000>
- API health: <http://localhost:3001/api/health>

To check the API separately in another PowerShell terminal:

```powershell
curl.exe -i http://localhost:3001/api/health
```

Expect HTTP 200 with `{"status":"ok","database":"available"}`.
Stop both apps with Ctrl+C in the terminal running `pnpm dev`. After changing
the root `.env`, stop and restart **both apps** to load the new settings. If
`pnpm db:check` succeeds but an older running API returns 503, restart the apps
before changing any database settings. An `EADDRINUSE` error means a process
already occupies the port: use the existing project instance or stop that
project's dev terminal before starting another; do not stop unrelated services.

`db:check` runs SELECT 1 and reads migration metadata in a read-only transaction.
It does not print credentials, connection URLs, raw database errors, or app records.
The web page fetches the API on each request. The API checks PostgreSQL on each
health request and returns HTTP 200 or a sanitized 503.

## Environment and migrations

API runtime, Prisma CLI, and scripts load the root `.env` explicitly through
`apps/api/src/environment.ts`. Next.js loads it via `apps/web/next.config.ts`.
`API_URL` is server-only. Shell variables take precedence. Keep actual environment
files out of Git and logs; run commands from the root using pnpm package filters.
The connection is controlled by `DATABASE_URL`; legacy `POSTGRES_*` settings do
not create users, create databases, or start a PostgreSQL service.

Schema, migrations, and seed scripts remain under `apps/api/prisma`.
Use `pnpm db:migrate` to apply checked-in migrations when a task calls for it.
For future schema work, point an isolated development environment at its own
PostgreSQL database and run
`pnpm --filter @school/api exec prisma migrate dev --name descriptive_name`.
Do not reset the existing database or overwrite records. `pnpm db:seed` creates
missing `DEMO-SCHOOL` / `DEMO-COLLEGE` institutions and a `MAIN` campus code for
each (display name: Main Campus). Existing records, including edited names and
timestamps, are left unchanged. Use the seed only on an isolated development/test
database, never as a connection check.

To verify repeatability without persisting demo records, run `pnpm db:test:seed`.
It calls the same seed logic with unique synthetic institution codes, checks both
institution types and campus-code uniqueness, compares records across reruns,
and always rolls back its transaction. It also checks that customized names
survive reseeding. No existing records are modified or printed. The configured
database must already have the committed migration applied.

## Commands

| Purpose | Command |
| --- | --- |
| Read-only connection check | `pnpm db:check` |
| Isolated, rollback-only seed verification | `pnpm db:test:seed` |
| Both development apps | `pnpm dev` |
| Web only | `pnpm --filter @school/web dev` |
| API only | `pnpm --filter @school/api dev` |
| Generate Prisma client | `pnpm db:generate` |
| Apply committed migrations | `pnpm db:migrate` |
| Milestone TypeScript checks | `pnpm typecheck` |
| Milestone production build | `pnpm build` |
| Start built web/API | `pnpm --filter @school/web start` / `pnpm --filter @school/api start` |

See [AGENTS.md](AGENTS.md) for working rules and [docs/STATUS.md](docs/STATUS.md)
for verified results, explicit unknowns, and the next numbered task.
