import { LogIn, LogOut, History } from "lucide-react";
import { useAppStore } from "@/store";
import { useConfigValue } from "@/hooks/use-config-value";

const clock = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const CallHistory = ({ anchored }: { anchored: boolean }) => {
  const history = useAppStore(state => state.userHistory);
  const { value: enabled } = useConfigValue("showOverlayHistory");
  const { value: rows } = useConfigValue("overlayHistoryRows");
  const { value: opacity } = useConfigValue("opacity");
  if (!enabled) return null;

  return (
    <section
      aria-label="Beitritte und Austritte"
      className="mx-2 mt-2 w-[288px] shrink-0 rounded-xl border border-white/10 bg-zinc-900/95 p-3 text-white shadow-lg"
      style={{ opacity: opacity / 100, maxWidth: anchored ? undefined : "calc(100vw - 16px)" }}
    >
      <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        <History size={13} aria-hidden />
        Letzte Änderungen
      </div>
      <div role="log" aria-live="polite" aria-relevant="additions" className="flex flex-col gap-2">
        {history.length === 0 && (
          <p className="text-xs leading-relaxed text-zinc-500">Noch keine Beitritte oder Austritte.</p>
        )}
        {history.slice(0, Math.min(10, Math.max(1, rows || 4))).map((entry, index) => {
          const joined = entry.event === "join";
          const Icon = joined ? LogIn : LogOut;
          const time = clock.format(entry.timestamp);
          return (
            <div
              key={entry.logId ?? `${entry.timestamp}-${entry.id}-${entry.event}-${index}`}
              className="flex min-w-0 items-center gap-2"
            >
              <span className={joined ? "text-emerald-400" : "text-rose-400"}>
                <Icon size={15} aria-hidden />
              </span>
              <div
                className="min-w-0 flex-1 text-xs leading-snug"
                title={`${entry.username} · ${entry.channelName ?? "Anruf"}`}
              >
                <p className="truncate font-medium">{entry.username}</p>
                <p className={joined ? "text-emerald-400" : "text-rose-400"}>
                  {joined ? "ist beigetreten" : "hat den Call verlassen"}
                </p>
              </div>
              <time
                dateTime={new Date(entry.timestamp).toISOString()}
                className="shrink-0 text-[10px] tabular-nums text-zinc-500"
              >
                {time}
              </time>
            </div>
          );
        })}
      </div>
    </section>
  );
};
