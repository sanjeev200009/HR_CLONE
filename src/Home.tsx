import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Image,
  Modal,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth, useUser } from "@clerk/expo";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { s, c, radius, shadowCard, shadowFloat } from "./ui";
import { PressScale, PulseDot, useReducedMotion } from "./Motion";
import { AuraBackdrop, BackdropMood } from "./AuraBackdrop";
import { ArticulatedMinion, BuddyPeekCard, FloatingBuddy } from "./AuraBuddy";
import { teamAvatarFor } from "./auraAssets";
import { usePush } from "./usePush";
import Clock, { formatActivityLabel } from "./Clock";
import History from "./History";
import Leave from "./Leave";
import Team from "./Team";
import Pay from "./Pay";
import Inbox from "./Inbox";
import Presence from "./Presence";
import MyProfile from "./MyProfile";
import { BirthdaysModal, NotificationsModal } from "./NotificationsModal";

// Breathable Mobile-Native Vertical-Scroll Architecture (AURA × Muse × Gallery HR):
//   1. Top Employee Identity & Status Header (never auto-clocks in without activity selection)
//   2. Interactive Articulated 3D Minion Stage (real hand gestures, eye tracking & touch wave)
//   3. Full-Width Today's Attendance & Shift Hero Card -> opens unified Check-In / Check-Out
//   4. Full-Width Aligned Inbox Sticky Note Card (pending team approvals / my requests)
//   5. Balanced 2×2 Workspace Grid (Timesheet, Leave, Payslip with card-gripping Minion, Directory)
//   6. Scrollable People & Culture Section (My Team Presence Today + Upcoming Birthdays)

type ScreenKey =
  | "hub"
  | "clock"
  | "history"
  | "leave"
  | "pay"
  | "team"
  | "inbox"
  | "presence"
  | "myinfo";

type DockTab = "hub" | "clock" | "history" | "leave" | "team";

const DOCK_TABS: { key: DockTab; label: string; glyph: string }[] = [
  { key: "hub", label: "Home", glyph: "⌂" },
  { key: "clock", label: "Clock", glyph: "◷" },
  { key: "history", label: "Sheet", glyph: "▦" },
  { key: "leave", label: "Leave", glyph: "❀" },
  { key: "team", label: "Team", glyph: "◎" },
];

const AURA_RULES = [
  {
    id: "checkin",
    chip: "Check-in flow",
    title: "Explicit Work Location Selection",
    bg: c.stickyMint,
    details:
      "Every Check-In and Check-Out asks you to explicitly select Work from Office, Work from Home, or Work from Other Location plus optional remarks — preventing accidental office check-ins.",
  },
  {
    id: "short",
    chip: "Short Leave",
    title: "Short Leave & Half-Day",
    bg: c.stickyYellow,
    details:
      "Up to 2 Short Leaves per month (max 2h each: Morning, Afternoon, or Custom). Annual and Casual leave support Half-Day AM/PM.",
  },
  {
    id: "gps",
    chip: "Map & GPS",
    title: "Embedded Map & Privacy Promise",
    bg: c.stickySky,
    details:
      "Work from Office verifies your assigned geofence radius on the embedded map. Remote options log a single GPS fix + remarks without background tracking.",
  },
  {
    id: "pay",
    chip: "Payroll & EPF",
    title: "Payslip & Statutory Summary",
    bg: c.stickyLilac,
    details:
      "Monthly payslips show Basic, Allowances, Employee EPF (8%), and Net Pay alongside Employer EPF (12%) and ETF (3%) verification.",
  },
];

