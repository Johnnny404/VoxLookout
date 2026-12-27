import assert from "node:assert/strict";
import { test } from "node:test";
import { membershipChanges } from "../src/utils/membership.ts";

const me = { id: "me" };
const alex = { id: "alex" };
const robin = { id: "robin" };

test("detects a join and a leave in the same snapshot", () => {
  assert.deepEqual(membershipChanges({ me, alex }, { me, robin }, "me"), { joined: [robin], left: [alex] });
});

test("duplicate snapshots never produce extra events", () => {
  assert.deepEqual(membershipChanges({ me, alex }, { me, alex }, "me"), { joined: [], left: [] });
});

test("mute and nickname changes do not count as membership changes", () => {
  assert.deepEqual(membershipChanges({ alex }, { alex: { ...alex, muted: true, username: "new name" } }), {
    joined: [],
    left: [],
  });
});

test("never announces the local user as a join or leave", () => {
  assert.deepEqual(membershipChanges({}, { me }, "me"), { joined: [], left: [] });
  assert.deepEqual(membershipChanges({ me }, {}, "me"), { joined: [], left: [] });
});
