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

/** Validate + normalize an untrusted name/phone pair, or null if incomplete. */
export function validateBeneficiary(
  name: unknown,
  phone: unknown,
): BeneficiaryInput | null {
  const n = String(name ?? "").trim();
  const p = String(phone ?? "").trim();
  if (n.length < 2) return null;
  if (p.replace(/\D/g, "").length < 6) return null;
  return { name: n.slice(0, 80), phone: p.slice(0, 30) };
}

/** Per-kind field wording for the contact form. */
export const BENEFICIARY_COPY: Record<
  BeneficiaryKind,
  { title: string; nameLabel: string; phoneLabel: string; namePlaceholder: string }
> = {
  person: {
    title: "بيانات الشخص الذي تحميه",
    nameLabel: "الاسم الكامل للشخص",
    phoneLabel: "رقم هاتفه",
    namePlaceholder: "مثال: أحمد محمد",
  },
  family: {
    title: "بيانات العائلة الأخرى",
    nameLabel: "الاسم الكامل للمسؤول عن العائلة",
    phoneLabel: "رقم هاتف المسؤول",
    namePlaceholder: "مثال: أبو أحمد",
  },
};

/**
 * Reassuring, honest reason we ask for the name + phone — shown under the fields
 * so it feels caring, not intrusive.
 */
export const BENEFICIARY_NOTE =
  "نطلب الاسم والرقم لسبب واحد يخصّه: إن ظهر تحديث مهمّ أو خلل قد يُضعف الحماية، نتواصل معك أو معه مباشرةً لإصلاحه بسرعة — حتى تبقى الحماية فعّالة في أي وقت. لن نستخدم الرقم إلا لهذا الغرض، وبدونه قد لا نصل إليه وقت الحاجة.";