export default function Home() {
  const { signOut } = useAuth();
  const { user } = useUser();
  const memberships = useQuery(api.members.me);
  const claim = useMutation(api.members.claim);
  const [screen, setScreen] = useState<ScreenKey>("hub");
  const [notifOpen, setNotifOpen] = useState(false);
  const [bdayOpen, setBdayOpen] = useState(false);
  const [auraOpen, setAuraOpen] = useState(false);

  useEffect(() => {
    if (memberships?.length === 0) claim().catch(() => {});
  }, [memberships, claim]);

  const m = memberships?.[0] ?? null;
  usePush(m ? m.orgId : null);

  const backdropMood: BackdropMood =
    screen === "clock" || screen === "hub"
      ? "clock"
      : screen === "history"
        ? "hours"
        : screen === "leave"
          ? "leave"
          : screen === "pay"
            ? "pay"
            : "team";

  if (memberships == null) {
    return (
      <AuraBackdrop mood="auth">
        <SafeAreaView style={[s.screen, { backgroundColor: "transparent", justifyContent: "center", alignItems: "center" }]}>
          <FloatingBuddy character="sprout" size={84} />
          <ActivityIndicator color={c.brand} size="small" style={{ marginTop: 14 }} />
          <Text style={[s.muted, { marginTop: 8 }]}>Setting up your workspace…</Text>
        </SafeAreaView>
      </AuraBackdrop>
    );
  }

  if (!m) {
    return (
      <AuraBackdrop mood="auth">
        <SafeAreaView style={[s.screen, { backgroundColor: "transparent", justifyContent: "center" }]}>
          <BuddyPeekCard
            align="center"
            character="scout"
            mood="curious"
            cardStyle={[s.board, { marginTop: 0 }]}
            containerStyle={{ marginTop: 56 }}
          >
            <Text style={[s.h1, { textAlign: "center" }]}>Not set up yet</Text>
            <Text style={[s.muted, { textAlign: "center" }]}>
              {user?.primaryEmailAddress?.emailAddress} isn&apos;t registered with any company on
              AttendanceHR. Ask your HR admin to add this exact email address, then reopen the app.
            </Text>
            <TouchableOpacity style={s.button} onPress={() => signOut()}>
              <Text style={s.buttonText}>Sign out</Text>
            </TouchableOpacity>
          </BuddyPeekCard>
        </SafeAreaView>
      </AuraBackdrop>
    );
  }

  const activeDockTab: DockTab =
    screen === "clock"
      ? "clock"
      : screen === "history"
        ? "history"
        : screen === "leave"
          ? "leave"
          : screen === "team" || screen === "myinfo"
            ? "team"
            : "hub";

  return (
    <AuraBackdrop mood={backdropMood}>
      <SafeAreaView style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          {screen === "hub" && (
            <HubDashboard
              orgId={m.orgId}
              orgName={m.orgName}
              fullName={m.fullName}
              preferredName={m.preferredName}
              employeeNumber={m.employeeNumber}
              jobTitle={m.jobTitle}
              onNavigate={setScreen}
              onOpenNotif={() => setNotifOpen(true)}
              onOpenBirthdays={() => setBdayOpen(true)}
              onOpenAura={() => setAuraOpen(true)}
            />
          )}
          {screen === "clock" && (
            <Clock
              orgId={m.orgId}
              orgName={m.orgName}
              fullName={m.fullName}
              jobTitle={m.jobTitle}
              departmentName={m.departmentName}
            />
          )}
          {screen === "history" && <History orgId={m.orgId} timezone={m.timezone} />}
          {screen === "leave" && <Leave orgId={m.orgId} timezone={m.timezone} />}
          {screen === "pay" && (
            <Pay
              orgId={m.orgId}
              orgs={memberships.map((x) => ({ orgId: x.orgId, orgName: x.orgName }))}
            />
          )}
          {screen === "team" && (
            <Team
              orgId={m.orgId}
              me={{ fullName: m.fullName }}
              onSignOut={() => signOut()}
              onOpenMyInfo={() => setScreen("myinfo")}
            />
          )}
          {screen === "inbox" && <Inbox orgId={m.orgId} onBack={() => setScreen("hub")} />}
          {screen === "presence" && <Presence orgId={m.orgId} onBack={() => setScreen("hub")} />}
          {screen === "myinfo" && (
            <MyProfile orgId={m.orgId} onDone={() => setScreen("hub")} onSignOut={() => signOut()} />
          )}
        </View>

        <LiquidGlassDock
          activeTab={activeDockTab}
          onSelect={(t) => setScreen(t)}
          onOpenAura={() => setAuraOpen(true)}
        />

        <AskAuraDrawer
          visible={auraOpen}
          preferredName={m.preferredName}
          onClose={() => setAuraOpen(false)}
          onNavigate={(target) => {
            setAuraOpen(false);
            setScreen(target);
          }}
        />
        <NotificationsModal
          orgId={m.orgId}
          visible={notifOpen}
          onClose={() => setNotifOpen(false)}
        />
        <BirthdaysModal
          orgId={m.orgId}
          visible={bdayOpen}
          onClose={() => setBdayOpen(false)}
        />
      </SafeAreaView>
    </AuraBackdrop>
  );
}

