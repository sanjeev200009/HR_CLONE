import { mutation, query, QueryCtx, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { Doc, Id } from "./_generated/dataModel";
import { requireMember, distanceM } from "./lib/guard";
import { isLate, workDate, workedMs, isMissedClockOut } from "./lib/time";
import { computeMonthlyKpis, formatHmDuration } from "./lib/gallery";

// The attendance core. Everything the employee app can do.
//
// The device reports a location; it does NOT report a verdict. distance, status and
// the timestamp are all decided here, because a client that can set its own
// verification status is not a verification system.

const fixArg = v.object({
  lat: v.optional(v.number()),
  lng: v.optional(v.number()),
  accuracyM: v.optional(v.number()),
  isMocked: v.optional(v.boolean()),
  integrity: v.optional(v.string()),
});

type FixArg = {
  lat?: number;
  lng?: number;
  accuracyM?: number;
  isMocked?: boolean;
  integrity?: string;
};

type VerifyStatus =
  | "verified"
  | "out_of_range"
  | "low_accuracy"
  | "no_location"
  | "suspect_mocked";

/**
 * Turn a device-reported fix into a stored, server-decided verdict.
 *
 * Order matters and is deliberate:
 *   mocked      -> never trust it, whatever the coordinates say
 *   no location -> permission denied or GPS off
 *   low accuracy-> a 2km-accurate fix "inside" a 100m radius proves nothing
 *   distance    -> only now does the geofence mean anything
 *
 * GPS does not prove presence (PRD §5). This records what was claimed and how far
 * it can be trusted; it does not pretend to be proof.
 */
function verdict(
  fix: FixArg,
  workplace: Doc<"workplaces"> | null,
  maxAccuracyM: number,
  mode: "office" | "remote" = "office",
) {
  const base = {
    lat: fix.lat,
    lng: fix.lng,
    accuracyM: fix.accuracyM,
    isMocked: fix.isMocked,
    integrity: fix.integrity,
  };

  if (fix.isMocked) return { ...base, status: "suspect_mocked" as VerifyStatus };
  if (fix.lat === undefined || fix.lng === undefined) {
    return { ...base, status: "no_location" as VerifyStatus };
  }
  if (fix.accuracyM !== undefined && fix.accuracyM > maxAccuracyM) {
    return { ...base, status: "low_accuracy" as VerifyStatus };
  }
  if (mode === "remote") {
    // Remote / field clock-in records exact GPS coordinates without penalising distance from office
    const d = workplace ? Math.round(distanceM(fix.lat, fix.lng, workplace.lat, workplace.lng)) : undefined;
    return { ...base, distanceM: d, status: "verified" as VerifyStatus };
  }
  if (!workplace) {
    // No workplace assigned: we can store the fix but cannot verify it against
    // anything. Not the employee's fault, so it is not "out_of_range".
    return { ...base, status: "no_location" as VerifyStatus };
  }

  const d = distanceM(fix.lat, fix.lng, workplace.lat, workplace.lng);
  return {
    ...base,
    distanceM: Math.round(d),
    status: (d <= workplace.radiusM ? "verified" : "out_of_range") as VerifyStatus,
  };
}

/** The caller's single open (clocked-in, not yet out) record, if any. */
async function openRecord(ctx: QueryCtx | MutationCtx, memberId: Id<"members">) {
  return await ctx.db
    .query("attendance")
    .withIndex("by_member_open", (q) =>
      q.eq("memberId", memberId).eq("clockOutAt", undefined),
    )
    .unique();
}

const activityTypeValidator = v.union(
  v.literal("work_from_office"),
  v.literal("work_from_home"),
  v.literal("work_from_other"),
);

type ActivityType = "work_from_office" | "work_from_home" | "work_from_other";

function modeFromActivity(act: ActivityType): "office" | "remote" {
  return act === "work_from_office" ? "office" : "remote";
}

export const clockIn = mutation({
  args: {
    orgId: v.id("organizations"),
    fix: fixArg,
    device: v.optional(v.string()),
    activityType: v.optional(activityTypeValidator),
    mode: v.optional(v.union(v.literal("office"), v.literal("remote"))),
    remarks: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, { orgId, fix, device, activityType, mode, remarks, photoStorageId }) => {
    const member = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;

    // Reject a second open session. Convex mutations are serializable, so this
    // read-then-write needs no lock (see the index comment in schema.ts).
    if (await openRecord(ctx, member._id)) {
      throw new Error("You are already clocked in. Clock out first.");
    }

    const resolvedActivity: ActivityType | null =
      activityType ??
      (mode === "office" ? "work_from_office" : mode === "remote" ? "work_from_home" : null);
    if (!resolvedActivity) {
      throw new Error(
        "Please select an activity type (Work from Office, Work from Home, or Work from Other Location).",
      );
    }

    const at = Date.now(); // authoritative; the device clock is never used
    const clockMode = modeFromActivity(resolvedActivity);
    const workplace = member.workplaceId ? await ctx.db.get(member.workplaceId) : null;
    const clockInFix = verdict(fix, workplace, org.maxAccuracyM, clockMode);

    // Holidays and weekends are never late — see lib/time.ts isLate.
    const holidays = new Set(
      (
        await ctx.db
          .query("holidays")
          .withIndex("by_org", (q) => q.eq("orgId", orgId))
          .collect()
      ).map((h) => h.date),
    );

    const id = await ctx.db.insert("attendance", {
      orgId,
      memberId: member._id,
      workplaceId: member.workplaceId,
      workDate: workDate(at, org.timezone),
      clockInAt: at,
      clockIn: clockInFix,
      mode: clockMode,
      activityType: resolvedActivity,
      remarks: remarks?.trim() || undefined,
      clockInPhotoStorageId: photoStorageId,
      isLate: isLate(at, org, holidays),
      device,
    });

    await ctx.db.insert("auditLogs", {
      orgId,
      action: "attendance.clockIn",
      entityType: "attendance",
      entityId: id,
      metadata: { status: clockInFix.status, mode: clockMode, activityType: resolvedActivity },
    });

    return await ctx.db.get(id);
  },
});

export const clockOut = mutation({
  args: {
    orgId: v.id("organizations"),
    fix: fixArg,
    activityType: v.optional(activityTypeValidator),
    remarks: v.optional(v.string()),
    photoStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, { orgId, fix, activityType, remarks, photoStorageId }) => {
    const member = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;

    const open = await openRecord(ctx, member._id);
    if (!open) throw new Error("You are not clocked in.");

    if (!activityType) {
      throw new Error(
        "Please select an activity type (Work from Office, Work from Home, or Work from Other Location) to check out.",
      );
    }

    const at = Date.now();
    const outMode = modeFromActivity(activityType);
    const workplace = open.workplaceId ? await ctx.db.get(open.workplaceId) : null;

    await ctx.db.patch(open._id, {
      clockOutAt: at,
      clockOut: verdict(fix, workplace, org.maxAccuracyM, outMode),
      clockOutActivityType: activityType,
      clockOutRemarks: remarks?.trim() || undefined,
      clockOutPhotoStorageId: photoStorageId,
    });

    await ctx.db.insert("auditLogs", {
      orgId,
      action: "attendance.clockOut",
      entityType: "attendance",
      entityId: open._id,
      metadata: { activityType },
    });

    return await ctx.db.get(open._id);
  },
});

/** Short-lived upload URL for optional Clock-In / Clock-Out selfie photo. */
export const clockPhotoUploadUrl = mutation({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, { orgId }) => {
    await requireMember(ctx, orgId);
    return await ctx.storage.generateUploadUrl();
  },
});

