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
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { c, radius, s, shadowCard } from "./ui";
import { FloatingBuddy } from "./AuraBuddy";

// Gallery HR "My Team Presence Today":
//   - My Team vs All scope toggle
//   - Date picker (step day backward/forward)
//   - 5-tile live breakdown: Present (green), Absent (red), On Leave (orange), Late (amber), Invalid (slate)
//   - Search input + Status filter chips + Color-ringed employee list

type Props = {
  orgId: Id<"organizations">;
  onBack: () => void;
};

type StatusFilter = "all" | "present" | "absent" | "on_leave" | "late" | "invalid";

const STATUS_META: Record<
  "present" | "absent" | "on_leave" | "late" | "invalid",
  { label: string; ring: string; bg: string; ink: string }
> = {
  present: { label: "Present", ring: c.brandLeaf, bg: c.successSoft, ink: c.success },
  absent: { label: "Absent", ring: c.danger, bg: c.dangerSoft, ink: c.danger },
  on_leave: { label: "On Leave", ring: "#EA580C", bg: "#FFF1E6", ink: "#C2410C" },
  late: { label: "Late", ring: "#D97706", bg: c.warnSoft, ink: c.warn },
  invalid: { label: "Invalid", ring: "#64748B", bg: c.surface2, ink: c.ink2 },
};

