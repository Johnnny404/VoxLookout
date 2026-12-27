import { emitTo, listen } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import { useEffect, useState } from "react";
import { useAppStore } from "@/store";
import type { CallPanelContext } from "@/types";

export const usePublishCallPanelContext = () => {
  useEffect(() => {
    if (getCurrentWebviewWindow().label !== "main") return;
    let disposed = false;
    let previous = "";
    let active = false;
    const publish = (force = false) => {
      if (disposed || !active) return;
      const state = useAppStore.getState();
      const context: CallPanelContext = {
        channel: state.currentChannel
          ? {
              id: state.currentChannel.id,
              name: state.currentChannel.name,
              type: state.currentChannel.type,
              guild_id: state.currentChannel.guild_id,
            }
          : null,
        users: Object.values(state.users).map(user => ({ id: user.id, username: user.username })),
        automaticRanks: state.automaticRanks,
        botStatus: state.botStatus,
        history: state.userHistory,
      };
      const serialized = JSON.stringify(context);
      if (!force && serialized === previous) return;
      previous = serialized;
      void emitTo("settings", "call-panel-context", context).catch(() => {});
    };
    const unsubscribe = useAppStore.subscribe(() => publish());
    const listeners = [
      listen("request-call-panel-context", () => {
        active = true;
        publish(true);
      }),
      listen("settings-closed", () => {
        active = false;
        previous = "";
      }),
      listen("clear-call-history", () => useAppStore.getState().clearUserHistory()),
    ];
    return () => {
      disposed = true;
      unsubscribe();
      listeners.forEach(listener => void listener.then(unlisten => unlisten()));
    };
  }, []);
};

export const useCallPanelContext = () => {
  const [context, setContext] = useState<CallPanelContext>({ channel: null, users: [] });
  useEffect(() => {
    let disposed = false;
    const listener = listen<CallPanelContext>("call-panel-context", event => {
      if (!disposed) setContext(event.payload);
    });
    void listener.then(() => {
      if (!disposed) return emitTo("main", "request-call-panel-context");
    });
    return () => {
      disposed = true;
      void listener.then(unlisten => unlisten());
    };
  }, []);
  return context;
};
