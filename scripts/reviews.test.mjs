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
writeFileSync(join(dir, "devices.mjs"), "export const validDeviceId = (x) => typeof x === 'string' && x.length > 7;");
// Records who was erased; `fail` stands for NextDNS being down.
writeFileSync(join(dir, "account-deletion.mjs"), "export const calls = []; export const state = { fail: false }; export const eraseAccount = async (_, id) => { calls.push(id); return !state.fail; };");
const r = await import(compile("reviews"));
const { calls, state } = await import(pathToFileURL(join(dir, "account-deletion.mjs")).href);

const U = "a".repeat(24);
const V = "b".repeat(24);
const DAY = 86_400_000;

function fakeDb() {
  const rows = [];
  const hit = (row, w) =>
    Object.entries(w).every(([k, v]) =>
      k === "OR" ? v.some((x) => hit(row, x)) : v?.lte ? row[k] != null && row[k] <= v.lte : row[k] === v,
    );
  return {
    rows,
    user: { findMany: async () => [] },
    reviewRequest: {
      findMany: async ({ where }) => rows.filter((x) => hit(x, where)).sort((a, b) => b.createdAt - a.createdAt),
      findUnique: async ({ where }) => rows.find((x) => x.id === where.id) ?? null,
      count: async ({ where }) => rows.filter((x) => hit(x, where)).length,
      create: async ({ data }) =>
        rows.push({ id: String(rows.length + 1), status: "pending", reply: "", allowUninstall: false, delivered: false, answeredAt: null, createdAt: new Date(), ...data }),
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
