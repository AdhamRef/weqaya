/*
  «احمِ البيت كله»: the ticks, and who may set them, against an in-memory database.
  Also that the website, the app and the guides agree on the devices.

    node --test scripts/home-devices.test.mjs
*/
import { registerHooks } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { beforeEach, test } from "node:test";
import assert from "node:assert/strict";

const root = new URL("../", import.meta.url);
registerHooks({
  resolve(spec, ctx, next) {
    const base = spec.startsWith("@/") ? new URL(spec.slice(2), root) : /^\.\.?\//.test(spec) && ctx.parentURL ? new URL(spec, ctx.parentURL) : null;
    if (base && !ctx.parentURL?.includes("node_modules")) {
      const ts = new URL(`${base.href}.ts`);
      if (existsSync(fileURLToPath(ts))) return next(ts.href, ctx);
    }
    return next(spec, ctx);
  },
});
process.env.AUTH_SECRET ||= "test-secret-test-secret-test-secret";

const rows = new Map();
let broken = false;
globalThis.__weqayaPrisma = {
  assessment: { findFirst: async ({ where }) => (where.nextDnsId === "p1" && where.userId === "u1" ? { id: "a1" } : null) },
  homeChecklist: {
    findUnique: async ({ where }) => {
      if (broken) throw new Error("down");
      return rows.get(where.nextDnsId) ?? null;
    },
    upsert: async ({ where, create, update }) => {
      if (broken) throw new Error("down");
      const row = rows.has(where.nextDnsId) ? { ...rows.get(where.nextDnsId), ...update } : create;
      rows.set(where.nextDnsId, row);
      return row;
    },
  },
};

const { HOME_DEVICES, countMarks, marksOf, readMark, withMark } = await import("../lib/home-devices.ts");
const { ALL_DEVICES, orderedGuides } = await import("../lib/guides.ts");
const { signMobileToken } = await import("../lib/mobile-auth.ts");
const route = await import("../app/api/mobile/profiles/[id]/home-devices/route.ts");

const token = await signMobileToken({ id: "u1", phone: "", name: "" });
const call = async (method, { id = "p1", body, auth = token } = {}) => {
  const req = new Request("http://x/", {
    method,
    headers: auth ? { authorization: `Bearer ${auth}` } : {},
    body: body && JSON.stringify(body),
  });
  const res = await route[method](req, { params: Promise.resolve({ id }) });
  return { status: res.status, ...(await res.json()) };
};

beforeEach(() => {
  rows.clear();
  broken = false;
});

test("a tick is kept, changed and taken back, each device on its own", async () => {
  assert.deepEqual((await call("GET")).marks, {});
  await call("POST", { body: { device: "router", mark: "done" } });
  await call("POST", { body: { device: "tv", mark: "absent" } });
  assert.deepEqual((await call("GET")).marks, { router: "done", tv: "absent" });
  assert.deepEqual((await call("POST", { body: { device: "router", mark: "none" } })).marks, { tv: "absent" });
});

test("only the owner, and only devices and marks we know", async () => {
  assert.equal((await call("GET", { auth: null })).status, 401);
  assert.equal((await call("GET", { id: "p2" })).status, 403);
  assert.equal((await call("POST", { id: "p2", body: { device: "tv", mark: "done" } })).status, 403);
  for (const body of [{ device: "nextDnsId", mark: "done" }, { device: "tv", mark: "protected" }, { device: "tv" }, {}]) {
    assert.equal((await call("POST", { body })).status, 400);
  }
  assert.equal(rows.size, 0);
});

test("a failed load is an error, not a home with nothing ticked", async () => {
  broken = true;
  assert.equal((await call("GET")).status, 500);
  assert.equal((await call("POST", { body: { device: "tv", mark: "done" } })).status, 500);
});

test("counts what they have, and ignores what it doesn't know", () => {
  const marks = marksOf({ nextDnsId: "p1", router: "done", tv: "absent", phone: null, phones: "later", fridge: "done" });
  assert.deepEqual(marks, { router: "done", tv: "absent" });
  assert.deepEqual(countMarks(marks), { done: 1, total: 4 });
  assert.deepEqual(withMark(marks, "router", null), { tv: "absent" });
  assert.equal(readMark("constructor", "done"), null);
});

test("every device has steps, and the app and the database use the same keys", () => {
  const keys = HOME_DEVICES.map((d) => d.key);
  assert.equal(keys[0], "router");
  const kinds = orderedGuides(ALL_DEVICES).map((g) => g.device);
  for (const d of HOME_DEVICES) for (const g of d.guides) assert.ok(kinds.includes(g), `${d.key}: ${g}`);

  const kotlin = readFileSync(new URL("vpn-app/app/src/main/java/com/weqaya/protect/domain/model/HomeDevice.kt", root), "utf8");
  assert.deepEqual([...kotlin.matchAll(/^ {4}\w+\("(\w+)", (?:listOf|emptyList)/gm)].map((m) => m[1]), keys);

  const model = readFileSync(new URL("prisma/schema.prisma", root), "utf8").split("model HomeChecklist {")[1].split("}")[0];
  for (const key of keys) assert.match(model, new RegExp(`^\\s+${key}\\s+String\\?`, "m"));
});

test("the TV steps use only values the server fills in", () => {
  const tv = orderedGuides(["tv"])[0];
  const text = [...tv.steps.map((s) => s.detail), ...tv.troubleshooting.map((t) => t.a)].join(" ");
  const tokens = new Set([...text.matchAll(/\{\{([^}]+)\}\}/g)].map((m) => m[1]));
  assert.deepEqual([...tokens].sort(), ["linkIp", "nudity.testcategory.com", "primary", "profile1", "profile2", "secondary"]);
  // The profile's own addresses block nothing until the link is opened, so they never
  // appear without it: the server drops a tip whose link it doesn't have.
  assert.ok(tv.steps.every((s) => !s.detail.includes("profile")));
  for (const t of tv.troubleshooting) if (t.a.includes("{{profile")) assert.ok(t.a.includes("{{linkIp}}"));
});
