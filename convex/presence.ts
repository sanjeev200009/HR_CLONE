import { query } from "./_generated/server";
import { v } from "convex/values";
import { requireMember } from "./lib/guard";
import { isMissedClockOut, workDate } from "./lib/time";

// Live "My Team Presence Today" (Gallery HR presence board).
// Computes Present, Absent, On Leave, Late, and Invalid status per employee for any date,
// scoped to either "team" (direct reports + department peers) or "all" (entire org).

export type PresenceStatus = "present" | "late" | "on_leave" | "invalid" | "absent";

export const today = query({
  args: {
    orgId: v.id("organizations"),
    date: v.optional(v.string()), // "YYYY-MM-DD", defaults to org-local today
    scope: v.optional(v.union(v.literal("team"), v.literal("all"))),
    search: v.optional(v.string()),
    statusFilter: v.optional(
      v.union(
        v.literal("all"),
        v.literal("present"),
        v.literal("absent"),
        v.literal("on_leave"),
        v.literal("late"),
        v.literal("invalid"),
      ),
    ),
  },
  handler: async (ctx, { orgId, date, scope, search, statusFilter }) => {
    const viewer = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;
    const now = Date.now();
    const targetDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : workDate(now, org.timezone);

    const allMembers = (
      await ctx.db
        .query("members")
        .withIndex("by_org", (q) => q.eq("orgId", orgId))
        .collect()
    ).filter((m) => m.isActive);

    // Scope: "team" includes direct reports, manager, and same-department peers (plus self)
    const scopedMembers =
      (scope ?? "team") === "all"
        ? allMembers
        : allMembers.filter(
            (m) =>
              m._id === viewer._id ||
              m.managerId === viewer._id ||
              (viewer.departmentId !== undefined && m.departmentId === viewer.departmentId) ||
              (viewer.managerId !== undefined && m._id === viewer.managerId),
          );

    const deps = new Map(
      (
        await ctx.db
          .query("departments")
          .withIndex("by_org", (q) => q.eq("orgId", orgId))
          .collect()
      ).map((d) => [d._id, d.name]),
    );

    const dayAttendance = await ctx.db
      .query("attendance")
      .withIndex("by_org_date", (q) => q.eq("orgId", orgId).eq("workDate", targetDate))
      .collect();

    const attByMember = new Map<string, typeof dayAttendance>();
    for (const row of dayAttendance) {
      const list = attByMember.get(row.memberId) ?? [];
      list.push(row);
      attByMember.set(row.memberId, list);
    }

    const leaves = (
      await ctx.db
        .query("leaveRequests")
        .withIndex("by_org_start", (q) => q.eq("orgId", orgId).lte("startDate", targetDate))
        .collect()
    ).filter((r) => r.status === "approved" && r.endDate >= targetDate);

    const leaveByMember = new Set(leaves.map((l) => l.memberId));

    const counts = {
      present: 0,
      absent: 0,
      onLeave: 0,
      late: 0,
      invalid: 0,
    };

    const people = scopedMembers.map((m) => {
      const rows = (attByMember.get(m._id) ?? []).sort((a, b) => a.clockInAt - b.clockInAt);
      const onLeave = leaveByMember.has(m._id);
      let status: PresenceStatus = "absent";
      let clockInAt: number | null = null;
      let clockOutAt: number | null = null;
      let mode: "office" | "remote" | null = null;

      if (rows.length > 0) {
        const first = rows[0];
        const last = rows[rows.length - 1];
        clockInAt = first.clockInAt;
        clockOutAt = last.clockOutAt ?? null;
        mode = first.mode ?? "office";

        const hasInvalid = rows.some((r) => {
          const missed = isMissedClockOut(r, now, org.timezone);
          const badIn =
            r.mode === "remote"
              ? r.clockIn.status === "suspect_mocked" || r.clockIn.status === "no_location"
              : r.clockIn.status !== "verified";
          return missed || badIn;
        });

        if (hasInvalid) {
          status = "invalid";
          counts.invalid += 1;
        } else if (rows.some((r) => r.isLate)) {
          status = "late";
          counts.late += 1;
          counts.present += 1; // Late employees are also present today
        } else {
          status = "present";
          counts.present += 1;
        }
      } else if (onLeave) {
        status = "on_leave";
        counts.onLeave += 1;
      } else {
        status = "absent";
        counts.absent += 1;
      }

      return {
        _id: m._id,
        fullName: m.fullName,
        preferredName: m.preferredName || m.fullName.split(" ")[0] || m.fullName,
        employeeNumber: m.employeeNumber ?? null,
        jobTitle: m.jobTitle ?? null,
        department: m.departmentId ? deps.get(m.departmentId) ?? null : null,
        status,
        clockInAt,
        clockOutAt,
        mode,
      };
    });

    const needle = search?.trim().toLowerCase();
    const filter = statusFilter ?? "all";
    const filtered = people
      .filter((p) => {
        if (filter !== "all") {
          if (filter === "present") {
            if (p.status !== "present" && p.status !== "late") return false;
          } else if (p.status !== filter) {
            return false;
          }
        }
        if (!needle) return true;
        return (
          p.fullName.toLowerCase().includes(needle) ||
          (p.employeeNumber ?? "").toLowerCase().includes(needle) ||
          (p.jobTitle ?? "").toLowerCase().includes(needle) ||
          (p.department ?? "").toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));

    return {
      date: targetDate,
      timezone: org.timezone,
      counts,
      totalInScope: scopedMembers.length,
      people: filtered,
    };
  },
});
