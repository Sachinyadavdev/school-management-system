# Foundation status

## Current task — F022: shared dashboard shell & sidebar across logged-in pages

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-09 (Asia/Calcutta).
Scope: unify all logged-in workspace pages (`/account` and `/institutions`)
under a shared dashboard shell with a persistent sidebar (`apps/web/app/dashboard-shell.tsx`,
`apps/web/app/account/page.tsx`, `apps/web/app/institutions/page.tsx`, and
`apps/web/app/globals.css`) while preserving every existing authentication,
membership, campus, role, and office-action workflow.

### What works and what changed

- **Reusable dashboard shell & sidebar (`apps/web/app/dashboard-shell.tsx`,
  `apps/web/app/globals.css`):**
  - Added `<DashboardShell />` (`.dash-shell`) with a sticky full-height
    dark-slate left sidebar (`.dash-sidebar`, `height: calc(100vh - 36px)`)
    paired with `.dash-main-col` (a compact `.dash-topbar` workspace bar,
    `.dash-workspace`, and `<SiteFooter signedIn />`).
  - **Sidebar sections:**
    - Brand header (`SC` lockup + `School & College / Management System`).
    - Active workspace context summary (active institution badge, code, name,
      and scoped roles, or link to select one).
    - Scrollable middle navigation (`.dash-side-scroll`) with **Dashboard
      overview** (`/account`), **Institutions & roles** (`/institutions`)
      (`aria-current="page"` gradient pill highlight), contextual in-page
      anchor shortcuts, and platform links (**Modules**, **Platform home**).
    - Pinned bottom profile footer (`.dash-profile-footer`) with `min-width: 0`
      truncation for long names/emails and the **Sign out** form (kept as the
      first form in the DOM on `/account`), ensuring it stays visible inside
      standard laptop viewports without clipping.
  - Responsive layout collapses cleanly below `1020px` into a horizontal
    navigation & profile bar above the workspace cards.
- **Unified `/account` & `/institutions` dashboard experience:**
  - Updated `apps/web/app/account/page.tsx` and
    `apps/web/app/institutions/page.tsx` to render inside `<DashboardShell />`
    with matching `.dash-banner` welcome headers, 4-card `.dash-kpi-grid`
    metrics, and animated `.dash-card` sections for provisioning, office
    actions, campuses, memberships/roles, and institution directory cards.

### Checks actually run in F022

- `pnpm --filter @school/web typecheck`: **passed**.
- `pnpm --filter @school/web build` (Next.js 16.4.6 production build with
  dynamic `/`, `/about`, `/account`, `/contact`, `/institutions`, `/login`,
  `/modules`): **passed**.
- `pnpm test:auth` (against the running `pnpm dev` servers and PostgreSQL):
  **passed**.
- `pnpm test:memberships` (against the running `pnpm dev` servers and
  PostgreSQL): **passed**.
- `pnpm test:institutions` (against the running `pnpm dev` servers and
  PostgreSQL): **passed** (verified `/institutions` zero-membership empty state,
  campus creation across School/College, duplicate rejection, cross-institution
  denial, validation, and CSRF).
- `pnpm test:roles` (against the running `pnpm dev` servers and PostgreSQL):
  **passed** (verified all 5 roles, multi-role assignments, office action
  execution, student/guardian restrictions, and cross-institution 403 denials).
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at
  `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of the shared dashboard shell could not be
  automated.
- No API source, schema, migration, or persistent database record changes were
  made.

### How to verify and next action

1. Sign in at <http://localhost:3000/login> and navigate between
   <http://localhost:3000/account> and <http://localhost:3000/institutions>.
2. Expected result:
   - Both `/account` and `/institutions` share the sticky left dashboard sidebar
     (active context, workspace nav links, section shortcuts, and dark profile
     card with **Sign out**), paired with the dashboard banner, 4 KPI cards, and
     elevated management cards.
   - Resizing below `1060px` stacks the sidebar cleanly above the main cards.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome rendering inspection; Next.js typecheck/build and all four
integration test suites (`pnpm test:auth`, `pnpm test:memberships`,
`pnpm test:institutions`, `pnpm test:roles`) passed.
Next: **F023 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; shared logged-in dashboard shell
used F022.

## F021: modernize post-login dashboard UI on `/account`

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-09 (Asia/Calcutta).
Scope: redesign the post-login landing page (`/account` in
`apps/web/app/account/page.tsx` and `apps/web/app/globals.css`) into a modern,
animated institutional operations dashboard while preserving all session,
context-switching, institution-creation, logout, and authorization contracts.

### What works and what changed

- **Dashboard hero & session profile card (`apps/web/app/account/page.tsx`,
  `apps/web/app/globals.css`):**
  - Added `.dash-hero` with an `Authenticated Session · 8h TTL` live status
    pill, `WORKSPACE DASHBOARD` eyebrow, `Your account` heading, welcome
    summary, and primary CTAs (**Open institutions & roles**, **Explore
    modules**).
  - Added dark-slate `.dash-profile-card` displaying initials avatar, user name
    and email, active context summary, session persistence note, and the
    primary **Sign out** form (kept as the first form on `/account`).
- **4-card KPI strip (`.dash-kpi-grid`):**
  - Displays live server-scoped metrics from `currentInstitutionDirectory()`:
    **Authorized institutions** (with School/College breakdown), **Active
    institution** code & scope, **Scoped roles** count, and **Campuses &
    members** count.
- **Two-column workspace grid (`.dash-main-grid`):**
  - **Left column:** **Active institution** context switcher card
    (`#institution-selector` with role chips and `#active-institution` status),
    **Your institutions** directory preview cards (showing type/code/`Active`
    badges, campus/member/action counts, and scoped role pills), and **Recent
    office actions** audit feed (scoped to the active institution or user's
    authorized institutions).
  - **Right column:** **Quick navigation** tile shortcuts (`/institutions`,
    `/modules`, `/`) and **Add institution** provisioning card
    (`#add-institution-form`).
  - Added entrance animations (`authPanelIn`, `authFadeUp`) and hover
    transitions with `@media (prefers-reduced-motion: reduce)` fallbacks.

### Checks actually run in F021

- `pnpm --filter @school/web typecheck`: **passed**.
- `pnpm --filter @school/web build` (Next.js 16.4.6 production build with
  dynamic `/`, `/about`, `/account`, `/contact`, `/institutions`, `/login`,
  `/modules`): **passed**.
- `pnpm test:auth` (against the running `pnpm dev` servers and PostgreSQL):
  **passed** (`PASS: password hashing; login; signed-in login
  redirect/navigation; account refresh; logout; signed-out form; replay/expiry
  denial; CSRF rejection; throttling`).
