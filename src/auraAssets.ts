// Cohesive true-alpha 3D matte-clay companion characters (extracted transparent PNGs).
// Zero background boxes on any surface or dotted backdrop.
export const BUDDY_ASSETS = {
  thinker: require("../assets/buddies/thinker.png"),
  sprout: require("../assets/buddies/sprout.png"),
  breezy: require("../assets/buddies/breezy.png"),
  snooze: require("../assets/buddies/snooze.png"),
  scout: require("../assets/buddies/scout.png"),
  scholar: require("../assets/buddies/scholar.png"),
  sunny: require("../assets/buddies/sunny.png"),
  vaulty: require("../assets/buddies/vaulty.png"),
  twins: require("../assets/buddies/twins.png"),
} as const;

export type BuddyKey = keyof typeof BUDDY_ASSETS;

// Studio employee portrait avatars for Team Presence Today & Upcoming Birthdays.
export const TEAM_AVATAR_ASSETS = {
  sanju: require("../assets/avatars/sanju.png"),
  nipuni: require("../assets/avatars/nipuni.png"),
  dineth: require("../assets/avatars/dineth.png"),
  kavindi: require("../assets/avatars/kavindi.png"),
} as const;

const AVATAR_POOL = [
  TEAM_AVATAR_ASSETS.sanju,
  TEAM_AVATAR_ASSETS.nipuni,
  TEAM_AVATAR_ASSETS.dineth,
  TEAM_AVATAR_ASSETS.kavindi,
] as const;

export function teamAvatarFor(fullName: string, index = 0) {
  const first = fullName.trim().toLowerCase().split(/\s+/)[0] ?? "";
  if (first.includes("sanju") || first.includes("rohan") || first.includes("kasun")) {
    return TEAM_AVATAR_ASSETS.sanju;
  }
  if (first.includes("nipuni") || first.includes("ananya") || first.includes("dilini")) {
    return TEAM_AVATAR_ASSETS.nipuni;
  }
  if (first.includes("dineth") || first.includes("aarav") || first.includes("ruwan")) {
    return TEAM_AVATAR_ASSETS.dineth;
  }
  if (first.includes("kavindi") || first.includes("maya") || first.includes("thilini")) {
    return TEAM_AVATAR_ASSETS.kavindi;
  }
  return AVATAR_POOL[Math.abs(index) % AVATAR_POOL.length];
}
