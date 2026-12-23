import { mutation, query, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";
import { requireMember } from "./lib/guard";

// In-app Notifications (Gallery HR bell modal).
// Every approval, rejection, and incoming team request inserts a notification row
// so employees and managers see instant updates inside the app.

export async function createNotification(
  ctx: MutationCtx,
  args: {
    orgId: Id<"organizations">;
    memberId: Id<"members">;
    title: string;
    body: string;
    kind: string;
    entityType?: string;
    entityId?: string;
  },
) {
  return await ctx.db.insert("notifications", {
    ...args,
    isRead: false,
    createdAt: Date.now(),
  });
}

export const list = query({
  args: { orgId: v.id("organizations"), limit: v.optional(v.number()) },
  handler: async (ctx, { orgId, limit }) => {
    const member = await requireMember(ctx, orgId);
    return await ctx.db
      .query("notifications")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .order("desc")
      .take(Math.min(limit ?? 40, 100));
  },
});

export const unreadCount = query({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, { orgId }) => {
    const member = await requireMember(ctx, orgId);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_member_unread", (q) =>
        q.eq("memberId", member._id).eq("isRead", false),
      )
      .collect();
    return rows.length;
  },
});

export const markRead = mutation({
  args: { orgId: v.id("organizations"), notificationId: v.id("notifications") },
  handler: async (ctx, { orgId, notificationId }) => {
    const member = await requireMember(ctx, orgId);
    const row = await ctx.db.get(notificationId);
    if (!row || row.orgId !== orgId || row.memberId !== member._id) return;
    if (!row.isRead) await ctx.db.patch(notificationId, { isRead: true });
  },
});

export const markAllRead = mutation({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, { orgId }) => {
    const member = await requireMember(ctx, orgId);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_member_unread", (q) =>
        q.eq("memberId", member._id).eq("isRead", false),
      )
      .collect();
    for (const r of rows) {
      await ctx.db.patch(r._id, { isRead: true });
    }
    return rows.length;
  },
});
