# AURA Mobile Design Guidelines (AttendanceHR)

Adapted exclusively from the **AURA design guidelines** (*Whiteboard — a calm workspace*) for the AttendanceHR Expo mobile app (`src/`). All colour, corner, typography, and shadow tokens live in one place: [`src/ui.tsx`](../src/ui.tsx). Never hardcode a hex colour, corner radius, or shadow inside a screen component.

---

## 1. The Four AURA Rules (Applied to Mobile)

1. **One board, one job.** Each tab opens on its main purpose:
   - **Clock** → am I clocked in, and tap once to clock in/out.
   - **Hours** → this week's timesheet and daily history.
   - **Leave** → remaining leave balances first, then request.
   - **Pay** → finalised payslips with itemised breakdown.
   - **Team** → find a colleague or update your own profile.
2. **Hide, don't remove.** Secondary details (full company rules, corrections form, profile editor) stay tucked inside clean drawers/modals or expandable sheets so the main board stays calm.
3. **Talk to it (AURA Guide).** The reading AURA companion sits right on the main board. Employees can ask about company rules (*shift times, grace period, GPS check, missed clock-out, leave, privacy*) or tap quick rule pills to read them immediately. Chat is a helpful shortcut, never the only way.
4. **Show the decision.** Every screen surfaces the answer first (clocked-in status, hours worked, verification badge, remaining leave days, take-home pay) rather than raw data tables.

---

## 2. Colour Tokens (`src/ui.tsx`)

Neutral, near-white boards so status and Career141 green actions stand out cleanly. A status colour is always paired with its soft tint. **AURA colours (`aura1`–`aura4`) are strictly for AI / AURA guide elements only.**

| Group | Token | Hex | Mobile Use |
|---|---|---|---|
| **Canvas & surfaces** | `canvas` | `#F6F7F9` | Page ground behind every screen and board |
| | `surface` | `#FFFFFF` | Floating boards, cards, inputs, floating pill tab bar |
| | `surface2` | `#F3F4F6` | Quiet fills: unselected chips, neutral pills, toolbars |
| | `surface3` | `#ECEEF1` | Pressed / subtle active fills |
| | `border` | `#E7E9ED` | Hairline borders on cards, inputs, and dividers |
| | `borderStrong` | `#D3D7DD` | Emphasised outlines (e.g. AURA prompt frame) |
| **Ink** | `ink` | `#16191D` | Primary text and hero figures |
| | `ink2` | `#4E5862` | Secondary text, subtitles, labels |
| | `ink3` | `#8A939C` | Hints, placeholders, disabled copy |
| | `marker` | `#1F2A37` | Editorial / rule-note heading ink |
| **Brand (Career141 Green)** | `brand` | `#165B42` | Primary buttons (Clock In, Submit, Send), links, active states |
| | `brandStrong` | `#0B3F2C` | Pressed state / Clock Out dark green contrast |
| | `brandSoft` | `#E6F2EC` | Active tab capsule fill, selected chips, verified badges |
| | `brandTint` | `#F2F8F5` | Faint green wash for verified/positive highlight cards |
| | `brandLeaf` | `#3FA34D` | Small accents and live indicator dots |
| **Status** | `info` / `infoSoft` | `#167CA9` / `#EAF7FE` | Information, GPS / location guidance |
| | `warn` / `warnSoft` | `#A8791B` / `#FCF5E3` | Waiting, late, low accuracy, out of range |
| | `danger` / `dangerSoft` | `#D93A31` / `#FDECEB` | Errors, refused, deductions, simulated GPS |
| | `success` / `successSoft` | `#1E8A4C` / `#E5F5EC` | Verified, clocked in, approved |
| | `violet` / `violetSoft` | `#6E4FE8` / `#F0ECFE` | People / role / source labels |
| **Sticky Notes** | `stickyYellow` | `#FFF3B0` | Rules & tips notes (reminders, missed clock-out) |
| | `stickyMint` | `#D9F4E3` | Rules & tips notes (work hours & grace period) |
| | `stickySky` | `#DCEEFB` | Rules & tips notes (GPS & privacy promise) |
| | `stickyPink` | `#FDE1E3` | Rules & tips notes (important notices) |
| | `stickyLilac` | `#ECE5FE` | Rules & tips notes (leave & pay) |
| **AURA (AI only)** | `aura1` / `aura2` / `aura3` / `aura4` | `#8B5CFF` / `#3D6BFF` / `#22D3C5` / `#8CF55A` | AURA AI badge, accent indicator, and AI shadow glow only |
| | `auraNight` | `#0B0B12` | High-contrast AURA badge/header dark surface |

---

## 3. Typography & Scale

- **Product face:** Clean geometric sans (Poppins when bundled, system sans fallback on mobile).
- **Monospace / Tabular figures:** Every clock reading, duration, date, and LKR amount uses `fontVariant: ["tabular-nums"]` so live clocks and tables never jitter.
- **Scale:**
  - **Clock hero:** 54px, Light (`300`), `-2` tracking, tabular-nums
  - **H1 / Greeting:** 30px, Light/SemiBold (`300`–`600`), `-0.6` tracking
  - **H2 / Section:** 18px, Medium/SemiBold (`600`), `-0.2` tracking
  - **KPI / Big figure:** 32px, SemiBold (`600`), `-0.8` tracking, tabular-nums
  - **Body:** 15px, Regular (`400`)
  - **Small / Subtitle:** 13–14px, Regular/Medium (`400`–`500`)
  - **Caption / Pill:** 12px, Medium/SemiBold (`600`), `+0.3` tracking

---

## 4. Shape & Depth

- **Corners (`radius`):** `xs: 6`, `sm: 10`, `md: 16`, `lg: 24`, `xl: 32`, `full: 999`.
  - Main floating boards/cards: `24` (`lg`)
  - Inner panels, inputs, list rows: `16` (`md`)
  - Chips, compact badges: `10` (`sm`) or `999` (`full`)
  - Primary CTA & floating bottom tab bar: `999` (`full`) or `24`–`32`
- **Shadows:** Soft, neutral, low-opacity lift (`#0F171F`) — `shadowCard` for resting boards, `shadowFloat` for the floating pill tab bar and modals, `shadowSticky` for rule sticky notes, and `shadowAura` (`#6B54FF`) strictly on the AURA AI card.

---

## 5. AURA Reading Companion & Rules Guide (`src/AuraGuide.tsx`)

Inspired by the calm companion concept (a friendly reading mascot beside a clean prompt & action card):
- The reading mascot (`assets/aura-guide-mascot.png`) sits alongside the **Ask AURA** card on the Clock screen.
- Employees can type a plain-language question (e.g., *"grace"*, *"late"*, *"gps"*, *"forgot"*, *"leave"*, *"privacy"*) or tap quick rule pills to get an immediate answer populated from their company's **live** Convex rules (`expectedStart`, `expectedEnd`, `graceMinutes`, `minHours`, `maxAccuracyM`, `workplace`, `weekendDays`).
- Tapping **Read rules →** opens the full **Company Rules** modal styled with AURA sticky-note cards, ensuring every employee clearly understands how attendance, GPS privacy, corrections, leave, and pay work.
