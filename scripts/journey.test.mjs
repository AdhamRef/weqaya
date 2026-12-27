/* The journey log: what is written, and where it says someone stands (lib/journey.ts, lib/journey-log.ts).
   Run: node --test scripts/journey.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const compile = (file) =>
  ts.transpileModule(readFileSync(join(import.meta.dirname, "..", "lib", file), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
  }).outputText;
const url = (js) => `data:text/javascript,${encodeURIComponent(js)}`;
const stats = url(compile("device-stats.ts"));
const follow = url(compile("followup.ts").replace("./device-stats", stats));
const { EVENTS, changes, cleanEvents, problems, standing, timeline } = await import(
  url(compile("journey.ts").replace("./followup", follow).replace("./device-stats", stats))
);
const { logEvents } = await import(url(compile("journey-log.ts")));

const NOW = Date.UTC(2026, 11, 27, 12);
const HOUR = 3600_000;
const ago = (h) => new Date(NOW - h * HOUR);
const phone = (more = {}) => ({
  id: "1", deviceId: "d1", ownerId: "u1", model: "RMX3686", manufacturer: "realme", name: null, androidVersion: "15", vpnRunning: false,
  batteryOptimizationEnabled: null, lastSeenAt: ago(1), stoppedReason: null, nextDnsId: null,
  protectionStartedAt: null, protectionStoppedAt: null, createdAt: ago(30), openSteps: [], contactedAt: null, ...more,
});
const row = (kind, detail = "", h = 1, more = {}) => ({ deviceId: "d1", kind, detail, count: 1, at: ago(h), lastAt: ago(h), ...more });
const known = (phones, more = {}) => ({ joinedAt: ago(200), protectionAt: ago(199), phones, ...more });

test("a phone can only say what it may, at a time that makes sense", () => {
  const list = cleanEvents(
    [
      { kind: "missed", detail: "admin", at: NOW - HOUR },
      { kind: "missed", detail: "example.com", at: NOW },
      { kind: "started", detail: "" },
      { kind: "loginFailed", detail: "app" },
      { kind: "constructor" },
      { kind: "declined", detail: "", at: NOW + 9 * HOUR },
      { kind: "declined", detail: "free text" },
      null,
      "x",
    ],
    NOW,
  );
  assert.deepEqual(list.map((e) => [e.kind, e.detail, e.at.getTime()]), [["missed", "admin", NOW - HOUR], ["declined", "", NOW]]);
  assert.deepEqual(cleanEvents("nope", NOW), []);
});

test("notices what each report changes, once", () => {
  const kinds = (before, after) => changes(before, after, NOW).map((e) => [e.kind, e.detail].join(":"));
  const on = { vpnRunning: true, openSteps: ["admin", "battery"], lastSeenAt: ago(0.1) };
  assert.deepEqual(kinds(null, { vpnRunning: false, openSteps: ["vpnClosed"] }), ["refused:vpnClosed"]);
  assert.deepEqual(kinds({ vpnRunning: false, openSteps: ["vpnClosed"], lastSeenAt: ago(1) }, { vpnRunning: true, openSteps: ["admin"] }), ["started:"]);
  assert.deepEqual(kinds(on, { vpnRunning: true, openSteps: ["battery"] }), ["stepDone:admin"]);
  assert.deepEqual(kinds(on, { vpnRunning: true, openSteps: ["admin", "battery", "alwaysOn"] }), ["stepLost:alwaysOn"]);
  assert.deepEqual(kinds(on, { vpnRunning: true }), []);
  assert.deepEqual(kinds(on, { vpnRunning: false, stoppedReason: "killed" }), ["stopped:killed"]);
  assert.deepEqual(kinds({ ...on, lastSeenAt: ago(50) }, { vpnRunning: true, openSteps: on.openSteps }), ["returned:"]);
});

test("says where they stand, why, and what helps", () => {
  const at = (phones, log = [], web) => standing(known(phones), log, NOW, web);
  const refused = at([phone({ openSteps: ["vpnClosed"] })]);
  assert.equal(refused.state, "stuck");
  assert.match(refused.now, /حاول تشغيل الحماية ولم تبدأ/);
  assert.match(refused.help, /VPN دائم التشغيل/);

  const running = { vpnRunning: true, nextDnsId: "a", protectionStartedAt: ago(20) };
  assert.equal(at([phone(running)]).state, "fine");
  assert.equal(at([phone(running)]).reached, 5);
  const missed = at([phone({ ...running, openSteps: ["admin"] })], [row("missed", "admin")]);
  assert.equal(missed.state, "stuck");
  assert.match(missed.now, /منع حذف التطبيق/);
  // Once done, an old problem says nothing about today.
  assert.equal(at([phone(running)], [row("missed", "admin")]).state, "fine");
  assert.equal(at([phone({ ...running, lastSeenAt: ago(40) })]).state, "stuck");
  assert.equal(at([phone({ stoppedReason: "killed", protectionStoppedAt: ago(3), nextDnsId: "a" })]).state, "stuck");
  assert.equal(at([phone({ stoppedReason: "user", protectionStoppedAt: ago(3), nextDnsId: "a" })]).state, "idle");
  // The old install went quiet, the new one works.
  assert.equal(at([phone({ deviceId: "old", lastSeenAt: ago(90), vpnRunning: true }), phone(running)]).state, "fine");
  assert.match(at([phone()], [row("declined")]).now, /لم يوافق/);

  assert.equal(at([]).reached, 2);
  assert.equal(at([], [], true).state, "fine");
  assert.match(at([], [row("loginFailed", "app", 2, { deviceId: null })]).now, /كلمة مرور/);
});

test("the timeline holds what happened before the log, without repeating it", () => {
  const phones = [phone({ stoppedReason: "killed", protectionStoppedAt: ago(3) })];
  const all = timeline(known(phones, { messages: [ago(2)] }), [row("stopped", "killed", 3), row("missed", "battery", 5, { count: 3 }), row("unheardOf")]);
  assert.deepEqual(all.map((m) => m.tone), ["plain", "bad", "bad", "plain", "good", "plain"]);
  assert.equal(all[2].count, 3);
  assert.deepEqual(problems([row("opened", "admin"), row("missed", "admin")]).map((m) => m.tone), ["bad"]);
  // Every kind has words for every detail it may carry.
  for (const [k, e] of Object.entries(EVENTS)) for (const d of e.details ?? [""]) assert.ok(e.text(d) && !e.text(d).includes("undefined"), k);
});

test("the same thing within a day counts up, a resend doesn't, and a failure is quiet", async () => {
  const rows = [];
  const db = {
    journeyEvent: {
      findFirst: async ({ where: w }) => rows.find((r) => r.kind === w.kind && r.detail === w.detail && r.deviceId === w.deviceId && r.lastAt > w.lastAt.gt) ?? null,
      update: async ({ where, data }) => Object.assign(rows.find((r) => r.id === where.id), { lastAt: data.lastAt, count: rows.find((r) => r.id === where.id).count + 1 }),
      create: async ({ data }) => rows.push({ id: rows.length, count: 1, ...data }),
    },
  };
  const e = (h) => ({ kind: "missed", detail: "admin", at: ago(h) });
  await logEvents(db, "u1", [e(50), e(2), e(1)], "d1");
  await logEvents(db, "u1", [e(1)], "d1");
  assert.deepEqual(rows.map((r) => r.count), [1, 2]);
  await logEvents({ journeyEvent: { findFirst: async () => { throw new Error("test: down"); } } }, "u1", [e(1)]);
});
