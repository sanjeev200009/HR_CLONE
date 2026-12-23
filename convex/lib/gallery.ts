import { isLate, isMissedClockOut, minutesIntoDay, parseHm, workedMs } from "./time";

// Pure Gallery HR domain math — zero Convex imports so Vitest can test every edge case directly.

export const DEFAULT_SHORT_LEAVE_MAX_MIN = 120; // 2 hours (standard Sri Lankan SME cap)
export const DEFAULT_SHORT_LEAVE_MONTHLY_LIMIT = 2; // 2 short leaves per calendar month

/** Validate HH:MM bounds for a short leave and return its duration in minutes. */
export function validateShortLeaveWindow(
  startTime: string,
  endTime: string,
  maxMinutes: number = DEFAULT_SHORT_LEAVE_MAX_MIN,
): number {
  const startMin = parseHm(startTime);
  const endMin = parseHm(endTime);
  if (endMin <= startMin) {
    throw new Error("End time must be after start time");
  }
  const duration = endMin - startMin;
  if (duration < 15) {
    throw new Error("Short leave must be at least 15 minutes");
  }
  if (duration > maxMinutes) {
    throw new Error(`Short leave cannot exceed ${Math.floor(maxMinutes / 60)} hours`);
  }
  return duration;
}

/** Exact minutes arrived late past expectedStart + graceMinutes (0 on weekends/holidays). */
export function lateMinutesFor(
  clockInAt: number,
  org: {
    timezone: string;
    expectedStart: string;
    graceMinutes: number;
    weekendDays?: number[];
  },
  holidays?: Set<string>,
): number {
  if (!isLate(clockInAt, org, holidays)) return 0;
  const arrival = minutesIntoDay(clockInAt, org.timezone);
  const cutoff = parseHm(org.expectedStart) + org.graceMinutes;
  return Math.max(0, arrival - cutoff);
}

