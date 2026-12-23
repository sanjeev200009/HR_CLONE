# AttendanceHR

Multi-tenant HR and GPS attendance SaaS for Sri Lankan small and medium businesses:
employee GPS clock in/out, geofenced workplaces, leave, timesheets, directory,
feedback, payroll preview, a company admin dashboard, and a platform owner console.

Multi-tenant from the first commit. Started as attendance-only and expanded on
request into a full SME HR suite — see [docs/PRD.md](docs/PRD.md) and
[docs/PLAN.md](docs/PLAN.md) for scope, architecture decisions, and current gaps.

## What's in the repo

```text
convex/            shared backend — one deployment serves both apps
  lib/guard.ts     THE tenant boundary. Convex has no RLS; this is it
  lib/time.ts      org-timezone work dates, lateness, missed clock-out
  lib/leave.ts     leave day counting, accrual, carry-forward arithmetic
  lib/payroll.ts   integer-cent payroll, EPF/ETF, progressive PAYE bands
  attendance.ts    clockIn / clockOut / today / myHistory
  admin.ts         today board, attendance range (backs the CSV)
  employees.ts     invite by email, seat limits, roles
  workplaces.ts    point + radius CRUD
  corrections.ts   two-party attendance edits
  leave.ts         leave types, requests, approvals, materialised balances, holidays
  timesheets.ts    weekly timesheet submission + approval derived from attendance
  directory.ts     employee directory, org profiles, departments
  feedback.ts      visibility-gated coworker feedback (private / manager / team)
  payroll.ts       payroll config, salaries, draft/finalised pay runs, payslips
  settings.ts      org attendance rules, weekends, leave year settings
  platform.ts      SaaS owner: orgs, plans, counts. No attendance, no coordinates
  push.ts          missed clock-out Expo push notifications
  email.ts         queued outbound email + retry drain
  crons.ts         hourly reminder sweep, daily subscription expiry, 2-min email drain
App.tsx, src/      Expo employee mobile app (Android-first: Clock, Hours, Leave, Pay, Team)
web/               Next.js admin + platform dashboard
tests/             143 test cases across 6 files (tenancy.test.ts IS the isolation guarantee)
docs/              product, architecture, review, and roadmap documentation
```

## Documentation

| Document | Purpose |
|---|---|
| [docs/AURA-DESIGN.md](docs/AURA-DESIGN.md) | AURA design guidelines adapted for the Expo mobile UI + reading companion rules guide |
| [docs/PRD.md](docs/PRD.md) | Product scope, interfaces, honest GPS limits, and payroll compliance caveat |
| [docs/PLAN.md](docs/PLAN.md) | Stack decisions, tenancy model, current build status, and design direction |
| [docs/hr-consultant-review.md](docs/hr-consultant-review.md) | Critical Sri Lankan HR & payroll compliance evaluation and prioritised fixes |
| [docs/automation-ai-analysis.md](docs/automation-ai-analysis.md) | Workflow automation, new tracking, layered anti-spoofing, AI agents, and 2026 benchmarks |
| [docs/dual-experience-design.md](docs/dual-experience-design.md) | Architecture and UI/UX spec for the **Modern & Engaging** and **Professional** app versions |

## Stack

React Native (Expo) · Next.js (App Router) · Convex · Clerk · Tailwind CSS · Vitest.
Decisions and their reasons are in [docs/PLAN.md](docs/PLAN.md).

## Running it

```bash
npm install
npx convex dev            # pushes schema + functions, writes .env.local
```

`.env` needs `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` and `EXPO_PUBLIC_CONVEX_URL`. On
the Convex dashboard set `CLERK_JWT_ISSUER_DOMAIN` to your Clerk Frontend API URL,
and activate the Convex integration in the Clerk dashboard — without it Clerk signs
you in but Convex rejects the token, and the app sits on a spinner.

Employee app:

```bash
npm start                 # then scan with Expo Go, or `npm run android`
```

Admin dashboard:

```bash
cd web && npm install && npm run dev
```

`web/.env.local` needs `NEXT_PUBLIC_CONVEX_URL` and
`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` (see `web/.env.example`).

Tests:

```bash
npm test
```

## First run

There is no self-service signup: an admin creates an employee row keyed on an
email, and the person binds to it by signing in with that address
(`members.claim`). So you need one seeded company to sign in to:

```bash
npx convex run seed:dev '{"email":"you@yourcompany.lk","fullName":"Your Name"}'
```

That makes a company with Colombo attendance rules, one workplace, and an admin
row for that email. Sign in to `web/` with it.

For the platform console at `/platform`, sign in once, then:

```bash
npx convex run seed:platformAdmin '{"clerkUserId":"user_..."}'
```

## Three things worth knowing before you change anything

**Convex has no row-level security.** Every org-scoped function opens with
`requireMember` / `requireOrgAdmin` / `requirePlatformAdmin` from
`convex/lib/guard.ts`. A function that skips one is a cross-company data leak, not
a bug to fix later. `tests/tenancy.test.ts` is where that is held down.

**GPS does not prove presence.** The system records what a device claimed and how
far it can be trusted — `verified`, `out_of_range`, `low_accuracy`, `no_location`,
`suspect_mocked` — and the verdict is always computed server-side inside the
mutation. A clock-in with no location is still recorded, because the employee may
well have turned up; it is flagged, not refused.

**Payroll is preview-only until statutory review.** `convex/payroll.ts` computes
integer-cent EPF/ETF and optional PAYE bands, and finalised pay runs are immutable,
but statutory outputs (EPF C-Form, ETF R4, APIT schedules, bank SLIPS files,
gratuity) and overtime pre-approval are not yet complete. See
[docs/hr-consultant-review.md](docs/hr-consultant-review.md) before enabling it
for statutory filing.
