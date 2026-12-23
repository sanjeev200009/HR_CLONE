import { mutation, query } from "./_generated/server";
import { v } from "convex/values";
import { requireMember } from "./lib/guard";

// Employee Documents (Gallery HR: My Info -> Documents tab).
// Employees can view/download company-issued letters and upload personal records
// (e.g. NIC copy, medical certificates) directly to Convex Storage.

export const mine = query({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, { orgId }) => {
    const member = await requireMember(ctx, orgId);
    const rows = await ctx.db
      .query("documents")
      .withIndex("by_member", (q) => q.eq("memberId", member._id))
      .order("desc")
      .take(100);

    return await Promise.all(
      rows.map(async (d) => {
        const uploader = await ctx.db.get(d.uploadedBy);
        const url = await ctx.storage.getUrl(d.storageId);
        return {
          ...d,
          url,
          uploadedByName: uploader?.preferredName || uploader?.fullName || "HR Admin",
          canDelete: d.uploadedBy === member._id,
        };
      }),
    );
  },
});

export const uploadUrl = mutation({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, { orgId }) => {
    await requireMember(ctx, orgId);
    return await ctx.storage.generateUploadUrl();
  },
});

export const add = mutation({
  args: {
    orgId: v.id("organizations"),
    title: v.string(),
    category: v.union(
      v.literal("letter"),
      v.literal("id"),
      v.literal("tax"),
      v.literal("medical"),
      v.literal("other"),
    ),
    storageId: v.id("_storage"),
    fileName: v.string(),
  },
  handler: async (ctx, { orgId, title, category, storageId, fileName }) => {
    const member = await requireMember(ctx, orgId);
    if (!title.trim()) throw new Error("Give the document a title");

    const id = await ctx.db.insert("documents", {
      orgId,
      memberId: member._id,
      title: title.trim(),
      category,
      storageId,
      fileName: fileName.trim() || "document",
      uploadedBy: member._id,
      uploadedAt: Date.now(),
    });

    await ctx.db.insert("auditLogs", {
      orgId,
      actorClerkUserId: member.clerkUserId,
      action: "document.upload",
      entityType: "documents",
      entityId: id,
      metadata: { title: title.trim(), category },
    });

    return id;
  },
});

export const remove = mutation({
  args: { orgId: v.id("organizations"), documentId: v.id("documents") },
  handler: async (ctx, { orgId, documentId }) => {
    const member = await requireMember(ctx, orgId);
    const doc = await ctx.db.get(documentId);
    if (!doc || doc.orgId !== orgId) throw new Error("Document not found");
    // Employees may delete their own uploads; company HR letters require admin
    if (doc.uploadedBy !== member._id && member.role !== "admin") {
      throw new Error("Only HR can remove company-issued documents");
    }
    await ctx.storage.delete(doc.storageId);
    await ctx.db.delete(documentId);
  },
});
