/**
 * Turn OFF YouTube Restricted Mode on every Weqaya-managed NextDNS profile.
 *
 * New profiles used to be created with it ON (tied to safe search), and
 * Restricted Mode hides every YouTube comment section. New profiles are now
 * created with it off; this fixes the ones that already exist.
 *
 * Safe search, the porn category and bypass blocking are untouched.
 *
 * Usage:
 *   node --env-file=.env scripts/disable-youtube-restricted.mjs          # dry run: lists what would change
 *   node --env-file=.env scripts/disable-youtube-restricted.mjs --apply  # actually switch it off
 */
import { PrismaClient } from "@prisma/client";

const API = "https://api.nextdns.io";
const apply = process.argv.includes("--apply");
const key = process.env.NEXTDNS_API_KEY?.trim();
if (!key) {
  console.error("NEXTDNS_API_KEY is not set (run with --env-file=.env).");
  process.exit(1);
}

const prisma = new PrismaClient();

async function nextdns(method, path, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "X-Api-Key": key, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : undefined;
  } catch {
    data = text;
  }
  return { ok: res.ok, status: res.status, data };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const [assessments, devices] = await Promise.all([
    prisma.assessment.findMany({ where: { nextDnsId: { not: null } }, select: { nextDnsId: true } }),
    prisma.device.findMany({ where: { nextDnsId: { not: null } }, select: { nextDnsId: true } }),
  ]);
  const ids = [...new Set([...assessments, ...devices].map((r) => r.nextDnsId).filter(Boolean))];
  console.log(`${ids.length} Weqaya profiles found. Mode: ${apply ? "APPLY" : "dry run"}\n`);

  let on = 0;
  let changed = 0;
  let failed = 0;
  for (const id of ids) {
    const res = await nextdns("GET", `/profiles/${id}/parentalControl`);
    if (!res.ok) {
      console.log(`  ✗ ${id}: could not read (HTTP ${res.status})`);
      failed++;
      continue;
    }
    if (res.data?.data?.youtubeRestrictedMode !== true) continue;
    on++;
    if (!apply) {
      console.log(`  • ${id}: Restricted Mode is ON → would turn off`);
      continue;
    }
    const patch = await nextdns("PATCH", `/profiles/${id}/parentalControl`, { youtubeRestrictedMode: false });
    if (patch.ok) {
      console.log(`  ✓ ${id}: turned off`);
      changed++;
    } else {
      console.log(`  ✗ ${id}: update failed (HTTP ${patch.status})`);
      failed++;
    }
    await sleep(150); // stay well under the API's rate limit
  }

  console.log(
    `\nDone. ${on} had Restricted Mode on` +
      (apply ? `, ${changed} turned off` : " (dry run — re-run with --apply)") +
      (failed ? `, ${failed} failed` : "") +
      ".",
  );
}

main()
  .catch((e) => {
    console.error("disable-youtube-restricted failed:", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
