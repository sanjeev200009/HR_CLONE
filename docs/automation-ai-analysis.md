# AttendanceHR: automation, tracking and AI analysis

> [!NOTE]
> This builds on [hr-consultant-review.md](./hr-consultant-review.md). Items marked **[exists]** are already in the code. Items marked *(verify)* involve Sri Lankan legal rules or rates that change with budgets and gazettes; confirm them with a payroll specialist.

## 0. The principle behind every recommendation

**Automate preparing the work, not making HR decisions.** The system should collect the data, check it and draft the result, then a person approves anything that affects pay, discipline or someone's legal rights. That keeps the product defensible under Sri Lanka's Personal Data Protection Act (Act No. 9 of 2022) and in front of a labour tribunal. It also matches where AI is today: very good at drafting and spotting problems, not trustworthy enough to decide on its own.

```mermaid
flowchart LR
  A["Capture<br/>(clock-ins, leave, receipts)"] --> B["Check<br/>(rules, unusual patterns)"]
  B --> C["Draft<br/>(timesheets, payroll, letters)"]
  C --> D{"Person approves"}
  D -->|approve| E["Act<br/>(file, pay, notify)"]
  D -->|reject / edit| C
  E --> F["Audit log"]
```

---

## 1. Where the manual work is today

What an SME's HR/admin person does each month, and how much of it this approach removes:

| Task | Hours/month today (30-person SME) | Automatable | How |
|---|---|---|---|
| Collecting attendance (fingerprint machine export plus paper sheets for field staff) | 6–10 | ~90% | One feed: phone clock-ins + kiosk + fingerprint-machine import |
| Chasing missing clock-ins/outs | 3–5 | ~70% | Smart reminders + suggested corrections the employee confirms |
| Calculating late minutes / short leave / overtime | 4–6 | ~95% | Rules engine that knows each person's shift |
| Leave forms, balance checks, approvals | 3–5 | ~80% | Requests in the app, auto-approve rules, cover check |
| Building the monthly attendance sheet for payroll | 3–4 | ~100% | Generated automatically and locked when approved |
| Payroll calculation + EPF/ETF/APIT forms + bank file | 6–12 | ~85% | Draft pay run + statutory files, approved by a person |
| Answering "what's my balance / why is my pay lower?" | 3–6 | ~70% | AI assistant answering from the person's own data |
| Letters (confirmation, service certificate, warnings) | 2–4 | ~80% | Templates + AI draft + approval |
| Tracking expiring documents, probation end dates, contracts | 1–3 | ~100% | Compliance calendar with reminders |
| **Total** | **~31–55 h** | | **Target: under 8 h/month of review only** |

That reduction (around 25–45 hours saved a month) is the sales pitch. For a business owner who does HR personally, it's roughly a week of work every month.

---

## 2. Automation across an employee's time with the company

### 2.1 Hiring and onboarding

| Automation | Detail | Priority |
|---|---|---|
| **Bulk import from Excel/CSV** with AI column matching | Upload any spreadsheet; AI maps "Emp No / NIC / Mobile / Designation" to fields and flags duplicates and bad NIC numbers | High |
| **Invite by SMS / WhatsApp** | The invite link logs the person in with a one-time code on their phone number; no email needed | High |
| **Workplace auto-assigned** | Suggest the nearest workplace or the one their department uses | Medium |
| **Leave balances set automatically** | Leave entitlement worked out from the joining date and the company's rules **[exists in part, as monthly accrual]** | High |
| **Onboarding checklist** | NIC copy, bank details, EPF number, emergency contact, signed contract; reminders until complete | Medium |
| **Data extracted from documents** | Photograph the NIC / bank passbook → fields filled in, a person confirms | Medium |
| **Probation tracking** | Auto-reminder to the manager 2 weeks before probation ends, with a confirmation-letter draft | High |

### 2.2 Daily attendance

| Automation | Detail | Priority |
|---|---|---|
| **Shift-aware rules** | Each person's shift decides what counts as late, short leave and overtime (fixes the "one shift per company" problem) | Critical |
| **Pre-shift nudge** | "Your shift starts in 15 min" only when needed, e.g. first day on a new roster | Medium |
| **Missed clock-in detection** | Shift started + 30 min, no clock-in, no approved leave → ask the employee (*"Running late or on leave?"*), then alert the supervisor | High |
| **Missed clock-out with a suggested time** | **[reminder exists]**. Add: suggest a clock-out time from the usual pattern and shift end; the employee confirms → a correction is created automatically for admin approval | High |
| **Auto-detect a holiday worked → lieu leave credit** | Clocked in on a Poya/public holiday → lieu leave credit proposed | Medium |
| **Short leave worked out automatically** | Late arrival within the short-leave limit → deducted from short-leave balance instead of flagged as late (company policy setting) | High |
| **Overtime pre-approval** | Overtime counts only when there's an approved overtime request **or** a supervisor approves it after the fact; unapproved extra time is flagged, never paid automatically | Critical |
| **Offline clock-in sync** | Queue on the phone, send when online, server re-checks, marked `offline_synced` | High |

