import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";
import { isPermissionGranted, requestPermission, sendNotification } from "@tauri-apps/plugin-notification";
import { Event } from "@/constants";
import { useConfigValue } from "./use-config-value";
import type { JoinHistoryLogUser } from "@/types";

export const useJoinNotifications = () => {
  const { value: enabled } = useConfigValue("joinHistoryNotifications");
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  useEffect(() => {
    if (enabled)
      void isPermissionGranted()
        .then(async granted => {
          if (!granted) await requestPermission();
        })
        .catch(() => {});
  }, [enabled]);
  useEffect(() => {
    let disposed = false;
    const listener = listen<JoinHistoryLogUser>(Event.UserLogUpdate, event => {
      if (!disposed && enabledRef.current)
        sendNotification({
          title: "VoxLookout",
          body: `${event.payload.event === "join" ? "BEIGETRETEN" : "VERLASSEN"} ${event.payload.username}`,
        });
    });
    return () => {
      disposed = true;
      void listener.then(unlisten => unlisten());
    };
  }, []);
};
