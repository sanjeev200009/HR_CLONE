# Two app versions: one product, two styles

> [!IMPORTANT]
> **Same backend, same rules, same accuracy.** Both versions call the same Convex functions, show the same data, apply the same verification and permission checks, and send notifications at the same moments. Only **look, wording, motion and decoration** differ. That's enforced in the code (section 8), so the two versions can't quietly drift apart in behaviour.

## 1. The two versions

| | 🌈 **Modern & Engaging** ("Vibe") | 🏢 **Professional** ("Classic") |
|---|---|---|
| Best fit | Retail, hospitality, startups, BPO, younger teams, field sales | Banks, law/audit firms, manufacturing head offices, BOI exporters, government suppliers |
| Feeling | Friendly, encouraging, a bit of fun | Calm, precise, trustworthy |
| Wording | Second person, warm, short, light emoji | Neutral, formal, no emoji |
| Visuals | Illustrated stickers, gradients on hero cards, animations on achievements | Plain surfaces, thin dividers, data-dense tables |
| AI assistant | Has a name and personality ("Kiri" 🐘) | Unnamed "Assistant"; formal answers |
| Engagement | Gentle badges, celebrations, warm greetings | None, apart from formal greetings |
| Notifications | Same timing and content, friendlier phrasing | Same timing and content, formal phrasing |

### Who chooses
- **Company admin** sets the default in Settings (`organizations.experience`).
- Optional **"Let employees choose"** switch (`organizations.allowExperienceOverride`). If on, each employee can switch in their profile (`members.experiencePref`).
- **Payslips, legal letters, statutory forms and disciplinary notices always use the Professional style**, whatever the setting. Legal documents must not contain stickers.

---

## 2. Colours and fonts

