import { getDb } from "@/lib/prisma";
import { hashPassword, type SessionUser } from "@/lib/auth";
import { normalizePhone, isValidPhone } from "@/lib/phone";
import { provisionAndLink } from "@/lib/assessments";
import { signMobileToken, apiError, NO_DB, readJson } from "@/lib/mobile-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import type { Answers, Audience, BlockCategory, Device } from "@/lib/types";

/*
  POST /api/mobile/register → { token, user }

  The new-user path: create the Weqaya account AND provision its NextDNS profile
  from a short questionnaire, then hand back a bearer token — the same shape as
  /login, so the app follows the identical "save session → load profiles" flow.

  Deliberately narrower than the website's sign-up:
    - It NEVER creates an admin. The web makes the very first account an admin;
      a public mobile endpoint must not be able to mint one, so role is always
      "user" regardless of how empty the database is.
    - It is rate-limited per phone and per IP, because it both writes accounts
      and calls the NextDNS API — an unthrottled version would be a spam/abuse
      and cost amplifier.
*/

const AUDIENCES = new Set<Audience>([
  "self", "child", "teen", "family", "organization", "someone_else", "another_family",
]);
const BLOCKS = new Set<BlockCategory>([
  "pornography", "malware", "violence", "gambling", "dating", "social", "gaming", "streaming",
]);
// Router is intentionally not offered on mobile — the app protects this device.
const DEVICES = new Set<Device>(["windows", "mac", "android", "iphone"]);

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "unknown";
}

function pick<T>(raw: unknown, allowed: Set<T>): T[] {
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.filter((x): x is T => allowed.has(x as T)))];
}

export async function POST(req: Request) {
  const body = await readJson(req);

  const name = String(body.name ?? "").trim();
  const phone = normalizePhone(String(body.phone ?? ""));
  const password = String(body.password ?? "");
  const answersIn = (body.answers ?? {}) as Record<string, unknown>;

  if (name.length < 2) return apiError("invalid_name", "الاسم مطلوب.", 400);
  if (!isValidPhone(phone)) return apiError("invalid_phone", "رقم هاتف غير صحيح.", 400);
  if (password.length < 8) {
    return apiError("weak_password", "كلمة المرور يجب ألا تقل عن ٨ أحرف.", 400);
  }

  const audience = String(answersIn.audience ?? "");
  if (!AUDIENCES.has(audience as Audience)) {
    return apiError("invalid_answers", "أكمل الأسئلة أولًا.", 400);
  }
  const block = pick<BlockCategory>(answersIn.block, BLOCKS);
  const devices = pick<Device>(answersIn.devices, DEVICES);
  if (block.length === 0) {
    return apiError("invalid_answers", "اختر ما تريد حجبه.", 400);
  }
  // The app runs on this phone, so Android is always a target even if the picker
  // was skipped — guarantees a device that requires a NextDNS profile.
  if (devices.length === 0) devices.push("android");

  // Throttle per phone AND per IP: one guards a single account being hammered,
  // the other guards mass account creation from one source.
  const ip = clientIp(req);
  if (
    !checkRateLimit(`mobile-register:${phone}`, 5, 60 * 60_000).ok ||
    !checkRateLimit(`mobile-register-ip:${ip}`, 20, 60 * 60_000).ok
  ) {
    return apiError("too_many_attempts", "محاولات كثيرة. انتظر قليلًا ثم حاول مجددًا.", 429);
  }

  const db = getDb();
  if (!db) return NO_DB();

  try {
    if (await db.user.findUnique({ where: { phone } })) {
      return apiError("phone_taken", "هذا الرقم مسجّل بالفعل. سجّل الدخول بدلًا من ذلك.", 409);
    }

    // Never admin from here, whatever the row count.
    const user = await db.user.create({
      data: { name, phone, passwordHash: hashPassword(password), role: "user" },
    });

    const sessionUser: SessionUser = { id: user.id, phone, name, role: "user" };

    const answers: Answers = {
      audience: audience as Audience,
      block,
      devices,
      // Not asked on mobile; sensible defaults that keep the recommendation and
      // profile provisioning correct for a phone-first, protection-first user.
      priority: "protection",
      tech: "beginner",
      safeSearch: true,
      blockBypass: true,
    };

    const linked = await provisionAndLink(answers, sessionUser);
    if (linked.profileError) {
      // A real NextDNS outage — the account exists, but protection isn't set up.
      // They can retry from the website; nothing partial was persisted here.
      return apiError("provision_failed", "تعذّر تجهيز حمايتك الآن. حاول لاحقًا.", 503);
    }

    const token = await signMobileToken({ id: user.id, phone, name });
    return Response.json({ token, user: { id: user.id, name, phone } });
  } catch (err) {
    console.error("mobile register failed:", err);
    return apiError("server_error", "تعذّر إنشاء الحساب. حاول مرة أخرى.", 500);
  }
}
