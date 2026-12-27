import { after, NextResponse, type NextRequest } from "next/server";
import { BUILT_IN, countClick, destination, isCode, isRobot, SOURCE_COOKIE, SOURCE_DAYS } from "@/lib/marketing";
import { getDb } from "@/lib/prisma";
import { playStoreUrl } from "@/lib/seo";

/*
  GET /r/<code>: one of our marketing links (lib/marketing.ts). Counts the click, remembers
  the link for sign-up, and sends the person on. An unknown code just opens the site: an old
  poster or a typo must never meet an error.
*/

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toLowerCase();
  const db = getDb();
  const go = (to: string) => {
    const res = NextResponse.redirect(new URL(to, req.url), 307);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };
  if (!isCode(code)) return go("/");

  const builtIn = Object.hasOwn(BUILT_IN, code);
  const link = builtIn || !db ? null : await db.campaign.findUnique({ where: { code }, select: { kind: true } }).catch(() => null);
  if (!builtIn && !link) return go("/");

  const agent = req.headers.get("user-agent");
  const res = go(destination(code, link?.kind ?? "share", agent, playStoreUrl()));
  if (isRobot(agent) || req.method !== "GET") return res;

  // Opening the same link again is the same person.
  if (db && req.cookies.get(SOURCE_COOKIE)?.value !== code)
    after(() => countClick(db, code).catch((err) => console.error("counting a click failed:", err)));
  res.cookies.set(SOURCE_COOKIE, code, {
    maxAge: SOURCE_DAYS * 24 * 3600,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
  return res;
}
