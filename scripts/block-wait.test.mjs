/*
  Tests the wait before a block can be switched off, against an in-memory
  database and a stand-in for NextDNS. Nothing real is contacted.

    node --test scripts/block-wait.test.mjs
*/
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { test, beforeEach } from "node:test";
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
process.env.NEXTDNS_API_KEY = "test";

/* ── Stand-ins ── */
let profile, traffic, rows, devices, dbDown, allowRows, lockRows, people, others;
const match = (r, w = {}) =>
  Object.entries(w).every(([k, v]) => (v && typeof v === "object" && v.in ? v.in.includes(r[k]) : r[k] === v));
const table = (get, set) => ({
  findMany: async ({ where }) => { if (dbDown) throw new Error("down"); return get().filter((r) => match(r, where)); },
  findFirst: async ({ where }) => { if (dbDown) throw new Error("down"); return get().find((r) => match(r, where)) ?? null; },
  create: async ({ data }) => { const r = { id: String(Math.random()), requestedAt: new Date(), ...data }; set([...get(), r]); return r; },
  deleteMany: async ({ where }) => set(get().filter((r) => !match(r, where))),
  updateMany: async ({ where, data }) => set(get().map((r) => (match(r, where) ? { ...r, ...data } : r))),
});
globalThis.__weqayaPrisma = {
  blockRequest: table(() => rows, (v) => { rows = v; }),
  allowlistRequest: table(() => allowRows, (v) => { allowRows = v; }),
  blockLock: table(() => lockRows, (v) => { lockRows = v; }),
  device: table(() => devices, () => {}),
  assessment: table(() => people, () => {}),
};
const profileOf = (id) => (id === "p1" ? profile : (others[id] ??= {}));
globalThis.fetch = async (url, { method, body }) => {
  const [, id, path] = new URL(url).pathname.match(/^\/profiles\/([^/]+)(.*)$/);
  const profile = profileOf(id);
  const reply = (data, ok = true) => new Response(JSON.stringify({ data }), { status: ok ? 200 : 500 });
  if (method === "GET") {
    if (!profile) return reply(null, false);
    if (path === "") return reply(profile);
    if (path === "/allowlist") return reply(profile.allowlist);
    if (path === "/logs") return reply(traffic ? [{ timestamp: "2026-01-01T00:00:00Z" }] : []);
    return reply([]);
  }
  const keys = path.slice(1).split("/");
  const last = keys.pop();
  const parent = keys.reduce((o, k) => (o[k] ??= {}), profile);
  parent[last] = method === "PUT" ? JSON.parse(body) : { ...parent[last], ...JSON.parse(body) };
  return reply(null);
};

const { saveKeepingBlocks, blockStep, listBlockWaits, isCommitted } = await import("../lib/block-requests.ts");
const { loadProfileSettings, lockBlocks, saveProfileSettings } = await import("../lib/nextdns-profile.ts");
const { BLOCK_WAIT_MS, BLOCK_CONFIRM_MS, formatWait } = await import("../lib/block-wait.ts");

const { ALWAYS_BLOCKED_APPS, ALWAYS_BLOCKED_SITES } = await import("../lib/nextdns.ts");
const { lockable, listLocks, passOnLocks } = await import("../lib/block-locks.ts");

/** What was chosen, without the apps that are always there after a save. */
const chosen = (s) => s.services.filter((id) => !ALWAYS_BLOCKED_APPS.includes(id));
const on = (...ids) => ids.map((id) => ({ id, active: true }));
const load = async () => (await loadProfileSettings("p1")).settings;
const age = (ms) => { rows[0].requestedAt = new Date(Date.now() - ms); };

beforeEach(() => {
  profile = {
    parentalControl: { categories: on("porn", "gambling"), services: on("tiktok"), safeSearch: true, blockBypass: true, youtubeRestrictedMode: true },
    security: { csam: true, nrd: true },
    privacy: { blocklists: [{ id: "oisd" }], natives: [] },
    denylist: on("bad.com"),
    allowlist: [],
  };
  traffic = true; rows = []; devices = []; dbDown = false; allowRows = []; lockRows = []; people = []; others = {};
});