/** Toggle Gallery HR "Enable Attendance Reminders" per employee. */
export const setAttendanceReminders = mutation({
  args: { orgId: v.id("organizations"), enabled: v.boolean() },
  handler: async (ctx, { orgId, enabled }) => {
    const member = await requireMember(ctx, orgId);
    await ctx.db.patch(member._id, { attendanceRemindersEnabled: enabled });
    return enabled;
  },
});

/**
 * Everything the clock screen needs, in one reactive query: am I in or out, since
 * when, how long today, and is the workplace check happy.
 */
export const today = query({
  args: { orgId: v.id("organizations") },
  handler: async (ctx, { orgId }) => {
    const member = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;
    const now = Date.now();
    const date = workDate(now, org.timezone);

    const records = await ctx.db
      .query("attendance")
      .withIndex("by_member_date", (q) =>
        q.eq("memberId", member._id).eq("workDate", date),
      )
      .collect();

    const open = records.find((r) => r.clockOutAt === undefined) ?? null;

    // PRD §7 allows several sessions in a day, so today's total is the sum.
    const totalMs = records.reduce((sum, r) => sum + workedMs(r, now), 0);

    const workplace = member.workplaceId ? await ctx.db.get(member.workplaceId) : null;
    const latestFix = open?.clockIn ?? records.at(-1)?.clockOut ?? null;

    // Fetch latest overall clocking (even if earlier day) for "Your last clocking details"
    const latestOverall = await ctx.db
      .query("attendance")
      .withIndex("by_member_date", (q) => q.eq("memberId", member._id))
      .order("desc")
      .first();

    const lastClocking = latestOverall
      ? latestOverall.clockOutAt !== undefined
        ? {
            action: "out" as const,
            at: latestOverall.clockOutAt,
            workDate: latestOverall.workDate,
            mode: latestOverall.mode ?? ("office" as const),
            activityType:
              latestOverall.clockOutActivityType ??
              latestOverall.activityType ??
              (latestOverall.mode === "remote" ? ("work_from_home" as const) : ("work_from_office" as const)),
            status: latestOverall.clockOut?.status ?? latestOverall.clockIn.status,
            remarks: latestOverall.clockOutRemarks ?? latestOverall.remarks ?? null,
          }
        : {
            action: "in" as const,
            at: latestOverall.clockInAt,
            workDate: latestOverall.workDate,
            mode: latestOverall.mode ?? ("office" as const),
            activityType:
              latestOverall.activityType ??
              (latestOverall.mode === "remote" ? ("work_from_home" as const) : ("work_from_office" as const)),
            status: latestOverall.clockIn.status,
            remarks: latestOverall.remarks ?? null,
          }
      : null;

    return {
      serverNow: now, // the screen's clock follows the server, not the device
      workDate: date,
      timezone: org.timezone,
      isClockedIn: open !== null,
      activeMode: open?.mode ?? null,
      activeActivityType:
        open?.activityType ??
        (open ? (open.mode === "remote" ? "work_from_home" : "work_from_office") : null),
      since: open?.clockInAt ?? null,
      lastStatus: latestFix?.status ?? null,
      lastDistanceM: latestFix?.distanceM ?? null,
      lastAccuracyM: latestFix?.accuracyM ?? null,
      lastLat: latestFix?.lat ?? null,
      lastLng: latestFix?.lng ?? null,
      lastClocking,
      attendanceRemindersEnabled: member.attendanceRemindersEnabled !== false,
      totalMs,
      sessions: records.length,
      isLate: records.some((r) => r.isLate),
      expectedStart: org.expectedStart,
      expectedEnd: org.expectedEnd,
      graceMinutes: org.graceMinutes,
      minHours: org.minHours,
      maxAccuracyM: org.maxAccuracyM,
      weekendDays: org.weekendDays ?? [0, 6],
      workplace: workplace
        ? {
            name: workplace.name,
            address: workplace.address ?? null,
            lat: workplace.lat,
            lng: workplace.lng,
            radiusM: workplace.radiusM,
          }
        : null,
    };
  },
});

