import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";

export interface AvailableUpdate {
  available: true;
  version: string;
  notes: string;
  publishedAt: string;
  size: number;
}
export interface UpdateInfo {
  configured: boolean;
  repository: string;
  currentVersion: string;
  update: AvailableUpdate | null;
  message: string;
}

export const useUpdate = () => {
  const [info, setInfo] = useState<UpdateInfo | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const check = async () => {
    setChecking(true);
    setError("");
    try {
      setInfo(await invoke<UpdateInfo>("updates_check"));
    } catch {
      setError("Update-Suche konnte nicht gestartet werden.");
    } finally {
      setChecking(false);
    }
  };
  useEffect(() => {
    let disposed = false;
    const listener = listen<UpdateInfo>("voxlookout-update-state", event => {
      if (!disposed) setInfo(event.payload);
    });
    void invoke<UpdateInfo>("updates_status")
      .then(value => {
        if (!disposed) setInfo(value);
      })
      .catch(() => {
        if (!disposed) setError("Update-Status konnte nicht geladen werden.");
      });
    const main = getCurrentWindow().label === "main";
    if (main) void check();
    const timer = main ? window.setInterval(() => void check(), 4 * 60 * 60 * 1000) : undefined;
    return () => {
      disposed = true;
      if (timer !== undefined) window.clearInterval(timer);
      void listener.then(unlisten => unlisten());
    };
  }, []);
  return { update: info?.update ?? null, info, checking, error, check };
};
