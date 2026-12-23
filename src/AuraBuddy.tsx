import { ReactNode, useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Image,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { BUDDY_ASSETS, BuddyKey } from "./auraAssets";
import { c, radius } from "./ui";
import { useReducedMotion } from "./Motion";

// Interactive Articulated 3D Matte-Clay Character System for AttendanceHR.
//
// Combines our deeper eucalyptus-sage matte-clay palette (#6F9B83 with 3D top key-light
// #93BAA4 and ambient underside shade #517963) with multi-limb UI-thread articulation:
//   - ArticulatedMinion -> multi-jointed torso, blinking/tracking eyes, contextual mouth,
//                          and independently animated left/right 3D clay arms & hands
//                          (thinking + clipboard scribbling, waving on touch, pointing down
//                          to guide unselected Check-In activity, cheering, scouting, sleeping).
//   - BuddyPeekCard     -> true behind-card 3D character whose two foreground clay hands
//                          physically grip the TOP FRONT EDGE of the UI card (zIndex above card),
//                          pull up to peek, look left/right, wave when touched, or cover eyes
//                          for Payslip privacy.
//   - ClockArcBuddy, GeofenceExplorer, ScholarCompanion, LeaveHammockBuddy, BarHopBuddy,
//     FloatingBuddy     -> contextual screen companions powered by the articulated rig.

export type BuddyMood = "idle" | "happy" | "curious" | "privacy" | "wave" | "sleepy";
export type MinionGesture = "think" | "wave" | "guide" | "cheer" | "scout" | "sleep";

// ---------------------------------------------------------------------------
// Core Multi-Limb Articulated 3D Matte-Clay Minion Rig
// ---------------------------------------------------------------------------
export function ArticulatedMinion({
  gesture = "think",
  size = 92,
  onInteract,
  speechHint,
}: {
  gesture?: MinionGesture;
  size?: number;
  onInteract?: () => void;
  speechHint?: string;
}) {
  const reduced = useReducedMotion();
  const [wavingNow, setWavingNow] = useState(false);

  const bodySquash = useRef(new Animated.Value(1)).current;
  const bodyLift = useRef(new Animated.Value(0)).current;
  const bodyTilt = useRef(new Animated.Value(0)).current;
  const blinkY = useRef(new Animated.Value(1)).current;
  const pupilX = useRef(new Animated.Value(0)).current;
  const pupilY = useRef(new Animated.Value(0)).current;
  const leftArm = useRef(new Animated.Value(0)).current;
  const rightArm = useRef(new Animated.Value(0)).current;

  const activeGesture: MinionGesture = wavingNow ? "wave" : gesture;
  const scale = size / 92;

  // Natural autonomous blinking loop
  useEffect(() => {
    if (reduced || activeGesture === "sleep") {
      blinkY.setValue(activeGesture === "sleep" ? 0.12 : 1);
      return;
    }
    let mounted = true;
    const scheduleBlink = () => {
      const wait = 2600 + Math.random() * 2200;
      return setTimeout(() => {
        if (!mounted) return;
        Animated.sequence([
          Animated.timing(blinkY, { toValue: 0.1, duration: 75, useNativeDriver: true }),
          Animated.timing(blinkY, { toValue: 1, duration: 110, useNativeDriver: true }),
        ]).start(() => {
          if (mounted) timer = scheduleBlink();
        });
      }, wait);
    };
    let timer = scheduleBlink();
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [activeGesture, reduced, blinkY]);

  // Contextual arm gestures, gaze direction & torso motion
  useEffect(() => {
    if (reduced) {
      bodyLift.setValue(0);
      bodyTilt.setValue(0);
      leftArm.setValue(0);
      rightArm.setValue(0);
      pupilX.setValue(0);
      pupilY.setValue(0);
      return;
    }

    if (activeGesture === "wave") {
      Animated.parallel([
        Animated.spring(pupilX, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 220 }),
        Animated.spring(pupilY, { toValue: -1, useNativeDriver: true, damping: 14, stiffness: 220 }),
        Animated.spring(leftArm, { toValue: -0.35, useNativeDriver: true, damping: 12, stiffness: 200 }),
      ]).start();

      const waveSeq = Animated.sequence([
        Animated.timing(rightArm, { toValue: 1.25, duration: 130, useNativeDriver: true }),
        Animated.timing(rightArm, { toValue: 0.55, duration: 130, useNativeDriver: true }),
        Animated.timing(rightArm, { toValue: 1.3, duration: 130, useNativeDriver: true }),
        Animated.timing(rightArm, { toValue: 0.6, duration: 130, useNativeDriver: true }),
        Animated.timing(rightArm, { toValue: 1.2, duration: 130, useNativeDriver: true }),
        Animated.spring(rightArm, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 180 }),
      ]);
      waveSeq.start();
      return () => waveSeq.stop();
    }

    if (activeGesture === "think") {
      // Left hand taps chin thoughtfully; right hand scribbles on mini clipboard; eyes glance up-right toward thought cloud
      Animated.parallel([
        Animated.spring(pupilX, { toValue: 2.5, useNativeDriver: true, damping: 16, stiffness: 180 }),
        Animated.spring(pupilY, { toValue: -2, useNativeDriver: true, damping: 16, stiffness: 180 }),
      ]).start();

      const thinkLoop = Animated.loop(
        Animated.parallel([
          Animated.sequence([
            Animated.timing(leftArm, { toValue: 0.85, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(leftArm, { toValue: 0.65, duration: 900, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(rightArm, { toValue: -0.25, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(rightArm, { toValue: -0.45, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(rightArm, { toValue: -0.3, duration: 600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
          Animated.sequence([
            Animated.timing(bodyTilt, { toValue: 0.5, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(bodyTilt, { toValue: -0.3, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
        ]),
      );
      thinkLoop.start();
      return () => thinkLoop.stop();
    }

    if (activeGesture === "guide") {
      // Points downward at unselected activity options & glances down
      Animated.parallel([
        Animated.spring(pupilX, { toValue: 0, useNativeDriver: true, damping: 15, stiffness: 200 }),
        Animated.spring(pupilY, { toValue: 3.2, useNativeDriver: true, damping: 15, stiffness: 200 }),
        Animated.spring(leftArm, { toValue: 0.2, useNativeDriver: true, damping: 14, stiffness: 180 }),
      ]).start();

      const pointLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(rightArm, { toValue: -0.85, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
          Animated.timing(rightArm, { toValue: -0.5, duration: 650, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
        ]),
      );
      pointLoop.start();
      return () => pointLoop.stop();
    }

    if (activeGesture === "cheer") {
      Animated.parallel([
        Animated.spring(pupilX, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 200 }),
        Animated.spring(pupilY, { toValue: -1, useNativeDriver: true, damping: 14, stiffness: 200 }),
      ]).start();
      const cheerLoop = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(leftArm, { toValue: 1.15, duration: 500, useNativeDriver: true }),
            Animated.timing(rightArm, { toValue: 1.15, duration: 500, useNativeDriver: true }),
            Animated.timing(bodyLift, { toValue: -5, duration: 500, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(leftArm, { toValue: 0.7, duration: 500, useNativeDriver: true }),
            Animated.timing(rightArm, { toValue: 0.7, duration: 500, useNativeDriver: true }),
            Animated.timing(bodyLift, { toValue: 0, duration: 500, useNativeDriver: true }),
          ]),
        ]),
      );
      cheerLoop.start();
      return () => cheerLoop.stop();
    }

    if (activeGesture === "scout") {
      // Left hand shields brow scanning the map; eyes scan left <-> right
      Animated.spring(leftArm, { toValue: 1.05, useNativeDriver: true, damping: 14, stiffness: 200 }).start();
      Animated.spring(rightArm, { toValue: -0.4, useNativeDriver: true, damping: 14, stiffness: 200 }).start();
      const scanLoop = Animated.loop(
        Animated.sequence([
          Animated.timing(pupilX, { toValue: -3, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pupilX, { toValue: 3, duration: 1300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      );
      scanLoop.start();
      return () => scanLoop.stop();
    }

    // sleep
    Animated.parallel([
      Animated.spring(leftArm, { toValue: -0.2, useNativeDriver: true }),
      Animated.spring(rightArm, { toValue: -0.2, useNativeDriver: true }),
    ]).start();
    const sleepLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(bodyLift, { toValue: 2, duration: 2000, useNativeDriver: true }),
        Animated.timing(bodyLift, { toValue: 0, duration: 2000, useNativeDriver: true }),
      ]),
    );
    sleepLoop.start();
    return () => sleepLoop.stop();
  }, [activeGesture, reduced, bodyLift, bodyTilt, leftArm, rightArm, pupilX, pupilY]);

  const handleTouch = useCallback(() => {
    setWavingNow(true);
    if (!reduced) {
      Animated.sequence([
        Animated.parallel([
          Animated.timing(bodySquash, { toValue: 0.91, duration: 90, useNativeDriver: true }),
          Animated.timing(bodyLift, { toValue: 4, duration: 90, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.spring(bodySquash, { toValue: 1.05, useNativeDriver: true, damping: 10, stiffness: 280 }),
          Animated.spring(bodyLift, { toValue: -8, useNativeDriver: true, damping: 10, stiffness: 280 }),
        ]),
        Animated.parallel([
          Animated.spring(bodySquash, { toValue: 1, useNativeDriver: true, damping: 14, stiffness: 220 }),
          Animated.spring(bodyLift, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 220 }),
        ]),
      ]).start();
    }
    onInteract?.();
    setTimeout(() => setWavingNow(false), 1250);
  }, [onInteract, reduced, bodyLift, bodySquash]);

  const tiltDeg = bodyTilt.interpolate({ inputRange: [-1, 1], outputRange: ["-4deg", "4deg"] });
  const leftRot = leftArm.interpolate({ inputRange: [-1, 0, 1.3], outputRange: ["24deg", "8deg", "-62deg"] });
  const rightRot = rightArm.interpolate({ inputRange: [-1, 0, 1.3], outputRange: ["38deg", "-10deg", "-118deg"] });
  const isHappy = activeGesture === "wave" || activeGesture === "cheer";

  return (
    <Pressable
      onPress={handleTouch}
      accessibilityRole="button"
      accessibilityLabel={speechHint ?? "Touch interactive AURA companion"}
      style={{ alignItems: "center", justifyContent: "flex-end" }}
    >
      <Animated.View
        style={{
          width: 88 * scale,
          height: 98 * scale,
          alignItems: "center",
          justifyContent: "flex-end",
          transform: [
            { translateY: bodyLift },
            { rotate: tiltDeg },
            { scaleX: bodySquash },
          ],
        }}
      >
        {/* Tiny 3D Clay Feet */}
        <View style={[rigStyles.feetRow, { bottom: 2 * scale, gap: 10 * scale }]}>
          <View style={[rigStyles.foot, { width: 17 * scale, height: 11 * scale }]} />
          <View style={[rigStyles.foot, { width: 17 * scale, height: 11 * scale }]} />
        </View>

        {/* Sculpted 3D Eucalyptus-Sage Matte-Clay Bean Torso */}
        <View
          style={[
            rigStyles.torso,
            {
              width: 62 * scale,
              height: 78 * scale,
              borderRadius: 31 * scale,
              marginBottom: 8 * scale,
            },
          ]}
        >
          {/* Soft Studio Key-Light Top Highlight */}
          <View
            style={[
              rigStyles.specular,
              {
                width: 34 * scale,
                height: 18 * scale,
                top: 7 * scale,
                left: 10 * scale,
              },
            ]}
          />

          {/* Blinking & Gaze-Tracking 3D Bead Eyes */}
          <View style={[rigStyles.eyeRow, { top: 25 * scale, gap: 14 * scale }]}>
            {[0, 1].map((eye) =>
              isHappy ? (
                <View
                  key={eye}
                  style={[
                    rigStyles.happyEyeArc,
                    { width: 9 * scale, height: 6 * scale, borderTopWidth: 2.4 * scale },
                  ]}
                />
              ) : (
                <Animated.View
                  key={eye}
                  style={[
                    rigStyles.eyeSocket,
                    {
                      width: 8.5 * scale,
                      height: 8.5 * scale,
                      transform: [{ scaleY: blinkY }, { translateX: pupilX }, { translateY: pupilY }],
                    },
                  ]}
                >
                  <View style={[rigStyles.eyeCatchlight, { width: 2.5 * scale, height: 2.5 * scale }]} />
                </Animated.View>
              ),
            )}
          </View>

          {/* Contextual Clay Mouth Expression */}
          <View
            style={[
              isHappy ? rigStyles.mouthSmile : activeGesture === "think" ? rigStyles.mouthThink : rigStyles.mouthCalm,
              { top: 40 * scale },
            ]}
          />
        </View>

        {/* Articulated Left 3D Clay Arm & Hand (Chin-think / Brow-scout / Cheer) */}
        <Animated.View
          style={[
            rigStyles.armLeft,
            {
              width: 14 * scale,
              height: 28 * scale,
              left: 8 * scale,
              top: 38 * scale,
              borderRadius: 8 * scale,
              transform: [{ rotate: leftRot }],
            },
          ]}
        />

        {/* Articulated Right 3D Clay Arm & Hand (Wave / Point-Down / Clipboard-Scribble) */}
        <Animated.View
          style={[
            rigStyles.armRight,
            {
              width: 14 * scale,
              height: 30 * scale,
              right: 8 * scale,
              top: 36 * scale,
              borderRadius: 8 * scale,
              transform: [{ rotate: rightRot }],
            },
          ]}
        >
          {activeGesture === "think" && (
            <View
              style={[
                rigStyles.miniClipboard,
                {
                  width: 17 * scale,
                  height: 21 * scale,
                  bottom: -6 * scale,
                  left: -6 * scale,
                },
              ]}
            />
          )}
        </Animated.View>
      </Animated.View>

      {/* Soft Contact Ground Shadow */}
      <View style={[rigStyles.groundShadow, { width: 52 * scale, height: 8 * scale }]} />
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// 1. Behind-the-card Peeker with REAL Foreground Card-Gripping 3D Clay Hands
// ---------------------------------------------------------------------------
type PeekCardProps = {
  children: ReactNode;
  mood?: BuddyMood;
  align?: "left" | "center" | "right";
  variant?: "mint" | "twins" | "clipboard";
  character?: BuddyKey;
  autoPeek?: boolean;
  onBuddyPress?: () => void;
  cardStyle?: StyleProp<ViewStyle>;
  containerStyle?: StyleProp<ViewStyle>;
};

export function BuddyPeekCard({
  children,
  mood = "idle",
  align = "right",
  onBuddyPress,
  cardStyle,
  containerStyle,
  autoPeek = true,
}: PeekCardProps) {
  const reduced = useReducedMotion();
  const [poked, setPoked] = useState(false);

  const headY = useRef(new Animated.Value(0)).current;
  const pupilX = useRef(new Animated.Value(0)).current;
  const handWaveY = useRef(new Animated.Value(0)).current;
  const coverProgress = useRef(new Animated.Value(mood === "privacy" ? 1 : 0)).current;

  const isPrivacy = mood === "privacy" && !poked;

  // Hands smoothly lift off card rim to cover eyes in privacy mode, or drop onto card rim to grip it
  useEffect(() => {
    if (reduced) {
      coverProgress.setValue(isPrivacy ? 1 : 0);
      return;
    }
    const anim = Animated.spring(coverProgress, {
      toValue: isPrivacy ? 1 : 0,
      useNativeDriver: true,
      damping: 15,
      stiffness: 200,
    });
    anim.start();
    return () => anim.stop();
  }, [isPrivacy, reduced, coverProgress]);

  // Playful hide-and-seek peek + left/right eye scan while gripping the card edge
  useEffect(() => {
    if (reduced || !autoPeek || isPrivacy || poked) {
      headY.setValue(poked ? -6 : 0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pupilX, { toValue: -2.8, duration: 900, useNativeDriver: true }),
        Animated.timing(pupilX, { toValue: 2.8, duration: 1100, useNativeDriver: true }),
        Animated.timing(pupilX, { toValue: 0, duration: 600, useNativeDriver: true }),
        Animated.timing(headY, { toValue: 18, duration: 520, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }),
        Animated.delay(1100),
        Animated.spring(headY, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 190 }),
        Animated.delay(1800),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [autoPeek, isPrivacy, poked, reduced, headY, pupilX]);

  function handlePoke() {
    setPoked(true);
    if (!reduced) {
      Animated.sequence([
        Animated.timing(handWaveY, { toValue: -14, duration: 140, useNativeDriver: true }),
        Animated.timing(handWaveY, { toValue: -4, duration: 120, useNativeDriver: true }),
        Animated.timing(handWaveY, { toValue: -14, duration: 140, useNativeDriver: true }),
        Animated.spring(handWaveY, { toValue: 0, useNativeDriver: true, damping: 12, stiffness: 220 }),
      ]).start();
    }
    onBuddyPress?.();
    setTimeout(() => setPoked(false), 1300);
  }

  const alignPos =
    align === "left"
      ? { left: 22 }
      : align === "center"
        ? { alignSelf: "center" as const }
        : { right: 22 };

  // When coverProgress=1 (privacy), hands move UP (-24px) & INWARD over eyes; when 0, hands grip the card's front top rim!
  const handCoverY = coverProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -24] });
  const leftHandX = coverProgress.interpolate({ inputRange: [0, 1], outputRange: [0, 7] });
  const rightHandX = coverProgress.interpolate({ inputRange: [0, 1], outputRange: [0, -7] });

  return (
    <View style={[styles.peekWrapper, containerStyle]}>
      {/* Behind-card 3D Clay Head peeking over the card rim */}
      <Animated.View
        style={[
          styles.peekHeadAnchor,
          alignPos,
          { transform: [{ translateY: headY }] },
        ]}
      >
        <Pressable onPress={handlePoke} accessibilityRole="button" accessibilityLabel="Touch peeking companion">
          <View style={rigStyles.peekDome}>
            <View style={[rigStyles.specular, { width: 28, height: 13, top: 6, left: 10 }]} />
            <View style={[rigStyles.eyeRow, { top: 20, gap: 13 }]}>
              {poked ? (
                <>
                  <View style={[rigStyles.happyEyeArc, { width: 8, height: 5, borderTopWidth: 2.2 }]} />
                  <View style={[rigStyles.happyEyeArc, { width: 8, height: 5, borderTopWidth: 2.2 }]} />
                </>
              ) : (
                <>
                  <Animated.View style={[rigStyles.eyeSocket, { width: 8, height: 8, transform: [{ translateX: pupilX }] }]}>
                    <View style={[rigStyles.eyeCatchlight, { width: 2.2, height: 2.2 }]} />
                  </Animated.View>
                  <Animated.View style={[rigStyles.eyeSocket, { width: 8, height: 8, transform: [{ translateX: pupilX }] }]}>
                    <View style={[rigStyles.eyeCatchlight, { width: 2.2, height: 2.2 }]} />
                  </Animated.View>
                </>
              )}
            </View>
          </View>
        </Pressable>
      </Animated.View>

      {/* Main UI Card Surface */}
      <View style={[styles.cardLayer, cardStyle]}>{children}</View>

      {/* FOREGROUND 3D Clay Hands physically gripping the top edge of the card (or covering eyes!) */}
      <View pointerEvents="box-none" style={[styles.frontGripAnchor, alignPos]}>
        <Pressable onPress={handlePoke} style={styles.gripHandsRow}>
          <Animated.View
            style={[
              rigStyles.gripPaw,
              { transform: [{ translateY: handCoverY }, { translateX: leftHandX }] },
            ]}
          />
          <Animated.View
            style={[
              rigStyles.gripPaw,
              {
                transform: [
                  { translateY: isPrivacy ? handCoverY : handWaveY },
                  { translateX: rightHandX },
                ],
              },
            ]}
          />
        </Pressable>
      </View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 2. Clock Arc Companion — Context-aware articulated Minion on Radial Timer
// ---------------------------------------------------------------------------
export function ClockArcBuddy({
  isClockedIn,
  hasSelectedActivity = true,
  onPress,
}: {
  isClockedIn: boolean;
  hasSelectedActivity?: boolean;
  onPress?: () => void;
}) {
  const gesture: MinionGesture = isClockedIn
    ? "cheer"
    : !hasSelectedActivity
      ? "guide"
      : "think";

  return (
    <View style={styles.clockPerch}>
      <ArticulatedMinion
        gesture={gesture}
        size={78}
        onInteract={onPress}
        speechHint={
          isClockedIn
            ? "Active on shift — tap to wave"
            : !hasSelectedActivity
              ? "Pointing down: pick your work location below"
              : "Ready to submit"
        }
      />
    </View>
  );
}

// ---------------------------------------------------------------------------
// 3. Geofence Explorer — Articulated Scout scanning the Embedded Location Map
// ---------------------------------------------------------------------------
export function GeofenceExplorer({ alert }: { alert: boolean }) {
  return (
    <View style={styles.scoutStage}>
      <View style={[styles.scoutHalo, { backgroundColor: alert ? c.warnSoft : c.brandSoft }]} />
      <ArticulatedMinion gesture={alert ? "guide" : "scout"} size={58} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// 4. Scholar Companion — Articulated Thinking/Waving Guide beside Ask AURA
// ---------------------------------------------------------------------------
export function ScholarCompanion({
  curious,
  onPress,
}: {
  curious: boolean;
  onPress?: () => void;
}) {
  return (
    <View style={styles.scholarWrap}>
      <ArticulatedMinion gesture={curious ? "wave" : "think"} size={68} onInteract={onPress} />
    </View>
  );
}

// ---------------------------------------------------------------------------
// 5. Leave Hammock Buddy — Sunny gently swinging in its woven hammock
// ---------------------------------------------------------------------------
export function LeaveHammockBuddy({ leaveKind }: { leaveKind: string }) {
  const reduced = useReducedMotion();
  const swing = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(swing, { toValue: 1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(swing, { toValue: -1, duration: 2400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, swing]);

  const rotate = swing.interpolate({ inputRange: [-1, 1], outputRange: ["-3.5deg", "3.5deg"] });
  const kind = leaveKind.toLowerCase();
  const caption = kind.includes("med")
    ? "Rest up & recover well"
    : kind.includes("cas")
      ? "Take a quick breather"
      : "Vacation mode ready";

  return (
    <View style={styles.hammockWrap}>
      <Animated.View style={{ transform: [{ rotate }] }}>
        <Image source={BUDDY_ASSETS.sunny} style={styles.sunnyImg} resizeMode="contain" />
      </Animated.View>
      <Text style={styles.hammockLabel}>{caption}</Text>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 6. Bar-Hopping Buddy — Articulated Minion hops & waves across weekday bars
// ---------------------------------------------------------------------------
export function BarHopBuddy({ activeIndex, count }: { activeIndex: number; count: number }) {
  const reduced = useReducedMotion();
  const hopY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const anim = Animated.sequence([
      Animated.timing(hopY, { toValue: -12, duration: 150, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(hopY, { toValue: 0, useNativeDriver: true, damping: 12, stiffness: 240 }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [activeIndex, reduced, hopY]);

  const leftPct = `${((activeIndex + 0.5) / Math.max(1, count)) * 100}%` as const;

  return (
    <View style={styles.hopTrack}>
      <Animated.View
        style={{
          position: "absolute",
          left: leftPct,
          marginLeft: -25,
          bottom: 0,
          transform: [{ translateY: hopY }],
        }}
      >
        <ArticulatedMinion gesture="cheer" size={50} />
      </Animated.View>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 7. Standalone Interactive Buddy
// ---------------------------------------------------------------------------
export function FloatingBuddy({
  character,
  size = 80,
}: {
  character: BuddyKey;
  size?: number;
}) {
  const gesture: MinionGesture =
    character === "snooze"
      ? "sleep"
      : character === "scout"
        ? "scout"
        : character === "sprout"
          ? "wave"
          : "think";
  return <ArticulatedMinion gesture={gesture} size={size} />;
}

const rigStyles = StyleSheet.create({
  torso: {
    backgroundColor: "#6F9B83",
    borderWidth: 1,
    borderColor: "#5E8A72",
    borderBottomWidth: 4,
    borderBottomColor: "#527A64",
    alignItems: "center",
    overflow: "hidden",
  },
  peekDome: {
    width: 58,
    height: 46,
    borderTopLeftRadius: 29,
    borderTopRightRadius: 29,
    backgroundColor: "#6F9B83",
    borderWidth: 1,
    borderColor: "#5E8A72",
    alignItems: "center",
    overflow: "hidden",
  },
  specular: {
    position: "absolute",
    borderRadius: 999,
    backgroundColor: "rgba(182, 218, 198, 0.42)",
  },
  eyeRow: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
  },
  eyeSocket: {
    borderRadius: 999,
    backgroundColor: "#1D2621",
    alignItems: "flex-start",
    justifyContent: "flex-start",
    padding: 1.5,
  },
  eyeCatchlight: {
    borderRadius: 999,
    backgroundColor: "#FFFFFF",
  },
  happyEyeArc: {
    borderColor: "#1D2621",
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  mouthSmile: {
    position: "absolute",
    width: 11,
    height: 6,
    borderBottomLeftRadius: 8,
    borderBottomRightRadius: 8,
    borderBottomWidth: 2,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: "#25362D",
  },
  mouthThink: {
    position: "absolute",
    width: 7,
    height: 2,
    borderRadius: 2,
    backgroundColor: "#2E4438",
    marginLeft: 4,
  },
  mouthCalm: {
    position: "absolute",
    width: 8,
    height: 3.5,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    borderBottomWidth: 1.8,
    borderColor: "#2B3F34",
  },
  armLeft: {
    position: "absolute",
    backgroundColor: "#68947C",
    borderWidth: 1,
    borderColor: "#537C66",
  },
  armRight: {
    position: "absolute",
    backgroundColor: "#68947C",
    borderWidth: 1,
    borderColor: "#537C66",
  },
  miniClipboard: {
    position: "absolute",
    backgroundColor: "#E5DAC5",
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "#B7A98F",
  },
  feetRow: {
    position: "absolute",
    flexDirection: "row",
  },
  foot: {
    borderRadius: 999,
    backgroundColor: "#58826B",
  },
  groundShadow: {
    borderRadius: 999,
    backgroundColor: "rgba(30, 58, 44, 0.16)",
    marginTop: -3,
  },
  gripPaw: {
    width: 15,
    height: 12,
    borderRadius: 7,
    backgroundColor: "#75A189",
    borderWidth: 1,
    borderColor: "#527A64",
    borderBottomWidth: 2.5,
  },
});

const styles = StyleSheet.create({
  peekWrapper: {
    position: "relative",
    marginTop: 42,
  },
  peekHeadAnchor: {
    position: "absolute",
    top: -38,
    zIndex: 1,
  },
  cardLayer: {
    zIndex: 2,
  },
  frontGripAnchor: {
    position: "absolute",
    top: -6,
    zIndex: 10,
  },
  gripHandsRow: {
    width: 58,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 3,
  },
  clockPerch: {
    alignItems: "center",
    zIndex: 12,
    marginBottom: -10,
  },
  scoutStage: {
    width: 62,
    height: 64,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  scoutHalo: {
    position: "absolute",
    bottom: 2,
    width: 48,
    height: 14,
    borderRadius: radius.full,
  },
  scholarWrap: {
    width: 68,
    alignItems: "center",
    justifyContent: "flex-end",
    zIndex: 4,
  },
  hammockWrap: {
    alignItems: "center",
    paddingVertical: 4,
  },
  sunnyImg: {
    width: 148,
    height: 98,
  },
  hammockLabel: {
    fontSize: 12,
    fontWeight: "500",
    color: c.brand,
    marginTop: 4,
  },
  hopTrack: {
    height: 56,
    position: "relative",
    marginBottom: 4,
  },
});
