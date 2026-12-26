/* Deleting an account (lib/reviews.ts), on a stand-in database.
   Run: node --test scripts/reviews.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const dir = mkdtempSync(join(import.meta.dirname, ".reviews-test-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const compile = (name) => {
  const src = readFileSync(join(import.meta.dirname, "..", "lib", `${name}.ts`), "utf8").replace(/"@\/lib\/([\w-]+)"/g, '"./$1.mjs"');
  writeFileSync(join(dir, `${name}.mjs`), ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
  return pathToFileURL(join(dir, `${name}.mjs`)).href;
};
compile("review-reasons");
writeFileSync(join(dir, "devices.mjs"), "export const HEARTBEAT_STALE_MS = 900000; export const validDeviceId = (x) => typeof x === 'string' && x.length > 7;");
// Records who was erased; `fail` stands for NextDNS being down.
writeFileSync(join(dir, "account-deletion.mjs"), "export const calls = []; export const state = { fail: false }; export const eraseAccount = async (_, id) => { calls.push(id); return !state.fail; };");
const r = await import(compile("reviews"));
const { calls, state } = await import(pathToFileURL(join(dir, "account-deletion.mjs")).href);

const U = "a".repeat(24);
const V = "b".repeat(24);
const DAY = 86_400_000;

function fakeDb() {
  const rows = [];
  const devices = [];
  const hit = (row, w) =>
    Object.entries(w).every(([k, v]) =>
      k === "OR" ? v.some((x) => hit(row, x)) : v?.lte ? row[k] != null && row[k] <= v.lte : v?.lt ? row[k] != null && row[k] < v.lt : v instanceof Date ? +row[k] === +v : row[k] === v,
    );
  return {
    rows,
    devices,
    device: { updateMany: async ({ where, data }) => devices.filter((x) => hit(x, where)).forEach((x) => Object.assign(x, data)) },
    user: { findMany: async () => [] },
    reviewRequest: {
      findMany: async ({ where }) => rows.filter((x) => hit(x, where)).sort((a, b) => b.createdAt - a.createdAt),
      findUnique: async ({ where }) => rows.find((x) => x.id === where.id) ?? null,
      count: async ({ where }) => rows.filter((x) => hit(x, where)).length,
      create: async ({ data }) => {
        const row = { id: String(rows.length + 1), status: "pending", reply: "", allowUninstall: false, delivered: false, answeredAt: null, eraseAt: null, createdAt: new Date(Date.now() + rows.length), ...data };
        rows.push(row);
        return row;
      },
      update: async ({ where, data }) => Object.assign(rows.find((x) => x.id === where.id), data),
      updateMany: async ({ where, data }) => {
        const found = rows.filter((x) => hit(x, where));
        found.forEach((x) => Object.assign(x, data));
        return { count: found.length };
      },
    },
  };
}
const ask = (db, more = {}, user = U) => r.createReview(db, user, { kind: "delete", auto: true, ...more });
const later = (db) => db.rows.forEach((x) => (x.eraseAt &&= new Date(x.eraseAt - 4 * DAY)));
const reset = () => { calls.length = 0; state.fail = false; };

test("deleting needs no reason, stopping still does", async () => {
  const db = fakeDb();
  assert.deepEqual(await ask(db), { ok: true });
  assert.deepEqual(await ask(fakeDb(), { reason: "other" }), { ok: true });
  assert.equal((await r.createReview(db, U, { kind: "stop", deviceId: "phone-1234", auto: true })).ok, false);
  assert.equal((await ask(fakeDb(), { reason: "made-up" })).ok, false);
});

test("nothing is erased before three days, and the date is shown", async () => {
  reset();
  const db = fakeDb();
  await ask(db);
  const { requests, accountDeleted } = await r.getReviews(db, U);
  assert.equal(accountDeleted, false);
  assert.ok(Math.abs(requests[0].eraseAtMs - Date.now() - 3 * DAY) < 5000);
  assert.equal(calls.length, 0);
});

test("after three days it runs by itself and the phone is told", async () => {
  reset();
  const db = fakeDb();
  await ask(db, { details: "كلام خاص" });
  later(db);
  const pulse = await r.reviewPulse(db, U, "phone-1234");
  assert.deepEqual(calls, [U]);
  assert.equal(pulse.accountDeleted, true);
  assert.equal(pulse.needsSync, true);
  assert.equal(db.rows[0].details, "");
});

test("a cancelled request never runs", async () => {
  reset();
  const db = fakeDb();
  await ask(db);
  await r.cancelReviews(db, U, "delete");
  later(db);
  await r.eraseDue(db);
  assert.equal(calls.length, 0);
});

test("older apps were promised an answer: theirs never runs by itself", async () => {
  reset();
  const db = fakeDb();
  await r.createReview(db, U, { kind: "delete", reason: "unused" });
  assert.equal(db.rows[0].eraseAt, null);
  await r.eraseDue(db);
  assert.equal(calls.length, 0);
});

test("one person's visit never erases another, the daily run does all", async () => {
  reset();
  const db = fakeDb();
  await ask(db);
  await ask(db, {}, V);
  later(db);
  await r.eraseDue(db, V);
  assert.deepEqual(calls, [V]);
  await r.eraseDue(db);
  assert.deepEqual(calls, [V, U]);
});

test("a failed deletion stays open and is tried again", async () => {
  reset();
  const db = fakeDb();
  await ask(db);
  later(db);
  state.fail = true;
  await r.eraseDue(db);
  assert.equal(db.rows[0].status, "pending");
  state.fail = false;
  await r.eraseDue(db);
  assert.equal(db.rows[0].status, "approved");
});

test("nobody can refuse a deletion, but it can be done early", async () => {
  reset();
  const db = fakeDb();
  await ask(db);
  assert.deepEqual(await r.decideReview(db, "1", "decline", { reply: "لا" }), { ok: false, reason: "invalid" });
  assert.equal(db.rows[0].status, "pending");
  assert.deepEqual(await r.decideReview(db, "1", "approve", {}), { ok: true });
  assert.deepEqual(calls, [U]);
});

const PHONE = "phone-1234";

test("the team can let a phone go without a request, and only that phone", async () => {
  const db = fakeDb();
  await r.releasePhone(db, U, PHONE);
  const pulse = await r.reviewPulse(db, U, PHONE);
  assert.equal(pulse.needsSync, true);
  assert.equal(pulse.accountDeleted, false);
  assert.equal((await r.reviewPulse(db, U, "phone-5678")).needsSync, false);
  const { requests } = await r.getReviews(db, U, PHONE);
  assert.equal(requests[0].status, "approved");
  assert.equal(requests[0].allowUninstall, true);
  assert.deepEqual((await r.getReviews(db, U, "phone-5678")).requests, []);
});

test("releasing answers what is open or unheard, and starts anew after that", async () => {
  const db = fakeDb();
  await r.createReview(db, U, { kind: "stop", reason: "unneeded", deviceId: PHONE });
  await r.releasePhone(db, U, PHONE);
  await r.releasePhone(db, U, PHONE);
  assert.equal(db.rows.length, 1);
  assert.equal(db.rows[0].reason, "unneeded");
  await r.acknowledge(db, U, "1", db.rows[0].answeredAt.getTime());
  assert.equal((await r.reviewPulse(db, U, PHONE)).needsSync, false);
  // They locked it again later: a new release must reach the phone.
  await r.releasePhone(db, U, PHONE);
  assert.equal(db.rows.length, 2);
  assert.equal((await r.reviewPulse(db, U, PHONE)).needsSync, true);
});

test("nobody can pass themselves off as the team", async () => {
  assert.equal((await r.createReview(fakeDb(), U, { kind: "stop", reason: "team", deviceId: PHONE })).ok, false);
  assert.equal((await ask(fakeDb(), { reason: "team" })).ok, false);
});

test("a released phone that was already off or silent is off on purpose, a live one is left alone", async () => {
  for (const [phone, after] of [
    [{ vpnRunning: false, stoppedReason: "revoked", lastSeenAt: new Date() }, { vpnRunning: false, stoppedReason: "user" }],
    [{ vpnRunning: true, stoppedReason: null, lastSeenAt: new Date(Date.now() - DAY) }, { vpnRunning: false, stoppedReason: "user" }],
    [{ vpnRunning: true, stoppedReason: null, lastSeenAt: new Date() }, { vpnRunning: true, stoppedReason: null }],
  ]) {
    const db = fakeDb();
    db.devices.push({ deviceId: PHONE, ownerId: U, ...phone });
    await r.releasePhone(db, U, PHONE);
    await r.acknowledge(db, U, "1", db.rows[0].answeredAt.getTime());
    assert.equal(db.devices[0].vpnRunning, after.vpnRunning);
    assert.equal(db.devices[0].stoppedReason, after.stoppedReason);
  }
});

test("hearing a refusal says nothing about the phone", async () => {
  const db = fakeDb();
  db.devices.push({ deviceId: PHONE, ownerId: U, vpnRunning: false, stoppedReason: "revoked", lastSeenAt: new Date() });
  await r.createReview(db, U, { kind: "stop", reason: "unneeded", deviceId: PHONE });
  await r.decideReview(db, "1", "decline", { reply: "لا" });
  await r.acknowledge(db, U, "1", db.rows[0].answeredAt.getTime());
  assert.equal(db.rows[0].delivered, true);
  assert.equal(db.devices[0].stoppedReason, "revoked");
});

test("the team can delete an account at once, and every phone is told", async () => {
  reset();
  const db = fakeDb();
  assert.equal(await r.eraseNow(db, U), true);
  assert.deepEqual(calls, [U]);
  assert.equal((await r.reviewPulse(db, U, PHONE)).accountDeleted, true);
  assert.equal(db.rows[0].allowUninstall, true);
});

test("deleting at once uses the open request, and a failure is tried again", async () => {
  reset();
  const db = fakeDb();
  await ask(db);
  await r.eraseNow(db, U);
  assert.equal(db.rows.length, 1);

  reset();
  const other = fakeDb();
  state.fail = true;
  assert.equal(await r.eraseNow(other, V), false);
  assert.equal(other.rows[0].status, "pending");
  assert.equal((await r.reviewPulse(other, V, PHONE)).accountDeleted, false);
  state.fail = false;
  await r.eraseDue(other);
  assert.equal(other.rows[0].status, "approved");
});
