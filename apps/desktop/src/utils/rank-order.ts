import type { OverlayedUser, ServerRankProfile } from "../types";

export const rankForUser = (id: string, profile?: ServerRankProfile) =>
  profile?.roles.find(role => role.id === profile.assignments[id]);

export const sortByServerRank = (
  users: [string, OverlayedUser][],
  guildId: string | null | undefined,
  profiles: Record<string, ServerRankProfile>
) => {
  const profile = guildId ? profiles[guildId] : undefined;
  if (!profile || profile.roles.length === 0) return users;
  const positions = new Map(profile.roles.map((role, index) => [role.id, index]));
  const position = (id: string) => positions.get(profile.assignments[id] ?? "") ?? profile.roles.length;
  return [...users].sort(
    ([aId, a], [bId, b]) =>
      position(aId) - position(bId) || a.username.localeCompare(b.username, "de") || aId.localeCompare(bId)
  );
};
