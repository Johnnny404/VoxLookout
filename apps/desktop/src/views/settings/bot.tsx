import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { emit } from "@tauri-apps/api/event";
import Config from "@/config";
import { Button } from "@/components/ui/button";
import { useConfigValue } from "@/hooks/use-config-value";
import { useCallPanelContext } from "@/hooks/use-call-panel-context";
import { botMessage } from "@/utils/bot-sync";
import type { BotIdentity } from "@/types";

export const BotSettings = () => {
  const [identity, setIdentity] = useState<BotIdentity | null>(null);
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const { value: enabled } = useConfigValue("autoRoleSync");
  const context = useCallPanelContext();
  useEffect(() => {
    let disposed = false;
    void invoke<BotIdentity | null>("bot_status")
      .then(value => {
        if (!disposed) setIdentity(value);
      })
      .catch(error => {
        if (!disposed) setMessage(botMessage(error));
      });
    return () => {
      disposed = true;
    };
  }, []);
  const setEnabled = async (value: boolean) => {
    await Config.set("autoRoleSync", value);
    await emit("config_update", await Config.getConfig());
    await emit("callpanel-bot-changed");
  };
  const save = async () => {
    setBusy(true);
    setMessage("");
    try {
      setIdentity(await invoke<BotIdentity>("bot_save_token", { token }));
      setToken("");
      await setEnabled(true);
      setMessage("Token sicher gespeichert. Bot jetzt auf dem gewünschten Server einladen.");
    } catch (error) {
      setMessage(botMessage(error));
    } finally {
      setBusy(false);
    }
  };
  const disconnect = async () => {
    setBusy(true);
    try {
      await invoke("bot_clear_token");
      setIdentity(null);
      setToken("");
      await setEnabled(false);
      setMessage("Bot-Token entfernt.");
    } catch (error) {
      setMessage(botMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="max-h-[365px] space-y-3 overflow-auto pr-2 text-sm nice-scroll">
      <p className="text-xs text-zinc-400">
        Der integrierte Bot liest alle 30 Sekunden die Rollen der aktuellen Callteilnehmer. Er benötigt keine
        Administratorrechte und keine privilegierten Intents.
      </p>
      <a
        className="text-indigo-300 underline"
        href="https://discord.com/developers/applications"
        target="_blank"
        rel="noreferrer"
      >
        Discord-Anwendung erstellen
      </a>
      <label className="block space-y-1">
        <span>Bot-Token</span>
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          aria-label="Bot-Token"
          value={token}
          onChange={event => setToken(event.target.value)}
          disabled={busy}
          className="w-full rounded border border-zinc-700 bg-zinc-800 px-3 py-2"
          placeholder="Token nur hier eingeben"
        />
      </label>
      <div className="flex gap-2">
        <Button size="sm" disabled={busy || !token.trim()} onClick={save}>
          {busy ? "Bitte warten …" : "Prüfen und speichern"}
        </Button>
        <Button size="sm" variant="ghost" disabled={busy} onClick={disconnect}>
          Token entfernen
        </Button>
      </div>
      <p className="text-[11px] text-zinc-400">
        Der Token liegt in der Windows-Anmeldeinformationsverwaltung. Er wird nicht in der Konfigurationsdatei
        gespeichert.
      </p>
      {identity && (
        <div className="space-y-2 border-t border-zinc-700 pt-3">
          <p>
            Bot: <strong>{identity.name}</strong>
          </p>
          <Button
            size="sm"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(identity.inviteUrl);
                setMessage("Einladungslink kopiert – an einen Serveradmin weitergeben.");
              } catch {
                setMessage("Bitte den sichtbaren Einladungslink kopieren.");
              }
            }}
          >
            Einladungslink kopieren
          </Button>
          <input
            aria-label="Bot-Einladungslink"
            readOnly
            value={identity.inviteUrl}
            className="w-full rounded border border-zinc-700 bg-zinc-800 p-2 text-xs"
          />
        </div>
      )}
      <label className="flex items-center justify-between gap-3">
        <span>Automatische Rollen aktivieren</span>
        <input
          type="checkbox"
          checked={enabled}
          disabled={busy}
          onChange={event => {
            void setEnabled(event.target.checked).catch(error => setMessage(botMessage(error)));
          }}
        />
      </label>
      <p className={context.botStatus?.error ? "text-xs text-amber-300" : "text-xs text-zinc-400"}>
        {context.botStatus?.message}
      </p>
      <p className="text-[11px] text-zinc-400">
        Der Bot kann in Discord offline erscheinen: Er liest über die HTTP-API. VoxLookout muss dafür laufen.
      </p>
      <p role="status" className="text-xs text-zinc-300">
        {message}
      </p>
    </div>
  );
};
