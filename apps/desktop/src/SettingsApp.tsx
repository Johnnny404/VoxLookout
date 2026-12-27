import { SettingsView } from "./views/settings";
import { Toaster } from "./components/ui/toaster";
import { useUpdate } from "./hooks/use-update";
import { useDisableWebFeatures } from "./hooks/use-disable-context-menu";

export default function SettingsApp() {
  useDisableWebFeatures();
  const updates = useUpdate();
  return (
    <div className="text-white h-screen select-none flex flex-col">
      <SettingsView updates={updates} />
      <Toaster />
    </div>
  );
}