### 2.3 Leave

| Automation | Detail |
|---|---|
| **Auto-approve rules** | e.g. "Casual leave of 1 day or less, requested 24 h+ ahead, team cover ≥ 70% → auto-approve". Rules set per leave type |
| **Cover / conflict check** | Warn the approver: "3 of 5 cashiers already off on 14 April" |
| **Holiday calendar load** | Sri Lankan public / bank / mercantile holidays (including Poya days) loaded every year from a vendor-maintained calendar; the admin only confirms |
| **Medical certificate check** | Photograph the certificate → AI reads the dates, doctor and registration number; mismatch flagged |
| **Leave year-end close** | Carry-forward worked out, excess expired, and a notice sent to the employee **[carry-forward logic exists]** |
| **Return-to-work** | After 3+ days of medical leave, prompt a return-to-work confirmation |

### 2.4 Timesheets **[exists: weekly submit/approve]**
- **Auto-filled and auto-submitted**: the timesheet is built from attendance, sent to the employee on Friday, and auto-submitted Monday 10:00 if untouched (configurable).
- **Bulk-approve clean timesheets**: those with no exceptions are approved in one click; the reviewer only sees the exceptions.
- **Time by project/client** (optional): field staff tag a visit to a client or job, which supports client billing for security, cleaning and installation firms.

### 2.5 Payroll (only after the compliance review)

| Step | Automated | Person |
|---|---|---|
| Lock the attendance period | Auto on the 1st (configurable) | Admin can unlock with a reason |
| Pull in unpaid leave, overtime, late deductions, loans, advances | Auto | — |
| **Change check vs last month** | "Nimal's net pay is 38% lower: 4 unpaid leave days + loan instalment" | Reviews only the flagged lines |
| Gratuity liability, minimum-wage check | Auto | — |
| Payslips (PDF, Sinhala/Tamil/English) | Auto | Approves the run |
| EPF C-Form, ETF return, APIT schedule, bank salary transfer file | Auto | Downloads / uploads |
| **Filing calendar** | Reminders before the EPF/ETF and APIT due dates *(verify current dates)* | — |
| Payslips sent | In the app + SMS/WhatsApp notice | — |

### 2.6 Performance, engagement and records
- **Monthly pulse check (2 questions)**: anonymous, aggregated, never shown below a group of 5 people.
- **Work anniversaries and birthdays**: auto greetings (style per app version; see the design spec).
- **Expiry tracking**: driving licences (drivers), security guard licences, health certificates (food handlers), visas (expat staff), equipment certificates.
- **Feedback nudges** **[feedback exists]**: a quarterly prompt to managers to give one piece of feedback per report.

### 2.7 Leaving the company
- Offboarding checklist: return equipment, revoke access, hand over work.
- **Final settlement draft**: pro-rata salary, leave encashment (per policy), gratuity if 5+ years *(verify)*, deductions.
- **Service certificate** auto-drafted from records.
- App access revoked automatically on the last day (set `isActive=false` by schedule).

### 2.8 Platform owner (you)
- Automatic trial → paid reminders, failed-payment retries, suspend on expiry **[suspension exists]**.
- **Account health score**: active-user %, clock-in rate, open exceptions → reach out to companies at risk of cancelling.
- Automatic usage reports to sales/support.

---

## 3. What else to track

> [!IMPORTANT]
> The product's promise is **no continuous tracking**. Every addition below is captured **only when the user does something** (opening a visit, taking a break, submitting a claim). Keep that promise; it's a selling point and a legal protection.

