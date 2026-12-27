/* Phone numbers and countries (lib/phone.ts).
   Run: node --test scripts/phone.test.mjs */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const root = join(import.meta.dirname, "..");
const src = readFileSync(join(root, "lib", "phone.ts"), "utf8");
const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const p = await import(`data:text/javascript;base64,${Buffer.from(js).toString("base64")}`);
const codes = (q) => p.findCountries(q).map((c) => c.code);

test("every Arab country is offered, once, before the others", () => {
  assert.deepEqual(
    p.COUNTRIES.slice(0, 22).map((c) => c.code).sort(),
    "AE BH DJ DZ EG IQ JO KM KW LB LY MA MR OM PS QA SA SD SO SY TN YE".split(" "),
  );
  assert.equal(new Set(p.COUNTRIES.map((c) => c.code)).size, p.COUNTRIES.length);
});

test("the app offers the same list in the same order", () => {
  const kt = readFileSync(join(root, "vpn-app/app/src/main/java/com/weqaya/protect/ui/login/Phone.kt"), "utf8");
  const app = [...kt.matchAll(/Country\("(\w\w)", "([^"]+)", "(\+\d+)", "([^"]+)"\)/g)].map(([, code, name, dial, flag]) => ({ code, name, dial, flag }));
  assert.deepEqual(app, p.COUNTRIES);
});

test("a country is found however it is spelled", () => {
  assert.deepEqual(codes("سوريا"), ["SY"]);
  assert.deepEqual(codes(" فلسطين "), ["PS"]);
  assert.deepEqual(codes("الامارات"), ["AE"]);
  assert.deepEqual(codes("سعوديه"), ["SA"]);
  assert.deepEqual(codes("+٩٦٣"), ["SY"]);
  assert.deepEqual(codes("00970"), ["PS"]);
  assert.equal(codes("").length, p.COUNTRIES.length);
  assert.deepEqual(codes("zz"), []);
});

test("only a real, different number counts as another one", () => {
  const account = "+201001234567";
  assert.equal(p.otherPhone("+963944123456", account), "+963944123456");
  for (const same of ["+201001234567", "01001234567", "", "+", "123", null, undefined, { $ne: "" }, "9".repeat(60)]) {
    assert.equal(p.otherPhone(same, account), null, String(same));
  }
});
