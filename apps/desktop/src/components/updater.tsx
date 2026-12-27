import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { Download } from "lucide-react";
import type { AvailableUpdate } from "@/hooks/use-update";
import { Button } from "./ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";

export const Updater = ({ update }: { update: AvailableUpdate }) => {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    let disposed = false;
    const listeners = [
      listen("show_update_modal", () => {
        setOpen(true);
        void invoke("settings_take_update_request");
      }).then(async unlisten => {
        if (disposed) return unlisten;
        if ((await invoke<boolean>("settings_take_update_request")) && !disposed) setOpen(true);
        return unlisten;
      }),
      listen<{ downloaded: number; total: number }>("voxlookout-update-progress", event => {
        setProgress(Math.min(100, Math.round((100 * event.payload.downloaded) / event.payload.total)));
      }),
    ];
    return () => {
      disposed = true;
      listeners.forEach(listener => void listener.then(unlisten => unlisten()));
    };
  }, []);
  const install = async () => {
    setBusy(true);
    setError("");
    setProgress(0);
    try {
      await invoke("updates_install");
    } catch (error) {
      setError(typeof error === "string" ? error : "Update konnte nicht installiert werden.");
      setBusy(false);
    }
  };
  return (
    <div className="flex h-12 items-center justify-center bg-indigo-600 text-white">
      <Dialog
        open={open}
        onOpenChange={value => {
          if (!busy) setOpen(value);
        }}
      >
        <DialogTrigger asChild>
          <button className="flex w-full items-center justify-center gap-2 text-sm" disabled={busy}>
            <Download size={18} />
            VoxLookout {update.version} verfügbar
          </button>
        </DialogTrigger>
        <DialogContent className="max-w-[520px]">
          <DialogHeader>
            <DialogTitle>VoxLookout {update.version} aktualisieren</DialogTitle>
            <DialogDescription>
              Das Update wird geprüft und angewendet. VoxLookout startet anschließend neu. Deine Einstellungen bleiben
              erhalten.
            </DialogDescription>
          </DialogHeader>
          <p className="max-h-40 overflow-auto whitespace-pre-wrap text-sm text-zinc-300">{update.notes}</p>
          {busy && (
            <p role="status" className="text-sm">
              {progress < 100 ? "Herunterladen: " + progress + " %" : "Signatur prüfen und Update starten …"}
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-300">
              {error}
            </p>
          )}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={busy}>
                Später
              </Button>
            </DialogClose>
            <Button onClick={install} disabled={busy}>
              {busy ? "Bitte warten …" : "Aktualisieren"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
