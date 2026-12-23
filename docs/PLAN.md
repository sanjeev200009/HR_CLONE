# AttendanceHR — build plan

Multi-tenant attendance SaaS. Employee clock in/out with GPS geofence, company admin
dashboard, super-admin dashboard. Web dashboard + React Native employee app.

## Decisions (locked before coding)

| Thing | Choice | Why |
|---|---|---|
| Admin web app | Next.js (App Router) + TypeScript | one deploy; admins work at a desk |
| Employee mobile app | **React Native (Expo) + expo-router** | needs the Android mock-location flag, which no browser exposes |
| UI | Tailwind + shadcn/ui (web) · RN primitives (mobile) | no custom design system |
| DB | Convex | reactive queries = no polling for the admin "who is in" board; typed schema, no migrations |
| Auth | **Clerk** (`@clerk/expo`, `@clerk/nextjs`) + `ConvexProviderWithClerk` | hosted identity, email verification and password reset for free; SSO available later without a rewrite |
| Hosting | Vercel (web) + Convex Cloud (backend) + EAS (mobile builds/OTA) | one `npx convex deploy`; Cloudflare Pages revisit after MVP |
| Geofence | Haversine in `convex/lib/guard.ts` | plain TS, no PostGIS, no maps API |
| Time | `Date.now()` inside the mutation only | device clock is untrusted |
| Maps | none in MVP; lat/lng text + link to Google Maps | paid map not needed to show a point |
| Multi-tenancy | **our `organizations` table, NOT Clerk Organizations** | orgs carry attendance rules (timezone, grace, maxAccuracyM, planId) that don't belong in Clerk metadata; employees are admin-created, so Clerk's invite/switcher UI buys nothing |

### What Clerk costs us
Clerk owns identity, so there is **no `users` table and no `authTables`**. The only link
to a human is `clerkUserId` — the Clerk subject from `ctx.auth.getUserIdentity()`.
No webhook, no mirrored user table, no sync job.

The seam that creates is first sign-in: an admin creates a member row with an **email
only**, and `clerkUserId` is null until that person signs in. `claimMembership()` binds
them. It **requires `emailVerified`** — without that check anyone could sign up as
`someone@customer.lk` and claim that company's membership. That is the single most
security-sensitive function in the codebase.

## Tenancy rule
Convex has **no row-level security**. Every table carries `orgId`, and every
query/mutation touching org data opens with `requireMember(ctx, orgId)` or
`requireOrgAdmin(ctx, orgId)` from `convex/lib/guard.ts`. A function that skips the
guard is a tenant leak, so phase 6 tests exactly that.
`requirePlatformAdmin` deliberately grants orgs/plans/usage only — never attendance or
location.

## GPS trust ladder
GPS does not prove presence. Ranked by effort, MVP takes the first four:

| Mitigation | In MVP |
|---|---|
| `expo-location` `mocked` flag → `suspect_mocked` | yes |
| accuracy threshold (`organizations.maxAccuracyM`) | yes |
| distance + status computed server-side in the mutation | yes |
| Play Integrity API (rooted / tampered device) | yes — the one with teeth |
| rotating signed workplace QR (PRD §6) | no — only if a customer asks |

## Status (2026-12-15)

**Scope history:** originally built as attendance-only (simplicity as the
differentiator), then expanded on request into a full SME HR suite: **leave,
directory, timesheets, feedback, and a payroll preview engine** are now built.
Note that payroll (`convex/payroll.ts` / `convex/lib/payroll.ts` /
`web/app/payroll`) implements integer-cent EPF/ETF and configurable PAYE bands
with immutable pay runs, **but is preview-only** — Sri Lankan statutory outputs
(EPF C-Form, ETF R4, APIT schedules, SLIPS bank files, gratuity, and overtime
pre-approval) still need to be built and reviewed by a qualified payroll
specialist before customer statutory filing.

Core phases 1–6 and M1–M5 plus the expanded HR modules are **built and
typechecked**: shared Convex backend, Expo employee app (5 tabs), Next.js admin
+ platform dashboard, and **143 test cases** across 6 test files
(`tests/*.test.ts`).

### Next strategic direction (documented 2026-12-15)
Three strategy and architecture specs now guide the next build phases:
- **[AURA-DESIGN.md](./AURA-DESIGN.md)** — AURA design guidelines (*Whiteboard — a calm workspace*, Career141 green `#165B42`, `#F6F7F9` canvas, floating white boards, sticky-note rules, AURA AI-only glow) applied to the Expo mobile app (`src/ui.tsx`, `src/AuraGuide.tsx`).
- **[hr-consultant-review.md](./hr-consultant-review.md)** — Sri Lankan SME HR
  audit: phone/OTP login, Sinhala/Tamil UI, shift templates & rosters, offline
  queue, kiosk + biometric import, Sri Lankan leave pack, PDPA notice, and
  payroll compliance requirements.
- **[automation-ai-analysis.md](./automation-ai-analysis.md)** — End-to-end
  workflow automation (target: HR admin time from 30–55 h/mo down to <8 h/mo),
  additional event-driven tracking, multi-layer trust scoring, AI agents
  (exceptions, month-end close, conversational scheduling, shift backfilling,
  WhatsApp + voice self-service), and 2026 market benchmarks.
- **[dual-experience-design.md](./dual-experience-design.md)** — Shared
  experience/token/copy layer powering two selectable versions (**Modern &
  Engaging** and **Professional**) on top of one identical backend, with strict
  rules keeping payslips/legal docs professional and parity-tested.

### Outstanding operational items (in priority order)
1. **Activate the Convex integration in the Clerk dashboard** and confirm sign-in
   end to end on a real device. Until then Clerk authenticates but Convex rejects
   the token.
