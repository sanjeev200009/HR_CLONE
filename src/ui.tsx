import { StyleSheet } from "react-native";

// AURA design guidelines adapted for AttendanceHR mobile (docs/AURA-DESIGN.md).
//
// Calm #F6F7F9 whiteboard canvas, crisp #FFFFFF floating boards, Career141 green
// (#165B42) primary actions, paired status tints, and light/regular/medium
// typography (300/400/500 — never heavy or shouty).
// AURA colours (aura1..aura4) are reserved STRICTLY for AI elements.

export const c = {
  // Crisp Porcelain Light Canvas & clean surfaces (calm AURA / Muse restraint)
  canvas: "#F8FAF9",
  surface: "#FFFFFF",
  surface2: "#EEF2F0",
  surface3: "#E3EAE6",
  border: "#E3EAE6",
  borderStrong: "#CFDAD3",

  // Ink
  ink: "#141C18",
  ink2: "#64716A",
  ink3: "#8C9892",
  marker: "#1E2C25",
  onDark: "#FFFFFF",

  // Brand (Calm Muted Forest-Sage)
  brand: "#275842",
  brandStrong: "#1B4030",
  brandSoft: "#E3EDE7",
  brandTint: "#F1F6F3",
  brandLeaf: "#3E7B5F",

  // Status (desaturated paper tints)
  info: "#2C6F8E",
  infoSoft: "#E3EFF6",
  warn: "#8E681E",
  warnSoft: "#F9F0D9",
  danger: "#C94A40",
  dangerSoft: "#FBE9E7",
  success: "#2F7A54",
  successSoft: "#E1F0E7",
  violet: "#5E4B9B",
  violetSoft: "#ECE7F8",

  // Muse Sticky Notes (warm desaturated paper pastels)
  stickyYellow: "#FAF1C4",
  stickyMint: "#DCEEE2",
  stickySky: "#DCEBF7",
  stickyPink: "#F8E1DE",
  stickyLilac: "#E9E2F8",

  // AURA (AI accents aligned with calm Muse sage)
  aura1: "#4B7A63",
  aura2: "#3A6B54",
  aura3: "#22D3C5",
  aura4: "#8CF55A",
  auraNight: "#141B18",

  // Semantic aliases
  bg: "#ECF2ED",
  sunken: "#E4ECE6",
  text: "#1B2420",
  muted: "#53615A",
  fine: "#83918A",
  in: "#2F7A54",
  inBg: "#E1F0E7",
  warnBg: "#F9F0D9",
  error: "#C94A40",
  errorBg: "#FBE9E7",
  link: "#3A6B54",
  out: "#1B2420",
  outBg: "#E4ECE6",
} as const;

export const radius = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  full: 999,
} as const;

export const shadowCard = {
  shadowColor: "#0F171F",
  shadowOpacity: 0.045,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 5 },
  elevation: 2,
};

export const shadowFloat = {
  shadowColor: "#0F171F",
  shadowOpacity: 0.08,
  shadowRadius: 24,
  shadowOffset: { width: 0, height: 10 },
  elevation: 5,
};

export const shadowSticky = {
  shadowColor: "#4D400D",
  shadowOpacity: 0.09,
  shadowRadius: 10,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
};

export const shadowAura = {
  shadowColor: "#6B54FF",
  shadowOpacity: 0.16,
  shadowRadius: 20,
  shadowOffset: { width: 0, height: 6 },
  elevation: 4,
};

export const lift = shadowCard;

