# AttendanceHR: a Sri Lankan HR consultant's review

> [!NOTE]
> This is written as an SME HR and payroll consultant in Sri Lanka would see it. It's based on what the code actually does, not on the README. Statutory figures marked *(verify)* change through budgets and gazettes, so confirm them with a payroll specialist or labour lawyer before relying on them.

## Bottom line

**The attendance core is genuinely good, and better thought through than most local tools I've seen.** The rest is a thin copy of an HRIS. It would make a client's payroll officer *more* nervous, not less.

In its current form I would recommend it to a client **for one use case only: tracking field and multi-site staff by GPS.** I would **not** let a client run payroll on it yet. I would also warn that it assumes every worker has a smartphone and an email address, which rules out most of a typical Sri Lankan SME's workforce.

| Area | Verdict |
|---|---|
| GPS clock in/out and verification | ✅ Strong. Honest about the limits, verdicts are decided on the server, privacy is respected |
| Late / missing clock-out tracking | 🟡 Works, but only for one fixed shift per company |
| Leave | 🟡 The logic is sound, but Sri Lankan leave practice isn't built in |
| Timesheets, feedback, directory | ⚪ Fine, but few Sri Lankan SMEs would pay for these |
| Payroll | 🔴 Neat arithmetic, but not compliant and produces none of the statutory outputs |
| Fit for the workforce | 🔴 Needs email login and a personal smartphone; no Sinhala or Tamil |

---

## 1. What it gets right (I would tell the client this)

1. **It doesn't pretend GPS proves presence.** Records are labelled `verified`, `out_of_range`, `low_accuracy`, `no_location` or `suspect_mocked`. The server decides the label and uses its own clock. I can defend that in a disciplinary inquiry or at the Labour Department, because it's a log of what the phone reported, not a claim that the person was there.
2. **A failed GPS reading doesn't lose the clock-in.** It's saved and flagged. Losing a genuine attendance record because the phone had no signal is how a payroll dispute ends up before a labour tribunal.
3. **Location is only read when the button is pressed, never in the background.** This matters for trade unions and for the Personal Data Protection Act. It's the easiest part of the product to sell.
4. **Missing clock-outs are flagged, not closed automatically.** That's correct, because automatically closing them creates hours nobody worked.
5. **Corrections need an employee request and an admin approval, with an audit log.** That's exactly what an auditor wants to see.
6. **Suspending a company for non-payment doesn't delete its data.** Clients will ask about this.

## 2. Where it would fail in a real Sri Lankan SME

### 2.1 The workforce can't log in
- **Login is by email only.** Most machine operators, garment workers, security guards, drivers, shop assistants and estate workers have no email they check. Many share a phone or use a basic phone. The *Not set up yet* screen in [src/Home.tsx](../src/Home.tsx) is what they would see.
- **Your own plan notes a 15-character password rule.** That alone will stop rollout on a shop floor.
- **No Sinhala or Tamil.** For an employee-facing app this is a must, not an extra.
- **No shared-device (kiosk) mode.** In factories and shops the normal setup is one tablet or fingerprint machine at the gate, not one phone per worker.

**Recommendation:** login by phone number with an SMS one-time code, a shared kiosk mode (one tablet per workplace with a PIN or QR badge), and Sinhala/Tamil/English from day one.

