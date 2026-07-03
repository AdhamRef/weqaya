"use server";

import { getDb } from "@/lib/prisma";
import { PROVIDERS } from "@/lib/providers";
import { getCurrentUser } from "@/lib/auth";
import { decodeAnswers } from "@/lib/answers";
import { provisionAndLink } from "@/lib/assessments";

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
): Promise<{ ok: boolean; token?: string; assessmentId?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false };

  const answers = decodeAnswers(typeof rawToken === "string" ? rawToken : null);
  if (!answers) return { ok: false };

  const name = typeof profileName === "string" ? profileName : undefined;
  const res = await provisionAndLink(answers, user, name);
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

/**
 * Submit a request for a human to complete the setup. Validated, then
 * persisted best-effort. Returns ok:true even without a DB so the user still
 * gets a confirmation — the vision's promise is that no one is left stuck.
 */
export async function requestGuidedHelp(
  input: GuidedRequestInput,
): Promise<{ ok: boolean; persisted: boolean; error?: string }> {
  const name = String(input?.name ?? "").trim();
  const phone = String(input?.phone ?? "").trim();

  if (name.length < 2) return { ok: false, persisted: false, error: "الاسم مطلوب" };
  if (phone.replace(/\D/g, "").length < 6)
    return { ok: false, persisted: false, error: "رقم هاتف صحيح مطلوب" };

  const known = new Set(PROVIDERS.map((p) => p.id));
  const db = getDb();
  if (!db) return { ok: true, persisted: false };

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
  } catch {
    // Persistence failed but we never leave the user stuck.
    return { ok: true, persisted: false };
  }
}