- `pnpm test:memberships` (against the running `pnpm dev` servers and
  PostgreSQL): **passed** (verified `/account` active-institution switching,
  `Add institution` form creation, duplicate rejection, tampering rejection, and
  membership grants/removals; synthetic fixtures cleaned up).
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at
  `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of `/account` could not be automated.
- No API source, schema, migration, or persistent database record changes were
  made.

### How to verify and next action

1. With `pnpm dev` running, sign in at <http://localhost:3000/login> to land on
   <http://localhost:3000/account>.
2. Expected result:
   - The top hero displays your welcome header alongside the dark-slate signed-in
     profile card with **Sign out**, followed by the 4-card KPI row
     (**Authorized institutions**, **Active institution**, **Scoped roles**,
     **Campuses & members**).
   - Switching the active institution updates the KPI strip, role badges, and
     institution card **Active** highlight; **Recent office actions** and
     **Add institution** work inline from the dashboard.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome rendering inspection; Next.js typecheck/build, `pnpm test:auth`,
and `pnpm test:memberships` passed.
Next: **F022 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; post-login dashboard UI polish used
F021.

## F020: modernize and animate sign-in page UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-09 (Asia/Calcutta).
Scope: redesign `/login` (`apps/web/app/login/page.tsx`,
`apps/web/app/login/login-controls.tsx`, and `apps/web/app/globals.css`) into a
modern, animated split-panel sign-in experience while preserving all server-side
authentication, redirect, error/signed-out feedback, and CSRF/server-action
contracts.

### What works and what changed

- **Split-panel animated sign-in layout (`apps/web/app/login/page.tsx`,
  `apps/web/app/globals.css`):**
  - Left showcase panel (`.auth-showcase`) with deep slate-indigo gradient,
    floating ambient orbs (`authFloatSlow`), subtle grid overlay, pulsing
    `Protected Institutional Access` live indicator (`authPulseDot`),
    staggered capability cards (`Server-enforced session security`,
    `Institution & campus isolation`, `Scoped role permissions`), and capability
    chips (`Schools`, `Colleges`, `5 Scoped Roles`, `8h Session TTL`).
  - Right sign-in card (`.auth-card`) with animated top accent bar
    (`authAccentShift`), `SC` brand badge, icon-equipped focus-glow input shells
    (`.input-shell`), alert entrance/error-shake animations (`authAlertShake`,
    `authFadeUp`), and footer links to `/modules` and `/contact`.
  - Respects `@media (prefers-reduced-motion: reduce)` by disabling keyframe
    animations and transitions.
- **Interactive client controls (`apps/web/app/login/login-controls.tsx`):**
  - `PasswordInput`: accessible Show/Hide password toggle button with
    `aria-label` and `aria-pressed` state.
  - `LoginSubmitButton`: `useFormStatus()`-backed submit button with hover
    shimmer, sliding arrow icon, and animated spinner + `Signing in…` pending
    state during form submission.
- **Preserved server contracts:** kept `<form action={login}>`, signed-in
  redirect to `/account`, `error=invalid`/`error=limited`/unavailable alerts,
  `signedOut=1` status banner, and error fallback screen inside `<SiteHeader />`
  and `<SiteFooter />`.

### Checks actually run in F020

- `pnpm --filter @school/web typecheck`: **passed**.
- `pnpm --filter @school/web build` (Next.js 16.4.6 production build with
  dynamic `/`, `/about`, `/account`, `/contact`, `/institutions`, `/login`,
  `/modules`): **passed**.
- `pnpm test:auth` (run outside sandbox against the running `pnpm dev` servers
  and configured PostgreSQL database): **passed** (`PASS: password hashing;
  login; signed-in login redirect/navigation; account refresh; logout;
  signed-out form; replay/expiry denial; CSRF rejection; throttling`, synthetic
  user/session cleaned up).
- Live SSR checks against `http://127.0.0.1:3000`:
  - `GET /login`: HTTP `200`, rendered `auth-shell`, `password-toggle`,
    `auth-submit`, and `$ACTION_ID_`.
  - `GET /login?error=invalid`: HTTP `200`, rendered `Invalid email or password.`.
  - `GET /login?signedOut=1`: HTTP `200`, rendered `You have signed out.`.
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at
  `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual and interactive rendering of `/login` could not be automated.
- No API source, schema, migration, or persistent database record changes were
  made.

### How to verify and next action

1. With `pnpm dev` running, open <http://localhost:3000/login> in your browser.
2. Expected result:
   - The split-panel sign-in stage animates smoothly into view with the
     dark-indigo showcase on the left (stacked above or below on narrow screens)
     and the elevated sign-in card on the right.
   - Focusing inputs highlights `.input-shell`; clicking the eye icon toggles
     password visibility; submitting shows `Signing in…` with a spinner before
     redirecting to `/account` (or shaking the inline error banner on invalid
     credentials).
   - Opening `/login?signedOut=1` displays the green `You have signed out.`
     status banner.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome rendering inspection; Next.js typecheck/build, live SSR HTML
checks, and `pnpm test:auth` passed.
Next: **F021 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; sign-in page UI polish used F020.

## F019: modernize header and navigation menu UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-09 (Asia/Calcutta).
Scope: replace the basic `.topbar` across all screens with a reusable, modern,
responsive header and navigation menu (`apps/web/app/site-header.tsx` and
`apps/web/app/globals.css`) while preserving all existing auth navigation
invariants.

### What works and what changed

- **Reusable header & menu (`apps/web/app/site-header.tsx`,
  `apps/web/app/globals.css`):**
  - Added sticky, frosted-glass `<SiteHeader />` (`.site-header`) featuring:
    1. **Brand lockup:** gradient `SC` mark + two-line `School & College` /
       `Management System` title.
    2. **Segmented navigation menu (`.nav-menu`):** active-pill highlighting
       (`aria-current="page"`) for **Home** (`/`), **Institutions & Roles**
       (`/institutions`, signed in) or **Sign in** (`/login`, signed out), and
       **My account** (`/account`).
    3. **Context & user actions (`.header-actions`):**
       - **Signed in:** displays the active institution pill (`context-pill`
         with School/College status dot and institution code, or `Select
         institution`), plus a user avatar chip (initials + name linking to
         `/account`), with zero `/login` links.
       - **Signed out:** displays a primary **Sign in** CTA pill.
    4. **Responsive mobile menu (`.mobile-menu`):** native `<details>`
       hamburger dropdown panel (`<= 860px`) showing user/institution context
       and all navigation links without client-side JS dependencies.
- **Applied across all routes:** rendered `<SiteHeader />` on
  `apps/web/app/page.tsx`, `apps/web/app/login/page.tsx`,
  `apps/web/app/account/page.tsx`, and `apps/web/app/institutions/page.tsx`.

### Checks actually run in F019

- `pnpm --filter @school/web typecheck`: **passed**.
- `pnpm --filter @school/web build` (Next.js 16.4.6 production build with
  dynamic `/`, `/account`, `/institutions`, `/login`): **passed**.
- Reused the user's running `pnpm dev` servers on ports `3000` and `3001` (left
  running untouched):
  - `GET http://127.0.0.1:3000/` returned HTTP `200` with `site-header` and
    `mobile-menu`; `GET http://127.0.0.1:3000/login` returned HTTP `200` with
    `site-header`.
  - `pnpm test:auth`: **passed** (confirming signed-in `/` hides `/login` and
    keeps `/account`, signed-out `/` shows `/login`, and login/refresh/logout
    remain intact).
  - `pnpm test:memberships`: **passed** (confirming `/account` and
    `/institutions` selectors, Add institution, and membership workflows remain
    intact).
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of the header and mobile menu could not be automated
  in F019.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.
- No API source, schema, migration, or database record changes were needed.

### How to verify and next action

1. With `pnpm dev` running, open <http://localhost:3000> (or `/login`,
   `/account`, `/institutions`) in your browser.
2. Expected result:
   - Sticky frosted-glass header displays the `SC` brand lockup, segmented
     navigation pills with active highlight, **Sign in** button when signed out,
     or active institution pill + initials user chip when signed in.
   - Resizing the browser below `860px` switches the desktop menu to the
     **Menu** dropdown button.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome rendering inspection; Next.js build, live SSR HTML checks,
`pnpm test:auth`, and `pnpm test:memberships` passed.
Next: **F020 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; header and menu UI polish used F019.

## F018: modernize site footer UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-09 (Asia/Calcutta).
Scope: redesign the footer into a cohesive, modern, reusable component
(`apps/web/app/site-footer.tsx`) and apply it consistently across `/`,
`/login`, `/account`, and `/institutions` while preserving all existing auth
navigation invariants.

### What works and what changed

- **Reusable modern footer (`apps/web/app/site-footer.tsx`,
  `apps/web/app/globals.css`):**
  - Replaced the plain border-top footer with a dark-slate gradient card
    (`.site-footer`) featuring a responsive 4-column `.footer-grid`:
    1. Brand & summary column (`School & College Management System`, mission
       summary, and live status pill: **PostgreSQL & API operational** /
       **Service attention required** on `/` or **Server-enforced session &
       institution scope** on inner pages).
    2. **Workspace** navigation links (`Home`, `Institutions & roles` when
       signed in or `Sign in` when signed out, `My account` — keeping `/login`
       hidden when signed in).
    3. **Implemented modules** links (`Schools & colleges`, `Campus directory`,
       `Scoped roles & office`, routing to `/institutions` when signed in or
       `/login` when signed out).
    4. **Platform stack** tags (`Next.js App Router`, `NestJS API`, `Prisma +
       PostgreSQL`, `OWASP scrypt`).
  - Added a structured `.footer-bottom` bar with capability pills (`School`,
    `College`, `5 Scoped Roles`).
- **Pages updated:** rendered `<SiteFooter />` on `apps/web/app/page.tsx`,
  `apps/web/app/login/page.tsx`, `apps/web/app/account/page.tsx`, and
  `apps/web/app/institutions/page.tsx`.

### Checks actually run in F018

- `pnpm --filter @school/web typecheck`: **passed**.
- `pnpm --filter @school/web build` (Next.js 16.4.6 production build with
  dynamic `/`, `/account`, `/institutions`, `/login`): **passed**.
