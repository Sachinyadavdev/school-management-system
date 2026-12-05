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

## Login and protected account

Apply the committed additive auth migration and regenerate the client before
starting the apps (stop an older dev instance first):

```powershell
pnpm db:migrate
pnpm db:generate
pnpm dev
```

Open <http://localhost:3000/login>. The home page also links to Sign in and
My account. `/account` verifies the session on the server; an anonymous, expired,
or revoked session redirects to login. Signing out revokes the database session
and clears its cookie. An API outage prevents account access and shows a retry
message; failed sign-out offers retry instead of falsely claiming revocation.

To create your own local demo user, open another PowerShell terminal in the
repository root. Choose private credentials; there is no hardcoded password:

```powershell
$env:DEMO_USER_EMAIL = Read-Host 'Demo email'
$demoPassword = Read-Host 'Demo password (12–128 characters)' -AsSecureString
$env:DEMO_USER_PASSWORD = [System.Net.NetworkCredential]::new('', $demoPassword).Password
try { pnpm db:demo:user } finally {
  Remove-Item Env:\DEMO_USER_PASSWORD
  Remove-Item Env:\DEMO_USER_EMAIL
  $demoPassword.Dispose()
}
```

This command creates a Demo User with the supplied email. It refuses an existing
email rather than overwriting a user or password. Do not commit or log credentials.
Use those credentials to sign in, refresh `/account`, sign out, then revisit
`/account` and confirm it redirects to login.

For automated verification with no permanent demo account, keep both apps running
and run `pnpm test:auth`. It creates a randomly named synthetic user, submits the
actual Next.js forms over HTTP, verifies refresh/logout/access denial, and removes
only that run's user and sessions in cleanup. Passwords and tokens stay in memory
and are not printed. Run against the local development database only.

Passwords use Node's asynchronous scrypt with a random 16-byte salt and
N=32768, r=8, p=3, one of the configurations in the
[OWASP password-storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html).
Comparison uses [`timingSafeEqual`](https://nodejs.org/api/crypto.html#cryptotimingsafeequala-b).
Opaque random session tokens expire after eight hours; only their SHA-256 hashes
are stored in PostgreSQL. The browser cookie is HttpOnly, SameSite=Lax, host-only,
and Secure in production (production requires HTTPS). Next.js server actions
check the request origin, and the account API returns only the session owner's
public account fields. Institution access is checked separately through memberships.

Login is rate-limited in the local API process (10 attempts per email and 100 per
source IP per five minutes). Registration, password recovery, and
distributed rate limiting are not part of this task.

## Institution memberships and selection

Account identity is independent of membership: one account can belong to zero,
one, or many institutions. After signing in, open <http://localhost:3000/account>.
Under **Active institution**, choose a school/college and click **Use institution**.
Only your memberships appear. The choice survives refresh in that session and
does not change your account or another browser session. A new login starts with
no institution selected. Accounts without memberships can still sign in and out.

For local administrative setup, link an **existing account** and **existing
institution** using the command below. Run each line separately; when Read-Host
asks for a value, enter the value before running the next command:

```powershell
$env:MEMBERSHIP_USER_EMAIL = Read-Host 'Existing login email'
$env:MEMBERSHIP_INSTITUTION_CODE = Read-Host 'Existing institution code'
pnpm db:membership:add
Remove-Item Env:\MEMBERSHIP_USER_EMAIL, Env:\MEMBERSHIP_INSTITUTION_CODE -ErrorAction SilentlyContinue
```

Repeat for another institution code to give the same user a second membership.
Use the exact code of an institution already in your database (for example,
DEMO-SCHOOL or DEMO-COLLEGE only if you already have those records). This local
command requires database access and is an administrative operation, not a
public self-enrollment endpoint. It creates missing memberships, preserves
existing ones, and never changes account credentials or institution records.
No memberships are automatically granted to existing users by the migration.

`GET /api/institutions/context` lists only the authenticated user's institutions
and current selection. `POST /api/institutions/active` accepts an institution ID
and checks the current user's membership on the server before saving the choice
to their session. Request bodies, query strings, and headers cannot substitute
another user's identity. An inaccessible institution returns 403 and leaves the
previous selection intact. Removing a membership clears any session selection
that references it, and every context request rechecks live memberships.

With both local apps running, run `pnpm test:memberships` to verify switching,
refresh, identity/session isolation, and forged-request denial. It creates unique
synthetic users/institutions and cleans up only their records afterward. It also
checks membership uniqueness, removal, zero-membership accounts, CSRF rejection,
and session invalidation after logout. Credentials and tokens are not printed.

## Commands

| Purpose | Command |
| --- | --- |
| Read-only connection check | `pnpm db:check` |
| Isolated, rollback-only seed verification | `pnpm db:test:seed` |
| Create a private local demo user without overwriting an account | `pnpm db:demo:user` |
| Login/refresh/logout acceptance checks with synthetic-user cleanup | `pnpm test:auth` |
| Link an existing account and institution locally | `pnpm db:membership:add` |
| Switching and authorization checks with synthetic-fixture cleanup | `pnpm test:memberships` |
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