export default function Presence({ orgId, onBack }: Props) {
  const [scope, setScope] = useState<"team" | "all">("team");
  const [dayOffset, setDayOffset] = useState(0);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<StatusFilter>("all");

  const dateIso = offsetDateIso(dayOffset);
  const data = useQuery(api.presence.today, {
    orgId,
    date: dateIso,
    scope,
    search: search || undefined,
    statusFilter: filter,
  });

  const pad2 = (n: number) => String(n).padStart(2, "0");

  return (
    <View style={[s.screen, { backgroundColor: "transparent", paddingTop: 6 }]}>
      {/* Top Bar */}
      <View style={styles.topRow}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Text style={styles.backTxt}>← Home</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Team Presence</Text>
        <View style={{ width: 58 }} />
      </View>

      {/* My Team vs All Segmented Toggle */}
      <View style={styles.segWrap}>
        {(["team", "all"] as const).map((k) => {
          const on = scope === k;
          return (
            <TouchableOpacity
              key={k}
              onPress={() => setScope(k)}
              style={[styles.segBtn, on && styles.segBtnOn]}
            >
              <Text style={[styles.segTxt, on && styles.segTxtOn]}>
                {k === "team" ? "My Team" : "All"}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Date Stepper */}
      <View style={styles.dateBar}>
        <TouchableOpacity onPress={() => setDayOffset((d) => d - 1)} style={styles.dateArrow}>
          <Text style={styles.dateArrowTxt}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setDayOffset(0)}>
          <Text style={styles.dateLabel}>{formatDisplayDate(dateIso)}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setDayOffset((d) => Math.min(0, d + 1))}
          disabled={dayOffset >= 0}
          style={[styles.dateArrow, dayOffset >= 0 && { opacity: 0.35 }]}
        >
          <Text style={styles.dateArrowTxt}>›</Text>
        </TouchableOpacity>
      </View>

      {data === undefined ? (
        <ActivityIndicator color={c.brand} style={{ marginTop: 32 }} />
      ) : (
        <FlatList
          data={data.people}
          keyExtractor={(p) => p._id}
          contentContainerStyle={{ paddingBottom: 24 }}
          ListHeaderComponent={
            <>
              {/* 5-Tile Status Breakdown Dashboard in calm AURA pastel palette (Tap any tile to filter!) */}
              <View style={styles.kpiCard}>
                <TouchableOpacity
                  onPress={() => setFilter(filter === "present" ? "all" : "present")}
                  style={[styles.presentHero, filter === "present" && styles.kpiActive]}
                >
                  <Text style={styles.presentHeroLabel}>Present</Text>
                  <Text style={styles.presentHeroVal}>{pad2(data.counts.present)}</Text>
                </TouchableOpacity>

                <View style={styles.kpiGrid}>
                  <TouchableOpacity
                    onPress={() => setFilter(filter === "absent" ? "all" : "absent")}
                    style={[styles.kpiTile, { backgroundColor: c.dangerSoft }, filter === "absent" && styles.kpiActive]}
                  >
                    <Text style={[styles.kpiTileLabel, { color: c.danger }]}>Absent</Text>
                    <Text style={[styles.kpiTileVal, { color: c.danger }]}>{pad2(data.counts.absent)}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setFilter(filter === "on_leave" ? "all" : "on_leave")}
                    style={[styles.kpiTile, { backgroundColor: c.stickyYellow }, filter === "on_leave" && styles.kpiActive]}
                  >
                    <Text style={[styles.kpiTileLabel, { color: c.warn }]}>On Leave</Text>
                    <Text style={[styles.kpiTileVal, { color: c.warn }]}>{pad2(data.counts.onLeave)}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setFilter(filter === "late" ? "all" : "late")}
                    style={[styles.kpiTile, { backgroundColor: c.warnSoft }, filter === "late" && styles.kpiActive]}
                  >
                    <Text style={[styles.kpiTileLabel, { color: c.warn }]}>Late</Text>
                    <Text style={[styles.kpiTileVal, { color: c.warn }]}>{pad2(data.counts.late)}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => setFilter(filter === "invalid" ? "all" : "invalid")}
                    style={[styles.kpiTile, { backgroundColor: c.surface2 }, filter === "invalid" && styles.kpiActive]}
                  >
                    <Text style={[styles.kpiTileLabel, { color: c.ink2 }]}>Invalid</Text>
                    <Text style={[styles.kpiTileVal, { color: c.ink }]}>{pad2(data.counts.invalid)}</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Search + Filter Reset Row */}
              <View style={styles.searchRow}>
                <TextInput
                  style={[s.input, { flex: 1, marginTop: 0, backgroundColor: c.surface }]}
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search name, number or department"
                  placeholderTextColor={c.ink3}
                  autoCapitalize="none"
                />
                {filter !== "all" && (
                  <TouchableOpacity onPress={() => setFilter("all")} style={styles.resetChip}>
                    <Text style={styles.resetTxt}>All ✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            </>
          }
          ListEmptyComponent={
            <View style={{ alignItems: "center", paddingVertical: 24 }}>
              <FloatingBuddy character="scout" size={70} />
              <Text style={[s.muted, { marginTop: 8 }]}>No team members match this filter.</Text>
            </View>
          }
          renderItem={({ item }) => {
            const meta = STATUS_META[item.status];
            const initials = item.fullName
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((p) => p[0]?.toUpperCase() ?? "")
              .join("");
            return (
              <View style={styles.personRow}>
                <View style={[styles.ringAvatar, { borderColor: meta.ring }]}>
                  <Text style={styles.ringAvatarTxt}>{initials || "?"}</Text>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.rowTitle} numberOfLines={1}>
                    {item.fullName}
                  </Text>
                  <Text style={s.rowSub} numberOfLines={1}>
                    {item.employeeNumber ? `Number: ${item.employeeNumber}` : item.jobTitle ?? "Employee"}
                    {item.clockInAt ? ` · In ${formatHmLocal(item.clockInAt, data.timezone)}` : ""}
                    {item.mode === "remote" ? " · Remote" : ""}
                  </Text>
                </View>
                <View style={[s.pill, { backgroundColor: meta.bg }]}>
                  <Text style={[s.pillText, { color: meta.ink }]}>{meta.label}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

function offsetDateIso(days: number): string {
  const now = new Date();
  const utc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days);
  return new Date(utc).toISOString().slice(0, 10);
}

function formatDisplayDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(d)
    .toUpperCase();
}

function formatHmLocal(at: number, tz: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(at));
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
  segTxt: { fontSize: 13.5, fontWeight: "500", color: c.ink2 },
  segTxtOn: { color: c.onDark },
  dateBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 10,
  },
  dateArrow: { paddingHorizontal: 8, paddingVertical: 2 },
  dateArrowTxt: { fontSize: 20, fontWeight: "500", color: c.brand },
  dateLabel: { fontSize: 13.5, fontWeight: "600", color: c.ink, letterSpacing: 0.4 },
  kpiCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: 12,
    marginTop: 12,
    borderWidth: 1,
    borderColor: c.border,
    gap: 8,
    ...shadowCard,
  },
  presentHero: {
    backgroundColor: c.stickyMint,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  presentHeroLabel: { color: c.brand, fontSize: 14.5, fontWeight: "500" },
  presentHeroVal: {
    color: c.brandStrong,
    fontSize: 20,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  kpiTile: {
    width: "48.6%",
    borderRadius: radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  kpiActive: {
    borderWidth: 2,
    borderColor: c.ink,
  },
  kpiTileLabel: { color: "#FFFFFF", fontSize: 13, fontWeight: "500" },
  kpiTileVal: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
    fontVariant: ["tabular-nums"],
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 12,
    marginBottom: 8,
  },
  resetChip: {
    backgroundColor: c.brandSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.md,
  },
  resetTxt: { fontSize: 12.5, fontWeight: "500", color: c.brand },
  personRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    padding: 12,
    marginTop: 8,
  },
  ringAvatar: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    borderWidth: 2.5,
    backgroundColor: c.brandTint,
    alignItems: "center",
    justifyContent: "center",
  },
  ringAvatarTxt: { fontSize: 13.5, fontWeight: "600", color: c.brand },
});