- Reused the user's running `pnpm dev` servers on ports `3000` and `3001` (left
  running untouched):
  - `GET http://127.0.0.1:3000/` and `GET http://127.0.0.1:3000/login` both
    returned HTTP `200` containing `footer-grid` and `Implemented modules`.
  - `pnpm test:auth`: **passed** (confirming signed-in `/` still hides
    `/login` and keeps `/account`, signed-out `/` keeps `/login`, and
    login/refresh/logout remain intact).
  - `pnpm test:memberships`: **passed** (confirming `/account` and
    `/institutions` selectors and flows remain intact).
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of the footer could not be automated in F018.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.
- No API source, schema, migration, or database record changes were needed.

### How to verify and next action

1. With `pnpm dev` running, open <http://localhost:3000> (or `/login`,
   `/account`, `/institutions`) in your browser and scroll to the bottom.
2. Expected result:
   - The dark-slate footer card renders with 4 responsive columns (Brand +
     status chip, **Workspace**, **Implemented modules**, and **Platform stack**)
     plus the bottom bar with `School`, `College`, and `5 Scoped Roles` pills.
   - When signed out, footer links point to **Sign in**; when signed in,
     footer links point to **Institutions & roles** and **My account** with no
     **Sign in** link exposed on `/`.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome rendering inspection; Next.js build, live SSR HTML checks,
`pnpm test:auth`, and `pnpm test:memberships` passed.
Next: **F020 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; footer UI polish used F018 and
header/menu UI polish used F019.

## F017: modernize and complete home page UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-09 (Asia/Calcutta).
Scope: redesign and complete the `/` home page (`apps/web/app/page.tsx` and
`apps/web/app/globals.css`) so it presents a polished, modern, complete entry
screen tailored to both signed-out visitors and signed-in users while keeping
strict institution-scope enforcement and all auth navigation contracts.

### What works and what changed

- **Home page (`apps/web/app/page.tsx`, `apps/web/app/globals.css`):**
  - Added a modern two-column **hero panel** (`.hero-panel`) featuring a live
    PostgreSQL operational status pill (`All systems operational` / error
    label), workspace headline, and contextual primary/secondary CTAs (`Open
    institutions & roles` + `Switch active institution` when signed in; `Sign
    in to workspace` + `Account portal` when signed out).
  - Added a contextual **side summary card** (`.hero-side-card`):
    - **Signed in:** fetches `currentInstitutionDirectory()` on the server
      (strictly scoped to the validated session) and shows user name/email,
      active institution + `School`/`College`/role badges, and live metrics
      (authorized institutions, campuses, recent office actions).
    - **Signed out:** shows **Platform readiness** without exposing any
      institution or user records, with organization/role capability badges and
      session specs (`2` org types, `5` scoped roles, `8h` session TTL).
  - Added **Your authorized institutions** preview grid when signed in (up to
    4 cards with `School`/`College`, code, `Active` badge, campus/member counts,
    and role pills, or a direct prompt to create/link an institution when 0
    memberships exist).
  - Added a 3-column **Core capabilities** grid (`Schools, colleges & campuses`,
    `Hardened authentication`, `Scoped role permissions`), a dedicated **System
    health** card (`All systems operational`, HTTP status badge, **Refresh
    check** action), a 3-step **Workspace workflow** guide, and a structured
    footer (`.site-footer`).
  - Preserved all existing auth/health contracts (`/` hides `/login` links
    when signed in, exposes `/login` when signed out, and keeps `/account` and
    `/institutions` reachable).

### Checks actually run in F017

- `pnpm --filter @school/web typecheck`: **passed**.
- `pnpm --filter @school/web build` (Next.js 16.4.6 production build with
  dynamic `/`, `/account`, `/institutions`, `/login`): **passed**.
- Reused the user's running `pnpm dev` servers on ports `3000` and `3001` (left
  running untouched):
  - `GET http://127.0.0.1:3000/` returned HTTP `200` with `UNIFIED ACADEMIC
    OPERATIONS`, `All systems operational`, and `Platform readiness`.
  - `pnpm test:auth`: **passed** (confirming signed-in `/` hides `/login` and
    keeps `/account`, signed-out `/` shows `/login`, and login/refresh/logout
    continue working).
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual layout inspection of `/` could not be automated in F017.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.
- No API source, schema, migration, or database record changes were needed.

### How to verify and next action

1. With `pnpm dev` running, open <http://localhost:3000> in your browser while
   signed out.
   - Expected: modern hero panel with **All systems operational** status pill,
     **Platform readiness** card, 3-column capabilities grid, **System health**
     (`HTTP 200`), **Workspace workflow**, and **Sign in** navigation.
2. Sign in at <http://localhost:3000/login> and navigate back to **Home**
   (`http://localhost:3000/`).
   - Expected: top bar hides **Sign in** and shows **Institutions** + **My
     account**; hero side card switches to **Signed-in workspace** with your
     active institution, role pills, and live counts; **Your authorized
     institutions** cards appear below.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome rendering inspection; Next.js build, live SSR HTML check, and
`pnpm test:auth` passed.
Next: **F019 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; home page UI polish used F017 and
footer UI polish used F018.

## F016: scoped role assignments and server-side permission checks

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-07 (Asia/Calcutta).
Scope: add institution-scoped role assignments supporting multiple roles per
person (`Institution Admin`, `Registrar`, `Teacher`, `Student`, `Guardian`),
centralized server-side permission enforcement, reachable modern UI for role
and office-action workflows, additive Prisma migration, and isolated
acceptance checks verifying Registrar vs. Student vs. cross-institution Admin
authorization.

### What works and what changed

- **Schema & additive migration (`apps/api/prisma/schema.prisma`,
  `20261207095848_scoped_roles`):**
  - Added `InstitutionRole` enum (`INSTITUTION_ADMIN`, `REGISTRAR`, `TEACHER`,
    `STUDENT`, `GUARDIAN`), `MembershipRole` (`@@unique([membershipId, role])`,
    cascade delete on membership), and `OfficeAction` (`institutionId`,
    `performedByUserId`, `action`, `notes`, `createdAt`).
  - Authored `20261207095848_scoped_roles` via `prisma migrate dev --name
    scoped_roles` against an isolated temporary PostgreSQL database (`f016_mig_*`),
    removed that temporary database, verified additive SQL, applied via
    `pnpm db:migrate`, and regenerated Prisma client (`pnpm db:generate`).
    Existing users, institutions, campuses, memberships, and sessions were
    preserved.
- **Server-side permissions & API (`apps/api/src/institutions/permissions.ts`,
  `institutions.service.ts`, `institutions.controller.ts`):**
  - Centralized `requireMembership(userId, institutionId, permission?)` and
    `hasPermission(roles, permission)` enforcing live membership + scoped role
    permissions on the server:
    - `INSTITUTION_ADMIN`: `institution.members.manage`,
      `institution.roles.manage`, `institution.campuses.manage`,
      `office.registrar.execute`.
    - `REGISTRAR`: `institution.campuses.manage`, `office.registrar.execute`.
    - `TEACHER`, `STUDENT`, `GUARDIAN`: read-only institution directory; denied
      (`403`) on office actions, campus creation, membership management, and
      role assignment.
  - `POST /api/institutions` automatically grants `INSTITUTION_ADMIN` to the
    creator's membership. `POST /api/institutions/memberships` accepts optional
    multi-role `roles[]` (`INSTITUTION_ADMIN` required).
  - Added `POST /api/institutions/roles` (`409` duplicate role),
    `DELETE /api/institutions/roles/:roleId` (`400` if removing last
    `INSTITUTION_ADMIN`), and `POST /api/institutions/office-actions` (`201`
    for authorized `REGISTRAR` / `INSTITUTION_ADMIN` in that institution; `403`
    for `STUDENT`/`TEACHER`/`GUARDIAN` or admins from another institution).
  - Updated `apps/api/prisma/add-membership.ts` (`pnpm db:membership:add`) to
    accept optional `MEMBERSHIP_ROLE` (defaulting to `INSTITUTION_ADMIN`).
- **Modern UI & actions (`apps/web/app/roles.ts`, `auth.ts`, `auth-actions.ts`,
  `globals.css`, `account/page.tsx`, `institutions/page.tsx`):**
  - `/account` now displays **Your roles** badges for the active institution.
  - `/institutions` displays color-coded role pills (`Institution Admin`,
    `Registrar`, `Teacher`, `Student`, `Guardian`) per institution and per member,
    multi-role checkboxes on **Grant institution membership**, inline **Assign
    role** + `×` remove controls for `Institution Admin`s, **Office actions
    (Registrar & Admin)** (`#office-action-form` + **Recent office actions**
    log), and clear permission-restricted notices for `Student`/`Teacher`/`Guardian`.
