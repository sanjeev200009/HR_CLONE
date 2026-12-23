import { useMemo, useState } from "react";
import {
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { c, radius, s, shadowAura, shadowCard, shadowSticky } from "./ui";
import { SwapView } from "./Motion";
import { AuraBackdrop } from "./AuraBackdrop";
import { FloatingBuddy, ScholarCompanion } from "./AuraBuddy";

// AURA Reading Companion & Company Rules Guide.
// Scholar (gold glasses + clipboard) stands freely beside the left edge of the prompt box
// (inspired by AURA's Mira reading companion) with zero background box, leaning in when asked.

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export type OrgRules = {
  orgName: string;
  firstName: string;
  roleLine?: string;
  expectedStart: string;
  expectedEnd: string;
  graceMinutes: number;
  minHours: number;
  maxAccuracyM: number;
  weekendDays: number[];
  workplace: { name: string; radiusM: number } | null;
};

type RuleCard = {
  id: string;
  chip: string;
  title: string;
  summary: string;
  details: string;
  bg: string;
  keywords: string[];
};

function formatWeekends(days: number[]) {
  if (!days.length) return "none set";
  return days.map((d) => DAY_NAMES[d] ?? String(d)).join(" & ");
}

function addMinutesHm(hm: string, add: number) {
  const [hStr, mStr] = hm.split(":");
  const total = (Number(hStr) * 60 + Number(mStr) + add + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export default function AuraGuide({ rules }: { rules: OrgRules }) {
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const cards = useMemo<RuleCard[]>(() => {
    const lateAfter = addMinutesHm(rules.expectedStart, rules.graceMinutes);
    const reminderAt = addMinutesHm(rules.expectedEnd, 60);
    const wpText = rules.workplace
      ? `${rules.workplace.name} (within ${rules.workplace.radiusM}m radius)`
      : "No workplace assigned yet — ask your HR admin to assign one";

    return [
      {
        id: "shift",
        chip: "Shift & late",
        title: "Work hours & grace period",
        summary: `Shift ${rules.expectedStart}–${rules.expectedEnd} · ${rules.graceMinutes} min grace · ${rules.minHours}h target`,
        details: `Your expected day runs from ${rules.expectedStart} to ${rules.expectedEnd} (${rules.minHours} hours minimum). Clocking in after ${lateAfter} (${rules.graceMinutes} minutes grace) is marked late. Weekends (${formatWeekends(rules.weekendDays)}) and public holidays are never marked late.`,
        bg: c.stickyMint,
        keywords: ["shift", "time", "start", "end", "late", "grace", "hours", "weekend", "work"],
      },
      {
        id: "gps",
        chip: "GPS check",
        title: "Location & privacy promise",
        summary: rules.workplace
          ? `${rules.workplace.name} · ${rules.workplace.radiusM}m zone · ≤${rules.maxAccuracyM}m accuracy`
          : "Workplace not assigned yet",
        details: `Assigned workplace: ${wpText}. GPS accuracy must be within ${rules.maxAccuracyM}m to verify. Location is read ONLY at the moment you tap Clock In or Clock Out — never tracked in the background.`,
        bg: c.stickySky,
        keywords: ["gps", "location", "map", "radius", "workplace", "range", "accuracy", "track", "background", "privacy", "mock"],
      },
      {
        id: "missed",
        chip: "Missed out",
        title: "Forgot to clock out or GPS failed?",
        summary: `Reminder at ${reminderAt} · Never auto-closed · Request a fix in Hours`,
        details: `If GPS fails or you are outside the zone, your clock-in is still recorded and flagged for admin review — never rejected. If you forget to clock out, we send one reminder around ${reminderAt}. Open sessions are never auto-closed; open the Hours tab to submit a correction.`,
        bg: c.stickyYellow,
        keywords: ["forgot", "miss", "missed", "out", "correction", "fix", "reminder", "push", "fail", "outside", "flagged"],
      },
      {
        id: "leave",
        chip: "Leave & pay",
        title: "Leave, timesheets & payslips",
        summary: "Weekends & holidays skipped · Submit weekly · Finalised payslips only",
        details: `Weekends (${formatWeekends(rules.weekendDays)}) and company holidays are never deducted from leave requests. Review and submit your weekly hours under the Hours tab. Finalised monthly payslips appear under Pay with every deduction itemised.`,
        bg: c.stickyLilac,
        keywords: ["leave", "holiday", "poya", "timesheet", "week", "pay", "payslip", "salary", "epf", "etf", "overtime"],
      },
    ];
  }, [rules]);

  const activeCard = useMemo<RuleCard | null>(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      const hit = cards.find(
        (card) =>
          card.keywords.some((k) => q.includes(k)) ||
          card.title.toLowerCase().includes(q) ||
          card.details.toLowerCase().includes(q),
      );
      if (hit) return hit;
    }
    if (selectedId) return cards.find((card) => card.id === selectedId) ?? null;
    return null;
  }, [query, selectedId, cards]);

  const hasUnmatchedQuery = query.trim().length > 0 && activeCard === null;

  return (
    <View style={styles.wrap}>
      <View style={styles.companionRow}>
        <ScholarCompanion
          curious={Boolean(activeCard || query.trim())}
          onPress={() => setModalOpen(true)}
        />
        <View style={styles.promptBox}>
          <View style={styles.promptHeader}>
            <View style={styles.auraDot} />
            <Text style={styles.auraTag}>AURA · Company rules</Text>
          </View>

          <TextInput
            style={styles.promptInput}
            value={query}
            onChangeText={(txt) => {
              setQuery(txt);
              if (txt.trim()) setSelectedId(null);
            }}
            placeholder="Ask AURA about shift, late, GPS or leave…"
            placeholderTextColor={c.ink3}
            returnKeyType="search"
          />

          {/* Quick rule chips */}
          <View style={styles.chipRow}>
            {cards.map((card) => {
              const on = activeCard?.id === card.id && !query.trim();
              return (
                <TouchableOpacity
                  key={card.id}
                  style={[styles.miniChip, on && styles.miniChipOn]}
                  onPress={() => {
                    setQuery("");
                    setSelectedId(on ? null : card.id);
                  }}
                >
                  <Text style={[styles.miniChipText, on && styles.miniChipTextOn]}>
                    {card.chip}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Instant grounded answer with AURA's single 6px composite SwapView */}
          {activeCard && (
            <SwapView triggerKey={activeCard.id} style={[styles.answerBox, { backgroundColor: activeCard.bg }]}>
              <Text style={styles.answerTitle}>{activeCard.title}</Text>
              <Text style={styles.answerBody}>{activeCard.details}</Text>
            </SwapView>
          )}

          {hasUnmatchedQuery && (
            <View style={[styles.answerBox, { backgroundColor: c.surface2 }]}>
              <Text style={styles.answerBody}>
                Try asking about shift times, grace minutes, GPS check, missed clock-out, or leave —
                or tap Read rules below.
              </Text>
            </View>
          )}

          <View style={styles.footerRow}>
            <Text style={styles.footerHint} numberOfLines={1}>
              Live rules for {rules.orgName}
            </Text>
            <TouchableOpacity
              style={styles.rulesCta}
              onPress={() => setModalOpen(true)}
              accessibilityRole="button"
              accessibilityLabel="Read all company rules"
            >
              <Text style={styles.rulesCtaText}>Read rules →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Full Company Rules Sheet */}
      <Modal
        visible={modalOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setModalOpen(false)}
      >
        <AuraBackdrop mood="clock">
          <SafeAreaView style={styles.modalSafe}>
          <ScrollView contentContainerStyle={styles.modalContent}>
            <View style={styles.modalTopRow}>
              <View style={styles.modalBadge}>
                <View style={styles.auraDot} />
                <Text style={styles.auraTag}>AURA Guide</Text>
              </View>
              <TouchableOpacity
                onPress={() => setModalOpen(false)}
                style={s.buttonSecondary}
                accessibilityRole="button"
                accessibilityLabel="Close company rules"
              >
                <Text style={s.buttonSecondaryText}>Close</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.modalHero}>
              <FloatingBuddy character="scholar" size={96} />
              <Text style={[s.display, { textAlign: "center", marginTop: 8 }]}>
                Hi {rules.firstName},
              </Text>
              <Text style={[s.muted, { textAlign: "center", marginTop: 2 }]}>
                here are {rules.orgName}&apos;s everyday rules
                {rules.roleLine ? ` · ${rules.roleLine}` : ""}
              </Text>
            </View>

            {cards.map((card) => (
              <View key={card.id} style={[styles.stickyCard, { backgroundColor: card.bg }]}>
                <Text style={styles.stickyTitle}>{card.title}</Text>
                <Text style={styles.stickySummary}>{card.summary}</Text>
                <Text style={styles.stickyBody}>{card.details}</Text>
              </View>
            ))}

            <View style={[styles.stickyCard, { backgroundColor: c.brandTint, borderWidth: 1, borderColor: c.brandSoft }]}>
              <Text style={styles.stickyTitle}>Your personal privacy</Text>
              <Text style={styles.stickyBody}>
                Your phone number and emergency contact are visible only to you, your manager, and
                your HR admin. Location is never recorded in the background.
              </Text>
            </View>

            <TouchableOpacity style={s.button} onPress={() => setModalOpen(false)}>
              <Text style={s.buttonText}>Got it</Text>
            </TouchableOpacity>
          </ScrollView>
          </SafeAreaView>
        </AuraBackdrop>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 18,
  },
  companionRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
  },
  mascotWrap: {
    width: 68,
    height: 78,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  mascot: {
    width: 68,
    height: 78,
    borderRadius: radius.md,
  },
  promptBox: {
    flex: 1,
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.borderStrong,
    padding: 14,
    ...shadowAura,
  },
  promptHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  auraDot: {
    width: 8,
    height: 8,
    borderRadius: radius.full,
    backgroundColor: c.aura1,
  },
  auraTag: {
    fontSize: 11.5,
    fontWeight: "500",
    color: c.ink2,
    letterSpacing: 0.2,
  },
  promptInput: {
    fontSize: 13.5,
    fontWeight: "400",
    color: c.ink,
    paddingVertical: 4,
    paddingHorizontal: 0,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginTop: 8,
  },
  miniChip: {
    backgroundColor: c.surface2,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: c.border,
  },
  miniChipOn: {
    backgroundColor: c.brandSoft,
    borderColor: c.brand,
  },
  miniChipText: {
    fontSize: 11.5,
    fontWeight: "400",
    color: c.ink2,
  },
  miniChipTextOn: {
    color: c.brand,
    fontWeight: "500",
  },
  answerBox: {
    borderRadius: radius.sm,
    padding: 10,
    marginTop: 10,
  },
  answerTitle: {
    fontSize: 12.5,
    fontWeight: "500",
    color: c.marker,
    marginBottom: 3,
  },
  answerBody: {
    fontSize: 12,
    fontWeight: "400",
    color: c.ink,
    lineHeight: 18,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: c.border,
  },
  footerHint: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: "400",
    color: c.ink3,
  },
  rulesCta: {
    backgroundColor: c.brand,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  rulesCtaText: {
    color: c.onDark,
    fontSize: 11.5,
    fontWeight: "500",
  },
  modalSafe: {
    flex: 1,
    backgroundColor: "transparent",
  },
  modalContent: {
    padding: 20,
    paddingBottom: 36,
  },
  modalTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
    ...shadowCard,
  },
  modalHero: {
    alignItems: "center",
    marginTop: 12,
    marginBottom: 16,
  },
  modalMascot: {
    width: 108,
    height: 108,
    borderRadius: radius.lg,
  },
  stickyCard: {
    borderRadius: radius.md,
    padding: 16,
    marginTop: 12,
    ...shadowSticky,
  },
  stickyTitle: {
    fontSize: 14.5,
    fontWeight: "500",
    color: c.marker,
  },
  stickySummary: {
    fontSize: 12,
    fontWeight: "500",
    color: c.ink2,
    marginTop: 3,
  },
  stickyBody: {
    fontSize: 13,
    fontWeight: "400",
    color: c.ink,
    lineHeight: 19,
    marginTop: 6,
  },
});
