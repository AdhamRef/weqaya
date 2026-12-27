/* The «تواصل معنا» rules (lib/messages.ts), on a stand-in database.
   Run: node --test scripts/messages.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import ts from "typescript";

// Compiled into the project so the bare imports resolve; removed on exit.
import { rmSync } from "node:fs";
const dir = mkdtempSync(join(import.meta.dirname, ".messages-test-"));
process.on("exit", () => rmSync(dir, { recursive: true, force: true }));
const compile = (name) => {
  const src = readFileSync(join(import.meta.dirname, "..", "lib", `${name}.ts`), "utf8").replace(/"@\/lib\/([\w-]+)"/g, '"./$1.mjs"');
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
  writeFileSync(join(dir, `${name}.mjs`), js.replace('import { Prisma } from "@prisma/client";', 'import pkg from "@prisma/client"; const { Prisma } = pkg;'));
  return pathToFileURL(join(dir, `${name}.mjs`)).href;
};
compile("message-topics");
compile("device-stats");
const m = await import(compile("messages"));

const U = "a".repeat(24);
const V = "b".repeat(24);

function fakeDb() {
  const rows = new Map();
  const match = (t, w) =>
    Object.entries(w).every(([k, v]) =>
      k === "messages" ? !t.messages.some((x) => x.id === v.none.id) : v instanceof Date ? t[k].getTime() === v.getTime() : t[k] === v,
    );
  const find = (where = {}) => [...rows.values()].filter((t) => match(t, where));
  return {
    rows,
    device: { findMany: async () => [{ deviceId: "phone-aaaaaaaa", ownerId: U, name: "Galaxy A15", manufacturer: "samsung", model: "SM-A155F", lastSeenAt: null }] },
    user: { findMany: async () => [{ id: U, name: "أحمد", phone: "+201001234567" }, { id: V, name: "سارة", phone: "+201001234568" }] },
    supportThread: {
      findUnique: async ({ where }) => structuredClone(rows.get(where.id) ?? null),
      findMany: async ({ where }) => structuredClone(find(where)).sort((a, b) => b.lastAt - a.lastAt),
      count: async ({ where }) => find(where).length,
      create: async ({ data }) => void rows.set(data.id, { unread: false, repliedAt: null, ...structuredClone(data) }),
      updateMany: async ({ where, data }) => {
        const hit = find(where);
        for (const t of hit) {
          const { messages, ...rest } = data;
          Object.assign(t, rest);
          if (messages) t.messages.push(messages.push);
        }
        return { count: hit.length };
      },
    },
  };
}
const tick = () => new Promise((r) => setTimeout(r, 3));
const say = (db, user, id, text = "سؤال", topic = "question") => m.sendMessage(db, user, { id, topic, text });

test("a retry isn't a second message", async () => {
  const db = fakeDb();
  assert.equal(await say(db, U, "message-1"), true);
  assert.equal(await say(db, U, "message-1"), true);
  assert.equal((await m.openThread(db, U)).length, 1);
});

test("empty text, a bad id or an unknown topic", async () => {
  const db = fakeDb();
  assert.equal(await say(db, U, "message-1", "   "), false);
  assert.equal(await say(db, U, "x"), false);
  assert.equal(await say(db, U, "message-2", "أهلًا", "constructor"), true);
  assert.equal((await m.openThread(db, U))[0].topic, "");
});

test("a reply takes them off the list and is unread until they open it", async () => {
  const db = fakeDb();
  await say(db, U, "message-1");
  await tick();
  assert.equal(await m.replyToThread(db, U, "نعم", db.rows.get(U).lastAt), "ok");
  assert.equal(await m.countThreadsWaiting(db), 0);
  assert.equal(typeof (await m.unreadReplyAt(db, U)), "number");
  assert.equal((await m.openThread(db, U)).at(-1).fromTeam, true);
  assert.equal(await m.unreadReplyAt(db, U), null);
});

test("a message that arrives while we type is not marked as answered", async () => {
  const db = fakeDb();
  await say(db, U, "message-1");
  const seen = db.rows.get(U).lastAt;
  await tick();
  await say(db, U, "message-2");
  assert.equal(await m.closeThread(db, U, seen), false);
  assert.equal(await m.replyToThread(db, U, "رد", seen), "newer");
  assert.equal(await m.countThreadsWaiting(db), 1);
});

test("the longest wait comes first, and writing again doesn't cost their place", async () => {
  const db = fakeDb();
  await say(db, U, "message-1");
  await tick();
  await say(db, V, "message-2");
  await tick();
  await say(db, U, "message-3");
  assert.deepEqual((await m.listThreads(db, true)).map((r) => r.name), ["أحمد", "سارة"]);
});

test("a message says which phone it came from", async () => {
  const db = fakeDb();
  await m.sendMessage(db, U, { id: "message-9", topic: "problem", text: "توقفت", deviceId: "phone-aaaaaaaa" });
  await say(db, V, "message-8"); // an older app, and no phone known
  assert.equal(db.rows.get(U).messages[0].deviceId, "phone-aaaaaaaa");
  const names = Object.fromEntries((await m.listThreads(db, true)).map((r) => [r.id, r.device]));
  assert.deepEqual(names, { [U]: "Galaxy A15 (Samsung SM-A155F)", [V]: null });
});

test("the number they last wrote is the one we contact", async () => {
  const db = fakeDb();
  await m.sendMessage(db, U, { id: "message-1", text: "سؤال" }, "+963944123456");
  assert.equal((await m.listThreads(db, true))[0].phone, "+963944123456");
  // Our reply isn't theirs: it doesn't change where to reach them.
  await m.replyToThread(db, U, "أهلًا", db.rows.get(U).lastAt);
  assert.equal(m.reachOn(db.rows.get(U)), "+963944123456");
  // Back to the account's own number.
  await m.sendMessage(db, U, { id: "message-2", text: "شكرًا" });
  assert.equal((await m.listThreads(db, true))[0].phone, "+201001234567");
});