// ---------------------------------------------------------------------------
// Breathable Mobile Vertical-Scroll Home Flow
// ---------------------------------------------------------------------------
function HubDashboard({
  orgId,
  orgName,
  fullName,
  preferredName,
  employeeNumber,
  jobTitle,
  onNavigate,
  onOpenNotif,
  onOpenBirthdays,
  onOpenAura,
}: {
  orgId: Id<"organizations">;
  orgName: string;
  fullName: string;
  preferredName: string;
  employeeNumber: string | null;
  jobTitle: string | null;
  onNavigate: (s: ScreenKey) => void;
  onOpenNotif: () => void;
  onOpenBirthdays: () => void;
  onOpenAura: () => void;
}) {
  const unread = useQuery(api.notifications.unreadCount, { orgId }) ?? 0;
  const inbox = useQuery(api.inbox.summary, { orgId });
  const presence = useQuery(api.presence.today, { orgId, scope: "team" });
  const allPresence = useQuery(api.presence.today, { orgId, scope: "all" });
  const birthdays = useQuery(api.directory.upcomingBirthdays, { orgId, windowDays: 30 }) ?? [];
  const todayAtt = useQuery(api.attendance.today, { orgId });
  const balances = useQuery(api.leave.myBalances, { orgId });

  const now = new Date();
  const monthly = useQuery(api.attendance.monthlySummary, {
    orgId,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });

  const isClockedIn = todayAtt?.isClockedIn ?? false;
  const reduced = useReducedMotion();

  const [thoughtIdx, setThoughtIdx] = useState(0);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [bdayWishNote, setBdayWishNote] = useState<string | null>(null);
  const workedHrs = Math.floor((todayAtt?.totalMs ?? 0) / 3600000);
  const workedMins = Math.floor(((todayAtt?.totalMs ?? 0) % 3600000) / 60000);
  const workedHm = `${String(workedHrs).padStart(2, "0")}:${String(workedMins).padStart(2, "0")}`;

  const thoughts = [
    inbox && inbox.pendingCount > 0
      ? `${inbox.pendingCount} approval${inbox.pendingCount === 1 ? "" : "s"} ready ✨`
      : "Hi! Tap me to wave 👋",
    isClockedIn
      ? `${workedHm} hrs logged · ${formatActivityLabel(todayAtt?.activeActivityType)}`
      : "Ready to check in? Pick your location below",
    "Tap Ask AURA for shift & leave rules",
  ];

  useEffect(() => {
    if (reduced) return;
    const t = setInterval(() => setThoughtIdx((i) => (i + 1) % thoughts.length), 5200);
    return () => clearInterval(t);
  }, [reduced, thoughts.length]);

  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  const annualLeft = balances?.[0]?.availableDays ?? null;
  const sparkHeights = [10, 18, 13, 22, 16, 26];

  const ringColor = (st: string) =>
    st === "present"
      ? c.brandLeaf
      : st === "absent"
        ? c.danger
        : st === "on_leave"
          ? "#D97706"
          : "#8C9892";

  return (
    <ScrollView contentContainerStyle={hubStyles.scroll} showsVerticalScrollIndicator={false}>
      {/* SECTION 1: Top Employee Identity & Non-Accidental Live Status Header */}
      <View style={hubStyles.hero}>
        <TouchableOpacity
          onPress={() => onNavigate("myinfo")}
          style={hubStyles.heroLeft}
          accessibilityRole="button"
          accessibilityLabel="Open My Info"
        >
          <View style={hubStyles.heroAvatar}>
            <Text style={hubStyles.heroAvatarTxt}>{initials || "?"}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={hubStyles.heroName} numberOfLines={1}>
              Hi {preferredName}
            </Text>
            <Text style={hubStyles.heroMeta} numberOfLines={1}>
              {employeeNumber ? `Number: ${employeeNumber}` : orgName}
              {jobTitle ? ` · ${jobTitle}` : ""}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          {/* Tapping status opens explicit Check-In/Out workflow instead of accidentally defaulting to Office */}
          <TouchableOpacity
            onPress={() => onNavigate("clock")}
            activeOpacity={0.88}
            style={[hubStyles.statusChip, isClockedIn ? hubStyles.statusChipOn : hubStyles.statusChipOff]}
          >
            <PulseDot color={isClockedIn ? "#FFFFFF" : c.ink3} active={isClockedIn} />
            <Text style={[hubStyles.statusChipTxt, isClockedIn && { color: "#FFFFFF" }]}>
              {isClockedIn ? "On Shift" : "Off Shift"}
            </Text>
          </TouchableOpacity>

          <PressScale
            onPress={onOpenNotif}
            scaleTo={0.93}
            style={hubStyles.bellBtn}
            accessibilityRole="button"
            accessibilityLabel="Open notifications"
          >
            <Text style={{ fontSize: 15, color: c.ink }}>🔔</Text>
            {unread > 0 && <View style={hubStyles.bellDot} />}
          </PressScale>
        </View>
      </View>

      {/* SECTION 2: Interactive Articulated 3D Minion Stage (Touch to Wave & Cycle Thoughts) */}
      <View style={hubStyles.minionStage}>
        <View style={{ marginLeft: -48, marginTop: 10 }}>
          <ArticulatedMinion
            gesture="think"
            size={94}
            onInteract={() => setThoughtIdx((i) => (i + 1) % thoughts.length)}
            speechHint="Touch companion to wave and cycle insights"
          />
        </View>

        <TouchableOpacity
          onPress={() => setThoughtIdx((i) => (i + 1) % thoughts.length)}
          activeOpacity={0.9}
          style={hubStyles.fluffyCloudWrap}
        >
          <View style={hubStyles.fluffyCloud}>
            <Text style={hubStyles.fluffyCloudTxt} numberOfLines={2}>
              {thoughts[thoughtIdx % thoughts.length]}
            </Text>
          </View>
          <View style={hubStyles.cloudDots}>
            <View style={hubStyles.thoughtDotLg} />
            <View style={hubStyles.thoughtDotSm} />
          </View>
        </TouchableOpacity>

        <TouchableOpacity onPress={onOpenAura} activeOpacity={0.88} style={hubStyles.auraEdgeTab}>
          <Text style={hubStyles.auraEdgeTxt}>✦ Ask AURA</Text>
        </TouchableOpacity>
      </View>

      {/* SECTION 3: Primary Full-Width Today's Attendance & Shift Card */}
      <View style={hubStyles.primaryShiftCard}>
        <View style={hubStyles.shiftCardTop}>
          <View style={{ flex: 1 }}>
            <Text style={hubStyles.sectionEyebrow}>TODAY&apos;S ATTENDANCE</Text>
            <Text style={hubStyles.shiftBigTime}>
              {workedHm} <Text style={{ fontSize: 14, fontWeight: "400", color: c.ink2 }}>hrs worked</Text>
            </Text>
            <Text style={hubStyles.shiftMetaLine}>
              {isClockedIn
                ? `${formatActivityLabel(todayAtt?.activeActivityType)} · Active shift`
                : `Expected shift ${todayAtt?.expectedStart ?? "09:00"} – ${todayAtt?.expectedEnd ?? "17:30"}`}
            </Text>
          </View>

          <View style={[hubStyles.radialMini, isClockedIn && { borderColor: c.brand }]}>
            <Text style={hubStyles.radialMiniTxt}>{isClockedIn ? "IN" : "OUT"}</Text>
          </View>
        </View>

        <PressScale
          onPress={() => onNavigate("clock")}
          scaleTo={0.98}
          style={[hubStyles.primaryCta, isClockedIn ? { backgroundColor: c.brandStrong } : null]}
        >
          <Text style={hubStyles.primaryCtaTxt}>
            {isClockedIn
              ? "Check Out (Select Activity & Remarks) →"
              : "Check In (Select Office / Home / Other) →"}
          </Text>
        </PressScale>
      </View>

      {/* SECTION 4: Authentic Physical Muse Sticky Note (Square Paper Corners + Washi Tape + Tilt) */}
      <PressScale
        onPress={() => onNavigate("inbox")}
        scaleTo={0.98}
        style={[hubStyles.inboxNoteCard, { transform: [{ rotate: "-1.1deg" }] }]}
      >
        <View style={hubStyles.washiTape} />
        <View style={hubStyles.cardRowBetween}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={[hubStyles.cardTitle, { color: "#362E14" }]}>Inbox & Approvals</Text>
            {inbox && inbox.pendingCount > 0 && (
              <View style={hubStyles.coralBadge}>
                <Text style={hubStyles.coralBadgeTxt}>{inbox.pendingCount}</Text>
              </View>
            )}
          </View>
          <Text style={{ fontSize: 11.5, fontWeight: "500", color: "#78672D" }}>Open →</Text>
        </View>

        <View style={{ marginTop: 8, gap: 4 }}>
          {inbox && inbox.approvals.length > 0 ? (
            inbox.approvals.slice(0, 2).map((a) => (
              <Text key={a.id} style={hubStyles.stickyLine} numberOfLines={1}>
                – {a.employeeName} · {a.title}
              </Text>
            ))
          ) : (
            <Text style={hubStyles.stickyLine}>All caught up ✓</Text>
          )}
        </View>
      </PressScale>

      {/* SECTION 5: Premium Pinned Board Tags on the Dot-Grid Board */}
      <Text style={hubStyles.groupHeader}>Workspace</Text>
      <View style={hubStyles.grid2x2}>
        <PressScale
          onPress={() => onNavigate("history")}
          scaleTo={0.97}
          style={[hubStyles.pinnedTag, { transform: [{ rotate: "-0.55deg" }] }]}
        >
          <RealisticPushPin tilt="-10deg" />
          <View style={hubStyles.cardRowBetween}>
            <Text style={hubStyles.cardTitle}>Timesheet</Text>
            <Text style={hubStyles.tagArrow}>↗</Text>
          </View>
          <View>
            <Text style={hubStyles.tagKpi}>{monthly ? `${monthly.workedHm}h` : "—"}</Text>
            <Text style={hubStyles.cardFoot}>Monthly attendance log</Text>
          </View>
        </PressScale>

        <PressScale
          onPress={() => onNavigate("leave")}
          scaleTo={0.97}
          style={[hubStyles.pinnedTag, { transform: [{ rotate: "0.5deg" }] }]}
        >
          <RealisticPushPin tilt="14deg" />
          <View style={hubStyles.cardRowBetween}>
            <Text style={hubStyles.cardTitle}>Leave</Text>
            <Text style={hubStyles.tagArrow}>↗</Text>
          </View>
          <View>
            <Text style={hubStyles.tagKpi}>{annualLeft !== null ? `${annualLeft}d` : "—"}</Text>
            <Text style={hubStyles.cardFoot}>Annual, Casual & Short</Text>
          </View>
        </PressScale>

        <PressScale
          onPress={() => onNavigate("pay")}
          scaleTo={0.97}
          style={[hubStyles.pinnedTag, { transform: [{ rotate: "0.4deg" }] }]}
        >
          <RealisticPushPin tilt="11deg" />
          <View style={hubStyles.cardRowBetween}>
            <Text style={hubStyles.cardTitle}>Payslip</Text>
            <Text style={hubStyles.tagArrow}>↗</Text>
          </View>
          <View>
            <Text style={hubStyles.tagKpi}>LKR •••</Text>
            <Text style={hubStyles.cardFoot}>EPF / ETF & Net Pay</Text>
          </View>
        </PressScale>

        <PressScale
          onPress={() => onNavigate("team")}
          scaleTo={0.97}
          style={[hubStyles.pinnedTag, { transform: [{ rotate: "-0.45deg" }] }]}
        >
          <RealisticPushPin tilt="16deg" />
          <View style={hubStyles.cardRowBetween}>
            <Text style={hubStyles.cardTitle}>Directory</Text>
            <Text style={hubStyles.tagArrow}>↗</Text>
          </View>
          <View>
            <Text style={hubStyles.tagKpi}>{allPresence?.people.length ?? "—"}</Text>
            <Text style={hubStyles.cardFoot}>Colleagues & contacts</Text>
          </View>
        </PressScale>
      </View>

      {/* SECTION 6: People & Culture (Natural Vertical Scroll Discovery Below the Fold) */}
      <Text style={hubStyles.groupHeader}>Team Today</Text>

      <View style={hubStyles.fullCard}>
        <View style={hubStyles.cardRowBetween}>
          <Text style={hubStyles.cardTitle}>My Team Presence Today</Text>
          <TouchableOpacity onPress={() => onNavigate("presence")}>
            <Text style={hubStyles.linkTxt}>View all →</Text>
          </TouchableOpacity>
        </View>

        {presence === undefined ? (
          <ActivityIndicator color={c.brand} style={{ marginVertical: 14 }} />
        ) : (
          <>
            <View style={hubStyles.presenceList}>
              {presence.people.slice(0, 4).map((p, idx) => {
                const first = p.fullName.trim().split(/\s+/)[0] ?? p.fullName;
                const col = ringColor(p.status);
                const selected = selectedPersonId === String(p._id);
                return (
                  <AnimatedTeamAvatar
                    key={p._id}
                    name={first}
                    status={p.status}
                    ringColor={col}
                    imageSource={teamAvatarFor(p.fullName, idx)}
                    selected={selected}
                    onPress={() =>
                      setSelectedPersonId((cur) => (cur === String(p._id) ? null : String(p._id)))
                    }
                  />
                );
              })}
            </View>

            {selectedPersonId && (() => {
              const sel = presence.people.find((p) => String(p._id) === selectedPersonId);
              if (!sel) return null;
              return (
                <View style={hubStyles.presenceDetailStrip}>
                  <Text style={hubStyles.presenceDetailName}>{sel.fullName}</Text>
                  <Text style={hubStyles.presenceDetailMeta}>
                    {sel.status === "on_leave"
                      ? "On approved leave today"
                      : sel.status === "present"
                        ? "Active on shift today"
                        : sel.status === "late"
                          ? "Checked in late today"
                          : "Not checked in yet"}
                  </Text>
                </View>
              );
            })()}

            <Text style={hubStyles.presenceSummary}>
              {presence.counts.present} present · {presence.counts.absent} absent ·{" "}
              {presence.counts.onLeave} on leave · {presence.counts.late} late
            </Text>
          </>
        )}
      </View>

      {/* Sleek, Taller Upcoming Birthdays Card with Clickable Animated Portraits */}
      <View style={hubStyles.bdayCard}>
        <View style={hubStyles.bdayTopRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
            <View style={hubStyles.bdayIconWrap}>
              <Text style={{ fontSize: 20 }}>🎂</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={hubStyles.cardTitle}>Upcoming Birthdays</Text>
              <Text style={hubStyles.cardFoot} numberOfLines={1}>
                {birthdays.length > 0
                  ? `${birthdays.length} celebration${birthdays.length === 1 ? "" : "s"} in the next 30 days`
                  : "No birthdays in the next 30 days"}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={onOpenBirthdays} style={hubStyles.bdayBtn}>
            <Text style={hubStyles.bdayBtnTxt}>View All</Text>
          </TouchableOpacity>
        </View>

        {birthdays.length > 0 && (
          <View style={hubStyles.bdayChipRow}>
            {birthdays.slice(0, 2).map((b, idx) => {
              const first = b.fullName.trim().split(/\s+/)[0] ?? b.fullName;
              return (
                <AnimatedBirthdayChip
                  key={b._id}
                  name={first}
                  sub={b.daysUntil === 0 ? "Today 🎉" : `In ${b.daysUntil}d`}
                  imageSource={teamAvatarFor(b.fullName, idx)}
                  onPress={() => setBdayWishNote(`Sent a warm birthday wave to ${first} 🎉`)}
                />
              );
            })}
          </View>
        )}

        {bdayWishNote && (
          <Text style={hubStyles.bdayWishBanner}>{bdayWishNote}</Text>
        )}
      </View>
    </ScrollView>
  );
}

// ---------------------------------------------------------------------------
// Realistic 3D Angled Office Push-Pin (Pinhole + Steel Needle + Sculpted Cap)
// ---------------------------------------------------------------------------
function RealisticPushPin({ tilt = "14deg" }: { tilt?: string }) {
  return (
    <View pointerEvents="none" style={hubStyles.pushPinWrap}>
      {/* Punched pinhole dimple on card paper */}
      <View style={hubStyles.pinHole} />
      {/* Directional cast shadow onto tag */}
      <View style={hubStyles.pinCastShadow} />
      {/* Angled 3D push-pin assembly */}
      <View style={[hubStyles.pinAssembly, { transform: [{ rotate: tilt }] }]}>
        <View style={hubStyles.pinCap}>
          <View style={hubStyles.pinCapGloss} />
        </View>
        <View style={hubStyles.pinNeck} />
        <View style={hubStyles.pinCollar} />
        <View style={hubStyles.pinNeedle} />
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// Animated Team Presence Portrait (Thicker Ring + Automatic Inner Orbit + Tap Pop)
// ---------------------------------------------------------------------------
function AnimatedTeamAvatar({
  name,
  status,
  ringColor,
  imageSource,
  selected,
  onPress,
}: {
  name: string;
  status: string;
  ringColor: string;
  imageSource: ReturnType<typeof teamAvatarFor>;
  selected: boolean;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const orbit = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;
  const rippleScale = useRef(new Animated.Value(0.85)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced || status !== "present") return;
    const loop = Animated.loop(
      Animated.timing(orbit, {
        toValue: 1,
        duration: 9000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, status, orbit]);

  const handleTap = () => {
    onPress();
    if (reduced) return;
    pop.setValue(0.92);
    rippleScale.setValue(0.88);
    rippleOpacity.setValue(0.55);
    Animated.parallel([
      Animated.sequence([
        Animated.spring(pop, { toValue: 1.13, useNativeDriver: true, speed: 28, bounciness: 12 }),
        Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 22, bounciness: 8 }),
      ]),
      Animated.timing(rippleScale, { toValue: 1.38, duration: 420, useNativeDriver: true }),
      Animated.timing(rippleOpacity, { toValue: 0, duration: 420, useNativeDriver: true }),
    ]).start();
  };

  const spin = orbit.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <TouchableOpacity onPress={handleTap} activeOpacity={0.9} style={hubStyles.presencePerson}>
      <View style={hubStyles.presenceRingBox}>
        <Animated.View
          pointerEvents="none"
          style={[
            hubStyles.presenceRipple,
            { borderColor: ringColor, opacity: rippleOpacity, transform: [{ scale: rippleScale }] },
          ]}
        />
        <Animated.View
          style={[
            hubStyles.presenceRingThick,
            { borderColor: ringColor, transform: [{ scale: pop }] },
            selected && { backgroundColor: c.brandTint },
          ]}
        >
          {status === "present" && (
            <Animated.View
              pointerEvents="none"
              style={[
                hubStyles.presenceInnerOrbit,
                { borderColor: ringColor, transform: [{ rotate: spin }] },
              ]}
            />
          )}
          <Image source={imageSource} style={hubStyles.presencePhoto} />
        </Animated.View>
      </View>
      <Text style={hubStyles.presenceName} numberOfLines={1}>
        {name}
      </Text>
      <Text style={[hubStyles.presenceState, { color: ringColor }]} numberOfLines={1}>
        {status === "on_leave" ? "Leave" : status.charAt(0).toUpperCase() + status.slice(1)}
      </Text>
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// Clickable Animated Birthday Person Portrait Chip
// ---------------------------------------------------------------------------
function AnimatedBirthdayChip({
  name,
  sub,
  imageSource,
  onPress,
}: {
  name: string;
  sub: string;
  imageSource: ReturnType<typeof teamAvatarFor>;
  onPress: () => void;
}) {
  const reduced = useReducedMotion();
  const pop = useRef(new Animated.Value(1)).current;

  const handlePress = () => {
    onPress();
    if (reduced) return;
    pop.setValue(0.9);
    Animated.sequence([
      Animated.spring(pop, { toValue: 1.09, useNativeDriver: true, speed: 28, bounciness: 12 }),
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 22, bounciness: 8 }),
    ]).start();
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.9} style={{ flex: 1 }}>
      <Animated.View style={[hubStyles.bdayChip, { transform: [{ scale: pop }] }]}>
        <Image source={imageSource} style={hubStyles.bdayChipPhoto} />
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={hubStyles.bdayChipName} numberOfLines={1}>
            {name}
          </Text>
          <Text style={hubStyles.bdayChipSub} numberOfLines={1}>
            {sub}
          </Text>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

// ---------------------------------------------------------------------------
// Ask AURA Slide-In Side Drawer
// ---------------------------------------------------------------------------
function AskAuraDrawer({
  visible,
  preferredName,
  onClose,
  onNavigate,
}: {
  visible: boolean;
  preferredName: string;
  onClose: () => void;
  onNavigate: (screen: ScreenKey) => void;
}) {
  const [queryText, setQueryText] = useState("");
  const [activeId, setActiveId] = useState(AURA_RULES[0].id);
  const slideX = useRef(new Animated.Value(Dimensions.get("window").width)).current;
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!visible) return;
    if (reduced) {
      slideX.setValue(0);
      return;
    }
    slideX.setValue(Dimensions.get("window").width * 0.9);
    const anim = Animated.spring(slideX, {
      toValue: 0,
      useNativeDriver: true,
      damping: 22,
      stiffness: 240,
      mass: 0.9,
    });
    anim.start();
    return () => anim.stop();
  }, [visible, reduced, slideX]);

  const activeRule = AURA_RULES.find((r) => r.id === activeId) ?? AURA_RULES[0];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={drawerStyles.backdrop}>
        <TouchableOpacity style={{ flex: 1 }} activeOpacity={1} onPress={onClose} />
        <Animated.View style={[drawerStyles.panel, { transform: [{ translateX: slideX }] }]}>
          <SafeAreaView style={{ flex: 1 }}>
            <View style={drawerStyles.head}>
              <Text style={drawerStyles.title}>✦ Ask AURA</Text>
              <TouchableOpacity onPress={onClose} style={drawerStyles.closeBtn}>
                <Text style={{ fontSize: 13, fontWeight: "600", color: c.ink2 }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView contentContainerStyle={drawerStyles.body}>
              <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}>
                <ArticulatedMinion gesture="wave" size={70} />
                <View style={[hubStyles.fullCard, { flex: 1, padding: 12 }]}>
                  <Text style={{ fontSize: 15, fontWeight: "500", color: c.ink }}>Hi {preferredName},</Text>
                  <Text style={{ fontSize: 12, color: c.ink2, marginTop: 2 }}>
                    ask me about check-in modes, short leave, or payroll.
                  </Text>
                </View>
              </View>

              <View style={drawerStyles.aiCard}>
                <TextInput
                  value={queryText}
                  onChangeText={setQueryText}
                  placeholder="Ask shift rules, short leave, or payroll…"
                  placeholderTextColor={c.ink3}
                  style={drawerStyles.input}
                />
                <View style={drawerStyles.chipWrap}>
                  {AURA_RULES.map((r) => {
                    const on = r.id === activeRule.id;
                    return (
                      <TouchableOpacity
                        key={r.id}
                        onPress={() => setActiveId(r.id)}
                        style={[drawerStyles.chip, { backgroundColor: on ? c.brand : c.surface2 }]}
                      >
                        <Text style={[drawerStyles.chipTxt, { color: on ? "#FFFFFF" : c.ink2 }]}>
                          {r.chip}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={[drawerStyles.ruleBox, { backgroundColor: activeRule.bg }]}>
                  <Text style={drawerStyles.ruleTitle}>{activeRule.title}</Text>
                  <Text style={drawerStyles.ruleDesc}>{activeRule.details}</Text>
                </View>
              </View>

              <Text style={drawerStyles.subHead}>QUICK NAVIGATION</Text>
              <TouchableOpacity style={drawerStyles.actionCard} onPress={() => onNavigate("clock")}>
                <Text style={drawerStyles.actionTitle}>Time Clock & Location Map</Text>
                <Text style={drawerStyles.actionMeta}>Office, Work from Home, or Other Location →</Text>
              </TouchableOpacity>
              <TouchableOpacity style={drawerStyles.actionCard} onPress={() => onNavigate("leave")}>
                <Text style={drawerStyles.actionTitle}>Leave & Short Leave</Text>
                <Text style={drawerStyles.actionMeta}>Full, Half AM/PM, or 2h Short Leave →</Text>
              </TouchableOpacity>
              <TouchableOpacity style={drawerStyles.actionCard} onPress={() => onNavigate("pay")}>
                <Text style={drawerStyles.actionTitle}>Payslip Envelope</Text>
                <Text style={drawerStyles.actionMeta}>Basic, EPF/ETF & take-home breakdown →</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Detached Liquid Glass Morphing Pill Bottom Bar + Circular "✦" AURA Button
// ---------------------------------------------------------------------------
function LiquidGlassDock({
  activeTab,
  onSelect,
  onOpenAura,
}: {
  activeTab: DockTab;
  onSelect: (t: DockTab) => void;
  onOpenAura: () => void;
}) {
  return (
    <View style={dockStyles.outer}>
      <View style={dockStyles.glassCapsule}>
        {DOCK_TABS.map(({ key, label, glyph }) => {
          const active = activeTab === key;
          return (
            <PressScale
              key={key}
              onPress={() => onSelect(key)}
              scaleTo={0.94}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={label}
              style={[dockStyles.morphItem, active ? dockStyles.morphItemActive : { flex: 1 }]}
            >
              <Text style={[dockStyles.glyph, active && { color: "#FFFFFF" }]}>{glyph}</Text>
              {active && (
                <Text style={dockStyles.activeLabel} numberOfLines={1}>
                  {label}
                </Text>
              )}
            </PressScale>
          );
        })}
      </View>

      <PressScale
        onPress={onOpenAura}
        scaleTo={0.92}
        accessibilityRole="button"
        accessibilityLabel="Ask AURA AI Assistant"
        style={dockStyles.auraOrb}
      >
        <Text style={dockStyles.auraOrbGlyph}>✦</Text>
      </PressScale>
    </View>
  );
}

const hubStyles = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 34, gap: 14 },
  hero: {
    paddingVertical: 2,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  heroLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 11, minWidth: 0 },
  heroAvatar: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: c.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  heroAvatarTxt: { color: c.brandStrong, fontSize: 14, fontWeight: "600" },
  heroName: { color: c.ink, fontSize: 18, fontWeight: "500", letterSpacing: -0.3 },
  heroMeta: { color: c.ink2, fontSize: 11.5, marginTop: 1 },

  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.full,
  },
  statusChipOn: { backgroundColor: c.brand, ...shadowCard },
  statusChipOff: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  statusChipTxt: { fontSize: 11.5, fontWeight: "600", color: c.ink2 },

  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
    ...shadowCard,
  },
  bellDot: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: c.danger,
  },

  // Interactive Articulated 3D Minion Stage
  minionStage: {
    height: 124,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  fluffyCloudWrap: {
    position: "absolute",
    right: 26,
    top: 2,
    width: 162,
  },
  fluffyCloud: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: c.border,
    ...shadowCard,
  },
  fluffyCloudTxt: { fontSize: 11.5, fontWeight: "500", color: c.ink, textAlign: "center", lineHeight: 15 },
  cloudDots: { flexDirection: "row", alignItems: "center", gap: 5, marginLeft: 10, marginTop: -1 },
  thoughtDotLg: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: c.border },
  thoughtDotSm: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: c.border, marginTop: 4 },
  auraEdgeTab: {
    position: "absolute",
    right: -18,
    top: "50%",
    marginTop: -16,
    paddingLeft: 10,
    paddingRight: 14,
    paddingVertical: 8,
    borderTopLeftRadius: 14,
    borderBottomLeftRadius: 14,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: c.border,
    ...shadowCard,
  },
  auraEdgeTxt: { fontSize: 10.5, fontWeight: "600", color: c.brand },

  // Primary Full-Width Shift Card
  primaryShiftCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
    gap: 14,
    ...shadowCard,
  },
  shiftCardTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  sectionEyebrow: { fontSize: 10.5, fontWeight: "600", color: c.brand, letterSpacing: 0.6 },
  shiftBigTime: { fontSize: 28, fontWeight: "300", color: c.ink, marginTop: 4, fontVariant: ["tabular-nums"] },
  shiftMetaLine: { fontSize: 12, color: c.ink2, marginTop: 3 },
  radialMini: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 4,
    borderColor: c.borderStrong,
    backgroundColor: c.brandTint,
    alignItems: "center",
    justifyContent: "center",
  },
  radialMiniTxt: { fontSize: 11.5, fontWeight: "700", color: c.brand },
  primaryCta: {
    backgroundColor: c.brand,
    borderRadius: radius.full,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  primaryCtaTxt: { color: "#FFFFFF", fontSize: 13, fontWeight: "500" },

  // Authentic Physical Muse Sticky Note (square paper corners)
  inboxNoteCard: {
    backgroundColor: "#FAF0BC",
    borderRadius: 4,
    borderBottomRightRadius: 12,
    padding: 15,
    borderWidth: 1,
    borderColor: "rgba(180, 155, 72, 0.28)",
    position: "relative",
    ...shadowCard,
  },
  washiTape: {
    position: "absolute",
    top: -6,
    alignSelf: "center",
    width: 44,
    height: 12,
    backgroundColor: "rgba(226, 219, 196, 0.8)",
    borderRadius: 2,
  },
  coralBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: c.danger,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  coralBadgeTxt: { color: "#FFFFFF", fontSize: 10.5, fontWeight: "700" },
  stickyLine: { fontSize: 12, color: "#4A4225" },

  groupHeader: {
    fontSize: 12,
    fontWeight: "600",
    color: c.ink2,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 2,
    marginBottom: -4,
  },

  // Balanced 2×2 Pinned Board Tags
  grid2x2: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 16,
    marginTop: 6,
  },
  pinnedTag: {
    width: "48%",
    minHeight: 116,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingTop: 24,
    paddingHorizontal: 14,
    paddingBottom: 14,
    borderWidth: 1,
    borderColor: "#E2E9E4",
    justifyContent: "space-between",
    position: "relative",
    ...shadowCard,
  },
  pushPinWrap: {
    position: "absolute",
    top: -15,
    alignSelf: "center",
    width: 30,
    height: 32,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  pinHole: {
    position: "absolute",
    bottom: 2,
    width: 6,
    height: 3,
    borderRadius: 3,
    backgroundColor: "rgba(18, 34, 26, 0.36)",
  },
  pinCastShadow: {
    position: "absolute",
    bottom: 2,
    left: 15,
    width: 15,
    height: 5,
    borderRadius: 4,
    backgroundColor: "rgba(16, 32, 24, 0.16)",
    transform: [{ rotate: "-18deg" }],
  },
  pinAssembly: {
    alignItems: "center",
    marginBottom: 3,
  },
  pinCap: {
    width: 15,
    height: 7,
    borderRadius: 7,
    backgroundColor: "#2C6249",
    borderBottomWidth: 1.5,
    borderBottomColor: "#173728",
    alignItems: "flex-start",
    justifyContent: "center",
    paddingLeft: 3,
  },
  pinCapGloss: {
    width: 6,
    height: 2,
    borderRadius: 1,
    backgroundColor: "rgba(255,255,255,0.45)",
    marginTop: -1,
  },
  pinNeck: {
    width: 6,
    height: 8,
    backgroundColor: "#204A37",
    marginTop: -1,
  },
  pinCollar: {
    width: 12,
    height: 4.5,
    borderRadius: 4,
    backgroundColor: "#2B5F47",
    borderBottomWidth: 1,
    borderBottomColor: "#143023",
    marginTop: -1,
  },
  pinNeedle: {
    width: 2,
    height: 7,
    backgroundColor: "#9AA5A0",
    borderBottomLeftRadius: 1,
    borderBottomRightRadius: 1,
    marginTop: -1,
  },
  tagArrow: { fontSize: 12, color: c.ink3, fontWeight: "500" },
  tagKpi: {
    fontSize: 21,
    fontWeight: "400",
    color: c.ink,
    fontVariant: ["tabular-nums"],
    marginBottom: 2,
  },
  cardRowBetween: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  cardTitle: { fontSize: 13.5, fontWeight: "600", color: c.ink },
  cardFoot: { fontSize: 11.5, color: c.ink2, fontVariant: ["tabular-nums"] },
  leaveBigVal: { fontSize: 24, fontWeight: "300", color: c.brandStrong, fontVariant: ["tabular-nums"] },
  dirBigCount: { fontSize: 22, fontWeight: "300", color: c.ink, fontVariant: ["tabular-nums"] },
  perforation: { borderBottomWidth: 1, borderStyle: "dashed", borderBottomColor: c.borderStrong, marginVertical: 8 },
  linkTxt: { fontSize: 12, fontWeight: "500", color: c.brand },

  fullCard: {
    backgroundColor: c.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: c.border,
    ...shadowCard,
  },
  presenceList: { flexDirection: "row", justifyContent: "space-between", marginTop: 14 },
  presencePerson: { alignItems: "center", flex: 1 },
  presenceRingBox: {
    width: 60,
    height: 60,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  presenceRipple: {
    position: "absolute",
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 2,
  },
  presenceRingThick: {
    width: 58,
    height: 58,
    borderRadius: 29,
    borderWidth: 3.5,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  presenceInnerOrbit: {
    position: "absolute",
    width: 49,
    height: 49,
    borderRadius: 24.5,
    borderWidth: 1.5,
    borderStyle: "dashed",
    opacity: 0.55,
  },
  presencePhoto: {
    width: 43,
    height: 43,
    borderRadius: 21.5,
  },
  presenceName: { fontSize: 11.5, fontWeight: "600", color: c.ink, marginTop: 6 },
  presenceState: { fontSize: 10, fontWeight: "600", marginTop: 1 },
  presenceDetailStrip: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: c.brandTint,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  presenceDetailName: { fontSize: 12, fontWeight: "600", color: c.brandStrong },
  presenceDetailMeta: { fontSize: 11.5, color: c.ink2 },
  presenceSummary: { fontSize: 11.5, color: c.ink3, marginTop: 12 },

  bdayCard: {
    backgroundColor: "#FDF8F5",
    borderRadius: 20,
    padding: 18,
    minHeight: 118,
    borderWidth: 1,
    borderColor: "#EFE2DA",
    borderBottomWidth: 2.5,
    borderBottomColor: "#E6CFC2",
    gap: 14,
    ...shadowCard,
  },
  bdayTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  bdayIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#FCECE4",
    alignItems: "center",
    justifyContent: "center",
  },
  bdayBtn: {
    backgroundColor: "#F3D9CB",
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  bdayBtnTxt: { fontSize: 12, fontWeight: "600", color: "#5C3422" },
  bdayChipRow: {
    flexDirection: "row",
    gap: 10,
  },
  bdayChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 8,
    borderWidth: 1,
    borderColor: "#EFE2DA",
  },
  bdayChipPhoto: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    borderColor: "#E6CFC2",
  },
  bdayChipName: { fontSize: 12, fontWeight: "600", color: c.ink },
  bdayChipSub: { fontSize: 10.5, color: "#8B5A3C", marginTop: 1 },
  bdayWishBanner: {
    fontSize: 11.5,
    fontWeight: "500",
    color: "#5C3422",
    backgroundColor: "#FCECE4",
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});

