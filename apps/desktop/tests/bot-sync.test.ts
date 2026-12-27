import assert from "node:assert/strict";
import { test } from "node:test";
import { botMessage, botRetryDelay, effectiveRanks } from "../src/utils/bot-sync";
import type { AutomaticRanks } from "../src/types";

const manual = { A: { name: "Manuell", roles: [], assignments: {} } };
const automatic: AutomaticRanks = {
  guildId: "A",
  syncedAt: 1,
  profile: { name: "Discord", roles: [], assignments: {} },
};
test("automatic ranks replace only the current server and preserve manual data", () => {
  assert.equal(effectiveRanks(manual, automatic, true, "A").A?.name, "Discord");
  assert.equal(manual.A.name, "Manuell");
  assert.equal(effectiveRanks(manual, automatic, true, "B"), manual);
  assert.equal(effectiveRanks(manual, automatic, true, null), manual);
  assert.equal(effectiveRanks(manual, null, true, undefined), manual);
  assert.equal(effectiveRanks(manual, automatic, false, "A"), manual);
});
test("retry scheduling honors Discord's delay and rejects invalid values", () => {
  assert.equal(botRetryDelay({ retryAfterMs: 65000 }), 65000);
  assert.equal(botRetryDelay({ retryAfterMs: -1 }), 30000);
  assert.equal(botRetryDelay({ retryAfterMs: "bad" }), 30000);
  assert.equal(botRetryDelay(null), 30000);
});
test("only structured, safe bot messages reach the interface", () => {
  assert.equal(botMessage({ message: "Bot fehlt auf dem Server." }), "Bot fehlt auf dem Server.");
  assert.equal(botMessage("raw error"), "Rollenabgleich fehlgeschlagen.");
});
