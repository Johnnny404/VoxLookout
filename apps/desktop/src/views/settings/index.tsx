import { Updater } from "@/components/updater";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Account } from "./account";
import { JoinHistory } from "./join-history";
import { useState } from "react";
import { usePlatformInfo } from "@/hooks/use-platform-info";
import { SiX, SiTwitch, SiDiscord, type IconType } from "@icons-pack/react-simple-icons";
import type { useUpdate } from "@/hooks/use-update";
import { Button } from "@/components/ui/button";
import { Configuration } from "./configuration";
import { Placement } from "./placement";
import { Hotkeys } from "./hotkeys";
import { Ranks } from "./ranks";
import { BotSettings } from "./bot";

function Link({ icon: Icon, url }: { icon: IconType; url: string }) {
  return (
    <a className="text-gray-400 hover:text-gray-300" target="_blank" rel="noreferrer" href={url}>
      <Icon />
    </a>
  );
}

export const SettingsView = ({ updates }: { updates: ReturnType<typeof useUpdate> }) => {
  const { update, info, checking, error, check } = updates;
  const { canary } = usePlatformInfo();
  const [currentTab, setCurrentTab] = useState("account");
  return (
    <div className="bg-zinc-900 w-[calc(100vw)] h-full">
      <Tabs
        defaultValue="account"
        onValueChange={value => {
          setCurrentTab(value);
        }}
      >
        <TabsList className="grid w-full grid-cols-7 rounded-t-none [&>button]:text-xs">
          <TabsTrigger value="account">General</TabsTrigger>
          <TabsTrigger value="configuration">Anzeige</TabsTrigger>
          <TabsTrigger value="placement">Position</TabsTrigger>
          <TabsTrigger value="hotkeys">Hotkeys</TabsTrigger>
          <TabsTrigger value="join-history">Verlauf</TabsTrigger>
          <TabsTrigger value="ranks">Ränge</TabsTrigger>
          <TabsTrigger value="bot">Bot</TabsTrigger>
        </TabsList>
        {canary && (
          <div className="h-[32px] bg-yellow-400 font-semibold text-black flex items-center justify-center">
            <a target="_blank" href="https://overlayed.dev/canary#about">
              <p>The canary build may be unstable (click to learn more)</p>
            </a>
          </div>
        )}
        {!canary && update?.available && <Updater update={update} />}
        <div className="p-4 pt-0">
          <TabsContent tabIndex={-1} value="account" className="max-h-[355px] overflow-auto nice-scroll">
            <Account />
            <div className="space-y-2 border-t border-zinc-700 pt-3 pb-3 text-sm">
              <p>Updates · Version {info?.currentVersion ?? "…"}</p>
              <p role="status" className="text-xs text-zinc-400">
                {error || info?.message || "Automatische Suche beim Start und alle vier Stunden."}
              </p>
              <Button size="sm" variant="outline" disabled={checking || !info?.configured} onClick={() => void check()}>
                {checking ? "Suche läuft …" : "Nach Updates suchen"}
              </Button>
            </div>
          </TabsContent>
          <TabsContent tabIndex={-1} value="configuration">
            <Configuration />
          </TabsContent>
          <TabsContent tabIndex={-1} value="bot">
            <BotSettings />
          </TabsContent>
          <TabsContent tabIndex={-1} value="placement">
            <Placement />
          </TabsContent>
          <TabsContent tabIndex={-1} value="hotkeys">
            <Hotkeys />
          </TabsContent>
          <TabsContent tabIndex={-1} forceMount value="ranks">
            <div style={{ display: currentTab === "ranks" ? "block" : "none" }}>
              <Ranks />
            </div>
          </TabsContent>
          <TabsContent tabIndex={-1} forceMount value="join-history">
            <div style={{ display: currentTab === "join-history" ? "block" : "none" }}>
              <JoinHistory />
            </div>
          </TabsContent>
        </div>
        <div className="absolute bottom-0 flex items-center w-full h-10 pl-4 text-gray-400 bg-zinc-800">
          <p>
            VoxLookout · basiert auf{" "}
            <a
              className="text-blue-400"
              target="_blank"
              rel="noreferrer"
              href="https://github.com/overlayeddev/overlayed"
            >
              Overlayed (AGPL-3.0)
            </a>
          </p>
          <div className="flex grow pr-4 justify-end gap-3 ">
            <Link icon={SiX} url="https://x.com/OverlayedDev" />
            <Link icon={SiTwitch} url="https://twitch.tv/OverlayedDev" />
            <Link icon={SiDiscord} url="https://discord.gg/eXmeNkVjye" />
          </div>
        </div>
      </Tabs>
    </div>
  );
};