/**
 * Gallery HR Monthly Timesheet Dashboard:
 *   6 KPI tiles (W/H, Late, Overtime, Leave, No Pay, Invalid Attendance) + month's daily records.
 */
export const monthlySummary = query({
  args: {
    orgId: v.id("organizations"),
    year: v.number(),
    month: v.number(), // 1..12
  },
  handler: async (ctx, { orgId, year, month }) => {
    const member = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;
    const now = Date.now();
    const todayIso = workDate(now, org.timezone);
    const ym = `${year}-${String(month).padStart(2, "0")}`;

    const allAtt = await ctx.db
      .query("attendance")
      .withIndex("by_member_date", (q) => q.eq("memberId", member._id))
      .collect();
    const monthAtt = allAtt.filter((r) => r.workDate.startsWith(ym));

    const holidays = new Set(
      (
        await ctx.db
          .query("holidays")
          .withIndex("by_org", (q) => q.eq("orgId", orgId))
          .collect()
      ).map((h) => h.date),
    );

    const leaveTypes = new Map(
      (
        await ctx.db
          .query("leaveTypes")
          .withIndex("by_org", (q) => q.eq("orgId", orgId))
          .collect()
      ).map((t) => [t._id, t]),
    );

    const leaves = (
      await ctx.db
        .query("leaveRequests")
        .withIndex("by_member", (q) => q.eq("memberId", member._id))
        .collect()
    )
      .filter((r) => r.status === "approved")
      .map((r) => ({
        startDate: r.startDate,
        endDate: r.endDate,
        days: r.days,
        isPaid: leaveTypes.get(r.leaveTypeId)?.isPaid ?? true,
        halfDay: r.halfDay,
      }));

    const kpis = computeMonthlyKpis({
      year,
      month,
      todayIso,
      nowMs: now,
      org,
      holidays,
      attendance: monthAtt.map((r) => ({
        workDate: r.workDate,
        clockInAt: r.clockInAt,
        clockOutAt: r.clockOutAt,
        mode: r.mode,
        clockInStatus: r.clockIn.status,
        clockOutStatus: r.clockOut?.status,
      })),
      approvedLeaves: leaves,
      joinedOn: member.joinedOn,
    });

    return {
      year,
      month,
      timezone: org.timezone,
      ...kpis,
      workedHm: formatHmDuration(kpis.workedMinutes),
      lateHm: formatHmDuration(kpis.lateMinutes),
      overtimeHm: formatHmDuration(kpis.overtimeMinutes),
      rows: monthAtt
        .sort((a, b) => (a.workDate < b.workDate ? 1 : -1))
        .map((r) => ({
          _id: r._id,
          workDate: r.workDate,
          clockInAt: r.clockInAt,
          clockOutAt: r.clockOutAt ?? null,
          workedMs: workedMs(r, now),
          isLate: r.isLate,
          mode: r.mode ?? "office",
          remarks: r.remarks ?? null,
          missedClockOut: isMissedClockOut(r, now, org.timezone),
          clockInStatus: r.clockIn.status,
          clockOutStatus: r.clockOut?.status ?? null,
        })),
    };
  },
});

/** The employee's own history, newest first. Capped so the list stays cheap. */
export const myHistory = query({
  args: { orgId: v.id("organizations"), limit: v.optional(v.number()) },
  handler: async (ctx, { orgId, limit }) => {
    const member = await requireMember(ctx, orgId);
    const org = (await ctx.db.get(orgId))!;
    const now = Date.now();

    const rows = await ctx.db
      .query("attendance")
      .withIndex("by_member_date", (q) => q.eq("memberId", member._id))
      .order("desc")
      .take(Math.min(limit ?? 60, 200));

    return rows.map((r) => ({
      _id: r._id,
      workDate: r.workDate,
      clockInAt: r.clockInAt,
      clockOutAt: r.clockOutAt ?? null,
      workedMs: workedMs(r, now),
      isLate: r.isLate,
      missedClockOut: isMissedClockOut(r, now, org.timezone),
      clockInStatus: r.clockIn.status,
      clockOutStatus: r.clockOut?.status ?? null,
    }));
  },
});
