import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { v4 as uuid } from "uuid";
import { emit } from "@tauri-apps/api/event";
import Config from "@/config";
import { useConfigValue } from "@/hooks/use-config-value";
import { useCallPanelContext } from "@/hooks/use-call-panel-context";
import type { ServerRankProfile } from "@/types";
import { Button } from "@/components/ui/button";

const emptyProfile = (id: string): ServerRankProfile => ({
  name: `Server …${id.slice(-6)}`,
  roles: [],
  assignments: {},
});
const fieldClass = "min-w-0 rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-white";

export const Ranks = () => {
  const context = useCallPanelContext();
  const { value: savedProfiles } = useConfigValue("serverRanks");
  const { value: automatic } = useConfigValue("autoRoleSync");
  const [serverId, setServerId] = useState("");
  const [draft, setDraft] = useState<ServerRankProfile>(emptyProfile(""));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const currentServer = context.channel?.guild_id ?? "";
  const profiles = savedProfiles ?? {};

  useEffect(() => {
    if (!serverId && currentServer) setServerId(currentServer);
  }, [serverId, currentServer]);

  useEffect(() => {
    let disposed = false;
    void Config.get("serverRanks").then(saved => {
      if (!disposed) {
        setDraft(saved?.[serverId] ?? emptyProfile(serverId));
        setDirty(false);
        setStatus("");
      }
    });
    return () => {
      disposed = true;
    };
  }, [serverId]);

  const update = (profile: ServerRankProfile) => {
    setDraft(profile);
    setDirty(true);
    setStatus("");
  };
  const moveRole = (index: number, direction: number) => {
    const roles = [...draft.roles];
    const target = index + direction;
    if (target < 0 || target >= roles.length) return;
    [roles[index], roles[target]] = [roles[target]!, roles[index]!];
    update({ ...draft, roles });
  };
  const save = async () => {
    if (!serverId || busy) return;
    setBusy(true);
    try {
      const current = await Config.get("serverRanks");
      await Config.set("serverRanks", {
        ...current,
        [serverId]: {
          ...draft,
          name: draft.name.trim() || emptyProfile(serverId).name,
          roles: draft.roles.map((role, index) => ({ ...role, name: role.name.trim() || `Rang ${index + 1}` })),
        },
      });
      await emit("config_update", await Config.getConfig());
      setDirty(false);
      setStatus("Gespeichert. Die Reihenfolge gilt für alle Calls auf diesem Server.");
    } catch {
      setStatus("Speichern fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setBusy(false);
    }
  };
  const serverIds = [...new Set([serverId, currentServer, ...Object.keys(profiles)].filter(Boolean))];
  const shownUsers = serverId === currentServer ? context.users : [];

  return (
    <div className="space-y-3 text-sm">
      <p className="text-xs leading-relaxed text-zinc-400">
        {automatic
          ? "Automatische Rollen sind aktiviert. Einrichtung und Status findest du unter Bot. Die manuelle Liste bleibt als Rückfall erhalten."
          : "Manuelle Serverrollen: Höchster Rang oben, innerhalb eines Rangs nach Namen. Für automatische Erfassung den Bot einrichten."}
      </p>
      {serverIds.length === 0 ? (
        <p className="rounded-lg bg-zinc-800 p-3 text-zinc-300">
          Tritt einem Server-Sprachkanal bei, um dessen Rollen einzurichten. Private Calls haben keine Serverrollen.
        </p>
      ) : (
        <>
          <div className="flex items-center gap-2">
            <label htmlFor="rankServer" className="shrink-0">
              Server
            </label>
            <select
              id="rankServer"
              className={`${fieldClass} flex-1`}
              value={serverId}
              disabled={busy}
              onChange={event => {
                if (dirty) {
                  setStatus("Bitte die Änderungen speichern, bevor du den Server wechselst.");
                  return;
                }
                setServerId(event.target.value);
              }}
            >
              {serverIds.map(id => (
                <option key={id} value={id}>
                  {profiles[id]?.name ?? `Server …${id.slice(-6)}`}
                  {id === currentServer ? " · aktueller Call" : ""}
                </option>
              ))}
            </select>
            <Button size="sm" disabled={busy || !dirty} onClick={save}>
              <Save size={14} className="mr-1" />
              Speichern
            </Button>
          </div>
          <p className="text-[10px] text-zinc-500">Server-ID: {serverId}</p>
          <div className="max-h-[245px] space-y-3 overflow-y-auto pr-2 pb-1 nice-scroll">
            <label className="flex items-center gap-2">
              <span className="shrink-0">Servername</span>
              <input
                aria-label="Servername"
                className={`${fieldClass} flex-1`}
                value={draft.name}
                disabled={busy}
                onChange={event => update({ ...draft, name: event.target.value })}
              />
            </label>
            <div className="space-y-1">
              <p className="text-xs font-semibold text-zinc-400">Rollenreihenfolge · höchste zuerst</p>
              {draft.roles.map((role, index) => (
                <div key={role.id} className="flex items-center gap-1">
                  <span className="w-4 text-xs tabular-nums text-zinc-500">{index + 1}</span>
                  <input
                    aria-label={`Rang ${index + 1}`}
                    className={`${fieldClass} flex-1`}
                    value={role.name}
                    disabled={busy}
                    onChange={event =>
                      update({
                        ...draft,
                        roles: draft.roles.map(item =>
                          item.id === role.id ? { ...item, name: event.target.value } : item
                        ),
                      })
                    }
                  />
                  <button
                    title="Rang nach oben"
                    disabled={busy || index === 0}
                    className="p-1 disabled:opacity-20"
                    onClick={() => moveRole(index, -1)}
                  >
                    <ArrowUp size={15} />
                  </button>
                  <button
                    title="Rang nach unten"
                    disabled={busy || index === draft.roles.length - 1}
                    className="p-1 disabled:opacity-20"
                    onClick={() => moveRole(index, 1)}
                  >
                    <ArrowDown size={15} />
                  </button>
                  <button
                    title="Rang entfernen"
                    disabled={busy}
                    className="p-1 text-zinc-500 hover:text-rose-400"
                    onClick={() =>
                      update({
                        ...draft,
                        roles: draft.roles.filter(item => item.id !== role.id),
                        assignments: Object.fromEntries(
                          Object.entries(draft.assignments).filter(([, assigned]) => assigned !== role.id)
                        ),
                      })
                    }
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
              <Button
                size="sm"
                variant="ghost"
                disabled={busy || draft.roles.length >= 100}
                onClick={() => update({ ...draft, roles: [...draft.roles, { id: uuid(), name: "" }] })}
              >
                <Plus size={14} className="mr-1" />
                Rolle hinzufügen
              </Button>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold text-zinc-400">Teilnehmer zuordnen</p>
              {shownUsers.length === 0 && (
                <p className="text-xs text-zinc-500">
                  Die Teilnehmer erscheinen, sobald du in einem Call dieses Servers bist.
                </p>
              )}
              {[...shownUsers]
                .sort((a, b) => a.username.localeCompare(b.username, "de"))
                .map(user => (
                  <label key={user.id} className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate" title={user.id}>
                      {user.username}
                    </span>
                    <select
                      aria-label={`Rang für ${user.username}`}
                      className={`${fieldClass} w-44 shrink-0`}
                      value={draft.assignments[user.id] ?? ""}
                      disabled={busy}
                      onChange={event => {
                        const assignments = { ...draft.assignments };
                        if (event.target.value) assignments[user.id] = event.target.value;
                        else delete assignments[user.id];
                        update({ ...draft, assignments });
                      }}
                    >
                      <option value="">Keine Zuordnung</option>
                      {draft.roles.map((role, index) => (
                        <option key={role.id} value={role.id}>
                          {role.name || `Rang ${index + 1}`}
                        </option>
                      ))}
                    </select>
                  </label>
                ))}
            </div>
          </div>
        </>
      )}
      <p role="status" className="text-xs text-zinc-400">
        {status || (dirty ? "Ungespeicherte Änderungen" : "")}
      </p>
    </div>
  );
};
