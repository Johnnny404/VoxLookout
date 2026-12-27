import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { useAppStore } from "@/store";
import { useConfigValue } from "./use-config-value";
import { botMessage, botRetryDelay } from "@/utils/bot-sync";
import type { AutomaticRanks } from "@/types";

export const useBotSync = () => {
  const { value: enabled } = useConfigValue("autoRoleSync");
  const guildId = useAppStore(state => state.currentChannel?.guild_id);
  const members = useAppStore(state => Object.keys(state.users).sort().join(","));
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const listener = listen("callpanel-bot-changed", () => setRevision(value => value + 1));
    return () => {
      void listener.then(unlisten => unlisten());
    };
  }, []);
  useEffect(() => {
    if (getCurrentWebviewWindow().label !== "main") return;
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    const status = (message: string, syncing = false, error = false) => {
      if (!disposed) useAppStore.setState({ botStatus: { message, syncing, error } });
    };
    useAppStore.setState({ automaticRanks: null });
    if (!enabled || !guildId || !members) {
      status(!enabled ? "Automatische Rollen deaktiviert." : "Warte auf einen Servercall.");
      return;
    }
    const sync = async () => {
      let delay = 30000;
      status("Discord-Rollen werden abgeglichen …", true);
      try {
        const snapshot = await invoke<Omit<AutomaticRanks, "syncedAt">>("bot_sync_roles", {
          guildId,
          userIds: members.split(","),
        });
        if (disposed || snapshot.guildId !== guildId) return;
        useAppStore.setState({ automaticRanks: { ...snapshot, syncedAt: Date.now() } });
        status(`Rollen von ${snapshot.profile.name} synchronisiert.`);
      } catch (error) {
        if (disposed) return;
        useAppStore.setState({ automaticRanks: null });
        status(botMessage(error), false, true);
        delay = botRetryDelay(error);
        if (
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          ["unconfigured", "unauthorized"].includes(String(error.code))
        )
          return;
      }
      if (!disposed) timer = setTimeout(sync, delay);
    };
    void sync();
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [enabled, guildId, members, revision]);
};