const drawerStyles = StyleSheet.create({
  backdrop: { flex: 1, flexDirection: "row", backgroundColor: "rgba(20,27,24,0.34)" },
  panel: {
    width: "88%",
    backgroundColor: c.canvas,
    borderTopLeftRadius: 28,
    borderBottomLeftRadius: 28,
    ...shadowFloat,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  title: { fontSize: 16, fontWeight: "600", color: c.ink },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { padding: 16, gap: 14 },
  aiCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: c.border,
    ...shadowCard,
  },
  input: {
    backgroundColor: c.canvas,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: c.ink,
  },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { borderRadius: radius.full, paddingHorizontal: 11, paddingVertical: 6 },
  chipTxt: { fontSize: 11.5, fontWeight: "500" },
  ruleBox: { borderRadius: 16, padding: 12 },
  ruleTitle: { fontSize: 13, fontWeight: "600", color: c.ink, marginBottom: 3 },
  ruleDesc: { fontSize: 12, color: c.ink, lineHeight: 18 },
  subHead: { fontSize: 11, fontWeight: "600", color: c.ink3, letterSpacing: 0.6, paddingHorizontal: 4 },
  actionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 13,
    borderWidth: 1,
    borderColor: c.border,
    ...shadowCard,
  },
  actionTitle: { fontSize: 13, fontWeight: "600", color: c.ink },
  actionMeta: { fontSize: 11.5, color: c.ink2, marginTop: 2 },
});

const dockStyles = StyleSheet.create({
  outer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingBottom: 12,
    paddingTop: 4,
    backgroundColor: "transparent",
  },
  glassCapsule: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.9)",
    borderRadius: radius.full,
    padding: 5,
    borderWidth: 1,
    borderColor: "#FFFFFF",
    ...shadowFloat,
  },
  morphItem: {
    height: 40,
    borderRadius: radius.full,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
  },
  morphItemActive: {
    flex: 1.85,
    backgroundColor: c.brand,
  },
  glyph: {
    fontSize: 15,
    color: "#495850",
  },
  activeLabel: {
    fontSize: 11.5,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  auraOrb: {
    width: 50,
    height: 50,
    borderRadius: radius.full,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
    ...shadowFloat,
  },
  auraOrbGlyph: {
    fontSize: 17,
    color: c.brand,
  },
});