### 2.2 Shifts aren't modelled
`expectedStart`, `expectedEnd` and `graceMinutes` are set **once per company** ([convex/schema.ts](../convex/schema.ts#L49-L55)). Real SMEs have:
- day and night shifts (factories, security, hotels, BPO)
- rotating rosters (retail, restaurants, hospitals)
- half-days on Saturday (very common: 8:30–1:00)
- different hours for executives and non-executives

With one schedule per company, *late* is wrong for everyone not on the default shift. An unfair lateness flag is the fastest way to lose employees' trust in a system.

**Recommendation:** shift templates, assigned per employee or department and per day of the week, with night shifts that cross midnight.

### 2.3 Fingerprint machines are the real competitor
Most Sri Lankan SMEs already have a ZKTeco-style fingerprint machine bought for around LKR 25,000–60,000. Their actual problem isn't clocking in; it's **turning the machine's export into a payroll-ready attendance sheet**. A GPS app doesn't replace that machine at a single-site office. It wins where a machine can't go:
- sales reps, merchandisers, delivery and collection staff
- construction and installation crews, security guards posted to client sites
- multi-branch retailers, pharmacies, microfinance field officers

**Recommendation:** position it as *attendance for staff you can't see*, and add **fingerprint-machine import** (CSV or a vendor API) so the office staff and the field staff appear in one report.

### 2.4 No offline mode
Your plan lists *offline queue* as out of scope. Basements, estates, rural sites and factory floors with poor signal are normal here. If the app can't reach the server, the clock-in doesn't happen.

**Recommendation:** queue the clock action on the phone with the device time and the GPS reading, send it when back online, and mark it `offline_synced` so an admin can review it. The server still decides the verdict.

## 3. Leave: the logic is sound, but local practice isn't built in

The engine handles accrual, carry-forward, half-days, holidays and configurable weekends, and approved requests are the source of truth. That's good. But a Sri Lankan HR manager will immediately ask for these:

| Missing | Why it matters here |
|---|---|
| **Short leave** (typically 2 per month, about 1.5 hours each) | Near-universal company practice; currently has to be logged as a half-day or as lateness |
| **Statutory defaults** under the Shop & Office Employees Act: 14 days annual, 7 days casual | Clients expect these pre-filled, not built from scratch |
| **First-year annual leave rule** (entitlement depends on the quarter the person joined) | Monthly accrual from the join date doesn't match the statutory method *(verify which applies per Act / Wages Board)* |
| **Maternity leave** (84 working days *(verify)*) and paternity leave if company policy | Statutory; needs its own leave type with job-protection tracking |
| **Lieu leave** for working on a Poya or public holiday | Very common; links attendance on holidays to a leave credit |
| **Built-in public / bank / mercantile holiday calendar, including Poya days** | Today the admin types every holiday in. The three categories apply to different sectors, and the Government publishes the calendar each year |
| **Medical leave with certificate upload** | Standard practice |

## 4. Payroll: this is where I would raise a red flag

The engineering is careful: money is stored in integer cents, progressive tax bands are applied correctly, EPF is charged only on EPF-liable allowances, and a finalised pay run can't be changed. **But HR consultants judge payroll on compliance and outputs, not arithmetic.**

### 4.1 Calculation issues
- **Overtime is calculated automatically from clocked hours over the daily standard, without approval** (`overtimeHoursIn` in [convex/payroll.ts](../convex/payroll.ts)). Staff who stay late to catch a bus, or forget to clock out, become a wage liability. In Sri Lanka overtime needs prior approval, and the hours it's measured against depend on the employee's shift and day of the week, not one company-wide figure.
- **Overtime eligibility:** executive and managerial staff are usually not entitled to overtime. There's no per-employee setting for this.
- **Overtime rate basis:** the hourly rate is worked out from basic pay only, using working days per month × hours per day. Depending on the Act or Wages Board, the divisor and the components included (for example the Budgetary Relief Allowance) differ *(verify per client sector)*.
- **The definition of earnings for EPF** under the Act is broader than *basic + allowances you tick*. The per-allowance setting is right, but the defaults must come from someone who knows the Act.
- **No minimum-wage check** (National Minimum Wage Act; rates are revised by budget *(verify current)*).
- **No gratuity** (Payment of Gratuity Act: half a month's final salary per year of service, after 5 years). A gratuity liability report is a standard year-end request from auditors.
- **Tax is zero until tax bands are entered.** That's honest, but it means the payslip is incomplete by default. The APIT tables changed in April 2025 *(verify)*, and clients expect them pre-loaded and kept up to date by the vendor.
- **No salary advances, loans or staff welfare deductions** as recurring items. Every SME has these.

### 4.2 Missing outputs (this decides whether anyone buys it)
A Sri Lankan payroll officer needs, every month:
1. **EPF C-Form** (and the CBSL online return format)
2. **ETF R4 / contribution return**
3. **APIT monthly schedule**, plus the annual T-10 certificates for employees
4. **Bank salary transfer file** (SLIPS / CEFT format for the client's bank)
5. **Payslips** as PDFs, printable or sent by SMS or WhatsApp
6. **Payroll summary and journal** for the accountant

**None of these exist.** Without them the payroll module creates work instead of saving it, because the officer still has to rebuild everything in Excel.

> [!WARNING]
> Until a qualified payroll specialist has reviewed the formulas and the outputs above have been built, I would label payroll **"payroll preview (not for statutory filing)"** or switch it off for paying customers. One wrong EPF filing harms the product's reputation more than not having payroll at all.

## 5. Data protection and trust

- **Personal Data Protection Act No. 9 of 2022:** GPS readings and employee records are personal data. The client needs a **privacy notice shown inside the app at first launch**, a written legal basis, and a **retention policy** (for example, delete raw coordinates after N months and keep only the verdict). None of this is in the app yet.
- **Data location:** Convex and Clerk store data outside Sri Lanka. Larger clients, banks and BOI companies will ask about this. Have a clear one-page answer ready.
- **Audit log:** it exists, which is good. Show admins *who changed what* in the UI. An audit log nobody can see doesn't help in a dispute.

## 6. Strategy: the honest uncomfortable part

Your own PRD argued that **simplicity and price are the differentiator**, and that copying Gallery HR's feature list would rebuild a bloated HR system. Having read the code, I agree with the original PRD:

- Attendance is **deep and careful**.
- Leave is **half-built**, and payroll **looks complete but isn't compliant**.
- Every half-finished module becomes a support burden and a sales objection ("your payroll doesn't do the C-Form?").

Established local payroll and HR vendors already provide statutory reports. You can't beat them on payroll in the near term, but you can beat them on **field attendance on a phone, at LKR 1,000 a month.**

## 7. Recommended roadmap (in priority order)

| # | Do this | Why |
|---|---|---|
| 1 | Login by phone number with SMS code, plus Sinhala/Tamil UI | Without it, most workers can't use the app |
| 2 | Shift templates and rosters, including night shifts | Lateness and overtime are wrong without them |
| 3 | Offline clock-in queue (marked `offline_synced` for review) | Real-world signal problems |
| 4 | Kiosk mode and fingerprint-machine import | Office plus field staff in one report; competes with existing machines |
| 5 | Monthly attendance report in the format payroll officers already use (days present, late minutes, short leave, overtime by approval) | The real "time saved" story; it feeds *their* payroll |
| 6 | Sri Lankan leave pack: short leave, lieu leave, maternity, statutory defaults, built-in Poya/public/mercantile calendar | Removes setup friction |
| 7 | Overtime pre-approval workflow | Stops wage liability from accidental hours |
| 8 | PDPA privacy notice, retention policy, visible audit trail | Required for larger clients |
| 9 | *Only then:* payroll with EPF C-Form, ETF, APIT, bank file and gratuity, reviewed by a qualified payroll specialist | Payroll only becomes sellable once it produces these outputs |

## 8. How I'd pitch it to a client today

> "If you have staff who work away from your office (reps, crews, guards, branch staff), this gives you a verified, tamper-flagged attendance log on their phones for the price of a lunch per month. Keep your current payroll for now; export the attendance report into it."

That pitch is honest, it's easy to defend, and it sells today. The broader "full HR system" pitch doesn't yet.
