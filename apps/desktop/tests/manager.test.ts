import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { SocketManager } from "../src/rpc/manager";
import { createUserStateItem, useAppStore } from "../src/store";

const user = (id: string, nick = id) => ({
  nick,
  mute: false,
  volume: 100,
  pan: { left: 1, right: 1 },
  voice_state: { mute: false, deaf: false, self_mute: false, self_deaf: false, suppress: false },
  user: {
    id,
    username: id,
    global_name: nick,
    avatar: "",
    avatar_decoration_data: null,
    bot: false,
    discriminator: "0",
    flags: 0,
    premium_type: 0,
  },
});

const channel = (id: string, ids: string[]) => ({
  id,
  name: id,
  type: 2 as const,
  voice_states: ids.map(id => user(id)),
});
let manager: any;
const state = () => useAppStore.getState();
const dispatch = (evt: string, data: unknown, cmd = "DISPATCH") =>
  manager.onMessage({ type: "Text", data: JSON.stringify({ cmd, evt, data }) }, 0);

beforeEach(() => {
  useAppStore.setState({ users: {}, me: createUserStateItem(user("me")), currentChannel: null, userHistory: [] });
  manager = new SocketManager();
});

test("starting and resynchronising an existing call produces no false joins", () => {
  manager.reconcileChannel(channel("A", ["me", "alex"]));
  manager.reconcileChannel(channel("A", ["me", "alex"]));
  assert.equal(state().userHistory.length, 0);
});

test("duplicate dispatch events and subscription acknowledgements are ignored", async () => {
  manager.reconcileChannel(channel("A", ["me"]));
  await dispatch("VOICE_STATE_CREATE", user("alex"));
  await dispatch("VOICE_STATE_CREATE", user("alex"));
  await dispatch("VOICE_STATE_CREATE", { evt: "VOICE_STATE_CREATE" }, "SUBSCRIBE");
  await dispatch("VOICE_STATE_DELETE", { user: { id: "alex" } });
  await dispatch("VOICE_STATE_DELETE", { user: { id: "alex" } });
  assert.deepEqual(
    state().userHistory.map(entry => entry.event),
    ["leave", "join"]
  );
  assert.equal(state().userHistory[0]?.username, "alex");
});

test("call switches and reconnects establish a fresh baseline", () => {
  manager.reconcileChannel(channel("A", ["me", "alex"]));
  manager.reconcileChannel(channel("B", ["me", "robin"]));
  manager.reconcileChannel(null);
  manager.reconcileChannel(channel("B", ["me", "robin"]));
  assert.equal(state().userHistory.length, 0);
});

test("snapshots repair a missed membership event exactly once", () => {
  manager.reconcileChannel(channel("A", ["me", "alex"]));
  manager.reconcileChannel(channel("A", ["me", "robin"]));
  manager.reconcileChannel(channel("A", ["me", "robin"]));
  assert.deepEqual(
    state().userHistory.map(entry => [entry.event, entry.id]),
    [
      ["join", "robin"],
      ["leave", "alex"],
    ]
  );
});

test("mute updates preserve speaking state and never create history entries", async () => {
  manager.reconcileChannel(channel("A", ["me", "alex"]));
  state().setTalking("alex", true);
  await dispatch("VOICE_STATE_UPDATE", user("alex", "Alex renamed"));
  assert.equal(state().users.alex?.talking, true);
  assert.equal(state().userHistory.length, 0);
});

test("events for an old channel are ignored after a switch", async () => {
  manager.reconcileChannel(channel("B", ["me"]));
  await dispatch("VOICE_STATE_CREATE", { ...user("alex"), channel_id: "A" });
  assert.equal(state().users.alex, undefined);
  assert.equal(state().userHistory.length, 0);
});

test("a delayed selected-channel response cannot restore an old call", async () => {
  manager.channelEpoch = 2;
  await manager.onMessage(
    {
      type: "Text",
      data: JSON.stringify({ cmd: "GET_SELECTED_VOICE_CHANNEL", nonce: "channel:1:old", data: channel("A", ["alex"]) }),
    },
    0
  );
  assert.equal(state().currentChannel, null);
});

test("the history has a bounded size", async () => {
  manager.reconcileChannel(channel("A", ["me"]));
  for (let index = 0; index < 110; index++) await dispatch("VOICE_STATE_CREATE", user(`person-${index}`));
  assert.equal(state().userHistory.length, 100);
});
