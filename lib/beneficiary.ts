/**
 * "Protecting someone else" — the beneficiary a person can set protection up for
 * (an individual, or the responsible person of another family). Driven by the
 * audience they pick in the questionnaire.
 *
 * Pure and client-safe (no server imports): the auth/profile forms use the
 * kind + validator + reassurance copy, and the server actions reuse the
 * validator on the untrusted form input.
 */

import type { Audience } from "./types";

export interface BeneficiaryInput {
  name: string;
  phone: string;
}

/** Whom a profile is being set up for, when it's not the account owner. */
export type BeneficiaryKind = "person" | "family";

/**
 * Does this audience mean the protection is for someone else — and if so, is it
 * an individual or another family? Returns null when it's for the owner.
 */
export function beneficiaryKindFor(
  audience: Audience | undefined,
): BeneficiaryKind | null {
  if (audience === "someone_else") return "person";
  if (audience === "another_family") return "family";
  return null;
}

/** Set up for a child or a teenager, so the responsible person is their parent. */
export const isGuardianAudience = (audience: Audience | undefined) => audience === "child" || audience === "teen";

/**
 * Validate + normalize an untrusted name/phone pair. The NAME is required; the
 * phone is optional (kept only when it looks like a real number) — so a parent is
 * never blocked from protecting someone just because they don't have their number
 * handy. Returns null only when the name is missing.
 */
export function validateBeneficiary(
  name: unknown,
  phone: unknown,
): BeneficiaryInput | null {
  const n = String(name ?? "").trim();
  if (n.length < 2) return null;
  const p = String(phone ?? "").trim();
  const digits = p.replace(/\D/g, "");
  return { name: n.slice(0, 80), phone: digits.length >= 6 ? p.slice(0, 30) : "" };
}

/** Per-kind field wording for the contact form. */
export const BENEFICIARY_COPY: Record<
  BeneficiaryKind,
  { title: string; nameLabel: string; phoneLabel: string; namePlaceholder: string }
> = {
  person: {
    title: "بيانات الشخص الذي تحميه",
    nameLabel: "الاسم الكامل للشخص",
    phoneLabel: "رقم هاتفه (اختياري)",
    namePlaceholder: "مثال: أحمد محمد",
  },
  family: {
    title: "بيانات العائلة الأخرى",
    nameLabel: "الاسم الكامل للمسؤول عن العائلة",
    phoneLabel: "رقم هاتف المسؤول (اختياري)",
    namePlaceholder: "مثال: أبو أحمد",
  },
};

/**
 * Reassuring, honest reason we ask for the phone — shown under the fields so it
 * feels caring, not intrusive. The phone is optional; this explains its value.
 */
export const BENEFICIARY_NOTE =
  "الرقم اختياري، لكنه يساعدنا: إن ظهر تحديث مهمّ أو خلل قد يُضعف الحماية، نتواصل معك أو معه مباشرةً لإصلاحه بسرعة. لن نستخدم الرقم إلا لهذا الغرض.";
