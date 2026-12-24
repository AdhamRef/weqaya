import { createHash } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { getDb } from "@/lib/prisma";
import { getSessionSecret } from "@/lib/session-config";

/*
  Bearer-token auth for the وقاية companion app (`/api/mobile/*`).

  Separate from the web session (`lib/auth.ts`) on purpose. The web session is
  an httpOnly cookie the browser can't read; a mobile token lives in app storage
  on a device we don't control, so the two must not be interchangeable:

    - A mobile token replayed as a `weqaya_session` cookie would grant the web
      app (including /admin for an admin) to anyone who extracts it off a phone.
    - A stolen web cookie shouldn't be usable to register devices.

  Signing them with the same key would make both work, since neither side checks
  the audience. Instead we derive a *distinct* key from AUTH_SECRET, so a token
  minted for one realm simply fails signature verification in the other. This
  keeps deployment to a single secret — no new env var to forget in production.
*/

const MOBILE_TOKEN_TTL = "30d";

/**
 * How long after its end a token still counts. A phone that was off or offline for
 * weeks must not come back locked with no way to ask for a stop: signing in again
 * isn't offered while protection is locked. The heartbeat renews it at once.
 */
const LATE_S = 180 * 24 * 60 * 60;

/** Older than this, the heartbeat hands the phone a fresh one. */
const RENEW_AFTER_S = 7 * 24 * 60 * 60;

/** AUTH_SECRET, domain-separated. One-way, so this can't leak the web secret. */
const secret: Uint8Array = createHash("sha256")
  .update(Buffer.from(getSessionSecret()))
  .update(":mobile-v1")
  .digest();

export interface MobileUser {
  id: string;
  phone: string;
  name: string;
}

export async function signMobileToken(user: MobileUser): Promise<string> {
  return new SignJWT({ phone: user.phone, name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setAudience("weqaya-mobile")
    .setExpirationTime(MOBILE_TOKEN_TTL)
    .sign(secret);
}

/**
 * Verify the `Authorization: Bearer <jwt>` header. Returns null for anything
 * unusable — missing, malformed, expired, wrong audience, or bad signature —
 * so callers have exactly one failure path to handle (401).
 */
export async function getMobileUser(req: Request): Promise<MobileUser | null> {
  const header = req.headers.get("authorization") ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme?.toLowerCase() !== "bearer" || !token) return null;

  try {
    const { payload } = await jwtVerify(token, secret, {
      audience: "weqaya-mobile",
      clockTolerance: LATE_S,
    });
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      phone: String(payload.phone ?? ""),
      name: String(payload.name ?? ""),
    };
  } catch {
    return null;
  }
}

/** A profile id is public (it is the DNS address), so it's checked against the account's own. */
export async function ownsProfile(userId: string, nextDnsId: string): Promise<boolean> {
  try {
    const row = await getDb()?.assessment.findFirst({ where: { nextDnsId, userId }, select: { id: true } });
    return Boolean(row);
  } catch {
    return false;
  }
}

/**
 * A new token for a phone whose current one is getting old, or undefined. Call only
 * after `getMobileUser` accepted the request.
 *
 * Without it every phone was signed out after 30 days, and while protection is locked
 * the app offers no sign-out or sign-in: the person could no longer ask to stop.
 */
export async function renewedToken(req: Request, user: MobileUser): Promise<string | undefined> {
  const token = (req.headers.get("authorization") ?? "").split(" ")[1];
  if (!token) return undefined;
  try {
    const { payload } = await jwtVerify(token, secret, { audience: "weqaya-mobile", clockTolerance: LATE_S });
    const age = Date.now() / 1000 - (payload.iat ?? 0);
    return age > RENEW_AFTER_S ? await signMobileToken(user) : undefined;
  } catch {
    return undefined;
  }
}

/* ── Shared response helpers ──────────────────────── */

/**
 * The app matches on `code`, never on `message` — `message` is Arabic copy shown
 * to the user and is free to change without shipping a new APK.
 */
export function apiError(
  code: string,
  message: string,
  status: number,
): Response {
  return Response.json({ error: { code, message } }, { status });
}

export const UNAUTHORIZED = () =>
  apiError("unauthorized", "انتهت الجلسة. سجّل الدخول مرة أخرى.", 401);

export const NO_DB = () =>
  apiError("unavailable", "الخدمة غير متاحة حاليًا. حاول مرة أخرى.", 503);

/** Parse a JSON body without throwing on malformed input. */
export async function readJson(req: Request): Promise<Record<string, unknown>> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
