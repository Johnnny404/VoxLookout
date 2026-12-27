export const Metric = {
  DiscordAuthed: "discord-auth",
  DiscordUser: "discord-user",
  ChannelJoin: "channel-join",
  Pin: "pin",
} as const;

type MetricName = (typeof Metric)[keyof typeof Metric];
export const track = (_name: MetricName, _status: number) => {};
export const trackEvent = (_name: MetricName, _payload: unknown) => {};
