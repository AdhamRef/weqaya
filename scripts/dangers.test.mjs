/* What counts as a danger we stopped, and how the days are kept (lib/dangers.ts).
   Run: node --test scripts/dangers.test.mjs */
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
const { countDangers, dangerOf, lastDays, visits } = await import(url(compile("dangers.ts").replace("./protected-days", url(compile("protected-days.ts")))));

const NOW = Date.UTC(2026, 11, 27, 12);
const MIN = 60_000;
const porn = (site, at) => ({ site, at, reasons: ["category:porn"] });

test("ads, trackers, apps and VPN pages are not dangers", () => {
  for (const id of ["blocklist:oisd", "blocklist:nextdns-recommended", "service:tiktok", "category:social-networks", "bypass-methods", "denylist", "nrd", "constructor"]) assert.equal(dangerOf([id]), null, id);
  assert.equal(dangerOf([]), null);
  assert.equal(dangerOf(["blocklist:oisd", "category:gambling"]), "gambling");
  assert.equal(dangerOf(["threat-intelligence-feeds", "category:porn"]), "adult");
});

test("one page's many lookups are one visit; another site or a later return is another", () => {
  const t = NOW - 5 * 3600_000;
  const days = visits([porn("a", t + 2000), porn("a", t), porn("a", t + 9 * MIN), porn("a", t + 18 * MIN), porn("b", t), porn("a", t + 40 * MIN), { site: "ads", at: t, reasons: ["blocklist:oisd"] }]);
  assert.deepEqual([...days], [["2026-12-27", { adult: 3, gambling: 0, scam: 0 }]]);
});

test("a visit over midnight in Egypt belongs to the day it began", () => {
  const midnight = Date.UTC(2026, 11, 26, 22);
  assert.deepEqual([...visits([porn("a", midnight - MIN), porn("a", midnight + MIN)]).keys()], ["2026-12-26"]);
});

function fake(rows = []) {
  const days = new Map(rows.map((r) => [r.day, r]));
  return {
    days,
    db: {
      assessment: { findMany: async () => [{ nextDnsId: "p1" }, { nextDnsId: "p2" }] },
      dangerDay: {
        findFirst: async () => [...days.values()].sort((a, b) => b.day.localeCompare(a.day))[0] ?? null,
        findMany: async ({ where }) => [...days.values()].filter((d) => d.day >= where.day.gte),
        upsert: async ({ where, create, update }) => void days.set(where.day, days.has(where.day) ? { ...days.get(where.day), ...update } : create),
      },
    },
  };
}
const source = (byId) => ({ reasons: async (id) => byId[id]?.flatMap((l) => l.reasons) ?? null, lookups: async (id) => byId[id] });

test("adds everyone up, fills the days since last time, and stores only numbers", async () => {
  const { db, days } = fake([{ day: "2026-12-24", adult: 5, gambling: 0, scam: 0, countedAt: new Date(NOW - 72 * 3600_000) }]);
  await countDangers(db, source({ p1: [porn("a", NOW - 1000)], p2: [porn("a", NOW - 1000), { site: "c", at: NOW - 26 * 3600_000, reasons: ["dga"] }] }), NOW);
  assert.deepEqual([...days.values()].sort((a, b) => a.day.localeCompare(b.day)).map((d) => [d.day, d.adult, d.scam]), [["2026-12-23", 0, 0], ["2026-12-24", 5, 0], ["2026-12-25", 0, 0], ["2026-12-26", 0, 1], ["2026-12-27", 2, 0]]);
  for (const d of days.values()) assert.deepEqual(Object.keys(d).sort(), ["adult", "countedAt", "day", "gambling", "scam"]);
});

test("counting again changes nothing, fresh numbers aren't asked for, and no day goes down", async () => {
  const { db, days } = fake();
  const both = source({ p1: [porn("a", NOW - 1000)], p2: [porn("b", NOW - 1000)] });
  await countDangers(db, both, NOW);
  await countDangers(db, both, NOW + 11 * MIN);
  assert.equal(days.get("2026-12-27").adult, 2);
  // One protection doesn't answer: what was counted stays.
  await countDangers(db, source({ p1: [porn("a", NOW - 1000)] }), NOW + 22 * MIN);
  assert.equal(days.get("2026-12-27").adult, 2);
  await countDangers(db, { reasons: () => assert.fail("asked too soon") }, NOW + 25 * MIN);
  await assert.rejects(countDangers(db, source({}), NOW + 60 * MIN));
});

test("the chart has every day, the empty ones too", () => {
  const days = lastDays([{ day: "2026-12-26", adult: 1, gambling: 0, scam: 0 }], "2026-12-27", 3);
  assert.deepEqual(days.map((d) => [d.day, d.adult]), [["2026-12-25", 0], ["2026-12-26", 1], ["2026-12-27", 0]]);
});
