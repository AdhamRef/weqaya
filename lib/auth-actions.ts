"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { getDb } from "@/lib/prisma";
import {
  hashPassword,
  verifyPassword,
  startSession,
  endSession,
  type SessionUser,
} from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { provisionAndLink } from "@/lib/assessments";
import { logEvents } from "@/lib/journey-log";
import { cameFrom, SOURCE_COOKIE } from "@/lib/marketing";
import { validateBeneficiary, beneficiaryKindFor } from "@/lib/beneficiary";
import { normalizePhone, isValidPhone } from "@/lib/phone";

export interface AuthResult {
  ok: boolean;
  error?: string;
  /** When the sign-up/login carried a finished assessment: the token to view
   *  the result, and the saved assessment id (for activation analytics). */
  token?: string;
  assessmentId?: string;
}

/**
 * If this auth request carried a finished assessment (the quiz gate), create
 * the person's NextDNS profile + save the assessment against their new session.
 */
async function finalizeFromForm(
  formData: FormData,
  user: SessionUser,
): Promise<{ token?: string; assessmentId?: string; profileError?: boolean }> {
  const answers = decodeAnswers(String(formData.get("answers") ?? ""));
  if (!answers) return {};
  // Optional "protecting someone else" contact — only kept when both valid.
  const beneficiary =
    validateBeneficiary(
      formData.get("beneficiaryName"),
      formData.get("beneficiaryPhone"),
    ) ?? undefined;
  const res = await provisionAndLink(answers, user, undefined, beneficiary);
  return {
    token: res.token,
    assessmentId: res.assessmentId,
    profileError: res.profileError,
  };
}

// NextDNS couldn't create the person's profile (API down). Protection can't be
// set up right now, so we stop before activation and ask them to retry later.
const PROVISION_FAILED =
  "تعذّر تجهيز حمايتك الآن. حدث خطأ ما، برجاء المحاولة مرة أخرى لاحقًا.";

const NO_DB =
  "المصادقة تتطلب قاعدة بيانات. اضبط DATABASE_URL على عنوان MongoDB لتفعيل الحسابات.";

const BENEFICIARY_REQUIRED = "أدخل اسم من تحميه لإكمال إعداد حمايته.";

/**
 * True when the quiz means this profile is for someone else but no valid
 * name/phone was provided — that contact is required in that case.
 */
function beneficiaryRequiredButMissing(formData: FormData): boolean {
  const answers = decodeAnswers(String(formData.get("answers") ?? ""));
  if (!answers || !beneficiaryKindFor(answers.audience)) return false;
  return !validateBeneficiary(
    formData.get("beneficiaryName"),
    formData.get("beneficiaryPhone"),
  );
}

export async function registerUser(formData: FormData): Promise<AuthResult> {
  const name = String(formData.get("name") ?? "").trim();
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (name.length < 2) return { ok: false, error: "الاسم مطلوب" };
  if (!isValidPhone(phone)) return { ok: false, error: "رقم هاتف غير صحيح" };
  if (password.length < 8)
    return { ok: false, error: "كلمة المرور يجب ألا تقل عن ٨ أحرف" };
  if (beneficiaryRequiredButMissing(formData))
    return { ok: false, error: BENEFICIARY_REQUIRED };

  const db = getDb();
  if (!db) return { ok: false, error: NO_DB };

  try {
    const existing = await db.user.findUnique({ where: { phone } });
    if (existing) return { ok: false, error: "هذا الرقم مسجّل بالفعل" };

    // Bootstrap: the very first account becomes the admin.
    const count = await db.user.count();
    const role = count === 0 ? "admin" : "user";

    const from = await cameFrom(db, (await cookies()).get(SOURCE_COOKIE)?.value, formData.get("heardFrom"));
    const user = await db.user.create({
      data: { name, phone, passwordHash: hashPassword(password), role, ...from },
    });

    const sessionUser: SessionUser = { id: user.id, phone, name, role };
    await startSession(sessionUser);

    // If they just finished the quiz, create their profile + save it to the
    // new account now, and hand back the token to view their result.
    const linked = await finalizeFromForm(formData, sessionUser);
    // The account exists and they're signed in; only protection setup failed —
    // so they can simply try again later (a fresh login re-attempts it).
    if (linked.profileError) return { ok: false, error: PROVISION_FAILED };
    return { ok: true, token: linked.token, assessmentId: linked.assessmentId };
  } catch (err) {
    // Surface the real cause in the server logs (e.g. Vercel) — the most
    // common production failure here is the DB being unreachable (missing
    // env var or MongoDB Atlas network access not allowing Vercel).
    console.error("registerUser failed:", err);
    return { ok: false, error: "تعذّر إنشاء الحساب. حاول مرة أخرى." };
  }
}

export async function loginUser(formData: FormData): Promise<AuthResult> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (!isValidPhone(phone) || !password)
    return { ok: false, error: "أدخل رقم الهاتف وكلمة المرور" };
  if (beneficiaryRequiredButMissing(formData))
    return { ok: false, error: BENEFICIARY_REQUIRED };

  const db = getDb();
  if (!db) return { ok: false, error: NO_DB };

  try {
    const user = await db.user.findUnique({ where: { phone } });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      if (user) after(() => logEvents(db, user.id, [{ kind: "loginFailed", detail: "web" }]));
      return { ok: false, error: "رقم الهاتف أو كلمة المرور غير صحيحة" };
    }

    const sessionUser: SessionUser = {
      id: user.id,
      phone: user.phone,
      name: user.name,
      role: user.role === "admin" ? "admin" : "user",
    };
    await startSession(sessionUser);

    // Logging in from the quiz gate finalizes the assessment onto this account.
    const linked = await finalizeFromForm(formData, sessionUser);
    if (linked.profileError) return { ok: false, error: PROVISION_FAILED };
    return { ok: true, token: linked.token, assessmentId: linked.assessmentId };
  } catch (err) {
    // Surface the real cause in the server logs (e.g. Vercel) — the most
    // common production failure here is the DB being unreachable (missing
    // env var or MongoDB Atlas network access not allowing Vercel).
    console.error("loginUser failed:", err);
    return { ok: false, error: "تعذّر تسجيل الدخول. حاول مرة أخرى." };
  }
}

export async function logoutUser(): Promise<void> {
  await endSession();
  redirect("/");
}
