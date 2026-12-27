import type { DirectionLR } from "@/config";
import { User } from "../components/user";
import { cn } from "@/utils/tw";
import { useAppStore } from "../store";
import { useConfigValue } from "@/hooks/use-config-value";
import { getChannelName } from "@/utils/channel";
import { CallHistory } from "@/components/call-history";
import { sortByServerRank, rankForUser } from "@/utils/rank-order";
import { effectiveRanks } from "@/utils/bot-sync";

export const ChannelView = ({
  alignDirection,
  anchored,
  displayOnly,
}: {
  alignDirection: DirectionLR;
  anchored: boolean;
  displayOnly: boolean;
}) => {
  const { users, me, currentChannel, automaticRanks, botStatus } = useAppStore();

  const { value: showOnlyTalkingUsers } = useConfigValue("showOnlyTalkingUsers");
  const { value: showOwnUser } = useConfigValue("showOwnUser");
  const { value: opacity } = useConfigValue("opacity");
  const { value: opacityTarget } = useConfigValue("opacityTarget");
  const { value: userScale } = useConfigValue("userScale");
  const { value: vertical } = useConfigValue("vertical");
  const { value: serverRanks } = useConfigValue("serverRanks");
  const { value: autoRoleSync } = useConfigValue("autoRoleSync");
  const ranks = effectiveRanks(serverRanks ?? {}, automaticRanks, autoRoleSync, currentChannel?.guild_id);

  const allUsers = Object.entries(users);
  let userList = showOnlyTalkingUsers ? allUsers.filter(([, item]) => item.talking) : allUsers;

  userList = userList.filter(([, item]) => {
    if (item.id === me?.id) {
      return showOwnUser && (showOnlyTalkingUsers ? item.talking : true);
    }
    return true;
  });
  userList = sortByServerRank(userList, currentChannel?.guild_id, ranks);
  const rankProfile = currentChannel?.guild_id ? ranks[currentChannel.guild_id] : undefined;

  const channelName = getChannelName(currentChannel);
  const rows = userList.map(([, item]) => (
    <User
      key={item.id}
      item={item}
      alignDirection={alignDirection}
      opacity={opacity}
      opacityTarget={opacityTarget}
      userScale={userScale}
      anchored={anchored}
      rankName={rankForUser(item.id, rankProfile)?.name}
    />
  ));

  return (
    <div
      className={
        anchored
          ? cn("flex flex-1 min-h-0 overflow-hidden", {
              "justify-start": alignDirection === "left",
              "[justify-content:safe_center]": alignDirection === "center",
              "[justify-content:safe_flex-end]": alignDirection === "right",
              "[align-items:safe_flex-end]": vertical === "bottom",
              "items-start": vertical !== "bottom",
            })
          : "h-full"
      }
    >
      <div
        data-placement-content={anchored ? "" : undefined}
        className={
          anchored
            ? cn("flex flex-col w-max shrink-0 overflow-hidden py-2", {
                "items-center": alignDirection === "center",
                "items-start": alignDirection === "left",
                "items-end": alignDirection === "right",
              })
            : cn("py-2 h-full", {
                "flex flex-col items-center": alignDirection === "center",
                "flex flex-1 flex-col items-start": alignDirection === "left",
                "flex flex-1 flex-col items-end": alignDirection === "right",
                "justify-end": alignDirection !== "center" && vertical === "bottom",
                "justify-start": alignDirection !== "center" && vertical !== "bottom",
                "overflow-auto": userScale === 100,
                "overflow-visible": userScale !== 100,
              })
        }
        style={anchored ? undefined : { maxHeight: "100%" }}
      >
        {displayOnly && channelName && (
          <div
            className="mx-2 mb-1 max-w-[280px] truncate rounded-md px-2 py-1 text-xs font-semibold text-white"
            title={channelName}
            style={{
              opacity: opacityTarget === "all" ? opacity / 100 : 1,
              backgroundColor: `rgba(40, 40, 40, ${opacityTarget === "username-box" ? opacity / 100 : 1})`,
            }}
          >
            {channelName}
          </div>
        )}
        <div
          className={cn("flex shrink-0", anchored ? "w-max overflow-hidden" : "w-full", {
            "flex-row flex-wrap justify-center": alignDirection === "center",
            "flex-col items-start": alignDirection === "left",
            "flex-col items-end": alignDirection === "right",
          })}
        >
          {rows}
        </div>
        {autoRoleSync && currentChannel?.guild_id && botStatus.error && (
          <p className="mx-2 mt-1 max-w-[288px] rounded bg-zinc-900/95 p-2 text-[11px] text-amber-300">
            Automatische Rollen nicht verfügbar. Einstellungen → Bot.
          </p>
        )}
        <CallHistory anchored={anchored} />
      </div>
    </div>
  );
};
