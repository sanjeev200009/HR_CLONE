import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import * as ImagePicker from "expo-image-picker";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Id } from "../convex/_generated/dataModel";
import { s, c, radius, shadowCard } from "./ui";
import { PressScale, PulseDot, SwapView } from "./Motion";
import { ClockArcBuddy, GeofenceExplorer } from "./AuraBuddy";
import { readFix, deviceLabel, fixProblemMessage, FixProblem } from "./location";
import AuraGuide from "./AuraGuide";

// Unified Gallery HR × AURA Time Clock:
//   1. Rounded Radial Shift Timer Component ALWAYS stays prominent at top (live server-synced
//      HH:MM:SS, radial progress ring, worked / target hours, and articulated Minion companion).
//   2. Unified Check-In & Check-Out Workflow (no duplicate Office/Remote buttons and NEVER
//      pre-selected to Office): employee explicitly chooses one of 3 activities:
//        - Work from Office
//        - Work from Home
//        - Work from Other Location
//      plus optional Photo & Remarks before submitting Check-In or Check-Out.
//   3. Embedded Live Location & Geofence Map inside the Location section (never replaces timer):
//      workplace pin, geofence radius ring, live GPS pin, + / − zoom, and ⌖ recenter GPS fix.

export type ActivityType = "work_from_office" | "work_from_home" | "work_from_other";

export const ACTIVITY_OPTIONS: {
  key: ActivityType;
  label: string;
  sub: string;
  glyph: string;
}[] = [
  {
    key: "work_from_office",
    label: "Work from Office",
    sub: "Verifies assigned office geofence",
    glyph: "🏢",
  },
  {
    key: "work_from_home",
    label: "Work from Home",
    sub: "Logs remote WFH check-in & GPS",
    glyph: "🏡",
  },
  {
    key: "work_from_other",
    label: "Work from Other Location",
    sub: "Client site or field work + remarks",
    glyph: "📍",
  },
];

export function formatActivityLabel(act: string | null | undefined) {
  if (act === "work_from_office") return "Work from Office";
  if (act === "work_from_home") return "Work from Home";
  if (act === "work_from_other") return "Work from Other Location";
  return "Office";
}

type Props = {
  orgId: Id<"organizations">;
  orgName: string;
  fullName: string;
  jobTitle?: string | null;
  departmentName?: string | null;
};

const STATUS: Record<string, { badge: string; detail: string; tone: "ok" | "warn" | "danger" }> = {
  verified: { badge: "Verified", detail: "Inside assigned workplace geofence", tone: "ok" },
  out_of_range: { badge: "Out of range", detail: "Outside workplace radius — saved for review", tone: "warn" },
  low_accuracy: { badge: "Low GPS", detail: "Signal accuracy below threshold — saved for review", tone: "warn" },
  no_location: { badge: "No GPS", detail: "Recorded without location — enable GPS to verify", tone: "warn" },
  suspect_mocked: { badge: "Flagged", detail: "Device reported a simulated location", tone: "danger" },
};

