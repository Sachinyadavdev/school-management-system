# School and College Management System

Project foundation: Next.js App Router on port 3000, NestJS/Prisma on port 3001,
and PostgreSQL 17 in Docker. Both TypeScript apps run directly on your computer.

## Requirements

- Node.js **24.16.0** (supported range: 24.16.0 through 24.x; `.node-version`).
- pnpm **11.5.1** (`npm install -g pnpm@11.5.1` if needed).
- Docker Desktop with its Linux engine running and Docker Compose.

Exact direct dependency versions are in package manifests; all resolutions are
recorded in `pnpm-lock.yaml`. Use the frozen lockfile for repeat installs.

## First run

From this repository root, in PowerShell:

```powershell
Copy-Item .env.example .env
pnpm install --frozen-lockfile
pnpm db:up
pnpm db:generate
pnpm db:migrate
pnpm db:seed
pnpm db:seed
pnpm db:verify
pnpm typecheck
pnpm build
pnpm dev
```

On macOS/Linux, use `cp .env.example .env` for the first command.
Do not overwrite an existing `.env` when repeating setup.

- Web: <http://localhost:3000>
- API health: <http://localhost:3001/api/health>

The page performs a server-side, uncached API request on every page request.
The API executes `SELECT 1` through Prisma on every health request. It returns
200 when connected or 503 with a sanitized response when the database is down.
The page distinguishes database failure from an unreachable API.

## One environment file

Keep the actual **`.env` at the repository root**, alongside `compose.yaml`.
Do not create separate environment files under either app. Compose reads this
file automatically. API runtime, Prisma CLI, and seed/verification scripts load
it explicitly through `apps/api/src/environment.ts`. Next.js loads it through
`apps/web/next.config.ts`; `API_URL` is server-only. Run package commands through
the root scripts (or `pnpm --filter @school/api ...`) so their working directory
is `apps/api`. Restart apps after changing settings. Existing shell environment
variables take precedence; remove stale overrides if settings disagree.

Defaults: database `school_college_dev`, user `school_app`, host `127.0.0.1`,
port `5432`. The example password is for local development. If 5432 is occupied,
set **both** `POSTGRES_PORT=5433` and the port in `DATABASE_URL` to `5433` before
`pnpm db:up`. If changing user, password, or database name, update the matching
URL fields too (URL-encode password special characters). PostgreSQL initializes
these credentials only on a fresh volume; changing `.env` does not change users
inside an existing database. Actual `.env` files are ignored by Git.

## Database and development commands

| Command | Purpose |
| --- | --- |
| `pnpm db:up` | Start only PostgreSQL and wait for its health check |
| `pnpm db:down` | Stop/remove project containers, preserving the named volume |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:migrate` | Apply checked-in migrations with `prisma migrate deploy` |
| `pnpm db:seed` | Upsert demo school/college and their MAIN campuses |
| `pnpm db:verify` | Assert demo counts, types, and campus relationships |
| `pnpm dev` | Start both apps with watching; Ctrl+C stops them |
| `pnpm typecheck` | Generate Prisma client and check both TypeScript apps |
| `pnpm build` | Generate Prisma client and build both apps |

Schema, migrations, seed, and verification scripts live under `apps/api/prisma`.
For a future schema change, run
`pnpm --filter @school/api exec prisma migrate dev --name descriptive_name`,
then regenerate the client. Do not replace migrations with `db push`.

To verify failure/recovery while `pnpm dev` is running:

```powershell
curl.exe -i http://localhost:3001/api/health
docker compose stop db
curl.exe -i http://localhost:3001/api/health
# Expect HTTP 503; refreshing the web page shows Database unavailable.
pnpm db:up
curl.exe -i http://localhost:3001/api/health
pnpm db:verify
# Expect HTTP 200 and the same demo records.
```

Never use `docker compose down -v` unless you intend to erase local data.
Verification results and remaining work are in [docs/STATUS.md](docs/STATUS.md).
Next task: login and institution membership. Authentication, student records,
attendance, fees, Redis, and file storage are outside this foundation.
