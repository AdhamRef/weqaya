/* Marketing links: codes, clicks, where they open, and what counts as a result (lib/marketing.ts).
   Run: node --test scripts/marketing.test.mjs */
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
const M = await import(url(compile("marketing.ts").replace("./protected-days", url(compile("protected-days.ts")))));

const NOW = Date.UTC(2026, 11, 27, 12);
const DAY = 24 * 3600_000;
const ago = (d) => new Date(NOW - d * DAY);
const PLAY = "https://play.google.com/store/apps/details?id=com.weqaya.protect";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; SM-A155F) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1";
const db = (codes = []) => ({ campaign: { count: async ({ where }) => (codes.includes(where.code) ? 1 : 0) } });

test("a typed code becomes one that is safe in a link", () => {
  assert.equal(M.toCode("  Ahmed Ali_IG "), "ahmed-ali-ig");
  assert.equal(M.toCode("أحمد"), "");
  for (const bad of ["", "a", "-ab", "A B", "x".repeat(41), "../admin", null, 5]) assert.equal(M.isCode(bad), false, String(bad));
  assert.ok(M.isCode(M.toCode("x".repeat(60))));
});

test("an account keeps only a link we made and an answer we offer", async () => {
  assert.deepEqual(await M.cameFrom(db(["ahmed"]), "ahmed", "friend"), { source: "ahmed", heardFrom: "friend" });
  assert.deepEqual(await M.cameFrom(db(["ahmed"]), "someone", "constructor"), { source: null, heardFrom: null });
  assert.deepEqual(await M.cameFrom(db(), "app", undefined), { source: "app", heardFrom: null });
  assert.equal((await M.cameFrom(db(), "constructor", "")).source, null);
  // The database failing never stops a sign-up.
  assert.equal((await M.cameFrom({ campaign: { count: async () => Promise.reject(new Error("down")) } }, "ahmed", "")).source, null);
});

test("Android opens Google Play once we're there, with the code inside; everyone else the site", () => {
  const to = new URL(M.destination("ahmed", "influencer", ANDROID, PLAY));
  assert.equal(to.searchParams.get("id"), "com.weqaya.protect");
  assert.equal(new URLSearchParams(to.searchParams.get("referrer")).get("utm_campaign"), "ahmed");
  assert.equal(M.destination("ahmed", "influencer", IPHONE, PLAY), "/?utm_source=ahmed&utm_medium=influencer&utm_campaign=ahmed");
  assert.ok(M.destination("ahmed", "influencer", ANDROID, null).startsWith("/?"));
});

test("link previews aren't people, and in-app browsers are", () => {
  for (const ua of [null, "WhatsApp/2.23", "facebookexternalhit/1.1", "Mozilla/5.0 (compatible; Bytespider)", "TelegramBot (like TwitterBot)", "curl/8"]) assert.ok(M.isRobot(ua), String(ua));
  for (const ua of [ANDROID, IPHONE, ANDROID + " Instagram 300.0.0", ANDROID + " [FB_IAB/FB4A;FBAV/440.0]", ANDROID + " musical_ly_2023 BytedanceWebview"]) assert.equal(M.isRobot(ua), false, ua);
});

test("clicks add up by day in Egypt", async () => {
  const rows = new Map();
  const fake = { campaignDay: { upsert: async ({ where, create, update }) => void (rows.has(where.id) ? (rows.get(where.id).clicks += update.clicks.increment) : rows.set(where.id, { ...create })) } };
  await M.countClick(fake, "ahmed", NOW);
  await M.countClick(fake, "ahmed", NOW);
  await M.countClick(fake, "ahmed", Date.UTC(2026, 11, 27, 22, 30));
  assert.deepEqual([...rows.values()].map((r) => [r.id, r.clicks]), [["ahmed:2026-12-27", 2], ["ahmed:2026-12-28", 1]]);
});

test("kept counts only people who joined long enough ago", () => {
  const p = (joined, seen) => ({ source: "a", heardFrom: null, joinedAt: ago(joined), protectedAt: seen === null ? null : ago(seen) });
  // Still on; stopped after two days; never started; joined yesterday; a month and still on.
  const r = M.results([p(10, 0), p(10, 8), p(10, null), p(1, 0), p(40, 0), p(40, 30)], NOW);
  assert.deepEqual(r, { accounts: 6, protectedPeople: 5, week: { of: 5, kept: 3 }, month: { of: 2, kept: 1 } });
});

test("a cost is divided only when there's something to divide", () => {
  assert.equal(M.costEach(1000, 3), 333);
  assert.equal(M.costEach(1000, 0), null);
  assert.equal(M.costEach(0, 3), null);
});
