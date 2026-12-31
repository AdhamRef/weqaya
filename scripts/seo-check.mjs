/* Reads the site the way a search engine does: every address in the sitemap must open, name
   itself as the original, and carry a title, description, one heading, a share picture and
   valid structured data. Every link between our pages must open too.
   Run: node scripts/seo-check.mjs [http://localhost:3000]   (default: the live site) */
const LIVE = "https://www.weekaya.com";
const base = (process.argv[2] ?? LIVE).replace(/\/$/, "");
const here = (u) => u.replace(LIVE, base);
const problems = [];
const bad = (page, what) => problems.push(`${page.replace(LIVE, "") || "/"}: ${what}`);
const text = (s) => s?.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, "&") ?? "";
const get = (u) => fetch(here(u), { redirect: "manual", signal: AbortSignal.timeout(30_000) });

async function each(items, work) {
  const queue = [...items];
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await work(queue.shift()); }));
}

const xml = await (await get(`${LIVE}/sitemap.xml`)).text();
const pages = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
if (!pages.length) throw new Error("empty sitemap");

const titles = new Map(), links = new Map(), pictures = new Map();
await each(pages, async (url) => {
  const res = await get(url);
  if (res.status !== 200) return bad(url, `answers ${res.status}`);
  const html = await res.text();
  const tag = (re) => text(html.match(re)?.[1]);
  const title = tag(/<title>([^<]*)/), description = tag(/<meta name="description" content="([^"]*)/);
  if (tag(/<link rel="canonical" href="([^"]*)/).replace(/\/$/, "") !== url.replace(/\/$/, "")) bad(url, "canonical is not itself");
  if (tag(/<meta property="og:url" content="([^"]*)/).replace(/\/$/, "") !== url.replace(/\/$/, "")) bad(url, "og:url is not itself");
  if (/<meta name="robots" content="noindex/.test(html)) bad(url, "noindex, but in the sitemap");
  if (titles.has(title)) bad(url, `same title as ${titles.get(title)}`);
  titles.set(title, url);
  if (title.length < 10 || title.length > 80) bad(url, `title has ${title.length} letters`);
  if (description.length < 50 || description.length > 180) bad(url, `description has ${description.length} letters`);
  const h1 = html.match(/<h1[\s>]/g)?.length ?? 0;
  if (h1 !== 1) bad(url, `${h1} main headings`);
  const picture = tag(/<meta property="og:image" content="([^"]*)/);
  if (picture) pictures.set(picture, url); else bad(url, "no share picture");
  for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try { JSON.parse(json); } catch { bad(url, "broken structured data"); }
  }
  for (const [, href] of html.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) if (!/\.apk$/.test(href)) links.set(href, url);
  for (const [, href] of html.matchAll(/hrefLang="[^"]+" href="([^"]+)"/gi)) if (/^https?:/.test(href) && !pages.some((p) => p.replace(/\/$/, "") === href.replace(/\/$/, ""))) bad(url, `hreflang to ${href}`);
});
await each(links, async ([href, from]) => {
  const { status } = await get(LIVE + href);
  if (status >= 400) bad(from, `links to ${href}, which answers ${status}`);
});
await each(pictures, async ([src, from]) => {
  const res = await get(src);
  if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) bad(from, `share picture answers ${res.status}`);
});
for (const path of ["/robots.txt", "/llms.txt"]) if ((await get(LIVE + path)).status !== 200) bad(path, "missing");

console.log(`${pages.length} pages, ${links.size} links, ${pictures.size} pictures, ${problems.length} problems`);
for (const p of problems) console.log(" - " + p);
process.exitCode = problems.length ? 1 : 0;
