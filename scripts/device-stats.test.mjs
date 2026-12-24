/* Which phones have trouble (lib/device-stats.ts).
   Run: node --test scripts/device-stats.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const src = readFileSync(join(import.meta.dirname, "..", "lib", "device-stats.ts"), "utf8");
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { deviceName, modelTrouble } = await import(`data:text/javascript,${encodeURIComponent(js)}`);

const NOW = Date.UTC(2026, 11, 24);
const HOUR = 3600_000;
const phone = (deviceId, ownerId, model, more = {}) => ({
  deviceId, ownerId, model, manufacturer: "samsung", name: null, androidVersion: "14", vpnRunning: true,
  batteryOptimizationEnabled: null, lastSeenAt: new Date(NOW - HOUR), stoppedReason: null, ...more,
});

test("names a phone the way people know it", () => {
  assert.equal(deviceName({ name: "Galaxy A15", manufacturer: "samsung", model: "SM-A155F" }), "Galaxy A15 (Samsung SM-A155F)");
  assert.equal(deviceName({ name: "SM-A155F", manufacturer: "samsung", model: "SM-A155F" }), "Samsung SM-A155F");
  assert.equal(deviceName({ name: null, manufacturer: "Infinix", model: "Infinix X6525" }), "Infinix X6525");
  assert.equal(deviceName({ name: null, manufacturer: null, model: null }), "موبايل أندرويد");
});

test("counts each phone once, most troubled model first", () => {
  const rows = modelTrouble(
    [
      phone("a1", "u1", "A", { name: "Galaxy A" }),
      phone("a2", "u2", "A", { name: "Galaxy A", vpnRunning: false, stoppedReason: "killed" }),
      phone("a3", "u3", "A", { name: "موبايل أحمد", vpnRunning: false, stoppedReason: "user" }), // their choice
      phone("b-old", "u4", "B", { lastSeenAt: new Date(NOW - 900 * HOUR) }), // reinstalled since
      phone("b-new", "u4", "B"),
      phone("c1", "u5", "C", { name: "موبايل سارة", lastSeenAt: new Date(NOW - 30 * HOUR) }),
    ],
    [{ userId: "u1", deviceId: "a1" }, { userId: "u1", deviceId: null }, { userId: "gone", deviceId: "x" }],
    [{ userId: "u1", deviceId: "a1", reason: "internet" }, { userId: "u4", deviceId: "b-old", reason: "unneeded" }],
    NOW,
  );
  assert.deepEqual(
    rows.map((r) => [r.label, r.troubled, r.phones.length, r.wrote, r.asked, r.stopped, r.silent]),
    [
      ["Galaxy A (Samsung A)", 2, 3, 1, 1, 1, 0],
      ["Samsung C", 1, 1, 0, 0, 0, 1], // a name only one person has stays off the list
      ["Samsung B", 0, 1, 0, 0, 0, 0],
    ],
  );
});
