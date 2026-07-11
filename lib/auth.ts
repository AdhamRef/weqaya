import { scryptSync, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { SESSION_COOKIE, getSessionSecret } from "@/lib/session-config";

/*
  Self-contained authentication — no external provider.

  Passwords: Node's built-in scrypt (salted, constant-time compare).
  Sessions: stateless signed JWT (jose) in an httpOnly cookie, so reading the
  current user is a fast verify with no DB round-trip.

  Set AUTH_SECRET in production. The dev fallback keeps local work frictionless.
*/

const COOKIE = SESSION_COOKIE;
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

const secret = getSessionSecret();

export interface SessionUser {
  id: string;
  phone: string;
  name: string;
  role: "user" | "admin";
}

/* ── Passwords ────────────────────────────────────── */

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/* ── Sessions ─────────────────────────────────────── */

async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({ phone: user.phone, name: user.name, role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret);
}

/** Set the session cookie. Call only from a Server Action or Route Handler. */
export async function startSession(user: SessionUser): Promise<void> {
  const token = await signSession(user);
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/** Clear the session cookie. Server Action / Route Handler only. */
export async function endSession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE);
}

/** Read + verify the current user from the session cookie, or null. */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.sub) return null;
    return {
      id: payload.sub,
      phone: String(payload.phone ?? ""),
      name: String(payload.name ?? ""),
      role: payload.role === "admin" ? "admin" : "user",
    };
  } catch {
    return null;
  }
}