export default function Clock({ orgId, orgName, fullName, jobTitle, departmentName }: Props) {
  const today = useQuery(api.attendance.today, { orgId });
  const clockIn = useMutation(api.attendance.clockIn);
  const clockOut = useMutation(api.attendance.clockOut);
  const photoUploadUrl = useMutation(api.attendance.clockPhotoUploadUrl);
  const setReminders = useMutation(api.attendance.setAttendanceReminders);

  // IMPORTANT: Never auto-select Office or Remote! Must start null so employee explicitly selects.
  const [selectedActivity, setSelectedActivity] = useState<ActivityType | null>(null);
  const [remarks, setRemarks] = useState("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [photoStorageId, setPhotoStorageId] = useState<Id<"_storage"> | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Embedded Location Map state (zoom + live GPS recenter)
  const [mapZoom, setMapZoom] = useState(1);
  const [liveGps, setLiveGps] = useState<{ lat: number; lng: number; accuracyM?: number } | null>(null);
  const [locatingGps, setLocatingGps] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [tick, setTick] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const [localAtFetch, setLocalAtFetch] = useState<number | null>(null);
  const serverNow = today?.serverNow;
  useEffect(() => {
    if (serverNow !== undefined) setLocalAtFetch(Date.now());
  }, [serverNow]);

  if (today === undefined) {
    return (
      <View style={[s.screen, { backgroundColor: "transparent", justifyContent: "center" }]}>
        <ActivityIndicator color={c.brand} />
      </View>
    );
  }

  const firstName = fullName.trim().split(" ")[0] || fullName;
  const initials = fullName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
  const roleLine = [jobTitle, departmentName].filter(Boolean).join(" · ") || orgName;

  const skew = localAtFetch === null ? 0 : today.serverNow - localAtFetch;
  const now = tick + skew;
  const liveMs = today.isClockedIn && today.since ? now - today.since : 0;
  const totalMs = today.totalMs + liveMs;
  const targetMs = Math.max(1, today.minHours) * 3_600_000;
  const progressPct = Math.min(100, Math.round((totalMs / targetMs) * 100));

  const status = today.lastStatus ? STATUS[today.lastStatus] : null;
  const locStyle =
    status?.tone === "ok"
      ? { badgeBg: c.successSoft, ink: c.success }
      : status?.tone === "danger"
        ? { badgeBg: c.dangerSoft, ink: c.danger }
        : status?.tone === "warn"
          ? { badgeBg: c.warnSoft, ink: c.warn }
          : { badgeBg: c.surface2, ink: c.ink2 };

  const telemetryParts: string[] = [];
  if (today.lastDistanceM != null) telemetryParts.push(`${today.lastDistanceM}m from pin`);
  if (today.workplace) telemetryParts.push(`${today.workplace.radiusM}m zone`);
  const accVal = liveGps?.accuracyM ?? today.lastAccuracyM;
  if (accVal != null) telemetryParts.push(`±${Math.round(accVal)}m GPS`);

  async function refreshMapGps() {
    if (locatingGps) return;
    setLocatingGps(true);
    try {
      const { fix, problem } = await readFix();
      if (problem) {
        setNotice(fixProblemMessage[problem as Exclude<FixProblem, null>]);
      } else if (fix.lat !== undefined && fix.lng !== undefined) {
        setLiveGps({ lat: fix.lat, lng: fix.lng, accuracyM: fix.accuracyM });
      }
    } finally {
      setLocatingGps(false);
    }
  }

  async function captureSelfie() {
    setError(null);
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      setError("Camera permission is off. Turn it on in Settings to attach a photo.");
      return;
    }
    const shot = await ImagePicker.launchCameraAsync({
      allowsEditing: false,
      quality: 0.5,
      cameraType: ImagePicker.CameraType.front,
    });
    if (shot.canceled) return;
    const asset = shot.assets[0];
    setUploadingPhoto(true);
    try {
      const url = await photoUploadUrl({ orgId });
      const blob = await (await fetch(asset.uri)).blob();
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": asset.mimeType ?? "image/jpeg" },
        body: blob,
      });
      if (!res.ok) throw new Error("Photo upload failed — try again.");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      setPhotoStorageId(storageId);
      setPhotoUri(asset.uri);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function submitAttendance() {
    if (busy) return;
    if (!selectedActivity) {
      setError("Please select your work activity (Office, Home, or Other Location) before submitting.");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const { fix, problem } = await readFix();
      if (problem) setNotice(fixProblemMessage[problem as Exclude<FixProblem, null>]);
      if (fix.lat !== undefined && fix.lng !== undefined) {
        setLiveGps({ lat: fix.lat, lng: fix.lng, accuracyM: fix.accuracyM });
      }

      if (today!.isClockedIn) {
        await clockOut({
          orgId,
          fix,
          activityType: selectedActivity,
          remarks: remarks.trim() || undefined,
          photoStorageId: photoStorageId ?? undefined,
        });
      } else {
        await clockIn({
          orgId,
          fix,
          device: deviceLabel(),
          activityType: selectedActivity,
          remarks: remarks.trim() || undefined,
          photoStorageId: photoStorageId ?? undefined,
        });
      }
      // Reset selection to null so the next check-in/out also requires an explicit choice!
      setSelectedActivity(null);
      setRemarks("");
      setPhotoUri(null);
      setPhotoStorageId(null);
    } catch (e) {
      const raw = e instanceof Error ? e.message : String(e);
      setError(raw.replace(/^[\s\S]*Uncaught Error:\s*/, "").split("\n")[0]);
    } finally {
      setBusy(false);
    }
  }

  // Compute relative user pin offset on the embedded map canvas (-42..+42 px)
  const wp = today.workplace;
  const userLat = liveGps?.lat ?? today.lastLat;
  const userLng = liveGps?.lng ?? today.lastLng;
  const dLatPx =
    wp && userLat != null ? Math.max(-42, Math.min(42, -(userLat - wp.lat) * 28000 * mapZoom)) : -8;
  const dLngPx =
    wp && userLng != null ? Math.max(-56, Math.min(56, (userLng - wp.lng) * 28000 * mapZoom)) : 12;
  const zoneDiameter = Math.max(58, Math.min(134, 88 * mapZoom));

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        {/* 1. Top Employee Identity & Live Shift Badge */}
        <View style={styles.topBar}>
          <View style={styles.identityLeft}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials || "?"}</Text>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={styles.identityName} numberOfLines={1}>
                {firstName}
              </Text>
              <Text style={styles.identityRole} numberOfLines={1}>
                {roleLine}
              </Text>
            </View>
          </View>

          <View style={[s.pill, today.isClockedIn ? s.pillIn : s.pillOut]}>
            <PulseDot color={today.isClockedIn ? c.brandLeaf : c.ink3} active={today.isClockedIn} />
            <Text style={[s.pillText, { color: today.isClockedIn ? c.success : c.ink2 }]}>
              {today.isClockedIn ? formatActivityLabel(today.activeActivityType) : "Not checked in"}
            </Text>
          </View>
        </View>

        {/* Attendance Reminders Switch */}
        <View style={styles.reminderBar}>
          <Text style={styles.reminderTxt}>Enable Attendance Reminders</Text>
          <Switch
            value={today.attendanceRemindersEnabled}
            onValueChange={(val) => void setReminders({ orgId, enabled: val })}
            trackColor={{ false: c.surface2, true: c.brandSoft }}
            thumbColor={today.attendanceRemindersEnabled ? c.brand : c.ink3}
          />
        </View>

        {/* 2. ROUNDED RADIAL SHIFT RING TIMER CARD (Always visible, never replaced by map!) */}
        <View style={{ marginTop: 12 }}>
          <ClockArcBuddy
            isClockedIn={today.isClockedIn}
            hasSelectedActivity={selectedActivity !== null}
          />
          <View style={styles.radialCard}>
            <Text style={styles.dateLine}>{localDate(now, today.timezone)}</Text>

            {/* Rounded Radial Shift Ring Component */}
            <View style={styles.ringOuter}>
              <View
                style={[
                  styles.ringProgressGlow,
                  {
                    borderColor: today.isClockedIn ? c.brand : c.borderStrong,
                    backgroundColor: today.isClockedIn ? c.brandTint : c.canvas,
                  },
                ]}
              >
                <Text style={styles.radialClock}>{localTime(now, today.timezone)}</Text>
                <Text style={styles.radialWorked}>
                  {formatDuration(totalMs)} / {today.minHours}h ({progressPct}%)
                </Text>
                <Text style={styles.radialSub}>
                  {today.isClockedIn && today.since
                    ? `Checked in at ${localTimeShort(today.since, today.timezone)}`
                    : `Shift ${today.expectedStart} – ${today.expectedEnd}`}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* 3. UNIFIED CHECK-IN / CHECK-OUT WORKFLOW CARD (Explicit 3-Activity Selection + Remarks) */}
        <View style={styles.workflowCard}>
          <View style={styles.workflowHead}>
            <View>
              <Text style={styles.workflowTitle}>
                {today.isClockedIn ? "Check Out" : "Check In"}
              </Text>
              <Text style={styles.workflowSub}>
                Select your current work activity (required)
              </Text>
            </View>
            <View style={[styles.stepTag, selectedActivity ? styles.stepTagReady : null]}>
              <Text style={[styles.stepTagTxt, selectedActivity ? { color: c.brand } : null]}>
                {selectedActivity ? "Ready" : "Step 1 of 2"}
              </Text>
            </View>
          </View>

          {/* 3 Explicit Activity Options — NONE pre-selected by default */}
          <View style={styles.activityList}>
            {ACTIVITY_OPTIONS.map((opt) => {
              const active = selectedActivity === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  onPress={() => {
                    setSelectedActivity(opt.key);
                    setError(null);
                  }}
                  activeOpacity={0.88}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  style={[styles.activityCard, active && styles.activityCardActive]}
                >
                  <View style={[styles.activityIconBox, active && { backgroundColor: c.brandSoft }]}>
                    <Text style={{ fontSize: 17 }}>{opt.glyph}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.activityLabel, active && { color: c.brandStrong, fontWeight: "600" }]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.activityDesc} numberOfLines={1}>
                      {opt.sub}
                    </Text>
                  </View>
                  <View style={[styles.radioOuter, active && styles.radioOuterOn]}>
                    {active && <View style={styles.radioInner} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Optional Photo + Remarks Row */}
          <View style={styles.remarksRow}>
            <TouchableOpacity
              onPress={captureSelfie}
              disabled={uploadingPhoto}
              style={styles.cameraBox}
              accessibilityLabel="Attach selfie photo"
            >
              {uploadingPhoto ? (
                <ActivityIndicator color={c.brand} size="small" />
              ) : photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.cameraPreview} />
              ) : (
                <>
                  <Text style={{ fontSize: 16 }}>📷</Text>
                  <Text style={styles.cameraLbl}>Photo</Text>
                </>
              )}
            </TouchableOpacity>

            <TextInput
              style={styles.remarksInput}
              value={remarks}
              onChangeText={setRemarks}
              placeholder={
                selectedActivity === "work_from_other"
                  ? "Add location / client site remarks…"
                  : "Add remarks (optional)…"
              }
              placeholderTextColor={c.ink3}
            />
          </View>

          {today.isLate && (
            <View style={{ alignItems: "flex-start", marginTop: 10 }}>
              <View style={[s.pill, s.pillWarn]}>
                <Text style={[s.pillText, { color: c.warn }]}>Marked late today</Text>
              </View>
            </View>
          )}
          {notice && <Text style={[s.warn, { marginTop: 8 }]}>{notice}</Text>}
          {error && <Text style={[s.error, { marginTop: 8 }]}>{error}</Text>}

          <PressScale
            onPress={submitAttendance}
            disabled={busy || !selectedActivity}
            scaleTo={0.97}
            accessibilityRole="button"
            accessibilityLabel={today.isClockedIn ? "Submit Check Out" : "Submit Check In"}
            style={[
              s.bigButton,
              today.isClockedIn ? s.buttonOut : s.buttonIn,
              { marginTop: 14 },
              (!selectedActivity || busy) && { opacity: 0.45 },
            ]}
          >
            {busy ? (
              <ActivityIndicator color={c.onDark} />
            ) : (
              <Text style={s.bigButtonText}>
                {!selectedActivity
                  ? `Select Activity to ${today.isClockedIn ? "Check Out" : "Check In"}`
                  : today.isClockedIn
                    ? `Submit Check Out · ${formatActivityLabel(selectedActivity)}`
                    : `Submit Check In · ${formatActivityLabel(selectedActivity)}`}
              </Text>
            )}
          </PressScale>

          <Text style={styles.lastClockLine}>
            {today.lastClocking
              ? `Last ${today.lastClocking.action.toUpperCase()} (${formatActivityLabel(today.lastClocking.activityType)}) · ${today.lastClocking.workDate} at ${localTimeShort(today.lastClocking.at, today.timezone)}`
              : "Your last clocking details not found"}
          </Text>
        </View>

        {/* 4. EMBEDDED LOCATION & GEOFENCE MAP INTERFACE (Part of Location section, never replaces timer!) */}
        <SwapView triggerKey={today.lastStatus ?? "map"} style={styles.mapSectionCard}>
          <View style={styles.locationHeader}>
            <GeofenceExplorer alert={status?.tone === "warn" || status?.tone === "danger"} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <View style={styles.locationTop}>
                <Text style={styles.locationName} numberOfLines={1}>
                  {selectedActivity === "work_from_home"
                    ? "Work from Home GPS"
                    : selectedActivity === "work_from_other"
                      ? "External / Field Location GPS"
                      : wp
                        ? wp.name
                        : "Workplace Location"}
                </Text>
                <View style={[styles.locBadge, { backgroundColor: locStyle.badgeBg }]}>
                  <Text style={[styles.locBadgeText, { color: locStyle.ink }]}>
                    {status ? status.badge : "Live Map"}
                  </Text>
                </View>
              </View>
              <Text style={styles.locationDetail} numberOfLines={1}>
                {wp?.address ?? (status ? status.detail : "Live GPS verification map")}
              </Text>
              {telemetryParts.length > 0 && (
                <Text style={styles.locationTelemetry}>{telemetryParts.join(" · ")}</Text>
              )}
            </View>
          </View>

          {/* Interactive Embedded Map Canvas */}
          <View style={styles.mapViewport}>
            {/* Subtle Map Parks & Roads Grid */}
            <View style={styles.mapParkBlockA} />
            <View style={styles.mapParkBlockB} />
            <View style={styles.mapRoadH1} />
            <View style={styles.mapRoadH2} />
            <View style={styles.mapRoadV1} />
            <View style={styles.mapRoadV2} />

            {/* Assigned Workplace Geofence Radius Circle */}
            <View
              style={[
                styles.geofenceZone,
                {
                  width: zoneDiameter,
                  height: zoneDiameter,
                  borderRadius: zoneDiameter / 2,
                },
              ]}
            >
              <View style={styles.officeCenterPin} />
            </View>

            {/* Employee Live GPS Marker */}
            <View
              style={[
                styles.userGpsMarker,
                { transform: [{ translateX: dLngPx }, { translateY: dLatPx }] },
              ]}
            >
              <View style={styles.userGpsDot} />
            </View>

            {/* Recenter GPS Button (Top-Right, matching Gallery HR map) */}
            <TouchableOpacity
              onPress={refreshMapGps}
              style={styles.mapRecenterBtn}
              accessibilityLabel="Recenter live GPS position"
            >
              {locatingGps ? (
                <ActivityIndicator color={c.brand} size="small" />
              ) : (
                <Text style={{ fontSize: 15, color: c.ink }}>⌖</Text>
              )}
            </TouchableOpacity>

            {/* + / − Map Zoom Controls (Bottom-Right, matching Gallery HR map) */}
            <View style={styles.mapZoomStack}>
              <TouchableOpacity
                onPress={() => setMapZoom((z) => Math.min(1.6, +(z + 0.2).toFixed(2)))}
                style={styles.mapZoomBtn}
              >
                <Text style={styles.mapZoomTxt}>+</Text>
              </TouchableOpacity>
              <View style={{ height: 1, backgroundColor: c.border }} />
              <TouchableOpacity
                onPress={() => setMapZoom((z) => Math.max(0.7, +(z - 0.2).toFixed(2)))}
                style={styles.mapZoomBtn}
              >
                <Text style={styles.mapZoomTxt}>−</Text>
              </TouchableOpacity>
            </View>

            {/* Bottom-Left Coordinate Pill */}
            <View style={styles.mapCoordPill}>
              <Text style={styles.mapCoordTxt}>
                {userLat != null && userLng != null
                  ? `${userLat.toFixed(4)}° N, ${userLng.toFixed(4)}° E`
                  : wp
                    ? `${wp.lat.toFixed(4)}° N, ${wp.lng.toFixed(4)}° E`
                    : "Tap ⌖ to locate"}
              </Text>
            </View>
          </View>
        </SwapView>

        {/* 5. AURA Live Company Rules Guide */}
        <AuraGuide
          rules={{
            orgName,
            firstName,
            roleLine,
            expectedStart: today.expectedStart,
            expectedEnd: today.expectedEnd,
            graceMinutes: today.graceMinutes,
            minHours: today.minHours,
            maxAccuracyM: today.maxAccuracyM,
            weekendDays: today.weekendDays,
            workplace: wp ? { name: wp.name, radiusM: wp.radiusM } : null,
          }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 28, gap: 12 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 4,
  },
  identityLeft: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minWidth: 0 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    backgroundColor: c.brandSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 13.5, fontWeight: "600", color: c.brandStrong },
  identityName: { fontSize: 16, fontWeight: "500", color: c.ink, letterSpacing: -0.2 },
  identityRole: { fontSize: 12, fontWeight: "400", color: c.ink2, marginTop: 1 },

  reminderBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 14,
    paddingVertical: 8,
    ...shadowCard,
  },
  reminderTxt: { fontSize: 13, fontWeight: "500", color: c.brand },

  // Rounded Radial Shift Timer Card
  radialCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: "center",
    ...shadowCard,
  },
  dateLine: { fontSize: 12, fontWeight: "500", color: c.ink3, textAlign: "center" },
  ringOuter: {
    marginTop: 14,
    width: 178,
    height: 178,
    borderRadius: 89,
    backgroundColor: c.brandSoft,
    padding: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  ringProgressGlow: {
    width: "100%",
    height: "100%",
    borderRadius: 84,
    borderWidth: 5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 10,
  },
  radialClock: {
    fontSize: 28,
    fontWeight: "300",
    color: c.ink,
    letterSpacing: -0.8,
    fontVariant: ["tabular-nums"],
  },
  radialWorked: {
    fontSize: 12,
    fontWeight: "600",
    color: c.brand,
    marginTop: 5,
    fontVariant: ["tabular-nums"],
  },
  radialSub: {
    fontSize: 11,
    color: c.ink2,
    marginTop: 3,
    textAlign: "center",
  },

  // Unified Explicit Check-In / Check-Out Workflow Card
  workflowCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 16,
    ...shadowCard,
  },
  workflowHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  workflowTitle: { fontSize: 16, fontWeight: "600", color: c.ink },
  workflowSub: { fontSize: 12, color: c.ink2, marginTop: 2 },
  stepTag: {
    backgroundColor: c.surface2,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  stepTagReady: { backgroundColor: c.brandSoft },
  stepTagTxt: { fontSize: 11, fontWeight: "600", color: c.ink2 },

  activityList: { gap: 8 },
  activityCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 11,
    borderRadius: 14,
    backgroundColor: c.canvas,
    borderWidth: 1.5,
    borderColor: c.border,
  },
  activityCardActive: {
    backgroundColor: c.brandTint,
    borderColor: c.brand,
  },
  activityIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: c.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  activityLabel: { fontSize: 13.5, fontWeight: "500", color: c.ink },
  activityDesc: { fontSize: 11.5, color: c.ink2, marginTop: 1 },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.8,
    borderColor: c.ink3,
    alignItems: "center",
    justifyContent: "center",
  },
  radioOuterOn: { borderColor: c.brand },
  radioInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: c.brand },

  remarksRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  cameraBox: {
    width: 52,
    height: 46,
    borderRadius: 12,
    borderWidth: 1.2,
    borderStyle: "dashed",
    borderColor: c.brand,
    backgroundColor: c.brandTint,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  cameraPreview: { width: 52, height: 46 },
  cameraLbl: { fontSize: 9.5, fontWeight: "500", color: c.brand },
  remarksInput: {
    flex: 1,
    height: 46,
    backgroundColor: c.canvas,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 12,
    fontSize: 13,
    color: c.ink,
  },
  lastClockLine: {
    fontSize: 11.5,
    color: c.ink3,
    textAlign: "center",
    marginTop: 10,
  },

  // Embedded Location & Geofence Map Card
  mapSectionCard: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 14,
    gap: 12,
    ...shadowCard,
  },
  locationHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  locationTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  locationName: { flex: 1, fontSize: 14, fontWeight: "600", color: c.ink },
  locBadge: { borderRadius: radius.full, paddingHorizontal: 9, paddingVertical: 3 },
  locBadgeText: { fontSize: 11, fontWeight: "500" },
  locationDetail: { fontSize: 12, color: c.ink2, marginTop: 2 },
  locationTelemetry: { fontSize: 11, color: c.ink3, marginTop: 2, fontVariant: ["tabular-nums"] },

  mapViewport: {
    height: 168,
    borderRadius: 16,
    backgroundColor: "#EAECE7",
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  mapParkBlockA: {
    position: "absolute",
    top: 12,
    left: 14,
    width: 78,
    height: 52,
    borderRadius: 10,
    backgroundColor: "#DCE8DF",
  },
  mapParkBlockB: {
    position: "absolute",
    bottom: 14,
    right: 54,
    width: 92,
    height: 46,
    borderRadius: 10,
    backgroundColor: "#DCE8DF",
  },
  mapRoadH1: { position: "absolute", top: 54, left: 0, right: 0, height: 8, backgroundColor: "#F7F8F6" },
  mapRoadH2: { position: "absolute", bottom: 44, left: 0, right: 0, height: 6, backgroundColor: "#F7F8F6" },
  mapRoadV1: { position: "absolute", left: 96, top: 0, bottom: 0, width: 8, backgroundColor: "#F7F8F6" },
  mapRoadV2: { position: "absolute", right: 108, top: 0, bottom: 0, width: 6, backgroundColor: "#F7F8F6" },

  geofenceZone: {
    backgroundColor: "rgba(39, 88, 66, 0.13)",
    borderWidth: 1.5,
    borderColor: "rgba(39, 88, 66, 0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  officeCenterPin: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: c.brand,
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  userGpsMarker: {
    position: "absolute",
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(220, 76, 62, 0.22)",
    alignItems: "center",
    justifyContent: "center",
  },
  userGpsDot: {
    width: 11,
    height: 11,
    borderRadius: 6,
    backgroundColor: "#D9483B",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
  mapRecenterBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: c.border,
    alignItems: "center",
    justifyContent: "center",
    ...shadowCard,
  },
  mapZoomStack: {
    position: "absolute",
    bottom: 10,
    right: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    borderWidth: 1,
    borderColor: c.border,
    overflow: "hidden",
    ...shadowCard,
  },
  mapZoomBtn: { width: 32, height: 30, alignItems: "center", justifyContent: "center" },
  mapZoomTxt: { fontSize: 16, fontWeight: "500", color: c.ink },
  mapCoordPill: {
    position: "absolute",
    bottom: 10,
    left: 10,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: c.border,
  },
  mapCoordTxt: { fontSize: 10, color: c.ink2, fontVariant: ["tabular-nums"] },
});

function localTime(at: number, timezone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(at));
}

function localTimeShort(at: number, timezone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(at));
}

function localDate(at: number, timezone: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(at));
}

function formatDuration(ms: number) {
  const total = Math.floor(Math.max(0, ms) / 60000);
  return `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`;
}
