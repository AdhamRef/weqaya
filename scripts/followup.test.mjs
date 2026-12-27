/* Whom to check on, and how protected days are counted (lib/followup.ts, lib/protected-days.ts).
   Run: node --test scripts/followup.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const compile = (file) => {
  const src = readFileSync(join(import.meta.dirname, "..", "lib", file), "utf8");
  return ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
};
const url = (js) => `data:text/javascript,${encodeURIComponent(js)}`;
const stats = url(compile("device-stats.ts"));
const { followUps, followMessage, waitingCount, cleanSteps } = await import(url(compile("followup.ts").replace("./device-stats", stats)));
const { countToday, weekDays, cairoDay } = await import(url(compile("protected-days.ts")));

const NOW = Date.UTC(2026, 11, 24, 12);
const HOUR = 3600_000;
const ago = (h) => new Date(NOW - h * HOUR);
const phone = (deviceId, ownerId, more = {}) => ({
  deviceId, ownerId, model: "A15", manufacturer: "samsung", name: null, androidVersion: "14", vpnRunning: true,
  batteryOptimizationEnabled: null, lastSeenAt: ago(0.1), stoppedReason: null, nextDnsId: "abc123",
  protectionStartedAt: ago(100), protectionStoppedAt: null, createdAt: ago(200), openSteps: [], contactedAt: null, ...more,
});
const ids = (list) => list.map((f) => `${f.phone.deviceId}:${f.kind}`);

test("lists stopped and silent phones, oldest first, contacted last", () => {
  const { stopped, setup } = followUps([
    phone("ok", "u1"),
    phone("off", "u2", { vpnRunning: false, protectionStoppedAt: ago(3), stoppedReason: "revoked" }),
    phone("quiet", "u3", { lastSeenAt: ago(40) }),
    phone("told", "u4", { vpnRunning: false, protectionStoppedAt: ago(90), stoppedReason: "killed", contactedAt: ago(1) }),
    phone("blip", "u5", { vpnRunning: false, protectionStoppedAt: ago(0.2), stoppedReason: "killed" }),
    phone("released", "u6", { vpnRunning: false, protectionStoppedAt: ago(9), stoppedReason: "user" }),
  ], NOW);
  assert.deepEqual(ids(stopped), ["quiet:silent", "off:stopped", "told:stopped"]);
  assert.equal(waitingCount(stopped), 2);
  assert.deepEqual(setup, []);
});

test("a second stop after a message waits again", () => {
  const { stopped } = followUps([phone("a", "u1", { vpnRunning: false, protectionStoppedAt: ago(2), stoppedReason: "killed", contactedAt: ago(5) })], NOW);
  assert.equal(stopped[0].contacted, false);
});

test("an old copy from before a reinstall says nothing", () => {
  const { stopped } = followUps([phone("old", "u1", { lastSeenAt: ago(500) }), phone("new", "u1")], NOW);
  assert.deepEqual(stopped, []);
});

test("setup: open steps, and accounts that never switched on", () => {
  const bare = { nextDnsId: null, vpnRunning: false, protectionStartedAt: null };
  const { setup, stopped } = followUps([
    phone("steps", "u1", { openSteps: ["admin"] }),
    phone("battery", "u2", { openSteps: ["battery"] }),
    phone("never", "u3", bare),
    phone("today", "u4", { ...bare, createdAt: ago(2) }),
    phone("parent", "u5", { ...bare, model: "S21" }),
    phone("child", "u5"),
  ], NOW);
  assert.deepEqual(ids(setup), ["never:never", "steps:steps"]);
  assert.deepEqual(stopped, []);
});

test("keeps only steps we know", () => {
  assert.deepEqual(cleanSteps(["guard", "x", "admin", 5]), ["admin", "guard"]);
  assert.equal(cleanSteps(undefined), undefined);
});

test("a phone Android refused is listed at once, with the reason, until protection runs", () => {
  // Protection never ran, and the app reports the refusal the moment it happens.
  const refused = phone("realme", "u1", {
    vpnRunning: false, protectionStartedAt: null, createdAt: ago(0.2), openSteps: cleanSteps(["vpnClosed", "junk"]),
  });
  const { stopped, setup } = followUps([refused], NOW);
  assert.deepEqual(ids(setup), ["realme:refused"]);
  assert.deepEqual(stopped, []);
  assert.match(followMessage("أبو عمر", setup[0], "realme"), /دائم التشغيل/);
  // Another phone of theirs that never started is still a gap: a refused one covers nobody.
  const idle = phone("idle", "u1", { model: "B", vpnRunning: false, nextDnsId: null, protectionStartedAt: null });
  assert.deepEqual(ids(followUps([refused, idle], NOW).setup).sort(), ["idle:never", "realme:refused"]);
  assert.deepEqual(ids(followUps([{ ...refused, vpnRunning: true, openSteps: [] }], NOW).setup), []);
});

test("messages name the person and phone, and never a site", () => {
  for (const kind of ["stopped", "silent", "steps", "never", "refused"]) {
    const text = followMessage("محمد", { kind }, "Galaxy A15", "سارة");
    assert.ok(text.includes("محمد") && text.includes("Galaxy A15"));
    assert.ok(!/موقع|مواقع/.test(text));
  }
});

test("counts a day once, pauses without losing, and starts from the first day", () => {
  const first = countToday(null, "2026-12-24", "2026-12-20");
  assert.deepEqual([first.total, weekDays(first, "2026-12-24")], [5, 5]);
  assert.equal(countToday(first, "2026-12-24", "2026-12-20"), null);
  const back = countToday(first, "2026-12-30", "2026-12-30");
  assert.deepEqual([back.total, weekDays(back, "2026-12-30")], [6, 2]);
  assert.equal(countToday(null, "2026-12-24", "2026-12-29").total, 1);
  const long = countToday(null, "2026-12-24", "2026-09-01");
  assert.equal(weekDays(long, "2026-12-24"), 7);
});

test("the day changes at midnight in Egypt", () => {
  assert.equal(cairoDay(Date.UTC(2026, 11, 24, 21, 59)), "2026-12-24");
  assert.equal(cairoDay(Date.UTC(2026, 11, 24, 22, 1)), "2026-12-25");
});