test("a save can add blocks but not drop saved ones", async () => {
  const res = await saveKeepingBlocks("p1", { categories: ["dating"], services: [], blocklists: [] });
  assert.equal(res.ok, true);
  assert.ok(res.settings);
  const s = await load();
  assert.deepEqual(new Set(s.categories), new Set(["porn", "gambling", "dating"]));
  assert.deepEqual(chosen(s), ["tiktok"]);
  assert.deepEqual(s.denylist, ["bad.com"]);
  assert.equal(s.youtubeRestrictedMode, true);
  assert.equal(s.security.nrd, true);
  assert.deepEqual(s.blocklists, []); // ad lists don't wait
});

test("a flood of new sites can't push a saved one out", async () => {
  await saveKeepingBlocks("p1", { denylist: Array.from({ length: 300 }, (_, i) => `x${i}.com`) });
  assert.ok((await load()).denylist.includes("bad.com"));
});

test("switching off takes the full wait", async () => {
  assert.equal((await blockStep("p1", "app:tiktok", "finish")).reason, "too-early");
  await blockStep("p1", "app:tiktok", "request");
  age(BLOCK_WAIT_MS - 60_000);
  await blockStep("p1", "app:tiktok", "request"); // asking again changes nothing
  assert.equal(rows.length, 1);
  assert.equal((await blockStep("p1", "app:tiktok", "finish")).reason, "too-early");
  assert.deepEqual(chosen(await load()), ["tiktok"]);
  age(BLOCK_WAIT_MS + 1);
  assert.equal((await blockStep("p1", "app:tiktok", "finish")).off, true);
  const s = await load();
  assert.deepEqual(chosen(s), []);
  assert.ok(s.categories.includes("gambling"));
  assert.equal(rows.length, 0);
});

test("a finished wait runs out if it isn't used", async () => {
  await blockStep("p1", "app:tiktok", "request");
  age(BLOCK_WAIT_MS + BLOCK_CONFIRM_MS + 1);
  assert.equal((await blockStep("p1", "app:tiktok", "finish")).reason, "too-early");
  assert.equal(rows.length, 0);
  const again = await blockStep("p1", "app:tiktok", "request"); // a new wait, from now
  assert.ok(again.waits[0].leftMs > BLOCK_WAIT_MS - 60_000);
});

test("a flood of locked sites is refused", async () => {
  const flood = Array.from({ length: 100 }, (_, i) => `site:x${i}.com`);
  assert.equal((await lockBlocks("p1", flood)).ok, false);
  assert.equal(lockRows.length, 0);
});

test("every kind of block can be switched off", async () => {
  for (const block of ["category:gambling", "control:youtubeRestrictedMode", "security:nrd", "site:bad.com"]) {
    await blockStep("p1", block, "request");
    age(BLOCK_WAIT_MS + 1);
    assert.equal((await blockStep("p1", block, "finish")).off, true, block);
  }
  const s = await load();
  assert.deepEqual(s.categories, ["porn"]);
  assert.equal(s.youtubeRestrictedMode, false);
  assert.equal(s.security.nrd, false);
  assert.deepEqual(s.denylist, []);
});

test("locked protections never come off", async () => {
  for (const block of ["category:porn", "security:csam", "control:safeSearch", "control:blockBypass", "app:twitter"]) {
    assert.equal((await blockStep("p1", block, "request")).ok, false, block);
  }
  assert.equal(rows.length, 0);
});

test("keeping the block cancels, and old requests don't outlive their block", async () => {
  await blockStep("p1", "app:tiktok", "request");
  await blockStep("p1", "app:tiktok", "keep");
  assert.equal(rows.length, 0);
  await blockStep("p1", "app:tiktok", "request");
  profile.parentalControl.services = [];
  assert.deepEqual(await listBlockWaits("p1", await load()), []);
  assert.equal(rows.length, 0);
});

test("nothing waits until protection has been used", async () => {
  traffic = false;
  assert.equal(await isCommitted("p1"), false);
  await saveKeepingBlocks("p1", { categories: [], services: [], security: {} });
  assert.deepEqual(chosen(await load()), []);
  devices = [{ nextDnsId: "p1" }];
  assert.equal(await isCommitted("p1"), true);
});

