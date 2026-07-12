import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";
import { SESSION_COOKIE, getSessionSecret } from "@/lib/session-config";

/*
  Network-level auth guard (Next 16 renamed `middleware` → `proxy`).

  This runs BEFORE any page renders, so protected content never ships in the
  HTML for unauthenticated requests — unlike a redirect() inside a streaming
  layout, which returns 200 with a client-side meta redirect. The layout-level
  guards remain as defense in depth.
*/

const secret = getSessionSecret();

async function getRole(req: NextRequest): Promise<"user" | "admin" | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return payload.role === "admin" ? "admin" : "user";
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = await getRole(req);

  // Signed-in visitors don't need the marketing homepage — take them straight
  // to their account, like any SaaS. Anonymous visitors (and crawlers) still get
  // the static landing page.
  if (pathname === "/" && role) {
    return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (pathname.startsWith("/admin")) {
    if (!role) return NextResponse.redirect(new URL("/login", req.url));
    if (role !== "admin") return NextResponse.redirect(new URL("/dashboard", req.url));
  }

  if (pathname.startsWith("/dashboard") && !role) {
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // The activation page is behind the sign-up gate. Send anonymous visitors to
  // register, preserving their answers token so the account is created *with*
  // the assessment (and they land back on activation).
  if (pathname === "/activate" && !role) {
    const url = new URL("/register", req.url);
    const a = req.nextUrl.searchParams.get("a");
    if (a) url.searchParams.set("a", a);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/dashboard/:path*", "/admin/:path*", "/activate"],
};
