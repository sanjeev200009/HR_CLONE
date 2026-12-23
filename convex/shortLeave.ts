import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireMember } from "./lib/guard";
import {
  DEFAULT_SHORT_LEAVE_MAX_MIN,
  DEFAULT_SHORT_LEAVE_MONTHLY_LIMIT,
  validateShortLeaveWindow,
} from "./lib/gallery";
import { createNotification } from "./notifications";
import { workDate } from "./lib/time";

// Short Leave workflow (Sri Lankan HR standard: max 2h window, max 2 per month).
// Supports both org admins AND direct managers approving their team's short leaves.

export const request = mutation({
  args: {
    orgId: v.id("organizations"),
    date: v.string(), // "YYYY-MM-DD"
    session: v.union(v.literal("morning"), v.literal("afternoon"), v.literal("custom")),
    startTime: v.string(), // "HH:MM"
    endTime: v.string(), // "HH:MM"
    reason: v.string(),
  },
  handler: async (ctx, { orgId, date, session, startTime, endTime, reason }) => {
    const member = await requireMember(ctx, orgId);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Date must be YYYY-MM-DD");
    if (!reason.trim()) throw new Error("Give a reason for the short leave");

    const durationMinutes = validateShortLeaveWindow(
      startTime,
      endTime,
      DEFAULT_SHORT_LEAVE_MAX_MIN,
    );

    const monthPrefix = date.slice(0, 7);
    const existing = await ctx.db
      .query("shortLeaves")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .collect();
    const liveInMonth = existing.filter(
      (r) =>
        r.date.startsWith(monthPrefix) &&
        (r.status === "pending" || r.status === "approved"),
    );

    if (liveInMonth.some((r) => r.date === date)) {
      throw new Error("You already have a short leave requested or approved on that date");
    }
    if (liveInMonth.length >= DEFAULT_SHORT_LEAVE_MONTHLY_LIMIT) {
      throw new Error(
        `Monthly short leave limit reached (${DEFAULT_SHORT_LEAVE_MONTHLY_LIMIT} per month)`,
      );
    }

    const id = await ctx.db.insert("shortLeaves", {
      orgId,
      memberId: member._id,
      date,
      session,
      startTime,
      endTime,
      durationMinutes,
      reason: reason.trim(),
      status: "pending",
    });

    // Notify direct manager (if any) and active org admins
    const approverIds = new Set<string>();
    if (member.managerId && member.managerId !== member._id) {
      approverIds.add(member.managerId);
      await createNotification(ctx, {
        orgId,
        memberId: member.managerId,
        title: "New Short Leave Request",
        body: `${member.fullName} requested short leave on ${date} (${startTime}–${endTime}).`,
        kind: "shortLeave.requested",
        entityType: "shortLeaves",
        entityId: id,
      });
    }

    const admins = (
      await ctx.db
        .query("members")
        .withIndex("by_org", (q) => q.eq("orgId", orgId))
        .collect()
    ).filter((m) => m.role === "admin" && m.isActive && m._id !== member._id);

    for (const a of admins) {
      if (approverIds.has(a._id)) continue;
      await createNotification(ctx, {
        orgId,
        memberId: a._id,
        title: "New Short Leave Request",
        body: `${member.fullName} requested short leave on ${date} (${startTime}–${endTime}).`,
        kind: "shortLeave.requested",
        entityType: "shortLeaves",
        entityId: id,
      });
    }

    await ctx.db.insert("auditLogs", {
      orgId,
      actorClerkUserId: member.clerkUserId,
      action: "shortLeave.request",
      entityType: "shortLeaves",
      entityId: id,
      metadata: { date, startTime, endTime, durationMinutes },
    });

    return id;
  },
});

export const cancel = mutation({
  args: { orgId: v.id("organizations"), requestId: v.id("shortLeaves") },
  handler: async (ctx, { orgId, requestId }) => {
    const member = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;
    const r = await ctx.db.get(requestId);
    if (!r || r.orgId !== orgId || r.memberId !== member._id) {
      throw new Error("Short leave request not found");
    }
    if (r.status === "cancelled") return;
    if (r.status === "rejected") throw new Error("That request was already rejected");
    const today = workDate(Date.now(), org.timezone);
    if (r.status === "approved" && r.date <= today) {
      throw new Error("That short leave date has already started");
    }
    await ctx.db.patch(requestId, { status: "cancelled" });
  },
});

export const mine = query({
  args: { orgId: v.id("organizations"), month: v.optional(v.string()) },
  handler: async (ctx, { orgId, month }) => {
    const member = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;
    const activeMonth = month ?? workDate(Date.now(), org.timezone).slice(0, 7);

    const rows = await ctx.db
      .query("shortLeaves")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .order("desc")
      .take(60);

    const usedThisMonth = rows.filter(
      (r) =>
        r.date.startsWith(activeMonth) &&
        (r.status === "pending" || r.status === "approved"),
    ).length;

    return {
      month: activeMonth,
      monthlyLimit: DEFAULT_SHORT_LEAVE_MONTHLY_LIMIT,
      usedThisMonth,
      remainingThisMonth: Math.max(0, DEFAULT_SHORT_LEAVE_MONTHLY_LIMIT - usedThisMonth),
      requests: rows,
    };
  },
});

export const review = mutation({
  args: {
    orgId: v.id("organizations"),
    requestId: v.id("shortLeaves"),
    approve: v.boolean(),
    note: v.optional(v.string()),
  },
  handler: async (ctx, { orgId, requestId, approve, note }) => {
    const reviewer = await requireMember(ctx, orgId);
    const r = await ctx.db.get(requestId);
    if (!r || r.orgId !== orgId) throw new Error("Short leave request not found");
    if (r.status !== "pending") throw new Error(`That request is already ${r.status}`);
    if (r.memberId === reviewer._id) {
      throw new Error("You cannot approve your own short leave");
    }

    const employee = await ctx.db.get(r.memberId);
    const isAllowed =
      reviewer.role === "admin" || (employee !== null && employee.managerId === reviewer._id);
    if (!isAllowed) throw new Error("Only a manager or HR admin can review this request");

    await ctx.db.patch(requestId, {
      status: approve ? "approved" : "rejected",
      reviewedBy: reviewer._id,
      reviewedAt: Date.now(),
      reviewNote: note?.trim() || undefined,
    });

    await createNotification(ctx, {
      orgId,
      memberId: r.memberId,
      title: approve ? "Short Leave Approved" : "Short Leave Rejected",
      body: `Your short leave for ${r.date} (${r.startTime}–${r.endTime}) has been ${
        approve ? "approved" : "rejected"
      } by ${reviewer.preferredName || reviewer.fullName}${note?.trim() ? `: ${note.trim()}` : "."}`,
      kind: "shortLeave.reviewed",
      entityType: "shortLeaves",
      entityId: requestId,
    });

    await ctx.db.insert("auditLogs", {
      orgId,
      actorClerkUserId: reviewer.clerkUserId,
      action: approve ? "shortLeave.approved" : "shortLeave.rejected",
      entityType: "shortLeaves",
      entityId: requestId,
      metadata: { date: r.date, startTime: r.startTime, endTime: r.endTime },
    });
  },
});
