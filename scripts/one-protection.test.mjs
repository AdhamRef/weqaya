/* One protection for each account (provisionAndLink in lib/assessments.ts).
   Run: node --test scripts/one-protection.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const js = ts.transpileModule(readFileSync(join(import.meta.dirname, "..", "lib", "assessments.ts"), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
}).outputText;
const world = (globalThis.oneProtection = {});
// Every import comes from `world`, so a test sees each call.
const stubbed = js.replace(/import \{([^}]*)\} from "[^"]*";/g, (_, names) =>
  names.split(",").map((n) => n.trim()).filter(Boolean).map((n) => `const ${n} = (...a) => globalThis.oneProtection.${n}(...a);`).join("\n"),
);
const { provisionAndLink } = await import(`data:text/javascript,${encodeURIComponent(stubbed)}`);

const user = { id: "u1", name: "عمر", phone: "+201000000000", role: "user" };
const answers = { audience: "self", block: ["pornography", "gambling"], devices: ["android"], apps: ["tiktok"], safeSearch: false, blockBypass: true, denylist: ["new.com"] };

function set(rows, { saves = true } = {}) {
  const calls = { created: 0, saved: null, updated: null, logged: [] };
  Object.assign(world, {
    getDb: () => ({
      assessment: {
        findFirst: async ({ where }) => (assert.equal(where.userId, "u1"), rows[0] ?? null),
        update: async ({ data }) => void (calls.updated = data),
        create: async ({ data }) => (rows.push({ id: "new", ...data }), rows.at(-1)),
      },
    }),
    recommend: () => ({ top: { provider: { id: "x" }, matchPercent: 90 } }),
    encodeAnswers: (a) => JSON.stringify(a),
    needsNextDns: () => true,
    normalizeApps: (a) => a ?? [],
    createProfile: async () => (calls.created++, "fresh1"),
    isNextDnsConfigured: () => true,
    quizCategoryIds: (b) => b.map((x) => (x === "pornography" ? "porn" : x)),
    loadProfileSettings: async () => ({ ok: true, settings: { categories: ["porn", "dating"], services: ["snapchat"], safeSearch: true, blockBypass: false, denylist: ["old.com"], allowlist: [] } }),
    saveProfileSettings: async (id, s) => ((calls.saved = { id, ...s }), { ok: saves }),
    logEvents: async (_db, _user, e) => void calls.logged.push(...e),
    beneficiaryKindFor: () => null,
  });
  return calls;
}
const row = { id: "a1", nextDnsId: "abc123", block: ["pornography", "dating"], apps: ["snapchat"], devices: ["windows"], deviceLanguages: null, windowsVersion: "win11", routerType: null };

test("a first protection is made", async () => {
  const rows = [];
  const calls = set(rows);
  const res = await provisionAndLink(answers, user);
  assert.equal(calls.created, 1);
  assert.equal(res.nextDnsId, "fresh1");
  assert.equal(rows.length, 1);
});

test("answering again adds to the one they have: nothing new, nothing loosened", async () => {
  const rows = [row];
  const calls = set(rows);
  const res = await provisionAndLink(answers, user);
  assert.equal(calls.created, 0);
  assert.equal(rows.length, 1);
  assert.equal(res.nextDnsId, "abc123");
  assert.equal(res.assessmentId, "a1");
  assert.deepEqual(calls.saved, {
    id: "abc123", categories: ["porn", "dating", "gambling"], services: ["snapchat", "tiktok"],
    safeSearch: true, blockBypass: true, denylist: ["old.com", "new.com"], allowlist: [],
  });
  assert.deepEqual(calls.updated.devices, ["windows", "android"]);
  assert.equal(calls.updated.windowsVersion, "win11");
});

test("when it can't be saved they are told, and still no second one", async () => {
  const calls = set([row], { saves: false });
  assert.equal((await provisionAndLink(answers, user)).profileError, true);
  assert.equal(calls.created, 0);
  assert.equal(calls.updated, null);
});

test("a protection we couldn't make is in their log", async () => {
  const calls = set([]);
  world.createProfile = async () => null;
  assert.equal((await provisionAndLink(answers, user)).profileError, true);
  assert.deepEqual(calls.logged.map((e) => e.kind), ["provisionFailed"]);
});
