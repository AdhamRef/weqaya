/* Tells Bing and the other IndexNow engines that our pages are new or changed.
   Run after a deploy that adds or edits public pages: node scripts/indexnow.mjs
   It sends every address in the live sitemap. The key is public by design: its file in
   public/ proves the site is ours. */
const KEY = "152fae7be539564f822341651fef334e";
const SITE = "https://www.weekaya.com";

const proof = await fetch(`${SITE}/${KEY}.txt`);
if (!proof.ok || (await proof.text()).trim() !== KEY) throw new Error("The key file isn't live yet. Deploy first.");

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!urlList.length || urlList.some((u) => !u.startsWith(SITE))) throw new Error("The live sitemap is empty or lists another address.");

const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "Content-Type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, urlList }),
});
console.log(`${urlList.length} pages sent: ${res.status} ${res.statusText}`);
if (!res.ok) process.exitCode = 1;
