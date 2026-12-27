import { getDb } from "@/lib/prisma";
import { hashPassword, type SessionUser } from "@/lib/auth";
import { normalizePhone, isValidPhone } from "@/lib/phone";
import { provisionAndLink } from "@/lib/assessments";
import { cameFrom } from "@/lib/marketing";
import { normalizeApps } from "@/lib/nextdns";
import { signMobileToken, apiError, NO_DB, readJson } from "@/lib/mobile-auth";
import { checkRateLimit } from "@/lib/rate-limit";
import type {
  Answers,
  Audience,
  BlockCategory,
  Device,
  DeviceLanguage,
  WindowsVersion,
} from "@/lib/types";
import { NO_LANGUAGE_DEVICES } from "@/lib/types";

/*
  POST /api/mobile/register → { token, user }

  The new-user path: create the Weqaya account AND provision its NextDNS profile
  from the questionnaire, then hand back a bearer token — the same shape as
  /login, so the app follows the identical "save session → load profiles" flow.

  The `answers` body is the website's full assessment (`Answers` in lib/types.ts)
  minus the router, so the app's questionnaire produces exactly the profile the
  website's would. Every optional field stays optional: an older app build that
  sends only audience/block/devices still provisions a correct, protective
  profile from the defaults.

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
const WINDOWS_VERSIONS = new Set<WindowsVersion>(["win11", "win10", "win8", "win7"]);
const DEVICE_LANGUAGES = new Set<DeviceLanguage>(["ar", "en"]);

/** A domain for the custom denylist, normalized the same way the web does. */
function cleanDomain(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const host = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "")
    .replace(/^\*\./, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) ? host : null;
}

/**
 * Per-device interface language, kept only for devices that were actually chosen
 * and that we ask a language for (Android/iPhone) — so a crafted payload can't
 * smuggle in guides for devices the person never selected.
 */
function pickLanguages(
  raw: unknown,
  devices: Device[],
): Partial<Record<Device, DeviceLanguage>> {
  if (!raw || typeof raw !== "object") return {};
  const out: Partial<Record<Device, DeviceLanguage>> = {};
  for (const [device, lang] of Object.entries(raw as Record<string, unknown>)) {
    if (!DEVICES.has(device as Device)) continue;
    if (!devices.includes(device as Device)) continue;
    if (NO_LANGUAGE_DEVICES.includes(device as Device)) continue;
    if (DEVICE_LANGUAGES.has(lang as DeviceLanguage)) {
      out[device as Device] = lang as DeviceLanguage;
    }
  }
  return out;
}

/**
 * Booleans that guard child safety default to ON when the client omits them.
 * The app's JSON encoder drops fields still at their default, so "absent" means
 * "unchanged from the safe default" — never "off".
 */
function safeBool(raw: unknown): boolean {
  return raw === false ? false : true;
}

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

  // The rest of the assessment — the same customization the website's
  // questionnaire collects. All optional: an older app build that sends only the
  // three questions still gets a correct, protective profile.
  const apps = normalizeApps(answersIn.apps);
  const safeSearch = safeBool(answersIn.safeSearch);
  const blockBypass = safeBool(answersIn.blockBypass);
  const denylist = Array.isArray(answersIn.denylist)
    ? [...new Set(answersIn.denylist.map(cleanDomain).filter((d): d is string => !!d))].slice(0, 100)
    : [];
  const deviceLanguages = pickLanguages(answersIn.deviceLanguages, devices);
  const windowsVersion =
    devices.includes("windows") &&
    WINDOWS_VERSIONS.has(answersIn.windowsVersion as WindowsVersion)
      ? (answersIn.windowsVersion as WindowsVersion)
      : undefined;
  const beneficiaryCount =
    typeof answersIn.beneficiaryCount === "number" &&
    Number.isFinite(answersIn.beneficiaryCount)
      ? Math.min(999, Math.max(1, Math.trunc(answersIn.beneficiaryCount)))
      : undefined;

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
    const from = await cameFrom(db, body.source, body.heardFrom);
    const user = await db.user.create({
      data: { name, phone, passwordHash: hashPassword(password), role: "user", ...from },
    });

    const sessionUser: SessionUser = { id: user.id, phone, name, role: "user" };

    const answers: Answers = {
      audience: audience as Audience,
      block,
      devices,
      // The website stopped asking these two (they never changed the outcome);
      // it now hard-codes the same pair, so the app matches it exactly.
      priority: "balance",
      tech: "beginner",
      apps,
      safeSearch,
      blockBypass,
      ...(denylist.length > 0 ? { denylist } : {}),
      ...(Object.keys(deviceLanguages).length > 0 ? { deviceLanguages } : {}),
      ...(windowsVersion ? { windowsVersion } : {}),
      ...(beneficiaryCount ? { beneficiaryCount } : {}),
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
