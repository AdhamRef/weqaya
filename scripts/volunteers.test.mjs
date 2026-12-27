/* Offers to volunteer (lib/volunteers.ts), on a stand-in database.
   Run: node --test scripts/volunteers.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const dir = mkdtempSync(join(import.meta.dirname, ".volunteers-test-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const compile = (name) => {
  const src = readFileSync(join(import.meta.dirname, "..", "lib", `${name}.ts`), "utf8").replace(/"@\/lib\/([\w-]+)"/g, '"./$1.mjs"');
  writeFileSync(join(dir, `${name}.mjs`), ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
  return pathToFileURL(join(dir, `${name}.mjs`)).href;
};
["phone", "volunteer-ways"].forEach(compile);
const { saveVolunteer } = await import(compile("volunteers"));

function fakeDb() {
  const rows = [];
  return {
    rows,
    volunteer: {
      findFirst: async ({ where }) => structuredClone(rows.find((r) => r.phone === where.phone) ?? null),
      create: async ({ data }) => void rows.push({ id: String(rows.length), status: "new", askedAt: new Date(0), ...data }),
      update: async ({ where, data }) => void Object.assign(rows.find((r) => r.id === where.id), data),
    },
  };
}
const ali = { name: "علي", phone: "01001234567" };

test("bad input is refused, unknown ways are dropped", async () => {
  const db = fakeDb();
  assert.equal(await saveVolunteer(db, { ...ali, name: " " }, { ways: ["tech"] }), "name");
  assert.equal(await saveVolunteer(db, { ...ali, phone: { $ne: "" } }, { ways: ["tech"] }), "phone");
  assert.equal(await saveVolunteer(db, ali, { ways: ["hack"], note: " " }), "empty");
  assert.equal(await saveVolunteer(db, ali, { ways: ["hack", "tech"] }), "ok");
  assert.deepEqual(db.rows[0].ways, ["tech"]);
});

test("offering again adds to the same row, and a retry changes nothing", async () => {
  const db = fakeDb();
  await saveVolunteer(db, ali, { ways: ["tech"], note: "مساءً" });
  await saveVolunteer(db, { ...ali, phone: "+201001234567" }, { ways: ["tech"], note: "مساءً" });
  assert.equal(db.rows.length, 1);
  assert.equal(db.rows[0].note, "مساءً");
  assert.equal(db.rows[0].askedAt.getTime(), 0);
  db.rows[0].status = "closed";
  await saveVolunteer(db, ali, { ways: ["setup"], note: "صباحًا" });
  assert.deepEqual([db.rows[0].status, db.rows[0].ways, db.rows[0].note], ["new", ["tech", "setup"], "مساءً\nصباحًا"]);
});

test("a stranger typing someone's number can't rename them or stop their work", async () => {
  const db = fakeDb();
  await saveVolunteer(db, { ...ali, userId: "u1" }, { ways: ["tech"] });
  db.rows[0].status = "active";
  await saveVolunteer(db, { ...ali, name: "غريب" }, { ways: ["other"] });
  assert.deepEqual([db.rows[0].name, db.rows[0].userId, db.rows[0].status], ["علي", "u1", "active"]);
});

test("another number to be reached on is kept beside the account's", async () => {
  const db = fakeDb();
  const app = { ...ali, userId: "u" };
  await saveVolunteer(db, { ...app, otherPhone: "+963944123456" }, { ways: ["tech"] });
  assert.equal(db.rows[0].phone, "+201001234567");
  assert.equal(db.rows[0].otherPhone, "+963944123456");
  // From the website, with no account to prove it: nothing is lost.
  await saveVolunteer(db, ali, { ways: ["setup"] });
  assert.equal(db.rows[0].otherPhone, "+963944123456");
  await saveVolunteer(db, app, { ways: ["setup"] });
  assert.equal(db.rows[0].otherPhone, null);
});
