"use server";

import { getDb } from "@/lib/prisma";
import { PROVIDERS } from "@/lib/providers";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { provisionAndLink, listProfileNames } from "@/lib/assessments";
import { getActivationSnapshot } from "@/lib/nextdns-api";
import type { ActivationCheck } from "@/lib/protection-status";
import {
  validateBeneficiary,
  beneficiaryKindFor,
  type BeneficiaryInput,
} from "@/lib/beneficiary";

/**
 * Finalize a completed assessment for a person who is ALREADY signed in.
 *
 * Creates their personal NextDNS profile (named after them) and saves the whole
 * assessment against their account, then returns the token to view the result.
 * The sign-up / login actions do the same thing inline for brand-new accounts;
 * this covers the "already logged in, just took the quiz" path.
 */
export async function finalizeAssessment(
  rawToken: unknown,
  profileName?: unknown,
  beneficiary?: { name?: unknown; phone?: unknown },
): Promise<{
  ok: boolean;
  token?: string;
  assessmentId?: string;
  error?: string;
}> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "يجب تسجيل الدخول أولًا." };

  const answers = decodeAnswers(typeof rawToken === "string" ? rawToken : null);
  if (!answers) return { ok: false, error: "تعذّر قراءة نتائج الاختبار." };

  const name = typeof profileName === "string" ? profileName.trim() : "";

  // Beneficiary contact. Required when the audience means "for someone else",
  // otherwise ignored.
  const kind = beneficiaryKindFor(answers.audience);
  let bene: BeneficiaryInput | undefined;
  if (kind) {
    const v = validateBeneficiary(beneficiary?.name, beneficiary?.phone);
    if (!v)
      return {
        ok: false,
        error: "أدخل اسم من تحميه لإكمال إعداد حمايته.",
      };
    bene = v;
  }

  // The label this profile will carry (explicit name → beneficiary → owner).
  const label = name || bene?.name || user.name;

  // A signed-in person must not reuse a profile name they already created.
  const existing = await listProfileNames(user.id);
  if (existing.some((n) => n.toLowerCase() === label.toLowerCase()))
    return {
      ok: false,
      error: `لديك ملف باسم «${label}» بالفعل. اختر اسمًا مختلفًا.`,
    };

  const res = await provisionAndLink(answers, user, name || undefined, bene);
  // NextDNS couldn't create the profile (API down) — do not proceed to setup on
  // a resolver that won't enforce their choices; ask them to retry later.
  if (res.profileError)
    return {
      ok: false,
      error: "تعذّر تجهيز حمايتك الآن. حدث خطأ ما، برجاء المحاولة مرة أخرى لاحقًا.",
    };
  return { ok: true, token: res.token, assessmentId: res.assessmentId };
}

/**
 * Mark an assessment as activated (the person completed setup). Best-effort:
 * used to power activation-rate analytics in the admin panel.
 */
export async function recordActivation(id: unknown): Promise<{ ok: boolean }> {
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/i.test(id)) return { ok: false };
  const db = getDb();
  if (!db) return { ok: false };
  try {
    await db.assessment.update({ where: { id }, data: { activated: true } });
    return { ok: true };
  } catch {
    return { ok: false };
  }
}

/**
 * Poll a profile's NextDNS heartbeat during activation: has the just-configured
 * device started resolving queries yet? The activation screen calls this every few
 * seconds to auto-detect the moment protection goes live.
 *
 * `ok:false` means we genuinely can't measure (not signed in, no NextDNS profile,
 * or no API key) — the screen then falls back to the manual self-check.
 */
export async function checkActivation(rawToken: unknown): Promise<ActivationCheck> {
  const idle: ActivationCheck = {
    ok: false,
    activated: false,
    queries: 0,
    blocked: 0,
    devices: [],
  };

  const user = await getCurrentUser();
  if (!user) return idle;

  const answers = decodeAnswers(typeof rawToken === "string" ? rawToken : null);
  const id = answers?.nextDnsId;
  if (!id) return idle;

  const snap = await getActivationSnapshot(id);
  if (!snap) return idle; // no key / unreachable → caller uses the manual check

  return {
    ok: true,
    // Either real traffic or an identified device resolving through the profile
    // is proof the setup landed on this device.
    activated: snap.queries > 0 || snap.devices.length > 0,
    queries: snap.queries,
    blocked: snap.blocked,
    devices: snap.devices.map((d) => ({
      name: d.name,
      model: d.model,
      queries: d.queries,
    })),
  };
}

/** Payload for a guided-activation ("help me") request. */
export interface GuidedRequestInput {
  name: string;
  phone: string;
  email?: string;
  country?: string;
  router?: string;
  preferredTime?: string;
  devices?: string[];
  recommendedId?: string;
  assessmentId?: string;
}

const HELP_NOT_SAVED = "لم يصلنا طلبك بسبب مشكلة عندنا. انتظر دقيقة ثم أرسله مرة أخرى.";

/**
 * Submit a request for a human to complete the setup. It says "received" only
 * when it was really saved: otherwise the person waits for a call nobody will make.
 */
export async function requestGuidedHelp(
  input: GuidedRequestInput,
): Promise<{ ok: boolean; persisted: boolean; error?: string }> {
  // Signed-in people are identified by their session, never the form payload.
  const sessionUser = await getCurrentUser();
  const name = (sessionUser?.name || String(input?.name ?? "")).trim();
  const phone = (sessionUser?.phone || String(input?.phone ?? "")).trim();

  if (name.length < 2) return { ok: false, persisted: false, error: "الاسم مطلوب" };
  if (phone.replace(/\D/g, "").length < 6)
    return { ok: false, persisted: false, error: "رقم هاتف صحيح مطلوب" };

  const known = new Set(PROVIDERS.map((p) => p.id));
  const db = getDb();
  if (!db) return { ok: false, persisted: false, error: HELP_NOT_SAVED };

  try {
    await db.guidedRequest.create({
      data: {
        name,
        phone,
        email: input.email?.trim() || null,
        country: input.country?.trim() || null,
        router: input.router?.trim() || null,
        preferredTime: input.preferredTime?.trim() || null,
        devices: Array.isArray(input.devices) ? input.devices.map(String) : [],
        recommendedId:
          input.recommendedId && known.has(input.recommendedId)
            ? input.recommendedId
            : null,
      },
    });
    return { ok: true, persisted: true };
  } catch (e) {
    console.error("requestGuidedHelp: saving failed", e instanceof Error ? e.message : e);
    return { ok: false, persisted: false, error: HELP_NOT_SAVED };
  }
}
