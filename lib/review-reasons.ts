/**
 * Why someone asks to stop protection or delete their account. Client-safe.
 * The app shows the same choices (ui/settings/RequestForm.kt); the keys must match.
 */
export type ReviewKind = "stop" | "delete";

export const REASONS: Record<ReviewKind, Record<string, string>> = {
  stop: {
    blocked: "تطبيق أو موقع أحتاجه محجوب",
    internet: "الإنترنت بطيء أو لا يعمل",
    phone: "مشكلة في الموبايل أو البطارية",
    unneeded: "لم أعد أحتاج الحماية",
    other: "سبب آخر",
  },
  delete: {
    unused: "لم أعد أستخدم وقاية",
    privacy: "لا أريد أن تُحفظ بياناتي",
    duplicate: "عندي حساب آخر",
    unsuitable: "وقاية لا تناسبني",
    other: "سبب آخر",
  },
};

/** The reason on what the team started itself. Not in REASONS, so nobody can send it. */
export const TEAM = "team";

export const MAX_TEXT = 500;

export function isReviewKind(x: unknown): x is ReviewKind {
  return x === "stop" || x === "delete";
}