| New tracking | What's captured | Who benefits |
|---|---|---|
| **Breaks** | Break start/end (optional, policy-driven) | Factories, retail; correct paid hours |
| **Field visits** | Check-in/out at a client location, with GPS check, notes, photo, signature | Sales reps, merchandisers, technicians, microfinance officers |
| **Distance / travel claims** | Distance calculated **between visit check-in points**, not by tracking the route | Field staff travel claims without arguments |
| **Expense claims** | Receipt photo → AI reads amount, date, vendor; policy limits checked | All |
| **Tasks / job cards** | Assigned job → started → completed, with photo proof | Installation, cleaning, security patrol points |
| **Guard patrol points** | Scan a QR/NFC tag at each patrol point | Security companies (a large Sri Lankan sector) |
| **Overtime requests** | Request → approve → match against actual hours | All |
| **Shift swaps** | Employee proposes, colleague accepts, supervisor approves | Retail, hospitality, healthcare |
| **Equipment issued** | Phone, uniform, tools, laptop; returned at exit | All |
| **Training & certificates** | Completion, expiry dates | Regulated work |
| **Incidents / safety** | Photo + location + description, routed to the safety officer | Factories, construction |
| **Loans & advances** | Balance, instalments, auto-deducted from payroll | Very common in Sri Lanka |
| **Welfare / death donation fund** | Monthly deduction, payouts | Common staff-welfare practice |
| **Wellbeing pulse** | Anonymous score trend | Management |

---

## 4. Making it more accurate: layered verification

The current label ladder (`verified` / `out_of_range` / `low_accuracy` / `no_location` / `suspect_mocked`) **[exists]** is a good base. Add independent checks so one fake signal isn't enough:

| Layer | Stops | Cost | Recommendation |
|---|---|---|---|
| GPS + accuracy + fake-location flag | Basic GPS spoofing | Already built | Keep |
| **Play Integrity API** (Android) | Rooted / tampered phones, modified apps | Free | Build next (already planned) |
| **Wi-Fi network match** | Fake location while not on the office Wi-Fi | Free | Strong check for office sites; register the office access points' IDs per workplace |
| **Selfie with live-person check** | Colleagues clocking in for each other | On-device ML (free) or API | **Optional per company**; store only a match score, not the photo, after 30 days |
| **Rotating QR at kiosk** | Remote clock-in | Low | For sites with a gate tablet |
| **Geofence shapes + several workplaces per person** | Wrong verdicts for big sites or staff covering several branches | Low | Draw shapes; allow a list of workplaces per member |
| **Pattern check** | Recurring suspicious patterns (same phone used by 2 people, identical coordinates every day, impossible travel speed) | Server-side | Flags only, no automatic penalty |
| **Device binding** | Account shared across phones | Low | Alert when a new device is used; admin approves |
| **Trusted server time** | Phone clock changed | Built | Keep; for offline records, compare phone time with the time since boot |

Each record gets a **trust score (0–100)** that combines these layers. Admins see only the records below the company's threshold, which turns "review everything" into "review the 3% that look wrong".

### Accuracy in data and payroll
- **Check data when it's entered**: NIC format (old 9+V / new 12-digit), phone numbers, bank branch codes, EPF numbers.
- **Four-eyes rule**: whoever prepares payroll can't approve it (company setting).
- **Locked periods**: approved attendance and finalised pay runs can't be changed **[pay runs already immutable]**; changes go through a correction with an audit log.
- **Reconciliation dashboard**: attendance days vs leave vs payroll days must match per person; mismatches are listed.

---

## 5. AI: what's realistic now and what makes the product stand out

AI as of late 2026: models can call tools and run multi-step tasks, understand photos, voice and documents together, run small models on the phone itself, handle Sinhala and Tamil far better than before, and work through standard connection protocols such as MCP. Below, each idea is rated for **value** to a Sri Lankan SME and **build effort**.

### 5.1 HR agents (highest value)
Background agents that **prepare work and wait for approval**:

| Agent | What it does | Value | Effort |
|---|---|---|---|
| **Month-end close agent** | On the 1st: gathers exceptions, chases missing approvals by message, drafts the attendance summary and the payroll run, writes a one-page "what's unusual this month" brief for the owner | ★★★★★ | M |
| **Exceptions agent** | Each evening: groups the day's problems (missed clock-outs, out-of-range clock-ins, unapproved overtime), contacts the employee first, then sends the supervisor a short list | ★★★★★ | M |
| **Compliance agent** | Watches due dates, expiring documents, probation ends, gratuity eligibility; drafts the letters | ★★★★ | S |
| **Rostering agent** | Suggests next week's roster from demand, leave, preferences and labour rules (rest hours, maximum overtime); manager edits and publishes | ★★★★ | L |
| **Onboarding agent** | Converses with the new hire on WhatsApp/in the app to collect documents and details | ★★★ | M |

On Convex this maps to: scheduled jobs → background actions → AI call with **narrow, permission-checked tools** (reusing the existing `requireOrgAdmin`-style checks) → results saved as **drafts** that a person approves. The agent must never hold more access than the person it acts for.