test("an outage never opens the way out", async () => {
  dbDown = true;
  assert.equal(await isCommitted("p1"), true);
  dbDown = false;
  profile = null;
  assert.equal(await isCommitted("p1"), true);
  assert.equal((await saveKeepingBlocks("p1", {})).ok, false);
});

test("only support can open a site the filter blocks", async () => {
  await saveKeepingBlocks("p1", { allowlist: ["porn.example"] });
  await saveProfileSettings("p1", { allowlist: ["porn.example"] }); // the phone's route
  traffic = false; // not even before protection is first used
  await saveKeepingBlocks("p1", { allowlist: ["porn.example"] });
  assert.equal(allowRows.length, 0);
  assert.deepEqual((await load()).allowlist, []);

  await saveProfileSettings("p1", { allowlist: ["clinic.example"] }, { mayAllow: true });
  assert.deepEqual(allowRows.map((r) => r.domain), ["clinic.example"]);
  assert.deepEqual(profile.allowlist, []); // still waits
  allowRows[0].dueAt = new Date(Date.now() - 1);
  await load();
  assert.deepEqual(profile.allowlist.map((r) => r.id), ["clinic.example"]);
  // A save by the person keeps what support opened, and may take it away.
  await saveKeepingBlocks("p1", { allowlist: ["clinic.example", "porn.example"] });
  assert.deepEqual((await load()).allowlist, ["clinic.example"]);
  await saveKeepingBlocks("p1", { allowlist: [] });
  assert.deepEqual((await load()).allowlist, []);
});

test("X, Reddit and the like come on with every save, and stay out of the person's list", async () => {
  await saveProfileSettings("p1", { services: [], denylist: ["bad.com"] });
  const s = await load();
  for (const id of ALWAYS_BLOCKED_APPS) assert.ok(s.services.includes(id), id);
  assert.ok(!ALWAYS_BLOCKED_APPS.includes("telegram"));
  assert.deepEqual(s.denylist, ["bad.com"]);
  for (const d of ALWAYS_BLOCKED_SITES) assert.ok(profile.denylist.some((r) => r.id === d), d);
});

test("a block locked for good survives every way to drop it", async () => {
  await blockStep("p1", "app:tiktok", "request");
  assert.equal((await lockBlocks("p1", ["app:tiktok", "site:bad.com", "category:gambling"])).ok, true);
  assert.equal(rows.length, 0); // the request to switch it off is gone
  await saveProfileSettings("p1", { services: [], categories: [], denylist: Array.from({ length: 300 }, (_, i) => `x${i}.com`) });
  traffic = false; // even where nothing else waits
  await saveKeepingBlocks("p1", { services: [], categories: [] });
  const s = await load();
  assert.ok(s.services.includes("tiktok"));
  assert.ok(s.categories.includes("gambling"));
  assert.ok(s.denylist.includes("bad.com"));
  // Nor by asking and waiting, with a request from before or after.
  rows = [{ id: "1", nextDnsId: "p1", block: "app:tiktok", requestedAt: new Date(0) }];
  assert.equal((await blockStep("p1", "app:tiktok", "finish")).ok, false);
  assert.deepEqual(await listBlockWaits("p1", s), []);
});

test("locking switches on what isn't, and support opens it", async () => {
  await lockBlocks("p1", ["app:netflix"]);
  await lockBlocks("p1", ["app:netflix"]);
  assert.equal(lockRows.length, 1);
  assert.ok((await load()).services.includes("netflix"));
  await saveProfileSettings("p1", { ...(await load()), services: [] }, { mayAllow: true });
  assert.equal(lockRows.length, 1); // an admin's page that never showed the lock can't drop it
  assert.ok((await load()).services.includes("netflix"));
  await saveProfileSettings("p1", { ...(await load()), services: [] }, { open: ["app:netflix"] });
  assert.equal(lockRows.length, 1); // nor can the person ask for it
  await saveProfileSettings("p1", { ...(await load()), services: [] }, { mayAllow: true, open: ["app:netflix"] });
  assert.equal(lockRows.length, 0);
  assert.ok(!(await load()).services.includes("netflix"));
});

