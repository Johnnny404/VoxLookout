import type { AutomaticRanks, ServerRankProfile } from "../types";

export const botMessage = (error: unknown) =>
  typeof error === "object" && error !== null && "message" in error
    ? String(error.message)
    : "Rollenabgleich fehlgeschlagen.";

export const botRetryDelay = (error: unknown) => {
  const delay = typeof error === "object" && error !== null && "retryAfterMs" in error ? Number(error.retryAfterMs) : 0;
  return Number.isFinite(delay) ? Math.min(86400250, Math.max(30000, delay)) : 30000;
};

export const effectiveRanks = (
  manual: Record<string, ServerRankProfile>,
  automatic: AutomaticRanks | null,
  enabled: boolean,
  guildId?: string | null
) =>
  enabled && automatic && automatic.guildId === guildId
    ? { ...manual, [automatic.guildId]: automatic.profile }
    : manual;
