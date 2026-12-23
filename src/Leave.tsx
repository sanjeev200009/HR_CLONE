import { useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { s, c, radius } from "./ui";
import { LeaveHammockBuddy } from "./AuraBuddy";

// Gallery HR 3-Way Leave Hub:
//   1. Leave Request -> Full Day OR Half Day (Morning / Afternoon)
//   2. Leave Summary -> Balances (Entitled / Carried / Used / Pending / Left) + History + Withdraw
//   3. Short Leave   -> Sri Lankan 1.5–2h Morning / Afternoon / Custom permission + Monthly Quota

type Props = { orgId: Id<"organizations">; timezone: string };
type SubTab = "request" | "summary" | "short";

export default function Leave({ orgId }: Props) {
  const balances = useQuery(api.leave.myBalances, { orgId });
  const requests = useQuery(api.leave.myRequests, { orgId });
  const shortData = useQuery(api.shortLeave.mine, { orgId });

  const requestLeave = useMutation(api.leave.request);
  const cancelLeave = useMutation(api.leave.cancel);
  const requestShort = useMutation(api.shortLeave.request);
  const cancelShort = useMutation(api.shortLeave.cancel);

  const [sub, setSub] = useState<SubTab>("summary");

  // Full / Half-day Leave form state
  const [typeId, setTypeId] = useState<Id<"leaveTypes"> | null>(null);
  const [duration, setDuration] = useState<"full" | "morning" | "afternoon">("full");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [reason, setReason] = useState("");

  // Short Leave form state
  const [slDate, setSlDate] = useState(todayIso());
  const [slSession, setSlSession] = useState<"morning" | "afternoon" | "custom">("morning");
  const [slStart, setSlStart] = useState("09:00");
  const [slEnd, setSlEnd] = useState("10:30");
  const [slReason, setSlReason] = useState("");

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  if (balances === undefined || shortData === undefined) {
    return (
      <View style={[s.screen, { backgroundColor: "transparent", justifyContent: "center" }]}>
        <ActivityIndicator color={c.brand} />
      </View>
    );
  }

  const selectedBalance =
    balances.find((b) => b.leaveTypeId === typeId) ?? balances[0] ?? null;

  async function submitLeave() {
    if (busy || !selectedBalance) return;
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const startClean = start.trim();
      const halfDay =
        duration !== "full" && selectedBalance.allowHalfDay ? duration : undefined;
      await requestLeave({
        orgId,
        leaveTypeId: selectedBalance.leaveTypeId,
        startDate: startClean,
        endDate: halfDay ? startClean : end.trim() || startClean,
        halfDay,
        reason,
      });
      setStart("");
      setEnd("");
      setReason("");
      setDuration("full");
      setOk("Leave request sent for approval.");
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setError(raw.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0]);
    } finally {
      setBusy(false);
    }
  }

  async function submitShortLeave() {
    if (busy) return;
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      await requestShort({
        orgId,
        date: slDate.trim(),
        session: slSession,
        startTime: slStart.trim(),
        endTime: slEnd.trim(),
        reason: slReason,
      });
      setSlReason("");
      setOk("Short leave request sent for approval.");
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setError(raw.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0]);
    } finally {
      setBusy(false);
    }
  }

  function pickShortPreset(sess: "morning" | "afternoon" | "custom") {
    setSlSession(sess);
    if (sess === "morning") {
      setSlStart("09:00");
      setSlEnd("10:30");
    } else if (sess === "afternoon") {
      setSlStart("15:30");
      setSlEnd("17:00");
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: "transparent" }}
      contentContainerStyle={{ padding: 20, paddingBottom: 32 }}
    >
      <View style={{ alignItems: "center", paddingTop: 4, paddingBottom: 10 }}>
        <Text style={s.caption}>Time Off & Permissions</Text>
        <Text style={[s.display, { marginTop: 4, textAlign: "center" }]}>Leave</Text>
      </View>

      {/* Gallery HR 3-Way Sub-Module Switcher */}
      <View style={styles.segWrap}>
        {(
          [
            { key: "summary", label: "Summary" },
            { key: "request", label: "Leave Request" },
            { key: "short", label: "Short Leave" },
          ] as const
        ).map((tab) => {
          const on = sub === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => {
                setSub(tab.key);
                setError(null);
                setOk(null);
              }}
              style={[styles.segBtn, on && styles.segBtnOn]}
            >
              <Text style={[styles.segTxt, on && styles.segTxtOn]}>{tab.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Sunny Hammock Hero */}
      <View style={[s.card, { alignItems: "center", paddingVertical: 12 }]}>
        <LeaveHammockBuddy
          leaveKind={sub === "short" ? "Casual" : selectedBalance?.typeName ?? "Annual"}
        />
      </View>

      {error && <Text style={s.error}>{error}</Text>}
      {ok && <Text style={s.ok}>{ok}</Text>}

      {/* 1. LEAVE SUMMARY */}
      {sub === "summary" && (
        <>
          {balances.length === 0 && (
            <Text style={s.warn}>Your company has not set up any leave types yet.</Text>
          )}
          {balances.map((b, i) => {
            const pool = b.entitledDays + b.carriedDays;
            const usedPct = pool > 0 ? Math.min(100, (b.usedDays / pool) * 100) : 0;
            const tint =
              i % 2 === 0
                ? { bg: c.brandTint, track: c.brandSoft, bar: c.brand, ink: c.brand }
                : { bg: c.infoSoft, track: c.surface, bar: c.info, ink: c.info };
            return (
              <View key={b.leaveTypeId} style={[s.card, { backgroundColor: tint.bg, borderColor: c.border }]}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={s.rowTitle}>{b.typeName}</Text>
                  <View style={[s.pill, { backgroundColor: tint.track }]}>
                    <Text style={[s.pillText, { color: tint.ink }]}>{b.isPaid ? "Paid" : "Unpaid"}</Text>
                  </View>
                </View>

                <Text style={[s.big, { marginTop: 10 }]}>
                  {b.availableDays}
                  <Text style={{ fontSize: 14, fontWeight: "400", color: c.ink2 }}>
                    {"  "}of {pool} days left
                  </Text>
                </Text>

                <View style={styles.barTrack}>
                  <View style={{ width: `${usedPct}%`, height: "100%", backgroundColor: tint.bar }} />
                </View>

                <Text style={s.fine}>
                  {b.usedDays} taken · {b.entitledDays} entitled
                  {b.carriedDays > 0 ? ` + ${b.carriedDays} carried` : ""}
                  {b.pendingDays > 0 ? ` · ${b.pendingDays} pending` : ""}
                </Text>
              </View>
            );
          })}

          <Text style={s.h2}>My leave history</Text>
          {(requests ?? []).length === 0 ? (
            <Text style={s.muted}>No leave requested yet.</Text>
          ) : (
            (requests ?? []).map((item) => (
              <View key={item._id} style={s.row}>
                <Text style={s.rowTitle}>
                  {item.typeName} · {item.days} day{item.days === 1 ? "" : "s"}
                  {item.halfDay ? ` (${item.halfDay})` : ""}
                </Text>
                <Text style={s.rowSub}>
                  {item.startDate}
                  {item.endDate !== item.startDate ? ` → ${item.endDate}` : ""} · {item.status}
                </Text>
                {item.reviewNote && <Text style={s.fine}>Note: {item.reviewNote}</Text>}
                {item.status === "pending" && (
                  <TouchableOpacity
                    onPress={() =>
                      cancelLeave({ orgId, requestId: item._id }).catch((e) =>
                        setError(
                          (e instanceof Error ? e.message : String(e))
                            .replace(/^[\s\S]*Uncaught Error:\s*/, "")
                            .split("\n")[0],
                        ),
                      )
                    }
                  >
                    <Text style={{ color: c.link, marginTop: 8, fontSize: 14 }}>Withdraw request</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </>
      )}

      {/* 2. LEAVE REQUEST (Full Day + Half Day) */}
      {sub === "request" && selectedBalance && (
        <View style={s.card}>
          <Text style={[s.h2, { marginTop: 0 }]}>New leave request</Text>

          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {balances.map((b) => (
              <TouchableOpacity
                key={b.leaveTypeId}
                onPress={() => {
                  setTypeId(b.leaveTypeId);
                  if (!b.allowHalfDay) setDuration("full");
                }}
                style={[s.chip, selectedBalance.leaveTypeId === b.leaveTypeId && s.chipOn]}
              >
                <Text style={selectedBalance.leaveTypeId === b.leaveTypeId ? s.chipTextOn : s.chipText}>
                  {b.typeName} ({b.availableDays}d)
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {selectedBalance.allowHalfDay && (
            <>
              <Text style={s.label}>Duration</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                {(
                  [
                    { k: "full", l: "Full Day" },
                    { k: "morning", l: "Half · AM" },
                    { k: "afternoon", l: "Half · PM" },
                  ] as const
                ).map((opt) => (
                  <TouchableOpacity
                    key={opt.k}
                    onPress={() => setDuration(opt.k)}
                    style={[s.chip, duration === opt.k && s.chipOn]}
                  >
                    <Text style={duration === opt.k ? s.chipTextOn : s.chipText}>{opt.l}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          <Text style={s.label}>First day (YYYY-MM-DD)</Text>
          <TextInput
            style={s.input}
            value={start}
            onChangeText={setStart}
            placeholder="2026-12-22"
            placeholderTextColor={c.ink3}
            autoCapitalize="none"
          />

          {duration === "full" && (
            <>
              <Text style={s.label}>Last day (blank for single day)</Text>
              <TextInput
                style={s.input}
                value={end}
                onChangeText={setEnd}
                placeholder="2026-12-24"
                placeholderTextColor={c.ink3}
                autoCapitalize="none"
              />
            </>
          )}

          <Text style={s.label}>Reason</Text>
          <TextInput
            style={s.input}
            value={reason}
            onChangeText={setReason}
            placeholder="Family matter"
            placeholderTextColor={c.ink3}
          />

          <Text style={s.fine}>Weekends and public holidays in the range are never deducted.</Text>

          <TouchableOpacity style={s.button} onPress={submitLeave} disabled={busy}>
            {busy ? <ActivityIndicator color={c.onDark} /> : <Text style={s.buttonText}>Send request</Text>}
          </TouchableOpacity>
        </View>
      )}

      {/* 3. SHORT LEAVE (Sri Lankan 1.5–2h permission workflow) */}
      {sub === "short" && (
        <>
          <View style={s.card}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={[s.h2, { marginTop: 0, marginBottom: 0 }]}>Short Leave</Text>
              <View style={[s.pill, { backgroundColor: c.brandSoft }]}>
                <Text style={[s.pillText, { color: c.brand }]}>
                  {shortData.remainingThisMonth} of {shortData.monthlyLimit} left ({shortData.month})
                </Text>
              </View>
            </View>

            <Text style={s.label}>Session</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(
                [
                  { k: "morning", l: "Morning" },
                  { k: "afternoon", l: "Afternoon" },
                  { k: "custom", l: "Custom" },
                ] as const
              ).map((opt) => (
                <TouchableOpacity
                  key={opt.k}
                  onPress={() => pickShortPreset(opt.k)}
                  style={[s.chip, slSession === opt.k && s.chipOn]}
                >
                  <Text style={slSession === opt.k ? s.chipTextOn : s.chipText}>{opt.l}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={s.label}>Date (YYYY-MM-DD)</Text>
            <TextInput
              style={s.input}
              value={slDate}
              onChangeText={setSlDate}
              placeholder="2026-12-16"
              placeholderTextColor={c.ink3}
            />

            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>From (HH:MM)</Text>
                <TextInput
                  style={s.input}
                  value={slStart}
                  onChangeText={setSlStart}
                  placeholder="09:00"
                  placeholderTextColor={c.ink3}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.label}>To (HH:MM)</Text>
                <TextInput
                  style={s.input}
                  value={slEnd}
                  onChangeText={setSlEnd}
                  placeholder="10:30"
                  placeholderTextColor={c.ink3}
                />
              </View>
            </View>

            <Text style={s.label}>Reason</Text>
            <TextInput
              style={s.input}
              value={slReason}
              onChangeText={setSlReason}
              placeholder="Bank / medical appointment"
              placeholderTextColor={c.ink3}
            />

            <Text style={s.fine}>Max 2 hours per short leave · up to {shortData.monthlyLimit} per month.</Text>

            <TouchableOpacity style={s.button} onPress={submitShortLeave} disabled={busy}>
              {busy ? <ActivityIndicator color={c.onDark} /> : <Text style={s.buttonText}>Submit Short Leave</Text>}
            </TouchableOpacity>
          </View>

          <Text style={s.h2}>My short leaves</Text>
          {shortData.requests.length === 0 ? (
            <Text style={s.muted}>No short leaves requested yet.</Text>
          ) : (
            shortData.requests.map((r) => (
              <View key={r._id} style={s.row}>
                <Text style={s.rowTitle}>
                  {r.date} · {r.startTime}–{r.endTime} ({r.durationMinutes} min)
                </Text>
                <Text style={s.rowSub}>
                  {r.session} · {r.status} · {r.reason}
                </Text>
                {r.reviewNote && <Text style={s.fine}>Note: {r.reviewNote}</Text>}
                {r.status === "pending" && (
                  <TouchableOpacity
                    onPress={() =>
                      cancelShort({ orgId, requestId: r._id }).catch((e) =>
                        setError(
                          (e instanceof Error ? e.message : String(e))
                            .replace(/^[\s\S]*Uncaught Error:\s*/, "")
                            .split("\n")[0],
                        ),
                      )
                    }
                  >
                    <Text style={{ color: c.link, marginTop: 8, fontSize: 14 }}>Withdraw short leave</Text>
                  </TouchableOpacity>
                )}
              </View>
            ))
          )}
        </>
      )}
    </ScrollView>
  );
}

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

const styles = StyleSheet.create({
  segWrap: {
    flexDirection: "row",
    backgroundColor: c.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.border,
    padding: 4,
  },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: radius.full, alignItems: "center" },
  segBtnOn: { backgroundColor: c.brand },
  segTxt: { fontSize: 12.5, fontWeight: "500", color: c.ink2 },
  segTxtOn: { color: c.onDark },
  barTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: c.surface,
    overflow: "hidden",
    marginTop: 12,
  },
});
