# AttendanceHR — product scope of record

Multi-tenant attendance and HR SaaS for SMBs (Sri Lanka first, 5–50 employees).

Originally scoped as an attendance-only product competing on simplicity and price,
and subsequently expanded into a broader SME HR suite covering leave, timesheets,
directory, feedback, and payroll preview — with a planned **dual-experience** UI
(**Modern & Engaging** and **Professional**) and AI-assisted automation layer.

---

## 1. Three interfaces

- **Employee (Expo mobile app)** — GPS clock in/out, today's hours, verification
  status, attendance history & corrections, leave balances & requests, payslips,
  and team directory/feedback.
- **Company admin (Next.js web dashboard)** — live "who is in" board, attendance
  logs & CSV export, weekly timesheets, leave approvals & timeline, directory &
  employee management, workplaces & geofence radius, corrections, payroll runs,
  and company settings.
- **Platform owner (`/platform`)** — register/suspend organisations, manage plans,
  employee seat limits, and usage counts. Deliberately isolated from employee
  attendance records and GPS coordinates; all access is role-gated and audited.

## 2. Core principles & honest limits

1. **GPS is not proof of presence.** Readings can be inaccurate or spoofed. All
   verification verdicts (`verified`, `out_of_range`, `low_accuracy`,
   `no_location`, `suspect_mocked`) and timestamps are computed server-side.
   Failed GPS fixes are recorded and flagged, never silently dropped.
2. **No continuous background tracking.** Location is captured only at the moment
   of a user-initiated action (clock in/out, or future field visit check-ins).
3. **Human-in-the-loop governance.** Corrections, leave/overtime approvals,
   payroll finalisation, and planned AI agent outputs require human approval and
   write to an audit trail.
4. **Strict multi-tenant isolation.** Every table carries `orgId`, and every
   backend function enters through `../convex/lib/guard.ts`.

## 3. Current module status

| Module | Status | Notes |
|---|---|---|
| GPS attendance, geofencing & corrections | Built (needs real-device QA) | Core differentiator |
| Admin dashboard & platform console | Built | Needs Clerk Convex JWT activation for E2E |
| Leave, timesheets, directory & feedback | Built | Needs Sri Lankan leave pack (short/lieu/maternity, Poya calendar) |
| Payroll (`convex/payroll.ts`) | Preview only | Integer-cent math built; **not ready for statutory filing** (missing EPF C-Form, ETF R4, APIT schedules, SLIPS bank files, OT pre-approval, gratuity) |
| Dual-experience UI, phone/OTP login, Sinhala/Tamil, shifts, AI agents | Planned | Spec'd in docs below |

## 4. Pricing hypotheses (not final)

- **Starter:** LKR 1,000 / month · up to 10 staff
- **Business:** LKR 2,500 / month · up to 30 staff
- **Growth:** LKR 6,000 / month · up to 100 staff

Validation before full commercial launch: interview 5–10 Sri Lankan SMBs, demo
on real Android devices, and sign 2–3 paying pilots.

## 5. Related documentation

- Build plan & technical decisions: [PLAN.md](./PLAN.md)
- Sri Lankan HR consultant review & compliance gaps: [hr-consultant-review.md](./hr-consultant-review.md)
- Automation, tracking, anti-spoofing & AI roadmap: [automation-ai-analysis.md](./automation-ai-analysis.md)
- Dual-experience UI/UX spec (**Modern & Engaging** & **Professional**): [dual-experience-design.md](./dual-experience-design.md)
- Database schema: [../convex/schema.ts](../convex/schema.ts)
- Tenant boundary: [../convex/lib/guard.ts](../convex/lib/guard.ts)