test("a protection from before gets X and the like the next time it's read", async () => {
  const s = await load();
  assert.ok(s.services.includes("twitter") && s.services.includes("tiktok"));
  assert.ok(profile.parentalControl.services.some((r) => r.id === "reddit"));
  assert.ok(profile.denylist.some((r) => r.id === ALWAYS_BLOCKED_SITES[0]));
  assert.deepEqual(s.denylist, ["bad.com"]);
});

test("a save racing with a lock can't leave the block off", async () => {
  const real = globalThis.fetch;
  let once = true;
  globalThis.fetch = async (url, init) => {
    const res = await real(url, init);
    // The lock arrives after this save read the locks, before it ends.
    if (once && init.method === "PUT") { once = false; lockRows.push({ id: "9", nextDnsId: "p1", block: "app:tiktok" }); }
    return res;
  };
  try {
    assert.equal((await saveProfileSettings("p1", { services: [] })).ok, true);
  } finally {
    globalThis.fetch = real;
  }
  assert.ok(profile.parentalControl.services.some((r) => r.id === "tiktok"));
});

test("a lock follows the person into their other protections, and nobody else's", async () => {
  const of = (nextDnsId, audience, beneficiaryId, userId = "u1") => ({ nextDnsId, audience, beneficiaryId, userId, beneficiaryPhone: beneficiaryId ? "0100000000" : null });
  people = [of("p1", "self"), of("p2", "self", null), of("kid", "child"), of("kid2", "child"), of("sis", "someone_else", "b1"), of("sis2", "someone_else", "b1"), of("fam", "another_family", "b2"), of("fam2", "another_family", "b2"), of("else", "self", null, "u2")];
  await lockBlocks("p1", ["app:tiktok"]);
  const has = async (id) => (await loadProfileSettings(id)).settings.services.includes("tiktok");
  assert.ok(others.p2.parentalControl.services.some((r) => r.id === "tiktok")); // at once
  assert.deepEqual([await has("p2"), await has("kid"), await has("sis"), await has("else")], [true, false, false, false]);

  // One made later has it from the first read, and can't drop it.
  people.push(of("p3", "self"));
  assert.ok(await has("p3"));
  await saveProfileSettings("p3", { services: [] });
  assert.ok(await has("p3"));
  assert.equal((await blockStep("p3", "app:tiktok", "request")).ok, false);

  // One child's lock stays with that child.
  await lockBlocks("kid", ["app:netflix"]);
  assert.ok(!(await loadProfileSettings("kid2")).settings.services.includes("netflix"));
  assert.ok(!(await load()).services.includes("netflix"));

  await lockBlocks("fam", ["app:netflix"]); // one adult's name, several people
  await lockBlocks("sis", ["app:roblox"]);
  assert.ok(!(await loadProfileSettings("fam2")).settings.services.includes("netflix"));
  assert.ok((await loadProfileSettings("sis2")).settings.services.includes("roblox"));

  // Deleting the protection it was made in doesn't open it in the other one.
  await passOnLocks("sis");
  people = people.filter((p) => p.nextDnsId !== "sis");
  assert.deepEqual(await listLocks("sis2"), ["app:roblox"]);

  // Support opens it once, for the person.
  await saveProfileSettings("p2", { services: [] }, { mayAllow: true, open: ["app:tiktok"] });
  assert.equal(lockRows.filter((r) => r.block === "app:tiktok").length, 0);
});

test("unreadable locks stop the save", async () => {
  await lockBlocks("p1", ["app:tiktok"]);
  dbDown = true;
  assert.equal((await saveProfileSettings("p1", { services: [] })).ok, false);
  dbDown = false;
  assert.ok((await load()).services.includes("tiktok"));
});

test("only real blocks can be locked", () => {
  assert.equal(lockable("app:tiktok"), "app:tiktok");
  assert.equal(lockable("site:bad.com"), "site:bad.com");
  for (const bad of ["app:nope", "control:safeSearch", "site:not a site", "tiktok", 5]) assert.equal(lockable(bad), null);
});

test("time left reads as Arabic", () => {
  const h = 3_600_000;
  assert.equal(formatWait(71 * h), "يومان و٢٣ ساعة");
  assert.equal(formatWait(27 * h), "يوم واحد و٣ ساعات");
  assert.equal(formatWait(60_000), "أقل من ساعة");
});