- **Verification suite (`apps/api/prisma/verify-roles.ts`,
  `verify-institutions.ts`, `verify-memberships.ts`):**
  - Added `pnpm test:roles` verifying all 5 roles, multiple roles per person,
    `REGISTRAR` office action + campus creation via UI/API, `STUDENT` and
    `GUARDIAN` `403` denial + restricted UI, and `INSTITUTION_ADMIN` from
    College B receiving `403` / `?office=forbidden` on School A.

### Checks actually run in F016

- Temporary-database `prisma migrate dev --name scoped_roles`, `pnpm db:migrate`,
  `pnpm db:generate`, and `pnpm db:check` (4 applied migrations, read-only
  `SELECT 1`): **passed**.
- `pnpm typecheck` (`@school/api` and `@school/web`): **passed**.
- `pnpm build` (`@school/api` and `@school/web` dynamic routes `/`, `/account`,
  `/institutions`, `/login`): **passed**.
- `pnpm test:roles` against fresh `pnpm dev`: **passed**.
- `pnpm test:memberships` against fresh `pnpm dev`: **passed**.
- `pnpm test:institutions` against fresh `pnpm dev`: **passed**.
- `pnpm test:auth` against fresh `pnpm dev`: **passed**.
- `pnpm db:test:seed`: **passed**.
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of `/institutions` and `/account` could not be
  automated in F016.
- Stopped verification `pnpm dev` servers and cleared child processes so ports
  `3000`/`3001` and `apps/web/.next/dev/lock` are clear.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.

### How to verify and next action

1. Start both apps from the repository root:
   ```powershell
   pnpm dev
   ```
2. Sign in at <http://localhost:3000/login> and open
   <http://localhost:3000/institutions>.
3. Create an institution (auto-grants **Institution Admin**), use **Grant
   institution membership** or **Assign role** to give a member multiple roles
   (for example **Registrar** + **Teacher**), and give another member only
   **Student**. Create a second institution with a second admin account if
   testing cross-institution denial.
4. Expected result:
   - The **Registrar** sees and submits **Office actions (Registrar & Admin)**
     and the action appears under **Recent office actions**.
   - The **Student** sees the restricted permission notice (no office-action
     form) and API requests are denied (`403`).
   - An **Institution Admin** from another institution cannot see or execute
     School A's office action (`403`).
5. Automated milestone checks (with `pnpm dev` running): `pnpm test:roles`,
   `pnpm test:memberships`, `pnpm test:institutions`, `pnpm test:auth`, and
   `pnpm db:test:seed`.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome UI verification; full real-form HTTP + database acceptance and
`pnpm build` passed.
Next: **F018 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; scoped roles & permissions used F016
and home page UI polish used F017.

## F015: add institution and membership management UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-05 (Asia/Calcutta).
Scope: resolve why active-institution selector options and an "Add institution"
workflow were missing in the UI; add reachable UI and server-enforced endpoints
for creating institutions (with automatic creator membership) and managing
institution memberships while preserving account-identity separation and strict
cross-institution denial.

### What works and what changed

- **Why the UI previously showed no options or Add institution:** a signed-in
  account with zero memberships saw only an empty message on `/account` and
  `/institutions`, and there was no UI form anywhere to create an institution or
  grant memberships without using the CLI.
- **API (`apps/api/src/institutions/institutions.controller.ts`,
  `institutions.service.ts`):**
  - `POST /api/institutions` (authenticated, `no-store`): validates `type`
    (`SCHOOL` / `COLLEGE`), normalized uppercase `code` (`2–24` chars), and
    `name` (`2–80` chars); creates the `Institution` and the creator's
    `Membership` in a single transaction; returns `409 Conflict` if the code
    already exists so users cannot attach themselves to existing institutions.
  - `POST /api/institutions/memberships` and
    `DELETE /api/institutions/memberships/:membershipId` (authenticated,
    `no-store`): enforce live `Membership` for `session.userId` on the target
    institution (`403 Forbidden` otherwise), add existing users by email (`404`
    if unknown, `409` if duplicate), or remove memberships (clearing any
    referencing `Session.activeMembershipId` via `onDelete: SetNull`).
  - `GET /api/institutions/directory` now includes each authorized institution's
    member list (`id`, `userId`, `name`, `email`, `createdAt`; no password
    hashes). `GET /api/institutions/context` and `POST /api/institutions/active`
    remain unchanged and independent of `/api/auth/me`.
- **UI & server actions (`apps/web/app/account/page.tsx`,
  `apps/web/app/institutions/page.tsx`, `apps/web/app/auth.ts`,
  `apps/web/app/auth-actions.ts`):**
  - Added `#add-institution-form` (**Add institution**) to both `/account` and
    `/institutions` (always rendered, even with zero memberships), so creating
    a school or college immediately populates the **Active institution**
    selector (`#institution-selector`) options.
  - Added **Grant institution membership** (`#add-membership-form`) and per-card
    **Members** tables with **Remove** buttons on `/institutions`, alongside
    **Set active**, **Add campus**, and campus tables, with clear success,
    empty, duplicate, not-found, validation, and permission-denied alerts.
- **Checks extended (`apps/api/prisma/verify-memberships.ts`):** added
  end-to-end tests for zero-membership institution creation via `/account`,
  switching to the created institution, duplicate-code denial, granting/removing
  memberships via `/institutions`, and `403` / `?membership=forbidden` denial
  on cross-institution membership tampering.

### Checks actually run in F015

- `pnpm typecheck` (`prisma generate`, `@school/api` and `@school/web`): **passed**.
- `pnpm build` (`prisma generate`, `@school/api` build, `@school/web` dynamic
  routes `/`, `/account`, `/institutions`, `/login`): **passed**.
- `pnpm test:memberships` against freshly started `pnpm dev`: **passed**
  (dual-member switching & session isolation, single-member tampering denial,
  zero-membership UI institution creation & switching, duplicate-code denial,
  membership grant/removal & `403` cross-institution tampering denial, CSRF,
  and logout revocation; exact-ID cleanup left zero synthetic records).
- `pnpm test:institutions` against freshly started `pnpm dev`: **passed**.
- `pnpm test:auth` against freshly started `pnpm dev`: **passed**.
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of `/account` and `/institutions` could not be
  automated in F015.
- Stopped verification `pnpm dev` servers and cleared child processes so ports
  `3000`/`3001` and `apps/web/.next/dev/lock` are clear.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.

### How to verify and next action

1. Start both apps from the repository root:
   ```powershell
   pnpm dev
   ```
2. Open <http://localhost:3000/login> and sign in, then visit
   <http://localhost:3000/account> (or <http://localhost:3000/institutions>).
3. Use **Add institution** to create a School and a College (for example
   `MY-SCHOOL` and `MY-COLLEGE`).
4. Expected result:
   - Both institutions appear immediately in **Active institution** dropdown
     options on `/account` and in the cards on `/institutions`.
   - Switching between them updates `Current institution: ...` and persists
     across refreshes without changing **Signed in as ...**.
   - On `/institutions`, **Grant institution membership** lets you add another
     existing user by email to your own institution, while unauthorized
     requests for another user's institution are denied (`403`).

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome UI verification; full real-form HTTP + database acceptance
(`pnpm test:memberships`, `pnpm test:institutions`, `pnpm test:auth`) and
`pnpm build` passed.
Next: **F017 — academic structure foundation (academic years, terms, and
school/college grade-program hierarchy)**; UI institution/membership management
used F015 and scoped roles/permissions used F016.

## F014: verify institution memberships and active-institution selector UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-05 (Asia/Calcutta).
Scope: verify the existing institution-membership model, separation from account
identity, active-institution selector UI, and server-side tamper protection
without changing code, schema, or existing records.

### What works (reused existing implementation)

- **Schema & identity separation (`apps/api/prisma/schema.prisma`):**
  `Membership` relates `User` and `Institution` (`@@unique([userId, institutionId])`),
  while `User` credentials/identity (`/api/auth/me`) remain independent of
  memberships. `Session.activeMembershipId` stores each session's selected
  institution separately (`onDelete: SetNull`).
