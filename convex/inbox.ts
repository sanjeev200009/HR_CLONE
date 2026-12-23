import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireMember } from "./lib/guard";
import { createNotification } from "./notifications";

// Actionable Inbox (Gallery HR tile #1).
// Pools pending approvals for managers/admins (Leave, Short Leave, Attendance Corrections,
// Weekly Timesheets) AND gives every employee a unified tracker for their own active requests.

export const summary = query({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, { orgId }) => {
    const viewer = await requireMember(ctx, orgId);
    const isAdmin = viewer.role === "admin";

    const allMembers = await ctx.db
      .query("members")
      .withIndex("by_org", (q) => q.eq("orgId", orgId))
      .collect();
    const memberMap = new Map(allMembers.map((m) => [m._id, m]));
    const directReportIds = new Set(
      allMembers.filter((m) => m.managerId === viewer._id && m.isActive).map((m) => m._id),
    );
    const canApproveAny = isAdmin || directReportIds.size > 0;

    const leaveTypes = new Map(
      (
        await ctx.db
          .query("leaveTypes")
          .withIndex("by_org", (q) => q.eq("orgId", orgId))
          .collect()
      ).map((t) => [t._id, t.name]),
    );

    const canReviewMember = (memberId: string) =>
      memberId !== viewer._id && (isAdmin || directReportIds.has(memberId as never));

    const approvals: {
      kind: "leave" | "short_leave" | "correction" | "timesheet";
      id: string;
      employeeName: string;
      employeeNumber: string | null;
      title: string;
      subtitle: string;
      reason: string;
      createdAt: number;
    }[] = [];

    if (canApproveAny) {
      const pendingLeaves = await ctx.db
        .query("leaveRequests")
        .withIndex("by_org_status", (q) => q.eq("orgId", orgId).eq("status", "pending"))
        .order("desc")
        .take(50);

      for (const r of pendingLeaves) {
        if (!canReviewMember(r.memberId)) continue;
        const emp = memberMap.get(r.memberId);
        approvals.push({
          kind: "leave",
          id: r._id,
          employeeName: emp?.fullName ?? "(removed)",
          employeeNumber: emp?.employeeNumber ?? null,
          title: `${leaveTypes.get(r.leaveTypeId) ?? "Leave"} · ${r.days}d${r.halfDay ? ` (${r.halfDay})` : ""}`,
          subtitle: r.startDate === r.endDate ? r.startDate : `${r.startDate} → ${r.endDate}`,
          reason: r.reason,
          createdAt: r._creationTime,
        });
      }

      const pendingShorts = await ctx.db
        .query("shortLeaves")
        .withIndex("by_org_status", (q) => q.eq("orgId", orgId).eq("status", "pending"))
        .order("desc")
        .take(50);

      for (const s of pendingShorts) {
        if (!canReviewMember(s.memberId)) continue;
        const emp = memberMap.get(s.memberId);
        approvals.push({
          kind: "short_leave",
          id: s._id,
          employeeName: emp?.fullName ?? "(removed)",
          employeeNumber: emp?.employeeNumber ?? null,
          title: `Short Leave · ${s.startTime}–${s.endTime}`,
          subtitle: `${s.date} · ${s.durationMinutes} min`,
          reason: s.reason,
          createdAt: s._creationTime,
        });
      }

      const pendingCorrections = await ctx.db
        .query("corrections")
        .withIndex("by_org_status", (q) => q.eq("orgId", orgId).eq("status", "pending"))
        .order("desc")
        .take(50);

      for (const c of pendingCorrections) {
        if (!canReviewMember(c.memberId)) continue;
        const emp = memberMap.get(c.memberId);
        const rec = await ctx.db.get(c.attendanceId);
        approvals.push({
          kind: "correction",
          id: c._id,
          employeeName: emp?.fullName ?? "(removed)",
          employeeNumber: emp?.employeeNumber ?? null,
          title: `Attendance Correction · ${rec?.workDate ?? ""}`,
          subtitle: "Requested clock-out adjustment",
          reason: c.reason,
          createdAt: c._creationTime,
        });
      }

      const pendingSheets = await ctx.db
        .query("timesheets")
        .withIndex("by_org_status", (q) => q.eq("orgId", orgId).eq("status", "submitted"))
        .order("desc")
        .take(50);

      for (const t of pendingSheets) {
        if (!canReviewMember(t.memberId)) continue;
        const emp = memberMap.get(t.memberId);
        const hrs = `${Math.floor(t.totalMs / 3_600_000)}h ${String(
          Math.floor((t.totalMs % 3_600_000) / 60_000),
        ).padStart(2, "0")}m`;
        approvals.push({
          kind: "timesheet",
          id: t._id,
          employeeName: emp?.fullName ?? "(removed)",
          employeeNumber: emp?.employeeNumber ?? null,
          title: `Timesheet · Week of ${t.weekStart}`,
          subtitle: `${hrs} logged`,
          reason: t.note ?? "Weekly timesheet submission",
          createdAt: t.submittedAt ?? t._creationTime,
        });
      }
    }

    approvals.sort((a, b) => b.createdAt - a.createdAt);

    // Employee's own unified requests feed (newest first)
    const myLeaves = await ctx.db
      .query("leaveRequests")
      .withIndex("by_member", (q) => q.eq("memberId", viewer._id))
      .order("desc")
      .take(15);

    const myShorts = await ctx.db
      .query("shortLeaves")
      .withIndex("by_member", (q) => q.eq("memberId", viewer._id))
      .order("desc")
      .take(15);

    const myCorrections = await ctx.db
      .query("corrections")
      .withIndex("by_member", (q) => q.eq("memberId", viewer._id))
      .order("desc")
      .take(15);

    const myRequests = [
      ...myLeaves.map((r) => ({
        kind: "leave" as const,
        id: r._id,
        title: `${leaveTypes.get(r.leaveTypeId) ?? "Leave"} · ${r.days}d`,
        subtitle: r.startDate === r.endDate ? r.startDate : `${r.startDate} → ${r.endDate}`,
        status: r.status,
        note: r.reviewNote ?? null,
        createdAt: r._creationTime,
      })),
      ...myShorts.map((s) => ({
        kind: "short_leave" as const,
        id: s._id,
        title: `Short Leave · ${s.startTime}–${s.endTime}`,
        subtitle: s.date,
        status: s.status,
        note: s.reviewNote ?? null,
        createdAt: s._creationTime,
      })),
      ...myCorrections.map((c) => ({
        kind: "correction" as const,
        id: c._id,
        title: "Attendance Correction",
        subtitle: c.reason,
        status: c.status,
        note: null as string | null,
        createdAt: c._creationTime,
      })),
    ].sort((a, b) => b.createdAt - a.createdAt);

    return {
      canApprove: canApproveAny,
      pendingCount: approvals.length,
      approvals,
      myRequests,
    };
  },
});

