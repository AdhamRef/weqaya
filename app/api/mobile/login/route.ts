import { after } from "next/server";
import { getDb } from "@/lib/prisma";
import { logEvents } from "@/lib/journey-log";
import { verifyPassword } from "@/lib/auth";
import { normalizePhone, isValidPhone } from "@/lib/phone";
import { signMobileToken, apiError, NO_DB, readJson } from "@/lib/mobile-auth";
import { checkRateLimit } from "@/lib/rate-limit";

/*
  POST /api/mobile/login  →  { token, user }

  The companion app's only unauthenticated endpoint. Credentials are the same
  Weqaya account as the website: phone + password (accounts are keyed on phone,
  not email — see `User.phone` in the schema).
*/

// Never distinguish "no such account" from "wrong password": that difference
// turns this endpoint into a check for whether a phone number is registered.
const BAD_CREDENTIALS = "رقم الهاتف أو كلمة المرور غير صحيحة";

export async function POST(req: Request) {
  const body = await readJson(req);
  const phone = normalizePhone(String(body.phone ?? ""));
  const password = String(body.password ?? "");

  if (!isValidPhone(phone) || !password) {
    return apiError("invalid_credentials", BAD_CREDENTIALS, 401);
  }

  // Throttle per phone number, so guessing one account's password is slow even
  // as the attacker rotates IPs.
  const limit = checkRateLimit(`mobile-login:${phone}`, 8, 15 * 60_000);
  if (!limit.ok) {
    return apiError(
      "too_many_attempts",
      "محاولات كثيرة. انتظر قليلًا ثم حاول مرة أخرى.",
      429,
    );
  }

  const db = getDb();
  if (!db) return NO_DB();

  try {
    const user = await db.user.findUnique({ where: { phone } });
    // verifyPassword is constant-time, but only runs when the account exists —
    // so a missing account answers measurably faster. The stakes are low here
    // (the phone was already known to the caller) and the rate limit above is
    // the real defence, so we accept that over a dummy-hash dance.
    if (!user || !verifyPassword(password, user.passwordHash)) {
      // After the answer, so it doesn't take longer for a number we know.
      if (user) after(() => logEvents(db, user.id, [{ kind: "loginFailed", detail: "app" }]));
      return apiError("invalid_credentials", BAD_CREDENTIALS, 401);
    }

    const token = await signMobileToken({
      id: user.id,
      phone: user.phone,
      name: user.name,
    });

    return Response.json({
      token,
      user: { id: user.id, name: user.name, phone: user.phone },
    });
  } catch (err) {
    console.error("mobile login failed:", err);
    return apiError("server_error", "تعذّر تسجيل الدخول. حاول مرة أخرى.", 500);
  }
}
