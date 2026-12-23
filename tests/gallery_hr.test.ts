import { describe, it, expect } from "vitest";
import {
  computeMonthlyKpis,
  formatHmDuration,
  lateMinutesFor,
  upcomingBirthdaysFrom,
  validateShortLeaveWindow,
} from "../convex/lib/gallery";

const SL_ORG = {
  timezone: "Asia/Colombo",
  expectedStart: "09:00",
  graceMinutes: 15,
  minHours: 8,
  weekendDays: [0, 6],
};

// Colombo is UTC+05:30, so 09:00 LKT = 03:30 UTC.
const colomboMs = (date: string, hm: string) =>
  Date.parse(`${date}T${hm}:00+05:30`);

describe("Short Leave validation", () => {
  it("computes duration for valid morning and afternoon windows", () => {
    expect(validateShortLeaveWindow("09:00", "10:30")).toBe(90);
    expect(validateShortLeaveWindow("15:30", "17:30")).toBe(120);
  });

  it("rejects reversed, too-short, and >2h windows", () => {
    expect(() => validateShortLeaveWindow("11:00", "10:00")).toThrow(/after/i);
    expect(() => validateShortLeaveWindow("09:00", "09:10")).toThrow(/15 minutes/i);
    expect(() => validateShortLeaveWindow("09:00", "11:30")).toThrow(/exceed 2 hours/i);
  });
});

describe("Late minutes calculation", () => {
  it("returns 0 inside grace period, on weekends, and on holidays", () => {
    expect(lateMinutesFor(colomboMs("2026-12-15", "09:15"), SL_ORG)).toBe(0);
    // Saturday
    expect(lateMinutesFor(colomboMs("2026-12-12", "11:00"), SL_ORG)).toBe(0);
    // Public holiday
    expect(
      lateMinutesFor(colomboMs("2026-12-15", "10:30"), SL_ORG, new Set(["2026-12-15"])),
    ).toBe(0);
  });

  it("returns exact minutes past expectedStart + grace", () => {
    // 09:42 is 27 min after 09:15 cutoff
    expect(lateMinutesFor(colomboMs("2026-12-15", "09:42"), SL_ORG)).toBe(27);
  });
});

describe("Monthly 6-KPI Timesheet aggregation", () => {
  it("computes W/H, Late, Overtime, Leave, No Pay, and Invalid Attendance accurately", () => {
    const kpis = computeMonthlyKpis({
      year: 2026,
      month: 12,
      todayIso: "2026-12-08",
      nowMs: colomboMs("2026-12-08", "12:00"),
      org: SL_ORG,
      holidays: new Set(["2026-12-04"]), // Fri holiday
      joinedOn: "2026-12-01",
      attendance: [
        // Tue Dec 1: 09:00 - 18:30 (9h30m = 570m worked, 90m OT, verified)
        {
          workDate: "2026-12-01",
          clockInAt: colomboMs("2026-12-01", "09:00"),
          clockOutAt: colomboMs("2026-12-01", "18:30"),
          mode: "office",
          clockInStatus: "verified",
          clockOutStatus: "verified",
        },
        // Wed Dec 2: 09:45 - 17:45 (8h = 480m, 30m late, remote verified -> valid)
        {
          workDate: "2026-12-02",
          clockInAt: colomboMs("2026-12-02", "09:45"),
          clockOutAt: colomboMs("2026-12-02", "17:45"),
          mode: "remote",
          clockInStatus: "verified",
          clockOutStatus: "verified",
        },
        // Thu Dec 3: missed clock-out (open from past day -> Invalid Attendance)
        {
          workDate: "2026-12-03",
          clockInAt: colomboMs("2026-12-03", "09:05"),
          clockOutAt: undefined,
          mode: "office",
          clockInStatus: "out_of_range",
        },
        // Mon Dec 7: no attendance, no leave -> 1 No Pay day!
      ],
      approvedLeaves: [
        // Paid leave on Dec 4 (holiday -> 0 days counted!) and unpaid leave on Dec 7
        { startDate: "2026-12-04", endDate: "2026-12-04", days: 1, isPaid: true },
      ],
    });

    expect(kpis.lateMinutes).toBe(30);
    expect(kpis.overtimeMinutes).toBeGreaterThanOrEqual(90);
    expect(kpis.leaveDays).toBe(0);
    expect(kpis.noPayDays).toBe(1); // Mon Dec 7 absent
    expect(kpis.invalidDays).toBe(1); // Thu Dec 3 out_of_range + missed out
    expect(formatHmDuration(kpis.lateMinutes)).toBe("00:30");
  });
});

describe("Upcoming birthdays window", () => {
  it("wraps across year-end and sorts closest first", () => {
    const out = upcomingBirthdaysFrom(
      [
        { _id: "1", fullName: "Sivasuthakaran Sanjeev", preferredName: "Sanjeev", dateOfBirth: "2000-12-15" },
        { _id: "2", fullName: "Nipuni Silva", dateOfBirth: "1996-01-03" },
        { _id: "3", fullName: "Far Future", dateOfBirth: "1995-06-10" },
      ],
      "2026-12-15",
      30,
    );

    expect(out.map((b) => b.memberId)).toEqual(["1", "2"]);
    expect(out[0].daysUntil).toBe(0);
    expect(out[1].daysUntil).toBe(19);
    expect(out[0].monthDay).toBe("12-15");
  });
});