### 5.2 Conversational assistant (in the app + WhatsApp + voice)
- Employees ask in **Sinhala, Tamil, English or a mix** (typed or spoken):
  *"මට casual leave කීයක් ඉතුරුද?"* (how much casual leave do I have left?) → balance; *"Apply leave next Monday"* → a prefilled request to confirm; *"Why is my salary less this month?"* → a breakdown of their own payslip.
- Managers ask: *"Who was late more than 3 times this month?"*, *"Approve all clean timesheets"* (with a confirm step).
- **Company handbook Q&A**: answers drawn from the company's own policy documents, with the source cited.
- **WhatsApp Business channel**: many workers live in WhatsApp; clock-in by sending their location to the bot can be a fallback (lower trust score).
- **Voice**: press-to-talk for workers who don't read comfortably.

**Safety rules:** the assistant answers only from data the user is already allowed to see (it goes through the same permission checks); it never decides discipline; every action needs a confirmation tap.

### 5.3 Reading documents (photos and scans)
- Medical certificates, receipts, NIC, bank passbooks, signed contracts → structured fields + confidence score; low confidence goes to a person.
- **Read old paper attendance registers** to migrate a client's history, which helps onboarding a lot.

### 5.4 Insights in plain language
- **Ask your data**: *"Show overtime cost by branch for the last 3 months"* → a chart. The AI writes the query against a **read-only, company-restricted** view.
- **Monthly brief** for the owner (5 bullet points): absence trend, overtime spike, early warnings of people at risk of leaving (see the cautions below), upcoming compliance dates.
- **Payslip explanations** in the employee's language: "Your pay is lower because of 2 unpaid leave days (–Rs 4,600) and your loan instalment (–Rs 5,000)."

### 5.5 Predictions (use with care)
| Prediction | Use | Caution |
|---|---|---|
| Absence forecast (festival seasons, after Poya weekends, monsoon) | Staffing plans | Show at team level only |
| Overtime cost forecast | Budget | — |
| Early warning of an employee leaving | Retention conversations | **High risk**: not shown per person by default; never used for disciplinary or termination decisions |
| Late-arrival patterns | Shift fit (e.g. bus routes) | Suggest shift changes, not penalties |

### 5.6 On-the-phone AI
- Live-person check and selfie match **on the phone** (no images sent to the server).
- Offline Sinhala/Tamil speech-to-text for voice requests where the signal is weak.
- Small on-device models give instant answers to "how much leave do I have?" without a network call (using cached data).

### 5.7 Integrations through standard protocols
- Make AttendanceHR data available to AI tools the owner already uses (e.g. their accountant's AI assistant) through an **MCP server** with company-restricted, read-only access (following BambooHR AI Connectors and Workday's MCP approach). This is a differentiator: "your attendance data works with your AI".
- Exports for local accounting packages and bank formats (Commercial Bank, HNB, Sampath SLIPS, Dialog eZ Cash/Corporate).