- **Server-enforced endpoints (`apps/api/src/institutions/`):**
  `GET /api/institutions/context` (`no-store`) queries only the session owner's
  live memberships; `POST /api/institutions/active` validates UUID input (`400`),
  verifies live membership for `session.userId` (`403` when unauthorized), and
  updates only the active session while ignoring caller-supplied user/membership
  IDs, query params, and headers.
- **Modern UI (`apps/web/app/account/page.tsx`, `institutions/page.tsx`,
  `auth-actions.ts`):** `/account` renders the **Active institution** card with
  the `#institution-selector` dropdown, **Use institution** submit control,
  `School`/`College` type badges, and clear updated/forbidden/invalid/empty
  states. `/institutions` also supports switching via **Set active**.

### Checks actually run in F014

- Reused the user's running `pnpm dev` servers on ports `3000` and `3001` (left
  running untouched).
- `pnpm test:memberships` against the running web/API/PostgreSQL stack: **passed**
  - Dual-member user switched `SCHOOL` → `COLLEGE` → `SCHOOL` through the real
    `/account` server-action form; selection persisted across refreshes while
    `/api/auth/me` and the `User` record stayed unchanged and a second session
    for the same user kept an independent selection.
  - Single-member user saw only their authorized institution; tampered API
    (`403`) and form (`303 -> /account?institution=forbidden`) requests for the
    other institution or a random UUID were denied without altering the saved
    session.
  - Verified membership uniqueness (`P2002`), invalid input (`400`), anonymous
    access (`401`), forged headers/query strings, cross-origin CSRF rejection,
    active membership removal clearing selection + showing zero-membership state,
    and logout revoking institution endpoints (`401`).
  - Only its synthetic users, institutions, memberships, and sessions were
    created and removed; existing records were untouched.
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of `/account` could not be automated in F014.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.
- No source code, dependency, schema, migration, or database record changes were
  needed.

### How to verify and next action

1. With `pnpm dev` running (link your local user to `DEMO-SCHOOL` and
   `DEMO-COLLEGE` via `pnpm db:membership:add` per `README.md` if needed), sign
   in at <http://localhost:3000/login> and open <http://localhost:3000/account>.
2. Under **Active institution**, choose an institution and click **Use
   institution**, then refresh the page.
3. Expected result: `Current institution: ...` updates and persists across
   refreshes, while your account identity (`Signed in as ...`) remains
   unchanged; only institutions you belong to appear, and forged selections for
   other institutions are denied (`You do not have access to that institution.`).
4. Automated check (while `pnpm dev` is running): `pnpm test:memberships`.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome UI verification; full real-form HTTP + database acceptance
(`pnpm test:memberships`) passed.
Next: **F016 — membership roles and permissions**; this
membership/selector verification used F014 and UI institution/membership
management used F015.

## F013: verify login, logout, password hashing, and protected account UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-05 (Asia/Calcutta).
Scope: verify the existing login, logout, password hashing, and protected
`/account` UI workflow and its acceptance condition (demo user sign in, page
refresh, sign out, and losing access to `/account` afterward) using the modern
UI refreshed in F012 without changing code, schema, or existing records.

### What works (reused existing implementation)

- **Password hashing (`apps/api/src/auth/password.ts`):** salted asynchronous
  scrypt (`N=32768`, `r=8`, `p=3`, 16-byte salt, 64-byte key) compared with
  `timingSafeEqual`, plus dummy-hash checks on unknown emails.
- **Session & endpoints (`apps/api/src/auth/auth.service.ts`,
  `auth.controller.ts`):** `POST /api/auth/login`, `GET /api/auth/me`
  (`no-store`, session-only identity), and `POST /api/auth/logout` (deletes
  DB `Session` row). Random 256-bit tokens are stored as SHA-256 hashes in
  PostgreSQL with 8-hour expiry and per-email/IP rate limiting.
- **Modern UI & server actions (`apps/web/app/login/page.tsx`,
  `apps/web/app/account/page.tsx`, `apps/web/app/page.tsx`, `auth-actions.ts`):**
  `/login` renders the modern authentication card (or redirects signed-in users
  to `/account`), sets `HttpOnly` / `SameSite=Lax` / host-only `school_session`
  cookies, `/account` checks `currentAccount()` on every request (`force-dynamic`)
  and survives refresh, and `logout` revokes the DB session before clearing the
  cookie and redirecting to `/login?signedOut=1`.

### Checks actually run in F013

- Inspected `apps/api/src/auth/auth.service.ts` and
  `apps/api/src/auth/password.ts` (alongside the F012 web UI files).
- Reused the user's running `pnpm dev` servers (started 4:34:24 PM on ports
  `3000` and `3001`; left running untouched).
- `pnpm test:auth` against the running web/API/PostgreSQL stack: **passed**
  (OWASP scrypt hashing, anonymous `/account` `307 -> /login` and `/api/auth/me`
  `401`, invalid credentials denial, real Next.js form sign-in, `HttpOnly` /
  `SameSite=Lax` cookie + SHA-256 session storage, signed-in `/login` redirect
  & Home nav update, `/account` refresh persistence, cross-origin CSRF rejection,
  sign-out revocation + loss of `/account` and `/api/auth/me` access, expired /
  forged token denial, and login throttling; only its unique synthetic user and
  sessions were created and removed).
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection of `/login` and `/account` could not be automated in
  F013.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.
- No source code, dependency, schema, migration, or database record changes were
  needed.

### How to verify and next action

1. With `pnpm dev` running (create a private local demo account with `pnpm
   db:demo:user` per `README.md` if needed), open
   <http://localhost:3000/login>.
2. Sign in with your email and password: expect redirect to
   <http://localhost:3000/account> showing your name, email, and active
   institution panel.
3. Refresh `/account`: expect your session to remain signed in.
4. Click **Sign out**: expect redirect to `/login?signedOut=1` (`You have
   signed out.`).
5. Visit <http://localhost:3000/account> directly: expect redirect back to
   `/login`.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome UI verification; full real-form HTTP + database acceptance
(`pnpm test:auth`) passed.
Next: **F015 — membership management UI, roles, and permissions**; this auth
verification task used F013 and membership/selector verification used F014.

## F012: Institution and Campus records, uniqueness, and modern UI

Status: **complete** (with explicit Chrome DevTools blocker reported below).
Verified 2026-12-05 (Asia/Calcutta).
Scope: verify Institution (`SCHOOL` / `COLLEGE`) and Campus records,
per-institution campus-code uniqueness (`MAIN` in both a school and a college),
and repeatable demo seeding; implement the missing reachable, modern UI and
server-enforced backend endpoints for viewing institutions/campuses and creating
campuses scoped to the user's authorized memberships.

### What works and what changed

- **Database schema & demo seed (reused without schema changes):**
  `apps/api/prisma/schema.prisma` preserves `InstitutionType` (`SCHOOL`,
  `COLLEGE`), `Institution` (`code` unique), and `Campus`
  (`@@unique([institutionId, code])`). `apps/api/prisma/seed-demo.ts` and
  `apps/api/prisma/seed.ts` remain non-destructive (`update: {}`) so rerunning
  preserves existing IDs, names, and timestamps while ensuring `DEMO-SCHOOL`
  and `DEMO-COLLEGE` each have a `MAIN` campus.
- **API (`apps/api/src/institutions/`):**
  - Preserved `GET /api/institutions/context` and `POST /api/institutions/active`.
  - Added `GET /api/institutions/directory` (no-store) returning only the
    authenticated user's authorized institutions with their campuses (ordered by
    `code`) and live `activeInstitutionId`.
  - Added `POST /api/institutions/campuses` (no-store) validating UUID
    `institutionId`, normalized uppercase campus `code` (`1–24` chars
    `[A-Z0-9_-]`), and `name` (`2–80` chars), enforcing live `Membership` on
    the server (`403` when unauthorized), and mapping Prisma `P2002` to `409`
    (`Campus code ... already exists in this institution.`).
- **Modern UI & navigation (`apps/web/app/`):**
  - Refreshed `globals.css`, `page.tsx`, `login/page.tsx`, and `account/page.tsx`
    with a modern responsive layout, sticky top navigation bar (`Home`,
    `Institutions`, `My account` when signed in; `Home`, `Sign in`, `My
    account` when signed out), summary stat cards, `School` / `College` / `Active`
    / code pill badges, clean tables, and status alerts while preserving all
    existing auth/membership contracts.
  - Added protected `/institutions` screen (`apps/web/app/institutions/page.tsx`)
    and `createCampus` server action (`apps/web/app/auth-actions.ts`, plus
    strictly whitelisted `returnTo` support in `selectInstitution`). Shows
    authorized institutions, their campuses, active-institution switching (`Set
    active`), and the `#add-campus-form` workflow with clear success,
    empty-membership, empty-campus, duplicate-code, validation,
    permission-denied, and service-error states.