/** Manager/admin-capable correction review from Mobile Inbox. */
export const reviewCorrection = mutation({
  args: {
    orgId: v.id("organizations"),
    correctionId: v.id("corrections"),
    approve: v.boolean(),
  },
  handler: async (ctx, { orgId, correctionId, approve }) => {
    const reviewer = await requireMember(ctx, orgId);
    const c = await ctx.db.get(correctionId);
    if (!c || c.orgId !== orgId) throw new Error("Correction not found");
    if (c.status !== "pending") throw new Error("That correction was already reviewed");
    if (c.memberId === reviewer._id) throw new Error("You cannot approve your own correction");

    const emp = await ctx.db.get(c.memberId);
    if (reviewer.role !== "admin" && emp?.managerId !== reviewer._id) {
      throw new Error("Only a manager or HR admin can review this correction");
    }

    if (approve) {
      const record = await ctx.db.get(c.attendanceId);
      if (!record) throw new Error("Attendance record no longer exists");
      const change = c.requestedChange as { clockInAt?: number; clockOutAt?: number };
      const patch: { clockInAt?: number; clockOutAt?: number } = {};
      if (change.clockInAt !== undefined) patch.clockInAt = change.clockInAt;
      if (change.clockOutAt !== undefined) patch.clockOutAt = change.clockOutAt;
      const inAt = patch.clockInAt ?? record.clockInAt;
      const outAt = patch.clockOutAt ?? record.clockOutAt;
      if (outAt !== undefined && outAt <= inAt) {
        throw new Error("Clock-out must be after clock-in");
      }
      await ctx.db.patch(c.attendanceId, patch);
    }

    await ctx.db.patch(correctionId, {
      status: approve ? "approved" : "rejected",
      reviewedBy: reviewer._id,
      reviewedAt: Date.now(),
    });

    await createNotification(ctx, {
      orgId,
      memberId: c.memberId,
      title: approve ? "Attendance Correction Approved" : "Attendance Correction Rejected",
      body: `Your attendance correction request has been ${approve ? "approved" : "rejected"} by ${
        reviewer.preferredName || reviewer.fullName
      }.`,
      kind: "correction.reviewed",
      entityType: "corrections",
      entityId: correctionId,
    });
  },
});