export const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: c.canvas, paddingHorizontal: 20, paddingTop: 14 },

  // Refined AURA typography: light (300) for hero/headings, regular (400) for body,
  // medium (500) for labels & actions — calm, balanced, never overly bold.
  display: { fontSize: 28, fontWeight: "300", color: c.ink, letterSpacing: -0.6, lineHeight: 35 },
  h1: { fontSize: 25, fontWeight: "400", color: c.ink, letterSpacing: -0.5, lineHeight: 32 },
  h2: { fontSize: 16, fontWeight: "500", color: c.ink, letterSpacing: -0.1, marginTop: 22, marginBottom: 10 },
  h3: { fontSize: 15, fontWeight: "500", color: c.ink, letterSpacing: -0.1 },
  body: { fontSize: 14.5, fontWeight: "400", color: c.ink, lineHeight: 21 },
  muted: { fontSize: 13.5, fontWeight: "400", color: c.ink2, marginTop: 4, lineHeight: 19 },
  fine: { fontSize: 12, fontWeight: "400", color: c.ink3, marginTop: 5, lineHeight: 17 },
  label: { fontSize: 12.5, fontWeight: "500", color: c.ink2, marginBottom: 6, marginTop: 14 },
  caption: {
    fontSize: 11,
    fontWeight: "500",
    color: c.ink3,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },

  // Hero clock and KPI numbers — tabular so digits stay rock-steady as time ticks.
  clock: {
    fontSize: 50,
    fontWeight: "300",
    color: c.ink,
    letterSpacing: -1.6,
    fontVariant: ["tabular-nums"],
    textAlign: "center",
  },
  big: {
    fontSize: 26,
    fontWeight: "500",
    color: c.ink,
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },

  // Status pills
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  pillIn: { backgroundColor: c.successSoft },
  pillOut: { backgroundColor: c.surface2 },
  pillBrand: { backgroundColor: c.brandSoft },
  pillWarn: { backgroundColor: c.warnSoft },
  pillDanger: { backgroundColor: c.dangerSoft },
  pillInfo: { backgroundColor: c.infoSoft },
  pillText: { fontSize: 12, fontWeight: "500", color: c.ink },

  // Inputs
  input: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14.5,
    fontWeight: "400",
    color: c.ink,
  },

  // Primary Career141 green button
  button: {
    backgroundColor: c.brand,
    borderRadius: radius.full,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 18,
  },
  buttonSecondary: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.borderStrong,
    borderRadius: radius.full,
    paddingVertical: 9,
    paddingHorizontal: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonText: { color: c.onDark, fontSize: 14.5, fontWeight: "500", letterSpacing: 0.1 },
  buttonSecondaryText: { color: c.ink, fontSize: 13, fontWeight: "500" },

  // Clock primary action — refined medium weight, balanced pill proportions
  bigButton: {
    borderRadius: radius.full,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    ...shadowCard,
  },
  bigButtonText: { color: c.onDark, fontSize: 16, fontWeight: "500", letterSpacing: 0.1 },
  buttonIn: { backgroundColor: c.brand },
  buttonOut: { backgroundColor: c.brandStrong },

  // Floating white boards
  board: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 20,
    marginTop: 14,
    ...shadowCard,
  },
  card: {
    backgroundColor: c.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: c.border,
    padding: 18,
    marginTop: 12,
    ...shadowCard,
  },

  // Symmetrical metric tile
  tile: {
    flex: 1,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },

  iconChip: {
    width: 34,
    height: 34,
    borderRadius: radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  iconChipText: { fontSize: 15 },

  // List rows
  row: {
    backgroundColor: c.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: c.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 10,
  },
  rowTitle: { fontSize: 14.5, fontWeight: "500", color: c.ink },
  rowSub: { fontSize: 13, fontWeight: "400", color: c.ink2, marginTop: 3, lineHeight: 18 },

  // Selector chips
  chip: {
    backgroundColor: c.surface,
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: radius.full,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  chipOn: { backgroundColor: c.brandSoft, borderColor: c.brand },
  chipText: { fontSize: 13, fontWeight: "400", color: c.ink2 },
  chipTextOn: { fontSize: 13, fontWeight: "500", color: c.brand },

  // Feedback text
  link: { color: c.brand, fontSize: 14, marginTop: 16, textAlign: "center", fontWeight: "500" },
  ok: { color: c.success, fontSize: 13, marginTop: 10, fontWeight: "500" },
  warn: { color: c.warn, fontSize: 13, marginTop: 10, fontWeight: "400" },
  error: { color: c.danger, fontSize: 13, marginTop: 12, fontWeight: "500" },

  // Floating pill tab bar with matching emojis + refined labels
  tabBar: {
    flexDirection: "row",
    backgroundColor: c.surface,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: c.border,
    marginHorizontal: 14,
    marginBottom: 12,
    paddingHorizontal: 6,
    paddingVertical: 6,
    ...shadowFloat,
  },
  tab: {
    flex: 1,
    borderRadius: radius.full,
    paddingVertical: 7,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  tabOn: { backgroundColor: c.brandSoft },
  tabEmoji: { fontSize: 16, lineHeight: 19 },
  tabText: { fontSize: 11, fontWeight: "400", color: c.ink2 },
  tabTextOn: { fontSize: 11, fontWeight: "600", color: c.brand },
});
