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
import { c, radius, s } from "./ui";
import { FloatingBuddy } from "./AuraBuddy";

// Gallery HR Actionable Inbox:
//   - "Approvals" tab (Managers & Admins): 1-tap Approve / Reject for Leave, Short Leave,
//     Attendance Corrections, and Weekly Timesheets right on mobile.
//   - "My Requests" tab (Everyone): Unified tracker for all your own requests & statuses.

type Props = {
  orgId: Id<"organizations">;
  onBack: () => void;
};

export default function Inbox({ orgId, onBack }: Props) {
  const data = useQuery(api.inbox.summary, { orgId });
  const reviewLeave = useMutation(api.leave.review);
  const reviewShort = useMutation(api.shortLeave.review);
  const reviewCorrection = useMutation(api.inbox.reviewCorrection);
  const reviewTimesheet = useMutation(api.timesheets.review);

  const [tab, setTab] = useState<"approvals" | "mine">("approvals");
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (data === undefined) {
    return (
      <View style={[s.screen, { backgroundColor: "transparent", justifyContent: "center" }]}>
        <ActivityIndicator color={c.brand} />
      </View>
    );
  }

  const activeTab = !data.canApprove ? "mine" : tab;

  async function decide(
    item: (typeof data)["approvals"][number],
    approve: boolean,
  ) {
    setBusyId(item.id);
    setErr(null);
    const note = noteById[item.id]?.trim() || undefined;
    try {
      if (item.kind === "leave") {
        await reviewLeave({ orgId, requestId: item.id as Id<"leaveRequests">, approve, note });
      } else if (item.kind === "short_leave") {
        await reviewShort({ orgId, requestId: item.id as Id<"shortLeaves">, approve, note });
      } else if (item.kind === "correction") {
        await reviewCorrection({ orgId, correctionId: item.id as Id<"corrections">, approve });
      } else if (item.kind === "timesheet") {
        await reviewTimesheet({
          orgId,
          timesheetId: item.id as Id<"timesheets">,
          approve,
          note: note ?? (approve ? undefined : "Please review and resubmit"),
        });
      }
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setErr(raw.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0]);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <View style={[s.screen, { backgroundColor: "transparent", paddingTop: 6 }]}>
      <View style={styles.topRow}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backTxt}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Inbox</Text>
        <View style={{ width: 58 }} />
      </View>

      {data.canApprove && (
        <View style={styles.segWrap}>
          <TouchableOpacity
            onPress={() => setTab("approvals")}
            style={[styles.segBtn, activeTab === "approvals" && styles.segBtnOn]}
          >
            <Text style={[styles.segTxt, activeTab === "approvals" && styles.segTxtOn]}>
              Approvals ({data.pendingCount})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTab("mine")}
            style={[styles.segBtn, activeTab === "mine" && styles.segBtnOn]}
          >
            <Text style={[styles.segTxt, activeTab === "mine" && styles.segTxtOn]}>
              My Requests ({data.myRequests.length})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {err && <Text style={[s.error, { marginTop: 8 }]}>{err}</Text>}

      <ScrollView contentContainerStyle={{ paddingBottom: 28, paddingTop: 10 }}>
        {activeTab === "approvals" ? (
          data.approvals.length === 0 ? (
            <View style={[s.card, { alignItems: "center", paddingVertical: 26 }]}>
              <FloatingBuddy character="sprout" size={76} />
              <Text style={[s.rowTitle, { marginTop: 10 }]}>All clear!</Text>
              <Text style={[s.muted, { textAlign: "center", marginTop: 4 }]}>
                No pending team requests waiting for your approval.
              </Text>
            </View>
          ) : (
            data.approvals.map((item) => {
              const busy = busyId === item.id;
              return (
                <View key={`${item.kind}-${item.id}`} style={s.card}>
                  <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                    <Text style={s.rowTitle}>{item.employeeName}</Text>
                    <View style={[s.pill, { backgroundColor: c.brandTint }]}>
                      <Text style={[s.pillText, { color: c.brand }]}>
                        {item.kind === "short_leave"
                          ? "Short Leave"
                          : item.kind.charAt(0).toUpperCase() + item.kind.slice(1)}
                      </Text>
                    </View>
                  </View>
                  <Text style={[s.rowSub, { color: c.ink, fontWeight: "500", marginTop: 4 }]}>
                    {item.title}
                  </Text>
                  <Text style={s.rowSub}>{item.subtitle}</Text>
                  <Text style={[s.fine, { marginTop: 6 }]}>“{item.reason}”</Text>

                  <TextInput
                    style={[s.input, { marginTop: 10, paddingVertical: 8 }]}
                    value={noteById[item.id] ?? ""}
                    onChangeText={(txt) => setNoteById((prev) => ({ ...prev, [item.id]: txt }))}
                    placeholder="Optional note (required to reject timesheet)"
                    placeholderTextColor={c.ink3}
                  />

                  <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => void decide(item, true)}
                      style={[styles.actionBtn, { backgroundColor: c.brand, flex: 1 }]}
                    >
                      {busy ? (
                        <ActivityIndicator color={c.onDark} />
                      ) : (
                        <Text style={styles.actionBtnTxt}>Approve</Text>
                      )}
                    </TouchableOpacity>
                    <TouchableOpacity
                      disabled={busy}
                      onPress={() => void decide(item, false)}
                      style={[styles.actionBtn, { backgroundColor: c.dangerSoft, flex: 1 }]}
                    >
                      <Text style={[styles.actionBtnTxt, { color: c.danger }]}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )
        ) : data.myRequests.length === 0 ? (
          <View style={[s.card, { alignItems: "center", paddingVertical: 26 }]}>
            <FloatingBuddy character="scholar" size={76} />
            <Text style={[s.muted, { marginTop: 10, textAlign: "center" }]}>
              No leave, short leave, or correction requests submitted yet.
            </Text>
          </View>
        ) : (
          data.myRequests.map((r) => {
            const tone =
              r.status === "approved"
                ? { bg: c.successSoft, ink: c.success }
                : r.status === "rejected"
                  ? { bg: c.dangerSoft, ink: c.danger }
                  : r.status === "cancelled"
                    ? { bg: c.surface2, ink: c.ink3 }
                    : { bg: c.warnSoft, ink: c.warn };
            return (
              <View key={`${r.kind}-${r.id}`} style={s.row}>
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                  <Text style={s.rowTitle}>{r.title}</Text>
                  <View style={[s.pill, { backgroundColor: tone.bg }]}>
                    <Text style={[s.pillText, { color: tone.ink }]}>{r.status}</Text>
                  </View>
                </View>
                <Text style={s.rowSub}>{r.subtitle}</Text>
                {r.note && <Text style={s.fine}>Note: {r.note}</Text>}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  backBtn: { paddingVertical: 6, paddingRight: 10 },
  backTxt: { color: c.brand, fontSize: 14, fontWeight: "500" },
  headerTitle: { fontSize: 17, fontWeight: "500", color: c.ink },
  segWrap: {
    flexDirection: "row",
    backgroundColor: c.surface,
    borderRadius: radius.full,
    padding: 4,
    borderWidth: 1,
    borderColor: c.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: radius.full,
    alignItems: "center",
  },
  segBtnOn: { backgroundColor: c.brand },
  segTxt: { fontSize: 13, fontWeight: "500", color: c.ink2 },
  segTxtOn: { color: c.onDark },
  actionBtn: {
    borderRadius: radius.full,
    paddingVertical: 11,
    alignItems: "center",
  },
  actionBtnTxt: { color: c.onDark, fontSize: 13.5, fontWeight: "500" },
});
