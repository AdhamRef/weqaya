/*
  The apps' logos (lib/nextdns.ts, app/api/app-icon), without touching the network:

    node --test scripts/app-icon.test.mjs
*/
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";

const root = new URL("../", import.meta.url);
registerHooks({
  resolve: (spec, ctx, next) => (spec.startsWith("@/") ? next(new URL(`${spec.slice(2)}.ts`, root).href, ctx) : next(spec, ctx)),
});

const { ALWAYS_BLOCKED_APPS, APP_SERVICES, logoSource } = await import("../lib/nextdns.ts");
const { GET } = await import("../app/api/app-icon/[id]/route.ts");
const get = (id) => GET(new Request("http://x/"), { params: Promise.resolve({ id }) });

test("every app has a logo, and the app has the same apps and the same always-blocked ones", () => {
  // Skype is gone: its site shows the Teams logo.
  assert.deepEqual(APP_SERVICES.filter((a) => !logoSource(a.id)).map((a) => a.id), ["skype"]);
  const kotlin = readFileSync(new URL("vpn-app/app/src/main/java/com/weqaya/protect/ui/questionnaire/QuestionnaireCatalog.kt", root), "utf8");
  assert.deepEqual([...kotlin.matchAll(/QApp\("([^"]+)"/g)].map((m) => m[1]).sort(), APP_SERVICES.map((a) => a.id).sort());
  const always = kotlin.match(/ALWAYS_BLOCKED_APPS = setOf\(([^)]*)\)/)[1];
  assert.deepEqual([...always.matchAll(/"([^"]+)"/g)].map((m) => m[1]).sort(), [...ALWAYS_BLOCKED_APPS].sort());
});

test("serves only apps we list, and never caches a failure", async (t) => {
  const asked = [];
  let reply = () => new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } });
  t.mock.method(globalThis, "fetch", async (url) => (asked.push(String(url)), reply()));
  t.mock.method(console, "error", () => {});

  for (const id of ["evil.com", "constructor", "../x"]) assert.equal((await get(id)).status, 404);
  assert.equal(asked.length, 0);

  const ok = await get("whatsapp");
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("content-type"), "image/png");
  assert.match(asked[0], /domain=business\.whatsapp\.com$/);

  for (const bad of [
    () => new Response("<html>", { headers: { "content-type": "text/html" } }),
    () => new Response(null, { status: 404 }),
    () => {
      throw new Error("offline");
    },
  ]) {
    reply = bad;
    const res = await get("whatsapp");
    assert.equal(res.status, 502);
    assert.equal(res.headers.get("cache-control"), "no-store");
  }
});
