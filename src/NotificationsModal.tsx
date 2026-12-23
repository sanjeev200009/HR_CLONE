import {
  ActivityIndicator,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { c, radius, s, shadowCard } from "./ui";
import { FloatingBuddy } from "./AuraBuddy";

// Gallery HR Notifications Modal + Upcoming Birthdays Modal.
// Renders real Convex notifications (leave/short-leave/correction/timesheet approvals & alerts)
// and privacy-safe Upcoming Birthdays (MM-DD only, hiding birth year).

export function NotificationsModal({
  orgId,
  visible,
  onClose,
}: {
  orgId: Id<"organizations">;
  visible: boolean;
  onClose: () => void;
}) {
  const items = useQuery(api.notifications.list, visible ? { orgId } : "skip");
  const markRead = useMutation(api.notifications.markRead);
  const markAllRead = useMutation(api.notifications.markAllRead);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close notifications">
              <Text style={styles.closeText}>✕</Text>
            </TouchableOpacity>
            <Text style={styles.title}>Notifications</Text>
            <TouchableOpacity onPress={() => void markAllRead({ orgId })} style={styles.markAllBtn}>
              <Text style={styles.markAllText}>Read all</Text>
            </TouchableOpacity>
          </View>

          {items === undefined ? (
            <ActivityIndicator color={c.brand} style={{ marginVertical: 28 }} />
          ) : items.length === 0 ? (
            <View style={{ alignItems: "center", paddingVertical: 24 }}>
              <FloatingBuddy character="sprout" size={72} />
              <Text style={[s.muted, { marginTop: 10, textAlign: "center" }]}>
                You&apos;re all caught up — no notifications yet.
              </Text>
            </View>
          ) : (
            <ScrollView style={{ maxHeight: 420 }} contentContainerStyle={{ gap: 10, paddingBottom: 8 }}>
              {items.map((n) => (
                <TouchableOpacity
                  key={n._id}
                  onPress={() => {
                    if (!n.isRead) void markRead({ orgId, notificationId: n._id });
                  }}
                  style={[styles.row, !n.isRead && styles.rowUnread]}
                >
                  <View style={[styles.avatar, !n.isRead && { backgroundColor: c.brandSoft }]}>
                    <Text style={[styles.avatarTxt, !n.isRead && { color: c.brand }]}>
                      {n.kind.startsWith("leave") || n.kind.startsWith("shortLeave")
                        ? "✦"
                        : n.kind.startsWith("correction")
                          ? "◔"
                          : "✓"}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={styles.rowTitle} numberOfLines={1}>
                        {n.title}
                      </Text>
                      {!n.isRead && <View style={styles.unreadDot} />}
                    </View>
                    <Text style={styles.rowBody}>{n.body}</Text>
                    <Text style={styles.rowTime}>{formatTimestamp(n.createdAt)}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

export function BirthdaysModal({
  orgId,
  visible,
  onClose,
}: {
  orgId: Id<"organizations">;
  visible: boolean;
  onClose: () => void;
}) {
  const list = useQuery(api.directory.upcomingBirthdays, visible ? { orgId, windowDays: 45 } : "skip");

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.canvas }}>
        <View style={styles.sheetTop}>
          <Text style={styles.title}>Upcoming Birthdays</Text>
          <TouchableOpacity onPress={onClose} style={s.buttonSecondary}>
            <Text style={s.buttonSecondaryText}>Done</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 20, gap: 10 }}>
          <View style={{ alignItems: "center", marginBottom: 6 }}>
            <FloatingBuddy character="twins" size={76} />
            <Text style={[s.muted, { textAlign: "center", marginTop: 6 }]}>
              Colleagues celebrating in the next 45 days
            </Text>
          </View>

          {list === undefined ? (
            <ActivityIndicator color={c.brand} style={{ marginTop: 20 }} />
          ) : list.length === 0 ? (
            <View style={[s.card, { alignItems: "center" }]}>
              <Text style={s.muted}>No upcoming birthdays in the next 45 days.</Text>
            </View>
          ) : (
            list.map((b) => (
              <View key={b.memberId} style={[s.card, { marginTop: 0, flexDirection: "row", alignItems: "center", gap: 12 }]}>
                <View style={[styles.avatar, { backgroundColor: b.daysUntil === 0 ? c.stickyYellow : c.brandSoft }]}>
                  <Text style={{ fontSize: 18 }}>{b.daysUntil === 0 ? "🎂" : "🎉"}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.rowTitle}>{b.fullName}</Text>
                  <Text style={s.rowSub}>
                    {[b.jobTitle, b.department].filter(Boolean).join(" · ") || "Team member"}
                  </Text>
                </View>
                <View style={[s.pill, { backgroundColor: b.daysUntil === 0 ? c.stickyYellow : c.brandTint }]}>
                  <Text style={[s.pillText, { color: b.daysUntil === 0 ? c.warn : c.brand }]}>
                    {b.daysUntil === 0 ? "Today!" : b.daysUntil === 1 ? "Tomorrow" : `In ${b.daysUntil}d`}
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function formatTimestamp(ms: number) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(ms));
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(20, 23, 26, 0.42)",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.xl,
    padding: 18,
    ...shadowCard,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: c.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  closeText: { fontSize: 14, fontWeight: "600", color: c.ink2 },
  title: { fontSize: 17, fontWeight: "500", color: c.ink },
  markAllBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  markAllText: { fontSize: 12.5, fontWeight: "500", color: c.brand },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 11,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: c.canvas,
    borderWidth: 1,
    borderColor: c.border,
  },
  rowUnread: {
    backgroundColor: c.brandTint,
    borderColor: c.brandSoft,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: c.surface2,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarTxt: { fontSize: 15, fontWeight: "600", color: c.ink2 },
  rowTitle: { fontSize: 13.5, fontWeight: "600", color: c.ink, flex: 1 },
  unreadDot: { width: 7, height: 7, borderRadius: radius.full, backgroundColor: c.brandLeaf },
  rowBody: { fontSize: 12.5, color: c.ink2, marginTop: 2, lineHeight: 17 },
  rowTime: { fontSize: 11, color: c.ink3, marginTop: 4 },
  sheetTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
});
