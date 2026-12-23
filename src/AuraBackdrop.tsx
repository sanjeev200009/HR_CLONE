import { ReactNode, useEffect, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { c, radius } from "./ui";
import { useReducedMotion } from "./Motion";

// Living atmospheric background that gives the whole mobile app a cohesive
// pastel-mint, sage, and warm-cream AURA companion vibe without cluttering cards.
//
// Strictly composite-only (transform + opacity via useNativeDriver: true) and
// pointerEvents="none" so it never blocks gestures or drops frames.

export type BackdropMood =
  | "clock"
  | "clockOut"
  | "hours"
  | "leave"
  | "pay"
  | "team"
  | "auth";

const PALETTES: Record<
  BackdropMood,
  { base: string; orb1: string; orb2: string; orb3: string; wave: string }
> = {
  clock: {
    base: "#F3F8F5",
    orb1: "#D3F0DF",
    orb2: "#FBF1D4",
    orb3: "#DCEEFB",
    wave: "#E8F4ED",
  },
  clockOut: {
    base: "#F4F3F9",
    orb1: "#E4DDFB",
    orb2: "#D8EFE4",
    orb3: "#ECEEF5",
    wave: "#EAE6F7",
  },
  hours: {
    base: "#F3F7F9",
    orb1: "#D5EDF9",
    orb2: "#D9F3E4",
    orb3: "#F8F0D6",
    wave: "#E6F1F6",
  },
  leave: {
    base: "#F8F8F2",
    orb1: "#FBEFC9",
    orb2: "#D4F2E0",
    orb3: "#E1F1FB",
    wave: "#F1F5EA",
  },
  pay: {
    base: "#F4F6F7",
    orb1: "#DDEBE4",
    orb2: "#E7ECF2",
    orb3: "#F4EEDB",
    wave: "#E9EFF0",
  },
  team: {
    base: "#F4F8F4",
    orb1: "#D8F2E2",
    orb2: "#FBF0CE",
    orb3: "#E8E3FA",
    wave: "#EBF4EC",
  },
  auth: {
    base: "#F3F7F5",
    orb1: "#D4F0E0",
    orb2: "#F9ECCB",
    orb3: "#E3DCFA",
    wave: "#E7F2EC",
  },
};

export function AuraBackdrop({
  mood = "clock",
  children,
}: {
  mood?: BackdropMood;
  children: ReactNode;
}) {
  const reduced = useReducedMotion();
  const drift = useRef(new Animated.Value(0)).current;
  const pal = PALETTES[mood];

  useEffect(() => {
    if (reduced) {
      drift.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, {
          toValue: 1,
          duration: 6000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(drift, {
          toValue: 0,
          duration: 6000,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, drift]);

  const orb1Y = drift.interpolate({ inputRange: [0, 1], outputRange: [0, 12] });
  const orb2Y = drift.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });

  return (
    <View style={[styles.root, { backgroundColor: pal.base }]}>
      {/* Ambient companion-world layers (non-interactive) */}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {/* Top-left soft mint/mood clay glow */}
        <Animated.View
          style={[
            styles.orbTopLeft,
            { backgroundColor: pal.orb1, transform: [{ translateY: orb1Y }] },
          ]}
        />
        {/* Mid-right warm sunlit cream glow */}
        <Animated.View
          style={[
            styles.orbMidRight,
            { backgroundColor: pal.orb2, transform: [{ translateY: orb2Y }] },
          ]}
        />
        {/* Soft lower accent wash */}
        <View style={[styles.orbBottomLeft, { backgroundColor: pal.orb3 }]} />

        {/* Signature AURA subtle dot-dot canvas grid */}
        <View style={styles.dotGrid}>
          {Array.from({ length: 18 }).map((_, row) => (
            <View key={row} style={styles.dotRow}>
              {Array.from({ length: 12 }).map((__, col) => (
                <View key={col} style={styles.dot} />
              ))}
            </View>
          ))}
        </View>

        {/* Subtle botanical / clay-pebble accents framing the horizon */}
        <View style={[styles.pebble, { top: 84, right: 26, width: 12, height: 12, backgroundColor: c.brandSoft }]} />
        <View style={[styles.pebble, { top: 210, left: 16, width: 8, height: 8, backgroundColor: c.stickyYellow }]} />
        <View style={[styles.pebble, { bottom: 130, right: 20, width: 10, height: 10, backgroundColor: c.stickyMint }]} />

        {/* Gentle curved ground horizon behind the bottom dock */}
        <View style={[styles.bottomWave, { backgroundColor: pal.wave }]} />
      </View>

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: "hidden",
  },
  orbTopLeft: {
    position: "absolute",
    top: -90,
    left: -70,
    width: 260,
    height: 260,
    borderRadius: radius.full,
    opacity: 0.72,
  },
  orbMidRight: {
    position: "absolute",
    top: 170,
    right: -95,
    width: 240,
    height: 240,
    borderRadius: radius.full,
    opacity: 0.65,
  },
  orbBottomLeft: {
    position: "absolute",
    bottom: 60,
    left: -80,
    width: 220,
    height: 220,
    borderRadius: radius.full,
    opacity: 0.52,
  },
  pebble: {
    position: "absolute",
    borderRadius: radius.full,
    opacity: 0.8,
  },
  dotGrid: {
    ...StyleSheet.absoluteFillObject,
    paddingHorizontal: 14,
    paddingVertical: 18,
    justifyContent: "space-between",
  },
  dotRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  dot: {
    width: 2.2,
    height: 2.2,
    borderRadius: 999,
    backgroundColor: "#C5D2CB",
    opacity: 0.52,
  },
  bottomWave: {
    position: "absolute",
    bottom: -110,
    left: -40,
    right: -40,
    height: 185,
    borderTopLeftRadius: 220,
    borderTopRightRadius: 220,
    opacity: 0.7,
  },
});
