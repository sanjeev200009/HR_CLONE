import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { s, c, radius, shadowCard } from "./ui";
import Week from "./Week";

// Gallery HR Timesheet Module:
//   - Year selector (2025 / 2026) + Month selector (Jan .. Dec)
//   - 6-Tile Monthly KPI Summary: W/H, Late, Overtime, Leave, No Pay, Invalid Attendance
//   - "View Timesheet" toggle drilling into Weekly Submission (BarHopBuddy) + Daily Attendance
//     log with Missed Clock-Out Correction Requests.

type Props = { orgId: Id<"organizations">; timezone: string };

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function History({ orgId, timezone }: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1); // 1..12
  const [showDetails, setShowDetails] = useState(false);

  const summary = useQuery(api.attendance.monthlySummary, { orgId, year, month });
  const pending = useQuery(api.corrections.mine, { orgId });
  const request = useMutation(api.corrections.request);

  const [editing, setEditing] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [outTime, setOutTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  if (summary === undefined) {
    return (
      <View style={[s.screen, { backgroundColor: "transparent", justifyContent: "center" }]}>
        <ActivityIndicator color={c.brand} />
      </View>
    );
  }

  const pendingFor = new Set(
    (pending ?? []).filter((p) => p.status === "pending").map((p) => p.attendanceId),
  );

  async function submit(row: (typeof summary)["rows"][number]) {
    setError(null);
    try {
      const at = instantFor(row.workDate, outTime, timezone);
      await request({
        orgId,
        attendanceId: row._id,
        requestedChange: { clockOutAt: at },
        reason,
      });
      setEditing(null);
      setReason("");
      setOutTime("");
      setDone(row.workDate);
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setError(raw.replace(/^.*Uncaught Error:\s*/s, "").split("\n")[0]);
    }
  }

  const tiles = [
    { label: "W/H", value: summary.workedHm, bg: c.stickyMint, ink: c.brandStrong, sub: c.brand },
    { label: "Late", value: summary.lateHm, bg: c.stickyYellow, ink: c.warn, sub: c.warn },
    { label: "Overtime", value: summary.overtimeHm, bg: c.stickySky, ink: c.info, sub: c.info },
    { label: "Leave", value: `${summary.leaveDays} day(s)`, bg: c.stickyLilac, ink: c.violet, sub: c.violet },
    { label: "No Pay", value: `${summary.noPayDays} day(s)`, bg: c.dangerSoft, ink: c.danger, sub: c.danger },
    { label: "Invalid Attendance", value: `${summary.invalidDays} day(s)`, bg: c.surface, ink: c.ink, sub: c.ink2 },
  ];

  return (
    <View style={[s.screen, { backgroundColor: "transparent" }]}>
      <FlatList
        data={showDetails ? summary.rows : []}
        keyExtractor={(r) => r._id}
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          <>
            <View style={{ alignItems: "center", paddingTop: 4, paddingBottom: 8 }}>
              <Text style={s.caption}>Attendance & Timesheet</Text>
              <Text style={[s.display, { marginTop: 4, textAlign: "center" }]}>Timesheet</Text>
            </View>

            {/* Year Selector Strip */}
            <View style={styles.selectorBar}>
              <TouchableOpacity onPress={() => setYear((y) => y - 1)} style={styles.arrowBtn}>
                <Text style={styles.arrowTxt}>‹</Text>
              </TouchableOpacity>
              <View style={{ flexDirection: "row", gap: 10 }}>
                {[year - 1, year].map((y) => (
                  <TouchableOpacity
                    key={y}
                    onPress={() => setYear(y)}
                    style={[styles.selPill, y === year && styles.selPillYear]}
                  >
                    <Text style={[styles.selTxt, y === year && styles.selTxtOn]}>{y}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                onPress={() => setYear((y) => Math.min(now.getFullYear(), y + 1))}
                style={styles.arrowBtn}
              >
                <Text style={styles.arrowTxt}>›</Text>
              </TouchableOpacity>
            </View>

            {/* Month Selector Strip */}
            <View style={[styles.selectorBar, { marginTop: 8 }]}>
              <TouchableOpacity
                onPress={() => {
                  if (month === 1) {
                    setMonth(12);
                    setYear((y) => y - 1);
                  } else setMonth((m) => m - 1);
                }}
                style={styles.arrowBtn}
              >
                <Text style={styles.arrowTxt}>‹</Text>
              </TouchableOpacity>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {[month === 1 ? 12 : month - 1, month].map((m) => (
                  <TouchableOpacity
                    key={m}
                    onPress={() => setMonth(m)}
                    style={[styles.selPill, m === month && styles.selPillMonth]}
                  >
                    <Text style={[styles.selTxt, m === month && styles.selTxtOn]}>
                      {MONTHS[m - 1]}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                onPress={() => {
                  if (month === 12) {
                    setMonth(1);
                    setYear((y) => y + 1);
                  } else setMonth((m) => m + 1);
                }}
                style={styles.arrowBtn}
              >
                <Text style={styles.arrowTxt}>›</Text>
              </TouchableOpacity>
            </View>

            {/* 6-Tile Monthly KPI Summary Grid as Staggered Washi-Taped Muse Sticky Notes */}
            <View style={styles.kpiGrid}>
              {tiles.map((t, idx) => {
                const tilts = ["-1.6deg", "1.4deg", "-1.2deg", "1.7deg", "-1deg", "1.2deg"];
                return (
                  <View
                    key={t.label}
                    style={[
                      styles.kpiTile,
                      {
                        backgroundColor: t.bg,
                        transform: [{ rotate: tilts[idx % tilts.length] }],
                      },
                    ]}
                  >
                    <View
                      style={{
                        position: "absolute",
                        top: -6,
                        alignSelf: "center",
                        width: 40,
                        height: 13,
                        backgroundColor: "rgba(226, 219, 196, 0.78)",
                        borderRadius: 2,
                      }}
                    />
                    <Text style={[styles.kpiLabel, { color: t.sub }]}>{t.label}</Text>
                    <Text style={[styles.kpiVal, { color: t.ink }]}>{t.value}</Text>
                  </View>
                );
              })}
            </View>

            {/* View Timesheet / Hide Details CTA */}
            <TouchableOpacity
              onPress={() => setShowDetails((v) => !v)}
              style={[s.button, { marginTop: 14 }]}
            >
              <Text style={s.buttonText}>
                {showDetails ? "Hide Daily Timesheet" : "View Timesheet"}
              </Text>
            </TouchableOpacity>

            {showDetails && (
              <>
                <Week orgId={orgId} />
                <Text style={s.h2}>
                  Daily records · {MONTHS[month - 1]} {year}
                </Text>
              </>
            )}
          </>
        }
        ListEmptyComponent={
          showDetails ? (
            <Text style={s.muted}>No attendance recorded for {MONTHS[month - 1]} {year}.</Text>
          ) : null
        }
        renderItem={({ item }) => {
          const isEditing = editing === item._id;
          return (
            <View style={s.row}>
              <Text style={s.rowTitle}>
                {item.workDate} · {fmt(item.workedMs)}
                {item.mode === "remote" ? " · Remote" : ""}
              </Text>
              <Text style={s.rowSub}>
                {time(item.clockInAt, timezone)} –{" "}
                {item.clockOutAt ? time(item.clockOutAt, timezone) : "—"}
                {item.isLate ? " · late" : ""}
                {item.clockInStatus !== "verified" ? ` · ${item.clockInStatus}` : ""}
              </Text>
              {item.remarks && <Text style={s.fine}>Note: {item.remarks}</Text>}

              {item.missedClockOut && !pendingFor.has(item._id) && (
                <>
                  <Text style={s.warn}>No clock-out recorded for this day.</Text>
                  {!isEditing ? (
                    <TouchableOpacity onPress={() => { setEditing(item._id); setError(null); }}>
                      <Text style={{ color: c.link, marginTop: 8 }}>Request a correction</Text>
                    </TouchableOpacity>
                  ) : (
                    <View>
                      <Text style={s.label}>What time did you leave? (HH:MM)</Text>
                      <TextInput
                        style={s.input}
                        value={outTime}
                        onChangeText={setOutTime}
                        placeholder="17:30"
                        placeholderTextColor={c.ink3}
                        keyboardType="numbers-and-punctuation"
                      />
                      <Text style={s.label}>Reason</Text>
                      <TextInput
                        style={s.input}
                        value={reason}
                        onChangeText={setReason}
                        placeholder="Phone battery died"
                        placeholderTextColor={c.ink3}
                      />
                      {error && <Text style={s.error}>{error}</Text>}
                      <TouchableOpacity style={s.button} onPress={() => submit(item)}>
                        <Text style={s.buttonText}>Send to admin</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setEditing(null)}>
                        <Text style={s.link}>Cancel</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </>
              )}

              {pendingFor.has(item._id) && (
                <Text style={s.fine}>Correction requested — waiting for approval.</Text>
              )}
              {done === item.workDate && <Text style={s.ok}>Correction sent.</Text>}
            </View>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  selectorBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...shadowCard,
  },
  arrowBtn: { paddingHorizontal: 10, paddingVertical: 2 },
  arrowTxt: { fontSize: 20, fontWeight: "600", color: c.brand },
  selPill: { paddingHorizontal: 16, paddingVertical: 6, borderRadius: radius.full },
  selPillYear: { backgroundColor: c.brand },
  selPillMonth: { backgroundColor: c.brandStrong },
  selTxt: { fontSize: 14, fontWeight: "500", color: c.ink2 },
  selTxtOn: { color: "#FFFFFF" },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },
  kpiTile: {
    width: "48.4%",
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: 16,
    paddingHorizontal: 14,
    alignItems: "center",
    justifyContent: "center",
    ...shadowCard,
  },
  kpiLabel: { fontSize: 12.5, fontWeight: "500", textAlign: "center" },
  kpiVal: {
    fontSize: 20,
    fontWeight: "500",
    marginTop: 5,
    fontVariant: ["tabular-nums"],
  },
});

function instantFor(workDate: string, hhmm: string, timezone: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) throw new Error("Enter the time as HH:MM, for example 17:30");
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error("That is not a real time");

  let guess = Date.parse(`${workDate}T${pad(h)}:${pad(min)}:00Z`);
  if (Number.isNaN(guess)) throw new Error("Could not read that date");

  for (let i = 0; i < 2; i++) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: timezone,
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(new Date(guess));
    const gotH = Number(parts.find((p) => p.type === "hour")?.value ?? "0") % 24;
    const gotM = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
    const driftMin = h * 60 + min - (gotH * 60 + gotM);
    if (driftMin === 0) break;
    guess += driftMin * 60_000;
  }
  return guess;
}

const pad = (n: number) => String(n).padStart(2, "0");

function time(at: number, timezone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(at));
}

function fmt(ms: number) {
  const total = Math.floor(ms / 60000);
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`;
}