2. **M6 device reality** — permission denied, GPS off, airplane mode mid-clock, a
   mock-location app installed, duplicate clock-in. The unit tests cover the
   server's half of each; none of it has touched real Android.
3. **Play Integrity** — in the GPS trust ladder below but not yet wired.
4. **Auth & workforce accessibility** — relax the Clerk 15-character password
   rule and add phone-number OTP login + Sinhala/Tamil so shop-floor and field
   staff without email can actually sign in.
5. **Label/gate payroll as preview** until statutory outputs and specialist
   sign-off are complete.

## Phases — web
1. **Foundation** — `npm create convex`, `convex/schema.ts` pushed, Clerk Convex
   integration activated, `CLERK_JWT_ISSUER_DOMAIN` set on Convex, login redirect by
   role (`members.by_clerk_user` → employee / admin / platform).
2. **Attendance core** — `clockIn` / `clockOut` mutations, today's status, history query.
3. **Geofence** — workplaces CRUD, distance + accuracy checked inside the mutation,
   `verified | out_of_range | low_accuracy | no_location | suspect_mocked`.
4. **Company admin** — today's board (in / not in / late / missing clock-out), employee
   CRUD + invite by email, attendance table, CSV export, correction approve/reject.
5. **Super admin** — create org, suspend org, plan + employee limit, usage counts. No
   location data access.
6. **Harden** — `convex-test`: member of org A cannot read org B, non-admin cannot hit
   admin functions, platform admin cannot read attendance, `claimMembership` rejects an
   unverified email, duplicate clock-in, clock-out without clock-in, timezone (store
   UTC, render Asia/Colombo).

## Phases — mobile (employees only; admins use the web dashboard)
Starts after web phase 3, reusing the same Convex deployment and the same guards.

- **M0** REA recon (½ day) — static teardown of Gallery HR `com.gallery.gallery_erp`.
  Output: their check-in screen, their geofence approach, their manifest permissions.
  Nothing else. Reference for one screen, not a feature list.
- **M1** Expo shell — `@clerk/expo` + `tokenCache` from `@clerk/expo/token-cache`
  (expo-secure-store), `ConvexProviderWithClerk`, `claimMembership` on first sign-in,
  employees only (admins get "use the web dashboard").
- **M2** The one screen — name, date, live clock, status, today's hours, one big
  Clock In/Out button, workplace-verified badge. This screen *is* the product.
- **M3** Location + trust — `expo-location` foreground permission, `mocked` flag,
  accuracy, Play Integrity. All verdicts server-side; the app only reports.
- **M4** History + corrections — month list, late/missing markers, raise a correction.
- **M5** Push — missed clock-out reminder at `expectedEnd + 1h` via a Convex scheduled
  function. The one notification that earns its keep.
- **M6** Device reality — real Android devices: permission denied, location off,
  airplane mode mid-clock, mock-location app installed, timezone, duplicate clock-in.
  Then EAS build + internal track.

## Originally out of MVP (historical)
Payroll, leave, recruitment, shifts, company directory, timesheets, QR verification,
payment gateway, continuous tracking, Excel export (CSV only), iOS build, offline queue
(Convex retries on reconnect), biometric unlock, in-app maps, Clerk Organizations.

*Note (2026-12-15):* Leave, directory, timesheets, feedback, and a payroll preview
engine were subsequently added. Continuous background tracking and Clerk
Organizations remain permanently out of scope; shifts, offline queue, kiosk/QR,
and compliant statutory payroll are now planned in
[automation-ai-analysis.md](./automation-ai-analysis.md) and
[hr-consultant-review.md](./hr-consultant-review.md).

## Rules engine (MVP = 4 settings per org)
`expectedStart`, `graceMinutes`, `expectedEnd`, `minHours`. Late = clock_in > start + grace.
Missing clock-out = open record past midnight → flagged, not auto-closed.

## Design direction (2026-11-01)

Dealt with `Leonxlnx/taste-skill` -> `design-taste-frontend`, app-screen run.
Style: **accent-ladder**. Sheet saved at `docs/design-direction.json`.

Chosen because this product IS small-business admin with plans, and the areas
that need tint are exactly leave-balance tracks, state badges and plan cards.
`framed-sheet`, the other option dealt, aims at developer platforms.

Face: the ground one step toward the hue's palest tint (#fbf7f8). Mark: a clock
face with the hand at nine, the moment a working day starts.

Signature element built: `leave-timeline` on /leave, in React rather than the
skill's imperative `Charts.timeline()` — that helper is a vanilla IIFE expecting
`window.Charts`, and wiring it into React-managed DOM needs a script tag, a load
race and a cleanup path for a view we render directly. The marks follow the
sheet's spec: every kind its own mark, full colour only for a pending request.

### Verification
`lint.mjs`: 0 FAIL, 0 WARN.
`inspect.mjs docs/design-harness.html`: 0 FAIL, 1 WARN.

The harness exists because every real route sits behind Clerk auth and renders
from live Convex queries, so the inspector cannot reach one until the Clerk
Convex JWT template is activated. It carries the same tokens, markup shapes and
type scale, so it verifies the DESIGN SYSTEM, not the live pages.

**The one WARN, defended:** `ragged-row` — the board and the rail end 252px
apart. The sheet's own overview pattern makes the block carrying the screen's
question the largest, and it explicitly says "do not stretch a short card to its
neighbour's height (it left 250px of dead white)". Row count varies with
headcount, so any fixed balance is false precision. Already mitigated the way the
sheet prescribes: the overview list is capped at 6 rows with "View all".

### Found by looking at the render, not by the meter
The first screenshot showed ~400px of dead white where the rail should be: a
block-move had nested the rail inside the main column. Measurements had gone
*green* because one card alone in a row cannot be a ragged pair. The render is
the check that caught it.