The current palette (lilac `#C9C0F2`, butter `#FBE5A2` on `#F4F1F8`, in [src/ui.tsx](../src/ui.tsx#L12-L45) and [web/app/globals.css](../web/app/globals.css#L18-L50)) is already closer to the Engaging version. It becomes Engaging's base, and Professional gets its own palette.

| Element | Engaging | Professional |
|---|---|---|
| Background | `#F4F1F8` warm lilac | `#F7F8FA` cool off-white |
| Cards | `#FFFFFF`, radius 20–24, soft shadow | `#FFFFFF`, radius 8, 1px border `#E3E6EB`, no shadow |
| Main text | `#141318` | `#111827` |
| Secondary text | `#6E6880` | `#5B6472` |
| Main colour | Lilac `#C9C0F2` / ink `#4A3F86` | Navy `#1F3A5F` / tint `#E8EEF6` |
| Second colour | Butter `#FBE5A2` | none (one colour only) |
| Highlight gradient | `#C9C0F2 → #FBE5A2` on hero card only | not used |
| Success / warning / error | `#2F7D5B` / `#9A6B12` / `#B4384A` (same in both, so status always means the same thing) | same |
| Font | Inter / Noto Sans Sinhala / Noto Sans Tamil; headings 600, big sizes (32/24) | Same fonts; headings 600, smaller (24/18); more table use |
| Numbers | Fixed-width digits (both) | Fixed-width digits (both) |
| Icons | Rounded, filled, two-tone + stickers | Thin outline icons, single colour |
| Spacing | Roomy (22 px screen padding) | Compact (16 px), denser lists |
| Animation | Springy, 200–350 ms, celebrations allowed | Subtle fades, 120–180 ms, no celebrations |

> [!NOTE]
> Status colours and status labels are **identical** in both versions. A `verified` clock-in is the same green with the same text in both. Accuracy information is never styled differently.

---

## 3. Decoration rules (Engaging only)

| Element | Where | Rules |
|---|---|---|
| **Stickers** (e.g. a small elephant, coffee cup, sun, rain cloud, tea cup, party popper) | Empty states, greetings, achievements, onboarding | One per screen at most; never on error, warning or money screens |
| **Emoji** | Greetings, confirmations, notifications | At most 1 per message; never in amounts, legal text, or bad news (rejections, pay deductions) |
| **Short tips** | Under section titles | One line, helpful (e.g. "Tip: apply 2 days ahead and it's usually auto-approved") |
| **Celebrations** (confetti / animation) | First clock-in, work anniversary, leave approved, payslip ready | Once per event; respect "reduce motion"; off on Poya/mourning days |
| **Badges** | Profile | Positive only (see section 6) |
| **Weather / time greeting** | Clock screen | "Good morning, Nimal ☀️", or "Rainy morning, drive safe 🌧️" from the weather forecast |

Professional replaces each of these with **nothing** (or plain text). It doesn't swap in a different decoration; the space simply closes up.

---

## 4. Main screens side by side

### 4.1 Mobile: Clock screen (the most important screen)

```text
🌈 ENGAGING
┌──────────────────────────────────┐
│ Good morning, Nimal ☀️            │
│ Tue 15 Dec · Shift 08:30–17:30   │
│                                  │
│ ╭──────────────────────────────╮ │
│ │  [gradient lilac→butter]     │ │
│ │     08:27:14                 │ │
│ │  📍 Main Office · 42 m away  │ │
│ │  ✅ You're inside the zone   │ │
│ ╰──────────────────────────────╯ │
│                                  │
│      ┌────────────────────┐      │
│      │  👆  Clock in      │      │
│      └────────────────────┘      │
│                                  │
│ 🔥 12 on-time days this month    │
│ 🌴 Casual leave left: 4 days     │
│                                  │
│ [🐘 Ask Kiri anything…]          │
│ (Clock)(Hours)(Leave)(Pay)(Team) │
└──────────────────────────────────┘
```

```text
🏢 PROFESSIONAL
┌──────────────────────────────────┐
│ Nimal Perera                     │
│ Tuesday, 15 December 2026        │
│──────────────────────────────────│
│ Current time         08:27:14    │
│ Shift                08:30–17:30 │
│ Workplace            Main Office │
│ Location check  ● Within area    │
│                      (42 m)      │
│──────────────────────────────────│
│                                  │
│  ┌────────────────────────────┐  │
│  │          Clock in          │  │
│  └────────────────────────────┘  │
│                                  │
│ This month                       │
│ On-time days     12 / 13         │
│ Casual leave     4.0 days        │
│                                  │
│ [ Assistant ]                    │
│  Clock  Hours  Leave  Pay  Team  │
└──────────────────────────────────┘
```

**After clocking in:**
- Engaging: a springy check animation, then *"You're in! ✅ Have a great day, Nimal."* A small sticker if it's an achievement (e.g. first clock-in).
- Professional: an inline confirmation *"Clocked in at 08:27. Location verified."* plus the same status pill.

### 4.2 Mobile: Leave

| Part | Engaging | Professional |
|---|---|---|
| Balances | Coloured rings for each leave type, with emoji labels (🌴 Annual, ☕ Casual, 🩺 Medical) | Table: Type · Entitled · Used · Pending · Available |
| Apply | Step by step: pick dates on a calendar → AI suggestion "Tue is a Poya, you only need 1 day 😉" → reason → send | One form; the same Poya note shown as plain text: "15 Dec is a public holiday; 1 day will be deducted." |
| Empty state | Hammock sticker + "No leave yet. Remember to rest too 🌿" | "No leave requests." |
| Approved | Confetti + "Approved! Enjoy your break 🎉" | "Your request for 22–23 Dec has been approved by S. Fernando." |

### 4.3 Mobile: Pay
**Always formal in both versions** (it's money). Engaging can add only a friendly heading ("Your December payslip is here 💰") and an AI explanation in friendly wording. The figures, layout and PDF are identical.

### 4.4 Web dashboard: "Who is in"

| Part | Engaging | Professional |
|---|---|---|
| Header | "Morning, Sanduni 👋 23 of 28 are in. 2 running late." | "Attendance overview: 15 Dec 2026" |
| Summary cards | Big numbers with small illustrations; soft gradient on the main card | Four plain number cards: In · Not in · Late · Missing clock-out |
| Exceptions | Friendly cards: "⚠️ 3 things need you" with one-tap fixes | Table "Exceptions (3)" with action buttons |
| AI brief | Chat-style bubble from Kiri | A panel headed "Daily summary", bullet points |
| Charts | Rounded bars, lilac/butter | Thin bars, navy shades |

### 4.5 Web: Payroll, settings, reports
Both versions use a **near-identical professional layout**. Engaging only changes the page greeting and empty states. Finance screens should look serious in both.

---

## 5. Side-by-side wording

Every key below exists in both versions (plus Sinhala and Tamil). Placeholders like `{name}` are filled in from data.

| Key | 🌈 Engaging | 🏢 Professional |
|---|---|---|
| `clock.greeting.morning` | Good morning, {name} ☀️ | Good morning, {name} |
| `clock.in.success.verified` | You're in! ✅ Have a great day. | Clocked in at {time}. Location verified. |
| `clock.in.success.late` | You're in. A little late today ({mins} min), no stress, it happens 🙂 | Clocked in at {time}, {mins} minutes after shift start. |
| `clock.in.outOfRange` | Hmm, you seem {dist} away from {workplace} 📍 We've saved it, your admin will take a look. | Location is {dist} outside {workplace}. The record has been saved and flagged for review. |
| `clock.in.noLocation` | We couldn't get your location 📡 Your clock-in is saved, so turn on GPS next time to get verified. | Location unavailable. Clock-in recorded without verification. |
| `clock.in.mocked` | Something looks off with your location 🤔 It's been saved for your admin to check. | The device reported a simulated location. The record has been flagged. |
| `clock.in.lowAccuracy` | GPS signal is weak right now 🛰️ Try stepping near a window. | GPS accuracy ({acc} m) is below the required level. |
| `clock.out.success` | Clocked out 👋 You worked {hours} today. Rest well! | Clocked out at {time}. Hours worked today: {hours}. |
| `clock.alreadyIn` | You're already clocked in 😊 | You are already clocked in. |
| `clock.offlineQueued` | No signal? No problem 📶 We'll sync as soon as you're back online. | Offline. The record will be submitted when the connection is restored. |
| `reminder.missedClockOut` | Still at work, {name}? 🕔 Tap to clock out, or tell us when you left. | You have not clocked out today. Please clock out or submit your departure time. |
| `reminder.missedClockIn` | Running late or on leave today? Let us know 🙏 | No clock-in recorded for today's shift. Please clock in or apply for leave. |
| `reminder.shiftSoon` | Your shift starts in 15 min ⏰ | Your shift begins at {time}. |
| `leave.submitted` | Request sent 🚀 {approver} will get back to you soon. | Leave request submitted to {approver}. |
| `leave.autoApproved` | Auto-approved! 🎉 Enjoy your day off. | Your leave request has been approved automatically under company policy. |
| `leave.approved` | Approved! 🌴 Enjoy {dates}. | Your leave for {dates} has been approved. |
| `leave.rejected` | Your leave for {dates} wasn't approved. Note from {approver}: "{note}" | Your leave request for {dates} was not approved. Reason: {note} |
| `leave.balanceLow` | Heads up: only {n} casual days left this year ☕ | Remaining casual leave: {n} days. |
| `timesheet.ready` | Your week is ready to review 📋 Looks good? Tap to submit. | Your timesheet for the week of {week} is ready for review. |
| `payslip.ready` | Your {month} payslip is here 💰 | Your payslip for {month} is available. |
| `payslip.explain.lower` | Your pay is lower this month because of {reasons}. Tap for the full breakdown. | Net pay decreased due to: {reasons}. |
| `correction.approved` | Fixed ✅ Your {date} record has been updated. | Your correction for {date} has been approved. |
| `correction.suggested` | Looks like you left around {time} yesterday. Is that right? 👍 / ✏️ | Suggested departure time for {date}: {time}. Confirm or edit. |
| `anniversary` | Happy {n}-year work anniversary, {name}! 🎂 Thanks for being awesome. | Congratulations on completing {n} years with {org}. |
| `birthday` | Happy birthday, {name}! 🎉 | Best wishes on your birthday, {name}. |
| `holiday.poya` | Today is {poyaName} Poya. Wishing you a peaceful day 🪷 *(no confetti)* | {poyaName} Poya day: public holiday. |
| `newyear.avurudu` | සුභ අලුත් අවුරුද්දක් වේවා! (Happy New Year) Wishing you a joyful Avurudu 🌸 | Wishing you a happy Sinhala and Tamil New Year. |
| `empty.history` | Nothing here yet. Your first clock-in will show up here ✨ | No attendance records. |
| `error.generic` | Oops, something went wrong on our side 😕 Please try again. | An error occurred. Please try again. |
| `error.notMember` | We can't find your company yet 🔎 Ask HR to add this phone number. | This account is not registered with an organisation. Contact your HR administrator. |
| `admin.dashboard.greeting` | Morning, {name} 👋 {in} of {total} are in. | Attendance overview: {date} |
| `admin.exceptions.header` | {n} things need you ⚡ | Exceptions requiring action ({n}) |
| `admin.allClear` | All clear! Nothing to review 🎉 | No pending items. |

---

## 6. Engagement rules (Engaging only, and never punishing)

> [!WARNING]
> Attendance gamification can easily become unfair: a punctuality streak broken by dengue fever or maternity leave punishes the person who was rightly absent. These rules aren't optional.

1. **Approved leave, holidays and medical leave never break a streak.** Streaks count *working days attended on time* and skip anything that isn't a working day for that person.
2. **No public leaderboards** for attendance or punctuality. Badges are visible only to the employee (and optionally on their profile, if they choose).
3. **Badges reward helpful habits, not hours worked**: "Planner 📅" (leave requested ahead), "Verified pro ✅" (10 verified clock-ins in a row), "Team player 🤝" (gave feedback), "First week 🌱". **No badge for overtime.**
4. **Never decrease or take away** a badge. Nothing is lost.
5. Companies can turn badges off entirely while staying in Engaging mode.

---

## 7. The AI assistant in each version

| | 🐘 Kiri (Engaging) | Assistant (Professional) |
|---|---|---|
| Name and avatar | "Kiri", a friendly elephant sticker | "Assistant", a simple glyph |
| Tone | Warm, short, light emoji, can mix Sinhala/Tamil with English | Formal, complete sentences, no emoji |
| Example: "How much leave do I have?" | "You've got 4 casual ☕ and 9 annual 🌴 days left. Want to plan something?" | "Your remaining leave: Casual 4.0 days, Annual 9.0 days." |
| Example: "Why is my salary low?" | "Two things this month: 2 unpaid days (–Rs 4,600) and your loan instalment (–Rs 5,000). Want the full payslip?" | "Net pay was reduced by: unpaid leave, 2 days (Rs 4,600); loan instalment (Rs 5,000)." |
| Actions | Same tools, same confirmation step, same permission checks | Same |
| Limits | Same: never decides discipline, only sees the user's own data or data they're allowed to see | Same |

Tone is applied through a **style setting in the assistant's instructions** (`tone: engaging | professional`), not separate models or separate tools, so what the assistant can do is identical.

---

## 8. Build plan: one design layer

### 8.1 Where it lives
All three parts (server, mobile, web) already import from `convex/`, so the shared design layer goes there. Server notifications, emails and both UIs then read from **one source**.

```text
convex/lib/experience/
  types.ts            Experience = "engaging" | "professional"; Lang = "en" | "si" | "ta"
  tokens.ts           colours, radii, spacing, motion for each version
  copy/
    keys.ts           list of every wording key (one list, type-checked)
    en.engaging.ts    Record<CopyKey, string>
    en.professional.ts
    si.engaging.ts  si.professional.ts
    ta.engaging.ts  ta.professional.ts
  render.ts           t(key, {exp, lang, vars}): wording lookup + placeholder fill
  decor.ts            which stickers/emoji/celebrations are allowed for each key + version
  calendar.ts         festival / Poya behaviour (no confetti on Poya, etc.)
```

### 8.2 Data changes
```ts
// organizations
experience: v.optional(v.union(v.literal("engaging"), v.literal("professional"))), // default "professional"
allowExperienceOverride: v.optional(v.boolean()),
defaultLang: v.optional(v.union(v.literal("en"), v.literal("si"), v.literal("ta"))),
// members
experiencePref: v.optional(v.union(v.literal("engaging"), v.literal("professional"))),
langPref: v.optional(v.union(v.literal("en"), v.literal("si"), v.literal("ta"))),
```
`members.me` returns the **resolved** `experience` and `lang`, so neither UI works it out on its own.

### 8.3 Mobile (Expo)
- `src/experience/ExperienceProvider.tsx`: reads the resolved values from `members.me`; provides `useExp()` → `{ exp, lang, t, tokens }`.
- Replace the fixed `c` / `s` in [src/ui.tsx](../src/ui.tsx) with `makeStyles(tokens)`, cached per version.
- `<Decor k="clock.in.success.verified" />`: shows a sticker/animation in Engaging, nothing in Professional.
- `<Celebrate event="leave.approved" />`: animation in Engaging; respects reduce-motion and Poya days.
- All text goes through `t()`; hard-coded text is blocked by a lint rule.

### 8.4 Web (Next.js)
- `data-exp="engaging|professional"` on `<html>`; two CSS variable blocks in [web/app/globals.css](../web/app/globals.css) (the current `:root` values become `[data-exp="engaging"]`; add a `[data-exp="professional"]` block).
- [web/app/components/Shell.tsx](../web/app/components/Shell.tsx) puts `exp/lang` into the existing org context next to `orgId`.
- Same `<Decor>` / `t()` approach as mobile.
- Settings page: version picker with a **live preview** of both versions, plus the "let employees choose" switch.

### 8.5 Server (notifications, email, AI)
- [convex/push.ts](../convex/push.ts) and [convex/email.ts](../convex/email.ts) stop hard-coding wording and call `t(key, { exp, lang, vars })` using the recipient's resolved settings.
- **The decision to notify (and when) stays outside the wording layer**, so both versions notify at exactly the same moments.
- Legal outputs (payslip PDF, letters, statutory forms) call `t(key, { exp: "professional" })` regardless of the setting.

### 8.6 Tests that guarantee both versions match
| Test | Guarantees |
|---|---|
| **Wording completeness** | Every `CopyKey` exists in all 6 wording files; placeholders like `{name}` match across variants |
| **No emoji in Professional** | A pattern test fails if any Professional string contains emoji |
| **Legal docs always Professional** | Payslip/letter rendering ignores the setting |
| **Same behaviour** | Run the existing 143 tests under both settings; results must be identical (wording is the only difference) |
| **Notification timing the same** | The reminder sweep produces the same recipients/times under both versions |
| **Snapshots** | Clock, Leave and Dashboard screens rendered in both versions × 3 languages |

### 8.7 Accessibility (both versions)
- Text contrast ≥ 4.5:1 (check the lilac/butter tints in Engaging; use the darker ink colours for text on tints).
- Every emoji/sticker is decorative (`accessibilityElementsHidden`); the meaning is always in the text.
- "Reduce motion" turns off celebrations; Professional is already minimal.
- Sinhala/Tamil text runs ~30% longer: buttons wrap instead of cutting text off (worth a stress test of long labels).

### 8.8 Sri Lankan festivals and sensitivity
| Occasion | Engaging | Professional |
|---|---|---|
| Poya days | Calm greeting 🪷, no confetti, no badges | Plain holiday notice |
| Avurudu (April) | Festive greeting in Sinhala & Tamil, light theme accent 🌸 | Formal greeting |
| Vesak, Thai Pongal, Deepavali, Ramazan, Christmas | Respectful greeting for the relevant day; the company picks which to show | Formal greeting, optional |
| National mourning days | **All decoration off automatically** (admin switch) | No change |

---

## 9. Order of work

| Step | What | Effort |
|---|---|---|
| 1 | Design layer in `convex/lib/experience/`: types, colour sets, wording keys, `t()`, completeness tests | 2–3 days |
| 2 | Data fields + `members.me` resolution + Settings picker with preview | 1–2 days |
| 3 | Mobile: provider, styles from tokens, move all text to `t()`, `<Decor>`/`<Celebrate>` | 4–6 days |
| 4 | Web: `data-exp` variable sets, Shell context, move text to `t()` | 3–5 days |
| 5 | Server: push/email through `t()`, legal docs forced to Professional | 1–2 days |
| 6 | Sinhala & Tamil wording (native-speaker review) | 3–5 days (needs translators) |
| 7 | Sticker/animation pack for Engaging (illustrator or AI-generated, then curated) | 3–4 days |
| 8 | Accessibility + snapshot tests in both versions × 3 languages | 2 days |

Total: **about 3–4 weeks** for both versions on the current features. Automation and AI features from [automation-ai-analysis.md](./automation-ai-analysis.md) then automatically work in both versions, because they use the same `t()` wording layer.