- **Automated acceptance script:** added `pnpm test:institutions`
  (`apps/api/prisma/verify-institutions.ts`) exercising real Next.js server-action
  forms and API calls with isolated synthetic fixtures and exact-ID cleanup.

### Checks actually run in F012

- `pnpm typecheck` (`prisma generate`, `apps/api` and `apps/web` TypeScript):
  **passed**.
- `pnpm build` (`prisma generate`, `apps/api` build, `apps/web` Next.js 16.4.6
  production build with dynamic `/`, `/account`, `/institutions`, `/login`):
  **passed**.
- `pnpm db:test:seed`: **passed** (isolated rollback-only verification confirming
  `SCHOOL` and `COLLEGE` each receive `MAIN`, duplicate `MAIN` within one
  institution is rejected by `P2002`, and repeated runs preserve IDs,
  timestamps, relationships, and customized names).
- `pnpm test:institutions` against running `pnpm dev`: **passed** (creating
  `MAIN` in both synthetic `SCHOOL` and `COLLEGE` via `/institutions`,
  rejecting duplicate `MAIN` in the same institution with `409` /
  `?campus=duplicate`, enforcing `403` / `?campus=forbidden` on unauthorized
  institutions, zero-membership empty state, validation, CSRF, and logout
  invalidation; exact-ID cleanup left zero synthetic records).
- `pnpm test:memberships` against running `pnpm dev`: **passed**.
- `pnpm test:auth` against running `pnpm dev`: **passed**.
- **Browser verification blocker:** Chrome DevTools could not connect
  (`DevToolsActivePort` missing at `C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  remote debugging disabled at `chrome://inspect/#remote-debugging`), so live
  Chrome visual inspection could not be automated in F012.
- Stopped verification `pnpm dev` servers and confirmed ports `3000`/`3001`,
  project `node.exe` processes, and `apps/web/.next/dev/lock` are clear.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.

### How to verify and next action

1. Start both apps from the repository root:
   ```powershell
   pnpm dev
   ```
   (If your database does not yet have demo records, run `pnpm db:seed` once
   or create/link memberships with `pnpm db:membership:add` as documented in
   `README.md`.)
2. Open <http://localhost:3000> and sign in at `/login`.
3. Click **Institutions** in the top navigation bar (or **View institutions &
   campuses** on `/account`) to open <http://localhost:3000/institutions>.
4. Expected result:
   - Authorized **School** and **College** institutions appear with type
     badges, campus tables, and **Set active** controls.
   - Using **Add campus to an authorized institution**, adding `MAIN` to a
     school and `MAIN` to a college succeeds for each, while adding another
     `MAIN` to the same institution displays `Campus code already exists in this
     institution.`.
5. Run `pnpm db:test:seed` (any time) or `pnpm test:institutions` (while `pnpm
   dev` is running) for automated isolated verification.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome rendering inspection; full SSR HTML, form actions, API, and
build checks passed.
Next: **F014 — membership management UI, roles, and permissions**; this
Institution & Campus UI/verification task used F012 and auth verification used F013.

## F011: verify local startup flow and database-health display

Status: **complete** (with explicit browser-tool blocker reported below).
Verified 2026-12-05 (Asia/Calcutta).
Scope: verify the existing local startup flow (`pnpm dev`), backend PostgreSQL
health endpoint (`GET /api/health` in `apps/api/src/main.ts`), dynamic web health
page (`/` in `apps/web/app/page.tsx`), and documented startup commands in
`README.md` without modifying application code or database records.

### What works (reused existing implementation)

- `GET /api/health` in `apps/api/src/main.ts` executes `SELECT 1` through
  Prisma and returns HTTP `200` with `{"status":"ok","database":"available"}`
  (or sanitized `503` when unavailable).
- `/` in `apps/web/app/page.tsx` (`dynamic = 'force-dynamic'`, `cache:
  'no-store'`) fetches `/api/health` and renders **All systems operational** and
  **The API successfully queried PostgreSQL.** when healthy.
- `README.md` already documents the exact local startup commands (`pnpm
  db:check`, `pnpm dev`, `http://localhost:3000`,
  `http://localhost:3001/api/health`, `Ctrl+C` cleanup); no changes were needed.

### Checks actually run in F011

- Started `pnpm dev` outside the sandbox: `@school/web` (`127.0.0.1:3000`,
  Ready in `1257ms`) and `@school/api` (`127.0.0.1:3001`, NestJS mapped
  `/api/health`, `/api/auth/*`, `/api/institutions/*`) both started cleanly.
- Live backend & web HTTP checks against the running `pnpm dev` instance:
  - `GET http://127.0.0.1:3001/api/health` → HTTP `200`,
    `{"status":"ok","database":"available"}`.
  - `GET http://127.0.0.1:3000/` → HTTP `200`, rendered HTML containing
    `<title>School and College Management System</title>`, **All systems
    operational**, and **The API successfully queried PostgreSQL.**.
- **Browser verification blocker:** the browser subagent could not attach to
  Chrome (`Could not find DevToolsActivePort for chrome at
  C:\Users\YC COMPUTER\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`;
  Chrome remote debugging was not active / enabled at
  `chrome://inspect/#remote-debugging`), so interactive rendering in a live
  Chrome tab could not be checked by automation in F011.
- Stopped the verification `pnpm dev` instance and confirmed ports
  `3000`/`3001`, project `node.exe` processes, and `apps/web/.next/dev/lock` are
  clear.
- `git diff --check`: **passed** after updating `docs/STATUS.md`.

### How to verify and next action

1. From the repository root (with PostgreSQL running), run:
   ```powershell
   pnpm db:check
   pnpm dev
   ```
2. Open <http://localhost:3000> in Chrome (or enable remote debugging at
   `chrome://inspect/#remote-debugging` for automated browser checks).
3. Expected result: **System health** displays **All systems operational** and
   **The API successfully queried PostgreSQL.** Refreshing re-runs the check.
   Press `Ctrl+C` in the dev terminal when done.

Blocker (browser tool only): Chrome `DevToolsActivePort` was absent, preventing
automated Chrome verification; live HTTP/SSR HTML verification of the running
app passed. No app-code, schema, or database changes were made.
Next: **F013 — membership management UI, roles, and permissions**; startup
re-verification used F011 and Institution & Campus UI/verification used F012.

## F010: diagnose and resolve `@school/web` dev startup failure

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
Scope: investigate why `pnpm dev` / `@school/web` `dev` (`next dev --hostname
127.0.0.1 --port 3000`) exited with status 1, clean up any stale local process or
lock state without changing application code or database records, verify `pnpm
dev` starts both apps cleanly, and leave ports `3000`/`3001` free for the user.

### Diagnosis and resolution

- Process and filesystem inspection on the host found no listener remaining on
  ports `3000`/`3001`, an orphan API watcher (`tsx watch src/main.ts`, PID
  `25272`, started at 4:00:14 PM from the failed `pnpm dev` launch whose parent
  process had exited), and `apps/web/.next/dev/lock` present during the initial
  check.
- Running `next dev` inside an isolated sandbox also failed with
  `EADDRINUSE: address already in use 127.0.0.1:3000` (port/loopback restriction),
  whereas outside the sandbox `next dev` started once the lock/port conflict was
  clear.
- Stopped only the orphan repo watcher (`PID 25272`); no unrelated processes,
  PostgreSQL services, `.env`, or source files were modified.

### Checks actually run in F010

- Inspected host TCP listeners (`netstat -ano`), running `node.exe` / project
  processes, and `apps/web/.next/dev` lock/log files: identified orphan API
  watcher `PID 25272` and cleared it.
- `pnpm --filter @school/web dev` outside the sandbox: **passed** (`Ready in
  790ms` on `http://127.0.0.1:3000`), then stopped.
- `pnpm dev` outside the sandbox: **passed** (`apps/web dev` ready in `963ms` on
  `127.0.0.1:3000`; `apps/api dev` Nest application started on `127.0.0.1:3001`
  with `/api/health`, `/api/auth/*`, and `/api/institutions/*` routes mapped).
