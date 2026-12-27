/* Changing one's own details (lib/account.ts), on a stand-in database.
   Run: node --test scripts/account.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

const dir = mkdtempSync(join(import.meta.dirname, ".account-test-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const compile = (name) => {
  const src = readFileSync(join(import.meta.dirname, "..", "lib", `${name}.ts`), "utf8").replace(/"@\/lib\/([\w-]+)"/g, '"./$1.mjs"');
  writeFileSync(join(dir, `${name}.mjs`), ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText);
  return pathToFileURL(join(dir, `${name}.mjs`)).href;
};
compile("phone");
// The real one needs a running site for its cookies.
writeFileSync(join(dir, "auth.mjs"), 'export const hashPassword = (p) => "h:" + p; export const verifyPassword = (p, h) => h === "h:" + p;');
const { updateAccount } = await import(compile("account"));

function fakeDb() {
  const users = [
    { id: "a", name: "أحمد", phone: "+201001234567", passwordHash: "h:secret12", oldPhones: [] },
    { id: "b", name: "منى", phone: "+201119999999", passwordHash: "h:other123", oldPhones: [] },
  ];
  const moved = [];
  const many = (table) => ({ updateMany: async (q) => void moved.push([table, q]) });
  return {
    users,
    moved,
    user: {
      findUnique: async ({ where }) => structuredClone(users.find((u) => (where.id ? u.id === where.id : u.phone === where.phone)) ?? null),
      update: async ({ where, data }) => {
        const { oldPhones, ...rest } = data;
        const u = users.find((x) => x.id === where.id);
        Object.assign(u, rest);
        if (oldPhones) u.oldPhones.push(oldPhones.push);
      },
    },
    guidedRequest: many("guided"),
    volunteer: many("volunteer"),
    reviewRequest: many("review"),
  };
}
const refused = async (db, input, error) => {
  const before = structuredClone(db.users);
  assert.deepEqual(await updateAccount(db, "a", input), { ok: false, error });
  assert.deepEqual(db.users, before);
};

test("a name needs no password, and moves nothing else", async () => {
  const db = fakeDb();
  const r = await updateAccount(db, "a", { name: " أحمد علي ", phone: "+201001234567" });
  assert.deepEqual(r, { ok: true, user: { id: "a", name: "أحمد علي", phone: "+201001234567" } });
  assert.deepEqual(db.moved, []);
  assert.deepEqual(db.users[0].oldPhones, []);
  await refused(db, { name: " " }, "invalid_name");
});

test("a number or a password needs the current password", async () => {
  const db = fakeDb();
  await refused(db, { phone: "+963944123456" }, "wrong_password");
  await refused(db, { phone: "+963944123456", currentPassword: "nope" }, "wrong_password");
  await refused(db, { password: "newsecret" }, "wrong_password");
  await refused(db, { password: "short", currentPassword: "secret12" }, "weak_password");
  await refused(db, { phone: "123", currentPassword: "secret12" }, "invalid_phone");
  // Odd input is never passed on to the database.
  await refused(db, { phone: "+963944123456", currentPassword: { $ne: "" } }, "wrong_password");
  assert.equal((await updateAccount(db, "gone", { name: "علي" })).error, "gone");
});

test("someone else's number is refused, only after the password", async () => {
  const db = fakeDb();
  await refused(db, { phone: "+201119999999", currentPassword: "nope" }, "wrong_password");
  await refused(db, { phone: "01119999999", currentPassword: "secret12" }, "phone_taken");
});

test("a new number is saved, the old one kept, and what was filed under it follows", async () => {
  const db = fakeDb();
  const r = await updateAccount(db, "a", { phone: "+963944123456", password: "newsecret", currentPassword: "secret12" });
  assert.equal(r.user.phone, "+963944123456");
  assert.deepEqual(db.users[0].oldPhones, ["+201001234567"]);
  assert.ok(db.users[0].phoneChangedAt instanceof Date);
  assert.equal(db.users[0].passwordHash, "h:newsecret");
  assert.deepEqual(db.moved.map(([t]) => t), ["guided", "volunteer", "review"]);
  assert.deepEqual(db.moved[0][1], { where: { phone: "+201001234567" }, data: { phone: "+963944123456" } });
});
