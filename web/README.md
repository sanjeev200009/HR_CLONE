# AttendanceHR — Web Admin & Platform Dashboard

Next.js (App Router) dashboard for company admins and the platform owner, sharing
the Convex backend at `../convex/`.

## Local development

1. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_CONVEX_URL`
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
2. Ensure `npx convex dev` is running from the repository root.
3. Install and start:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Routes

- `/` — Who is in (today's live board)
- `/attendance` — Attendance logs and CSV export
- `/timesheets` — Weekly timesheet approvals
- `/leave` — Leave requests, balances, holidays, and timeline
- `/directory` — Company directory and profiles
- `/employees` — Employee CRUD, invites, and roles
- `/payroll` — Payroll config, salaries, and pay runs (preview only; see `../docs/hr-consultant-review.md`)
- `/workplaces` — Geofenced workplace CRUD
- `/corrections` — Two-party attendance correction approvals
- `/settings` — Company rules, timezone, weekends, and leave settings
- `/platform` — SaaS platform owner console (orgs, plans, seat limits; no attendance/location access)

See the root [README.md](../README.md) and [docs/](../docs/) for full setup,
architecture, and roadmap details.