- Live HTTP checks against that running `pnpm dev` instance:
  - `GET http://127.0.0.1:3001/api/health` → HTTP `200`,
    `{"status":"ok","database":"available"}`.
  - `GET http://127.0.0.1:3000/` → HTTP `200`.
  - `GET http://127.0.0.1:3000/login` → HTTP `200`.
- Stopped the verification `pnpm dev` instance and confirmed zero project
  `node.exe` processes remain, ports `3000`/`3001` have no listeners, and
  `apps/web/.next/dev/lock` is absent (`False`).
- `git diff --check`: **passed** after updating `docs/STATUS.md`.
- No source code, dependency, schema, migration, or database change was needed.

### How to verify and next action

Run `pnpm dev` once from the repository root in a normal (unsandboxed) terminal
while no other Next.js dev server is running on port `3000` or holding
`apps/web/.next/dev/lock`. Wait for Next.js `Ready` and NestJS `Nest application
successfully started`, then open <http://localhost:3000> (or
<http://127.0.0.1:3000>). Stop both apps with Ctrl+C before starting another
instance.

No blocker remains. Unknown: the exact upstream process or terminal that held
port `3000` or `apps/web/.next/dev/lock` at the moment of the user's 4:00 PM
`pnpm dev` run had already exited before host port inspection ran.
Next: **F012 — membership management UI, roles, and permissions**; startup
repair used F010 and startup re-verification used F011.

## F009: verify current project foundation and database connectivity

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
Scope: inspect project instructions, package manifests, database configuration,
migration history, and application entry points; verify read-only PostgreSQL
connectivity; confirm `AGENTS.md` rules; record the current stack, commands,
existing features, explicit unknowns, and next task in `docs/STATUS.md` without
changing the schema or existing records.

### Verified stack and configuration

| Component | Actual configuration |
| --- | --- |
| Frontend | Next.js `16.4.6` App Router, React `19.2.0`, React DOM `19.2.0`, TypeScript `5.9.3`; `apps/web/app/layout.tsx`, `page.tsx`, `login/page.tsx`, `account/page.tsx` |
| Backend | NestJS `12.6.3` (`@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express`), TypeScript `5.9.3`; `apps/api/src/main.ts` (`api` global prefix, `127.0.0.1:3001`) |
| ORM / SQL tooling | PostgreSQL via Prisma `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`); `apps/api/prisma.config.ts`, `apps/api/src/database.ts`, `apps/api/prisma/schema.prisma` |
| Package manager | `pnpm@11.5.1` (`pnpm-workspace.yaml` with `apps/*`, committed `pnpm-lock.yaml`) |
| Runtime & env | Node `v24.16.0` (`.node-version`: `24.16.0`, `engines.node`: `>=24.16.0 <25`); root `.env` (gitignored) loaded by `apps/api/src/environment.ts` and `apps/web/next.config.ts` |

### What already exists

- **Working rules:** Root `AGENTS.md` already defines all seven working rules
  (plus UI completion, browser verification, Prisma migration workflow, and
  Docker-free local operation) and was preserved unchanged. `apps/web/AGENTS.md`
  holds the generated Next.js rules block.
- **Database schema (unchanged in F009):** `InstitutionType` (`SCHOOL`,
  `COLLEGE`), `User`, `Session` (with nullable `activeMembershipId`),
  `Membership` (unique on `(userId, institutionId)`), `Institution` (unique
  `code`), and `Campus` (unique `(institutionId, code)`).
- **API routes (`apps/api/src`):** `GET /api/health` (`SELECT 1`),
  `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`,
  `GET /api/institutions/context`, and `POST /api/institutions/active`.
- **Web screens (`apps/web/app`):** `/` (live health status and session-aware
  `Sign in` / `My account` navigation), `/login` (email/password form with
  redirect to `/account` when already signed in), and `/account` (protected
  account details, active-institution selector, and sign out).

### Connectivity and migration history

**Verified:** `pnpm db:check` (run outside the execution sandbox to reach local
PostgreSQL; the sandboxed attempt failed as expected) ran `SELECT 1 AS value`
inside `SET TRANSACTION READ ONLY` via `apps/api/prisma/check.ts` and returned
`connectivity: "verified"`, `readOnly: true`, and these migration rows:

| Migration | Repository (`apps/api/prisma/migrations`) | Configured database |
| --- | --- | --- |
| `20261129160302_init` | Present (`postgresql` lock) | `applied: true`, `rolledBack: false` |
| `20261205053151_auth_sessions` | Present | `applied: true`, `rolledBack: false` |
| `20261205094627_institution_memberships` | Present | `applied: true`, `rolledBack: false` |

### Migration and local start commands

Run from the repository root (`school-management-system`):

| Purpose | Command |
| --- | --- |
| Read-only connectivity & migration check | `pnpm db:check` |
| Apply committed migrations (`prisma migrate deploy`) | `pnpm db:migrate` |
| Author a migration (isolated dev DB only) | `pnpm --filter @school/api exec prisma migrate dev --name NAME` |
| Generate Prisma client | `pnpm db:generate` |
| Start both dev apps (`127.0.0.1:3000` & `3001`) | `pnpm dev` |
| Start frontend / backend only (dev) | `pnpm --filter @school/web dev` / `pnpm --filter @school/api dev` |
| Start built frontend / backend (after `pnpm build`) | `pnpm --filter @school/web start` / `pnpm --filter @school/api start` |
| Typecheck / production build | `pnpm typecheck` / `pnpm build` |

### Checks actually run in F009

- Inspected `AGENTS.md`, `apps/web/AGENTS.md`, `package.json`,
  `pnpm-workspace.yaml`, `.node-version`, `apps/api/package.json`,
  `apps/web/package.json`, `apps/api/prisma.config.ts`,
  `apps/api/prisma/schema.prisma`, `apps/api/prisma/migrations/migration_lock.toml`,
  `apps/api/prisma/check.ts`, `apps/api/src/main.ts`, `apps/api/src/database.ts`,
  `apps/api/src/environment.ts`, `apps/api/src/auth/auth.controller.ts`,
  `apps/api/src/institutions/institutions.controller.ts`,
  `apps/web/next.config.ts`, `apps/web/app/layout.tsx`, `apps/web/app/page.tsx`,
  `apps/web/app/login/page.tsx`, `apps/web/app/account/page.tsx`, and `README.md`.
- `node --version` (`v24.16.0`), `pnpm --version` (`11.5.1`),
  `git check-ignore .env` (`.env`), `git status --short`: **passed**.
- `pnpm db:check` outside sandbox: **passed** (read-only `SELECT 1` and all 3
  migrations applied, none rolled back).
- `git diff --check`: **passed** after updating `docs/STATUS.md`.
- No schema edit, migration, seed, reset, dependency change, Docker command,
  typecheck, build, or live dev-server/browser run was performed in F009
  (historical F005–F008 checks remain recorded below).

### Explicit unknowns and next action

- No unresolved blocker; `pnpm db:check` requires outside-sandbox access to
  reach local PostgreSQL.
- PostgreSQL server version, hosting mechanism, and service owner were not
  queried.
- Existing record counts/contents and full schema-drift checks were not queried.
- No separate isolated test database is configured yet for future
  `prisma migrate dev` or destructive verification runs.
- Live `pnpm dev` server availability, browser UI checks, `pnpm typecheck`,
  `pnpm build`, `pnpm test:auth`, and `pnpm test:memberships` were not rerun in
  F009.
- Next: **F020 — academic structure foundation (academic years, terms, and
  school/college grade-program hierarchy)**;
  foundation re-verification used F009, startup repair used F010, startup
  re-verification used F011, Institution & Campus UI/verification used F012,
  auth verification used F013, membership/selector verification used F014,
  UI institution/membership management used F015, scoped roles/permissions
  used F016, home page UI polish used F017, footer UI polish used F018, and
  header/menu UI polish used F019.

## F008: redirect signed-in users away from login

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
The login page previously rendered its form without checking the existing session.
It now reuses the server-side `currentAccount()` check and redirects valid
signed-in users from `/login` to `/account`, including URLs with login message
query parameters. The home page hides Sign in after validating the session and
keeps My account available. Anonymous, expired, or revoked sessions still get the
login form. If session validation is unavailable, login shows a retry message
rather than treating an unverifiable session as signed out.

### Checks actually run

- `pnpm --filter @school/web typecheck` and
  `pnpm --filter @school/api typecheck`: **passed**.
