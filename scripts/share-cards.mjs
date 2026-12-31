/* Draws the picture shown when an article is shared: public/share/<slug>.jpg, the approved
   cover's house with the title beside it. A real browser does it, because next/og can't set
   Arabic. Run after adding an article or changing a title: node scripts/share-cards.mjs
   Needs Chrome or Edge, and the internet for the font. */
import { execFile } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";

const root = join(import.meta.dirname, "..");
const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].find((p) => p && existsSync(p));
if (!browser) throw new Error("Chrome not found. Set CHROME_PATH.");

const cover = readFileSync(join(root, "public/share.jpg")).toString("base64");
const field = (src, name) => src.match(new RegExp(`^  ${name}: "([^"]+)"`, "m"))?.[1];
const safe = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const html = (title, category) => `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Almarai:wght@700;800&display=block">
<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;position:relative;background:#0d2438;font-family:Almarai;color:#fff}
.house{position:absolute;inset:0;background:url(data:image/jpeg;base64,${cover}) -60px 0;-webkit-mask:linear-gradient(90deg,#000 32%,transparent 49%)}
main{position:absolute;right:64px;top:0;width:600px;height:630px;display:flex;flex-direction:column;justify-content:center}
p{font-size:28px;font-weight:700;color:#a7ead5}
h1{margin:18px 0 32px;font-size:${title.length > 58 ? 52 : 60}px;font-weight:800;line-height:1.4;text-wrap:balance}
</style><div class="house"></div><main><p>وقاية · ${safe(category)}</p><h1>${safe(title)}</h1><p dir="ltr" style="text-align:right">weekaya.com</p></main></html>`;

const out = join(root, "public/share");
mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(tmpdir(), "share-cards-"));
const posts = readdirSync(join(root, "content/blog")).map((f) => {
  const src = readFileSync(join(root, "content/blog", f), "utf8");
  const post = { slug: field(src, "slug"), title: field(src, "title"), category: field(src, "category") };
  if (!post.slug || !post.title || !post.category) throw new Error(`${f}: slug, title or category not found`);
  return post;
});

try {
  const queue = [...posts];
  await Promise.all(Array.from({ length: 3 }, async (_, n) => {
    for (let p; (p = queue.shift()); ) {
      const page = join(temp, `${p.slug}.html`), shot = join(temp, `${p.slug}.png`);
      writeFileSync(page, html(p.title, p.category));
      await promisify(execFile)(browser, [
        "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630", "--virtual-time-budget=8000",
        `--user-data-dir=${join(temp, `profile-${n}`)}`, `--screenshot=${shot}`, pathToFileURL(page).href,
      ], { timeout: 40_000 });
      await sharp(shot).extract({ left: 0, top: 0, width: 1200, height: 630 }).jpeg({ quality: 86, mozjpeg: true }).toFile(join(out, `${p.slug}.jpg`));
      console.log(p.slug);
    }
  }));
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
}
