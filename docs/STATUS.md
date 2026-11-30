# Foundation status

Verified on 2026-11-29 (Asia/Calcutta). Foundation only; next task:
**login and institution membership**.

## Environment

- Repository was empty apart from `.git`; no existing applicable AGENTS.md or
  project files were present. Next.js subsequently generated `apps/web/AGENTS.md`,
  which is retained.
- Node 24.16.0, pnpm 11.5.1, Docker 29.9.3, Compose v5.7.0.
- Next.js 16.4.6, NestJS 12.6.3, Prisma 7.10.1, TypeScript 5.9.3.
- PostgreSQL 17; persistent volume `school-college-management_postgres_data`.
- This machine denied binding localhost port 5432. Verification used
  `POSTGRES_PORT=55432` and the same port in `DATABASE_URL`. The tracked example
  defaults to 5432. The user subsequently edited `.env` (see below).
  No other database or service was stopped.

## Successful commands and checks

1. `node --version`, `pnpm --version`, `docker --version`,
   `docker compose version`, and `docker info` checked tool availability.
2. `docker desktop start` started the initially stopped Linux engine.
3. `Copy-Item .env.example .env` created the local configuration, followed by
   the port override described above. `git check-ignore .env` confirmed exclusion.
4. `pnpm install` generated `pnpm-lock.yaml`;
   `pnpm install --frozen-lockfile` subsequently passed.
5. `pnpm db:up` started PostgreSQL and waited for its pg_isready health check.
6. `pnpm db:generate` generated the client.
7. `pnpm --filter @school/api exec prisma migrate dev --name init` generated and
   applied the real migration `20261129160302_init`. The SQL and migration lock
   file are retained under `apps/api/prisma/migrations`.
8. `pnpm db:migrate` passed with no pending migrations.
9. `pnpm db:seed` ran twice, followed by `pnpm db:verify`. Database queries
   confirmed exactly two demo institutions and two MAIN campuses, including
   matching institution foreign keys and SCHOOL/COLLEGE types.
10. `pnpm typecheck` and `pnpm build` passed for both apps. Next.js reported the
    home route as dynamic/server-rendered on demand.
11. `pnpm dev` started both apps on 3000/3001. HTTP assertions confirmed the
    page title, live healthy message, and API HTTP 200 with
    `{"status":"ok","database":"available"}`.
12. `docker compose stop db` stopped only the project database. HTTP assertions
    confirmed API **503**, exactly
    `{"status":"unavailable","database":"unavailable"}`, and the page's
    **Database unavailable** message. No credentials or raw errors were returned.
13. `pnpm db:up` restored the database. Without restarting either app, HTTP
    assertions confirmed API **200** and the page's healthy state.
    `pnpm db:verify` passed again with unchanged institution/campus IDs and
    timestamps, confirming persistence without reseeding.
14. After stopping development servers, `pnpm --filter @school/web start`
    served the production page. With the API stopped, an HTTP assertion confirmed
    **API unreachable**. `pnpm --filter @school/api start` then started the
    compiled API successfully. HTTP assertions confirmed both production apps
    returned the healthy state.

Persisted record IDs after two seeds and database restart:

| Institution | Institution ID | MAIN campus ID |
| --- | --- | --- |
| DEMO-SCHOOL | 4707a48e-ede5-41f5-99b5-528a8cdd1777 | df37ea64-c461-4390-82e1-d6eef1623ee3 |
| DEMO-COLLEGE | 9bcee90e-5578-47c2-b733-79eec4af2c1c | cd311b55-3090-410c-9df7-d4d8f748a3e2 |

## Resolved setup issues and limits

- Sandbox registry DNS failed with `ENOTFOUND registry.npmjs.org`; the approved
  external-access retry succeeded. Docker startup also needed that retry.
- The first migration attempt preceded database readiness and failed; it was
  rerun successfully after the port override and healthy startup.
- Corrected a Windows shell quoting issue in the root development command,
  switched API watching to `tsx watch`, and corrected the compiled API entry path.
- All requested functional checks ran. Page verification used actual rendered
  HTTP responses, not a visual browser inspection. No deployment was requested.
- During the final check, the root `.env` was externally edited: `POSTGRES_DB`
  became `schooldb`, `POSTGRES_USER` became `postgres`, and `DATABASE_URL`
  targeted `sachin`. A subsequent `prisma migrate status` failed against `sachin`.
  The user explicitly requested keeping these edited settings, so they remain
  unchanged. They do not match the verified volume. Before the next run, align
  `POSTGRES_DB` and the database in `DATABASE_URL`, and provision matching
  credentials/database or choose the verified configuration. Merely changing
  Compose environment values does not reinitialize an existing PostgreSQL volume.
  The verified database is still `school_college_dev`, owned by `school_app`,
  on localhost port 55432; its seeded records remain persisted.
- App servers are stopped after verification; PostgreSQL is left running with
  the seeded volume. Run `pnpm dev` to resume, or `pnpm db:down` to stop the
  database while preserving its volume.

Authentication, student records, attendance, fees, Redis, and file storage are
intentionally deferred.