/** Format total minutes as "HH:MM" (e.g. 635 -> "10:35"). */
export function formatHmDuration(totalMinutes: number): string {
  const mins = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export type MonthlyAttendanceInput = {
  workDate: string;
  clockInAt: number;
  clockOutAt?: number;
  mode?: "office" | "remote";
  clockInStatus: string;
  clockOutStatus?: string;
};

export type MonthlyLeaveInput = {
  startDate: string;
  endDate: string;
  days: number;
  isPaid: boolean;
  halfDay?: "morning" | "afternoon";
};

export type MonthlyKpis = {
  workedMinutes: number;
  lateMinutes: number;
  overtimeMinutes: number;
  leaveDays: number;
  noPayDays: number;
  invalidDays: number;
};

/**
 * Compute Gallery HR's 6 monthly Timesheet KPI tiles:
 *   W/H | Late | Overtime | Leave | No Pay | Invalid Attendance
 */
export function computeMonthlyKpis(args: {
  year: number;
  month: number; // 1..12
  todayIso: string; // org-local "YYYY-MM-DD"
  nowMs: number;
  org: {
    timezone: string;
    expectedStart: string;
    graceMinutes: number;
    minHours: number;
    weekendDays?: number[];
  };
  holidays: Set<string>;
  attendance: MonthlyAttendanceInput[];
  approvedLeaves: MonthlyLeaveInput[];
  joinedOn?: string;
}): MonthlyKpis {
  const { year, month, todayIso, nowMs, org, holidays, attendance, approvedLeaves, joinedOn } = args;
  const ym = `${year}-${String(month).padStart(2, "0")}`;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const weekend = new Set(org.weekendDays ?? [0, 6]);
  const standardDayMin = Math.max(1, org.minHours) * 60;

  // Group attendance rows by workDate inside this month
  const byDay = new Map<string, MonthlyAttendanceInput[]>();
  for (const r of attendance) {
    if (!r.workDate.startsWith(ym)) continue;
    const list = byDay.get(r.workDate) ?? [];
    list.push(r);
    byDay.set(r.workDate, list);
  }

  let workedMinutes = 0;
  let lateMinutes = 0;
  let overtimeMinutes = 0;
  let leaveDays = 0;
  let noPayDays = 0;
  let invalidDays = 0;

  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${ym}-${String(d).padStart(2, "0")}`;
    const dow = new Date(Date.UTC(year, month - 1, d)).getUTCDay();
    const isOffDay = weekend.has(dow) || holidays.has(iso);
    const dayRows = byDay.get(iso) ?? [];

    // Approved leave covering this date (only counted on working days)
    const dayLeave = !isOffDay
      ? approvedLeaves.find((l) => l.startDate <= iso && l.endDate >= iso)
      : undefined;

    if (dayLeave) {
      const credit = dayLeave.halfDay ? 0.5 : 1;
      if (dayLeave.isPaid) leaveDays += credit;
      else noPayDays += credit;
    }

    if (dayRows.length > 0) {
      let dayWorkedMin = 0;
      let dayInvalid = false;

      // Sort by clockInAt so only the first session of the day counts toward arrival lateness
      const sorted = [...dayRows].sort((a, b) => a.clockInAt - b.clockInAt);
      const first = sorted[0];
      if (!dayLeave || dayLeave.halfDay === "afternoon") {
        lateMinutes += lateMinutesFor(first.clockInAt, org, holidays);
      }

      for (const r of sorted) {
        dayWorkedMin += Math.floor(workedMs(r, nowMs) / 60_000);
        const missed = isMissedClockOut(r, nowMs, org.timezone);
        // Remote clock-ins are valid even outside office radius, unless GPS is missing/mocked
        const badIn =
          r.mode === "remote"
            ? r.clockInStatus === "suspect_mocked" || r.clockInStatus === "no_location"
            : r.clockInStatus !== "verified";
        const badOut =
          r.clockOutStatus !== undefined &&
          (r.mode === "remote"
            ? r.clockOutStatus === "suspect_mocked" || r.clockOutStatus === "no_location"
            : r.clockOutStatus !== "verified");
        if (missed || badIn || badOut) dayInvalid = true;
      }

      workedMinutes += dayWorkedMin;
      if (dayWorkedMin > standardDayMin) {
        overtimeMinutes += dayWorkedMin - standardDayMin;
      }
      if (dayInvalid) invalidDays += 1;
    } else if (!isOffDay && !dayLeave && iso < todayIso && (!joinedOn || iso >= joinedOn)) {
      // Past working day with neither attendance nor approved leave -> No Pay (unexcused absence)
      noPayDays += 1;
    }
  }

  return {
    workedMinutes,
    lateMinutes,
    overtimeMinutes,
    leaveDays,
    noPayDays,
    invalidDays,
  };
}

export type BirthdayMember = {
  _id: string;
  fullName: string;
  preferredName?: string;
  jobTitle?: string | null;
  department?: string | null;
  dateOfBirth?: string; // "YYYY-MM-DD"
};

export type UpcomingBirthday = {
  memberId: string;
  fullName: string;
  preferredName: string;
  jobTitle: string | null;
  department: string | null;
  monthDay: string; // "MM-DD"
  daysUntil: number; // 0 = today
};

/** Compute upcoming birthdays in the next `windowDays` days (hiding birth year). */
export function upcomingBirthdaysFrom(
  members: BirthdayMember[],
  todayIso: string,
  windowDays: number = 30,
): UpcomingBirthday[] {
  const [yStr, mStr, dStr] = todayIso.split("-");
  const year = Number(yStr);
  const todayUtc = Date.UTC(year, Number(mStr) - 1, Number(dStr));
  const out: UpcomingBirthday[] = [];

  for (const m of members) {
    if (!m.dateOfBirth || !/^\d{4}-\d{2}-\d{2}$/.test(m.dateOfBirth)) continue;
    const bm = Number(m.dateOfBirth.slice(5, 7));
    const bd = Number(m.dateOfBirth.slice(8, 10));
    if (bm < 1 || bm > 12 || bd < 1 || bd > 31) continue;

    // Candidate this year (clamp Feb 29 to Feb 28 in non-leap years)
    const maxDayThisYear = new Date(Date.UTC(year, bm, 0)).getUTCDate();
    let targetUtc = Date.UTC(year, bm - 1, Math.min(bd, maxDayThisYear));
    if (targetUtc < todayUtc) {
      const maxDayNextYear = new Date(Date.UTC(year + 1, bm, 0)).getUTCDate();
      targetUtc = Date.UTC(year + 1, bm - 1, Math.min(bd, maxDayNextYear));
    }

    const daysUntil = Math.round((targetUtc - todayUtc) / 86_400_000);
    if (daysUntil >= 0 && daysUntil <= windowDays) {
      out.push({
        memberId: m._id,
        fullName: m.fullName,
        preferredName: m.preferredName || m.fullName.split(" ")[0] || m.fullName,
        jobTitle: m.jobTitle ?? null,
        department: m.department ?? null,
        monthDay: m.dateOfBirth.slice(5, 10),
        daysUntil,
      });
    }
  }

  return out.sort((a, b) => a.daysUntil - b.daysUntil || a.fullName.localeCompare(b.fullName));
}
