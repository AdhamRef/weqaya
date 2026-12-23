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
let profile, traffic, rows, devices, dbDown, allowRows;
const match = (r, w = {}) =>
  Object.entries(w).every(([k, v]) => (v && typeof v === "object" && v.in ? v.in.includes(r[k]) : r[k] === v));
const table = (get, set) => ({
  findMany: async ({ where }) => { if (dbDown) throw new Error("down"); return get().filter((r) => match(r, where)); },
  findFirst: async ({ where }) => { if (dbDown) throw new Error("down"); return get().find((r) => match(r, where)) ?? null; },
  create: async ({ data }) => { const r = { id: String(Math.random()), requestedAt: new Date(), ...data }; set([...get(), r]); return r; },
  deleteMany: async ({ where }) => set(get().filter((r) => !match(r, where))),
});
globalThis.__weqayaPrisma = {
  blockRequest: table(() => rows, (v) => { rows = v; }),
  allowlistRequest: table(() => allowRows, (v) => { allowRows = v; }),
  device: table(() => devices, () => {}),
  assessment: table(() => [], () => {}),
};
globalThis.fetch = async (url, { method, body }) => {
  const path = new URL(url).pathname.replace(/^\/profiles\/p1/, "");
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
const { loadProfileSettings, saveProfileSettings } = await import("../lib/nextdns-profile.ts");
const { BLOCK_WAIT_MS, formatWait } = await import("../lib/block-wait.ts");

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
  traffic = true; rows = []; devices = []; dbDown = false; allowRows = [];
});

test("a save can add blocks but not drop saved ones", async () => {
  const res = await saveKeepingBlocks("p1", { categories: ["dating"], services: [], blocklists: [] });
  assert.equal(res.ok, true);
  assert.ok(res.settings);
  const s = await load();
  assert.deepEqual(new Set(s.categories), new Set(["porn", "gambling", "dating"]));
  assert.deepEqual(s.services, ["tiktok"]);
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
  assert.deepEqual((await load()).services, ["tiktok"]);
  age(BLOCK_WAIT_MS + 1);
  assert.equal((await blockStep("p1", "app:tiktok", "finish")).off, true);
  const s = await load();
  assert.deepEqual(s.services, []);
  assert.ok(s.categories.includes("gambling"));
  assert.equal(rows.length, 0);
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
  for (const block of ["category:porn", "security:csam", "control:safeSearch", "control:blockBypass"]) {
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
  assert.deepEqual((await load()).services, []);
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

test("time left reads as Arabic", () => {
  const h = 3_600_000;
  assert.equal(formatWait(71 * h), "يومان و٢٣ ساعة");
  assert.equal(formatWait(27 * h), "يوم واحد و٣ ساعات");
  assert.equal(formatWait(60_000), "أقل من ساعة");
});
