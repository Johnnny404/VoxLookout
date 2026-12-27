/** Membership comparison is deliberately separate from mute/speaking updates. */
export const membershipChanges = <T extends { id: string }>(
  previous: Record<string, T>,
  next: Record<string, T>,
  ownId?: string
) => {
  const joined = Object.values(next).filter(user => user.id !== ownId && !previous[user.id]);
  const left = Object.values(previous).filter(user => user.id !== ownId && !next[user.id]);
  return { joined, left };
};
