"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2, ShieldCheck, Sparkles, Gift, Check } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { registerUser, loginUser } from "@/lib/auth-actions";
import { decodeAnswers } from "@/lib/answers";
import { beneficiaryKindFor } from "@/lib/beneficiary";
import {
  BeneficiarySection,
  beneficiaryReady,
  emptyBeneficiary,
  type BeneficiaryValue,
} from "@/components/auth/beneficiary-section";

export function AuthForm({
  mode,
  answersToken,
}: {
  mode: "login" | "register";
  answersToken?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [bene, setBene] = useState<BeneficiaryValue>(emptyBeneficiary);
  const isRegister = mode === "register";
  // True when the person arrived here straight from finishing the quiz.
  const fromQuiz = Boolean(answersToken);
  // When the quiz audience means "for someone else", offer to capture a contact.
  const beneKind = answersToken
    ? beneficiaryKindFor(decodeAnswers(answersToken)?.audience)
    : null;

  function onSubmit(formData: FormData) {
    setError(null);
    // Carry the finished assessment so the account is created *with* it —
    // profile, answers, and recommendation all linked from the first moment.
    if (answersToken) formData.set("answers", answersToken);

    // "Someone else" contact — required when protecting another person/family.
    if (beneKind) {
      if (!beneficiaryReady(bene)) {
        setError("أدخل اسم ورقم من تحميه لإكمال إعداد حمايته.");
        return;
      }
      formData.set("beneficiaryName", bene.name.trim());
      formData.set("beneficiaryPhone", bene.phone.trim());
    }

    startTransition(async () => {
      const res = isRegister
        ? await registerUser(formData)
        : await loginUser(formData);
      if (res.ok) {
        if (res.token) {
          // Stash the saved assessment id so activation can mark it complete.
          try {
            if (res.assessmentId)
              window.sessionStorage.setItem("weqaya:aid", res.assessmentId);
          } catch {
            /* sessionStorage unavailable — harmless */
          }
          router.replace(`/activate?a=${res.token}`);
        } else {
          router.push("/dashboard");
        }
        router.refresh();
      } else {
        setError(res.error ?? "حدث خطأ ما.");
      }
    });
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>

        <div className="rounded-3xl border border-border bg-white p-8 shadow-card">
          {fromQuiz ? (
            <div className="animate-fade-up text-center">
              <div className="relative mx-auto flex size-16 items-center justify-center">
                <span className="absolute inset-0 rounded-2xl bg-mint-300/40 animate-pulse-ring" />
                <span className="relative flex size-16 items-center justify-center rounded-2xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-glow">
                  <ShieldCheck className="size-8" />
                </span>
              </div>
              <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
                <Sparkles className="size-3.5" />
                توصيتك جاهزة
              </span>
              <h1 className="mt-3 text-2xl font-extrabold leading-snug text-brand-800">
                {isRegister ? (
                  <>
                    خطوة واحدة، و<span className="text-gradient">حمايتك تبدأ</span> 🎉
                  </>
                ) : (
                  <>
                    سجّل دخولك و<span className="text-gradient">أكمل حمايتك</span>
                  </>
                )}
              </h1>
              <p className="mt-2 text-sm leading-6 text-ink-500">
                {isRegister
                  ? "أنشئ حسابك المجاني لنجهّز ملف حمايتك المخصّص، ونحفظ توصيتك وإعداداتك — أقل من دقيقة."
                  : "سجّل الدخول لربط توصيتك وملف حمايتك بحسابك."}
              </p>

              {isRegister && (
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  {[
                    { icon: Gift, label: "مجاني بالكامل" },
                    { icon: ShieldCheck, label: "ملف حماية مخصّص" },
                    { icon: Check, label: "توصيتك محفوظة" },
                  ].map((b) => (
                    <span
                      key={b.label}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-muted px-3 py-1 text-xs font-bold text-ink-600"
                    >
                      <b.icon className="size-3.5 text-teal-500" />
                      {b.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              <h1 className="text-center text-2xl font-extrabold text-brand-800">
                {isRegister ? "أنشئ حسابك المجاني" : "مرحبًا بعودتك"}
              </h1>
              <p className="mt-2 text-center text-sm text-ink-500">
                {isRegister
                  ? "احفظ حمايتك، وتابع حالتها، وتلقّ نصائح دورية."
                  : "سجّل الدخول لمتابعة حماية عائلتك."}
              </p>
            </>
          )}

          <form action={onSubmit} className="mt-7 space-y-4">
            {isRegister && (
              <Input name="name" label="الاسم" placeholder="اسمك الكريم" required />
            )}
            <Input
              name="email"
              label="البريد الإلكتروني"
              type="email"
              dir="ltr"
              placeholder="you@example.com"
              required
            />
            <Input
              name="password"
              label="كلمة المرور"
              type="password"
              dir="ltr"
              placeholder={isRegister ? "٨ أحرف على الأقل" : "••••••••"}
              required
            />

            {fromQuiz && beneKind && (
              <BeneficiarySection kind={beneKind} value={bene} onChange={setBene} />
            )}

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="inline-flex cursor-pointer w-full items-center justify-center gap-2 rounded-full bg-mint-500 px-6 py-3.5 font-bold text-white shadow-soft transition-all hover:bg-mint-600 hover:shadow-card active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <ShieldCheck className="size-5" />
              )}
              {fromQuiz
                ? isRegister
                  ? "ابدأ الحماية الآن"
                  : "ابدأ الحماية الآن"
                : isRegister
                  ? "إنشاء الحساب"
                  : "تسجيل الدخول"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-ink-500">
          {isRegister ? "لديك حساب بالفعل؟ " : "ليس لديك حساب؟ "}
          <Link
            href={
              (isRegister ? "/login" : "/register") +
              (answersToken ? `?a=${answersToken}` : "")
            }
            className="font-bold text-brand-600 hover:text-brand-700"
          >
            {isRegister ? "سجّل الدخول" : "أنشئ حسابًا"}
          </Link>
        </p>
      </div>
    </div>
  );
}

function Input({
  name,
  label,
  type = "text",
  placeholder,
  required,
  dir,
}: {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-bold text-brand-700">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        dir={dir}
        placeholder={placeholder}
        className="w-full rounded-xl border-2 border-border bg-surface-muted px-4 py-3 text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
      />
    </div>
  );
}
