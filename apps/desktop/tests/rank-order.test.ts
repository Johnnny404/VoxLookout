import assert from "node:assert/strict";
import { test } from "node:test";
import { sortByServerRank, rankForUser } from "../src/utils/rank-order";
import type { OverlayedUser, ServerRankProfile } from "../src/types";

const users = Object.entries({
  alex: { id: "alex", username: "Alex" },
  robin: { id: "robin", username: "Robin" },
  sam: { id: "sam", username: "Sam" },
}) as [string, OverlayedUser][];
const roles = [
  { id: "admin", name: "Admin" },
  { id: "member", name: "Mitglied" },
];
const profiles: Record<string, ServerRankProfile> = {
  A: { name: "Server A", roles, assignments: { alex: "member", robin: "admin" } },
  B: { name: "Server B", roles, assignments: { alex: "admin", robin: "member" } },
};
const ids = (entries: [string, OverlayedUser][]) => entries.map(([id]) => id);

test("the server's highest assigned rank appears first", () => {
  assert.deepEqual(ids(sortByServerRank(users, "A", profiles)), ["robin", "alex", "sam"]);
});

test("switching servers uses that server's assignments for the same people", () => {
  assert.deepEqual(ids(sortByServerRank(users, "B", profiles)), ["alex", "robin", "sam"]);
  assert.equal(rankForUser("alex", profiles.A)?.name, "Mitglied");
  assert.equal(rankForUser("alex", profiles.B)?.name, "Admin");
});

test("private calls and an unknown server do not inherit another server's ranks", () => {
  assert.equal(sortByServerRank(users, null, profiles), users);
  assert.equal(sortByServerRank(users, "C", profiles), users);
});

test("ties are sorted by name and reordering ranks changes the order", () => {
  const tied = { ...profiles.A!, assignments: { robin: "member", alex: "member" } };
  assert.deepEqual(ids(sortByServerRank([...users].reverse(), "A", { A: tied })), ["alex", "robin", "sam"]);
  assert.deepEqual(ids(sortByServerRank(users, "A", { A: { ...profiles.A!, roles: [...roles].reverse() } })), [
    "alex",
    "robin",
    "sam",
  ]);
});

test("deleted or unassigned ranks fall below defined roles", () => {
  const profile = { ...profiles.A!, assignments: { alex: "deleted", robin: "member" } };
  assert.deepEqual(ids(sortByServerRank(users, "A", { A: profile })), ["robin", "alex", "sam"]);
});