### 5.8 2026 market benchmarks worth adopting
From current global leaders (Workday, Rippling, Deel, BambooHR, Deputy, Connecteam, Homebase) and Sri Lankan HRIS competitors (PeoplesHR, Better HR, Blue Lotus 360, PirisaHR, Humanised):
- **Autonomous shift backfilling (Homebase):** when someone calls in sick, the agent finds eligible, available replacements, messages them, and coordinates coverage within manager rules.
- **Conversational shift scheduling (Deputy):** managers type or speak *"Build next week's evening shifts for Kandy"* and review a draft roster that respects rest periods, leave, and overtime limits.
- **Magic paper-to-form + auto-translated announcements (Connecteam):** snap a photo of a paper checklist or slip to turn it into a mobile form; company announcements auto-translate into English, Sinhala, and Tamil.
- **AI micro-training (Connecteam):** turn a short SOP into a 2-minute mobile safety or onboarding module with a quick quiz.
- **Clickable source citations on every AI answer (Rippling):** every number or summary links directly to the underlying attendance or payroll record.
- **Geofence-entry clock-in nudges:** OS-level boundary triggers pop *"You've arrived at Main Office — tap to clock in"* without continuous background tracking.
- **Physics-based server checks:** flag impossible travel speeds, coordinate teleportation, and VPN/proxy anomalies (works on iOS too, where `isMocked` isn't exposed).
- **Unified WhatsApp + voice brain with human handoff:** one AI agent handles both WhatsApp Business messages and inbound voice calls, automatically escalating harassment, distress, or disputes to a human HR manager.
- **Sri Lankan payroll baseline:** EPF C-Form (CBSL format), ETF 3%, APIT (IRD Table 1 primary/secondary + Table 2 lump-sum/bonus, RAMIS-ready), local bank SLIPS files, biometric device sync (ZKTeco), and gratuity tracking (15+ staff rule).

---

## 6. Responsible AI and data protection

| Rule | Implementation |
|---|---|
| **No decision without a person** for pay, discipline, termination or leave rejection | Agents can only create drafts; approval is a separate action by a person |
| **Explainability** | Every flag shows *why* ("out of range by 340 m, accuracy 25 m, Wi-Fi not matched") |
| **Collect the minimum** | Location only on an action; raw coordinates kept N months, then only the verdict is kept |
| **Consent and notice** | First-launch privacy notice in three languages; separate opt-in for face check |
| **No per-person "attrition score"** shown by default | Shown at team level; per-person only with explicit company policy and access logging |
| **AI data handling** | Use AI providers that don't train on customer data; remove names/identity numbers before sending where possible; keep a record of every AI call (inputs/outputs) for audit |
| **Bias checks** | Don't use protected attributes (ethnicity, religion, gender, pregnancy) in any prediction |
| **Positive, not punitive** | Engagement features (streaks, badges) must never penalise sick leave, maternity leave or approved absence |

---

## 7. Smart notifications: a "notification budget"

The current code deliberately sends **one** push ([convex/push.ts](../convex/push.ts#L8-L12)) so people don't turn notifications off. That instinct is right. Instead of dropping it, make it a rule:

- **At most 2 non-urgent pushes per employee per day** (urgent: missed clock-out, approval needed, payslip ready).
- **Group** low-priority items into one daily summary (e.g. 18:00).
- **Quiet hours** (e.g. 21:00–07:00) and **Poya/holiday silence** except urgent messages.
- **Best channel**: push → SMS if the app hasn't been opened in 3 days → WhatsApp (if opted in).
- **Act straight from the notification**: "Clock out now", "Approve", "Snooze".
- **Learns over time**: if someone always clocks out 10 min after a reminder, send the reminder 10 min earlier; if they ignore a type of message, send it less often.
- **Tone follows the app version** (see the design spec); the content and timing are identical in both.

---

## 8. Success measures

| Measure | Baseline (estimate) | Target |
|---|---|---|
| HR admin hours/month on attendance+payroll | 30–55 | under 8 |
| Records needing manual review | 15–25% | under 3% |
| Missed clock-outs resolved without the admin | 0% | over 80% |
| Payroll change-check lines per run | all lines | under 5% of lines |
| Time from month end to approved payroll | 5–7 days | 1 day |
| Employee self-service answers (no HR involved) | 0% | over 70% of questions |
| Employees who open the app each month | — | over 90% |
| Statutory filing on time | — | 100% |

---

## 9. Phased roadmap

```mermaid
flowchart LR
  P1["Phase 1: Foundations<br/>Phone login, shifts,<br/>offline, both app versions,<br/>Sinhala/Tamil"] --> P2["Phase 2: Automation<br/>Exception handling, overtime<br/>pre-approval, leave auto-rules,<br/>holiday calendar, trust score"]
  P2 --> P3["Phase 3: Field and claims<br/>Visits, distance, expenses<br/>with receipt reading, patrol points"]
  P3 --> P4["Phase 4: AI agents<br/>Assistant (app + WhatsApp),<br/>exceptions + month-end agents,<br/>insights in plain language"]
  P4 --> P5["Phase 5: Compliant payroll<br/>EPF/ETF/APIT/bank files,<br/>gratuity, specialist reviewed"]
```

| Phase | Main deliverables | Rough effort |
|---|---|---|
| 1 | Phone login with SMS code, shift templates, offline queue, both app versions (design spec), three languages | 4–6 weeks |
| 2 | Missed clock-in/out handling, overtime approval, short/lieu leave, auto-approve rules, holiday calendar, Play Integrity + Wi-Fi check, trust score | 4–5 weeks |
| 3 | Field visits, distance claims, expense reading, patrol points, kiosk mode, fingerprint-machine import | 5–6 weeks |
| 4 | AI assistant (app → WhatsApp → voice), exceptions agent, month-end agent, owner brief, plain-language insights | 6–8 weeks |
| 5 | Statutory payroll outputs, gratuity, minimum-wage checks, specialist review | 5–7 weeks + review |

The two app versions are designed in [dual-experience-design.md](./dual-experience-design.md).
