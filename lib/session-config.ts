/**
 * Shared session constants used by both the auth layer (`lib/auth.ts`) and the
 * network-level route guard (`proxy.ts`). Kept in one place so the cookie name
 * and signing secret can never drift between them.
 */

export const SESSION_COOKIE = "weqaya_session";

export function getSessionSecret(): Uint8Array {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET ||
      "weqaya-dev-only-insecure-secret-change-in-production-000000",
  );
}