- Extended `pnpm test:auth`: **passed**, covering signed-in login redirects,
  home navigation, signed-out form restoration, and expired/forged tokens in
  addition to the existing login/refresh/logout checks. Only its unique synthetic
  user and sessions were created and removed; existing accounts were untouched.
- Browser verification in the user's existing signed-in Chrome session:
  opening `http://localhost:3000/login` landed on `/account`; Home displayed
  My account without a Sign in link; My account returned to the protected page.
  The user's session was kept signed in, and the tab was returned to `/account`.
- `git diff --check`: **passed**. No production build or migration was needed
  for this focused navigation fix. Existing dev servers were reused; no additional
  servers, Docker commands, or database-service changes were introduced.

### How to verify and next action

Sign in at <http://localhost:3000/login>, go Home, and confirm only My account
appears in account navigation. Open `/login` directly while signed in: expect
`/account`, not the form. Sign out to see the form and Sign in link again.
No blocker. Next: **F010 — membership management UI, roles, and permissions**;
the requested sign-in fix used F008 and the foundation re-verification used F009.

## F007: require UI completion and browser verification

Status: **complete**. Updated 2026-12-05 (Asia/Calcutta).
Recorded the user's standing requirement in AGENTS.md: each user/admin feature
must provide a reachable UI to perform and verify the workflow, including needed
management/setup actions. CLI/API-only implementations are insufficient unless
the user explicitly requests a non-UI task. Feature handoffs must include the
screen URL/navigation, actions, and expected results. Browser verification and
appropriate user-facing states are now explicit completion requirements.

Checks: reviewed the instruction changes and ran `git diff --check` successfully.
This request changed documentation only; no application or database checks were
rerun and no new screen was implemented. No blocker.

Known existing UI gap: institution selection is available on `/account`, but
membership assignment still requires the local CLI. The next feature task must
include a protected membership-management UI with the appropriate authorization,
not just more backend commands.
Exact next action: **F008 — membership management UI, roles, and permissions**.

## F006: resolve local development port conflict

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
The prior F005 verification servers were still running on 127.0.0.1:3000 and
3001. They were healthy, but another `pnpm dev` launch failed with EADDRINUSE.
Two additional API watchers from failed launches also remained.

### Resolution and checks actually run

- Inspected port listeners and redacted process metadata to identify this
  repository's Next.js/API process trees; no unrelated processes were stopped.
- Stopped the old project servers and orphan API watchers. A fresh `pnpm dev`
  then started both apps successfully on the configured ports.
- Read-only HTTP assertions passed: web `/` and `/login` returned 200, the home
  page showed All systems operational, and `/api/health` returned 200 with
  `status=ok` and `database=available`.
- Stopped the verification instance with Ctrl+C. Confirmed **both ports 3000 and
  3001 are free** and **zero project dev watchers remain** for the user's terminal.
- `git diff --check` passed. No application-code changes or dependency changes
  were needed, so typecheck/build were not rerun. PostgreSQL, `.env`, existing
  records, and the user's staged changes were preserved. No Docker commands ran.

### Handoff

Run `pnpm dev` once from the repository root and keep that terminal open. Open
<http://localhost:3000>. Use Ctrl+C in that terminal before starting another
instance. Do not add a trailing backslash to the PowerShell command.
Unlike earlier verification sessions, no app server is being left running by
this task. No blocker remains. Next: **F007 — membership roles and record
permissions**; F006 was used for this requested startup repair.

## F005: institution memberships and active selection

Status: **complete**. Verified 2026-12-05 (Asia/Calcutta).
Scope: keep account identity separate from membership, connect an account-page
selector to server-enforced membership checks, and prove switching/tamper denial.

### What works and what changed

- Added Membership as a separate User-to-Institution relation, unique on
  `(userId, institutionId)`. User identity, credentials, and `/api/auth/me` response
  remain independent of memberships. No roles or automatic access grants added.
- Added nullable `Session.activeMembershipId`. A new session starts unselected;
  the selection survives refresh and is independent of other sessions. Deleting
  a membership sets referencing session selections to null. Every context read
  queries the user's live memberships rather than trusting a saved institution ID.
- Added authenticated `GET /api/institutions/context` and
  `POST /api/institutions/active`. Identity comes only from the existing validated
  session. Selection validates the institution ID and checks membership before
  an UPDATE that rechecks session expiry and membership. Unauthorized selections
  return 403 without changing the current selection; malformed input returns 400.
  Both endpoints are uncached and sanitize database errors.
- `/account` now renders the current institution, a labeled selector containing
  only the user's memberships, and a Use institution action. Zero-membership
  accounts remain usable with an access-request message. API errors and denied
  selections have user-facing messages. Existing login/logout still work.
- Reused the existing session authentication, same-origin server-action guard,
  database factory, and HTTP form-test helpers. No dependencies were added and
  package-manager/lockfile versions were preserved.
- Added local administrative command `pnpm db:membership:add`, using
  MEMBERSHIP_USER_EMAIL and MEMBERSHIP_INSTITUTION_CODE. It only links existing
  users/institutions and preserves existing memberships. README documents it.

### Migration and preservation

Generated `20261205094627_institution_memberships` with
`prisma migrate dev --name institution_memberships` against a uniquely named
temporary database. It applied successfully there; only that temporary database
was removed. Reviewed the additive SQL and applied it through `pnpm db:migrate`.
It adds Membership, its uniqueness/foreign keys, and nullable session selection.
Existing account, institution, campus, and session records were retained. No
existing user was granted membership, and `.env` was unchanged. No Docker command,
database reset, seed against existing records, or PostgreSQL service change ran.

### Checks actually run in F005

- Isolated migration generation/application and `pnpm db:migrate`: **passed**.
- `pnpm typecheck`: **passed** for both apps after Prisma generation.
- `pnpm build`: **passed** for both apps; account/login remain dynamic.
- `pnpm dev`: **passed**, both apps listening on 3000/3001.
- `pnpm test:memberships`: **passed** against the running web/API/database:
  - A user with two memberships selected school, college, then school using the
    actual Next.js server-action form. The rendered selection survived refresh.
  - `/api/auth/me` and the user record remained identical across switches. A
    second session for the same user retained its own independent selection.
  - A user with one membership saw only that institution. Forged API and form
    requests for another institution were denied; the saved session was unchanged.
    Supplied user/membership IDs, query parameters, and headers did not widen scope.
  - Duplicate memberships were rejected. Anonymous, invalid-input, and cross-origin
    requests were denied. Removing an active membership cleared selection and
    blocked reselection while leaving account login usable. Logout denied access
    to institution endpoints using the old token.
  - Only this run's synthetic users, institutions, memberships, and sessions were
    deleted during exact-ID cleanup. No credentials or existing records were printed.
- `pnpm test:auth`: **passed** again, including login/refresh/logout/replay denial.
- `pnpm db:test:seed`: **passed** again with rollback-only synthetic fixtures.
- `git diff --check`: **passed** (line-ending notices only).

### How to test, limits, and next action

Existing local startup remains `pnpm db:migrate`, `pnpm db:generate`, then
`pnpm dev` (stop an older app instance before restarting after generation).
Sign in at <http://localhost:3000/login>, open `/account`, choose an institution,
click Use institution, and refresh. To grant your own local account access, use
the README's `pnpm db:membership:add` steps with existing institution codes.
No permanent synthetic test users or memberships were left behind.

Repeat automated acceptance with `pnpm test:memberships` while both apps are
running. It submits real web forms via HTTP; no manual browser credential entry
or separate visual layout review was performed in F005. Both dev apps are left
running. No unresolved blocker. Roles, membership administration screens, and
permissions for future institution-owned records remain outside this task.
Exact next action: **F006 — membership roles and record permissions**, scoped below.

## F004: login, logout, and protected account page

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

## Exact next action — F020: academic structure foundation (academic years, terms, and school/college grade-program hierarchy)

On the next request, define the required membership roles, bootstrap access, and
allowed actions, then implement a reachable, protected membership-management
screen connected to server-enforced permissions using F004 sessions and F005
memberships. Verify the workflow in the browser and document its navigation and
expected results. Recheck live membership and scope each future
institution-owned query by the authorized active institution; a saved selection
alone is not authorization. Use isolated fixtures for role and cross-institution
denial tests, follow the existing migration workflow, and run typecheck/build at
the milestone gate. Do not begin student records, attendance, fees, Redis, or
file storage without a separately scoped request.
