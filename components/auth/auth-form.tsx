"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  ShieldCheck,
  Sparkles,
  Lock,
  Clock,
  Zap,
} from "lucide-react";
import { LogoMark } from "@/components/ui/logo";
import { PhoneInput } from "@/components/ui/phone-input";
import { registerUser, loginUser } from "@/lib/auth-actions";
import { decodeAnswers } from "@/lib/answers";
import { beneficiaryKindFor, isGuardianAudience } from "@/lib/beneficiary";
import {
  BeneficiarySection,
  beneficiaryReady,
  emptyBeneficiary,
  type BeneficiaryValue,
} from "@/components/auth/beneficiary-section";

export function AuthForm({
  mode,
  answersToken,
  next,
}: {
  mode: "login" | "register";
  answersToken?: string;
  /** Same-site path to return to after login (validated by the page). */
  next?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [bene, setBene] = useState<BeneficiaryValue>(emptyBeneficiary);
  const isRegister = mode === "register";
  // True when the person arrived here straight from finishing the quiz.
  const fromQuiz = Boolean(answersToken);
  const answers = answersToken ? decodeAnswers(answersToken) : null;
  const beneKind = beneficiaryKindFor(answers?.audience);
  // The number we write to if protection stops: the parent's when it's for a child.
  const guardian = isRegister && isGuardianAudience(answers?.audience);

  // A quick snapshot of what the person just configured — shown on the brand side
  // so signing up reads as "save the protection I built", not a cold form.
  const summary = answers
    ? [
        { value: answers.block.length, label: "نوع محتوى محجوب" },
        { value: answers.devices.length, label: "جهاز محمي" },
      ].filter((s) => s.value > 0)
    : [];

  // Reassurance points for the post-quiz signup — short, concrete, anxiety-lowering.
  const perks = [
    { icon: Zap, text: "تُفعّل خلال ثوانٍ بعد إنشاء الحساب" },
    { icon: ShieldCheck, text: "إعداداتك محفوظة وجاهزة للتطبيق" },
    { icon: Lock, text: "مجاني تمامًا — بدون بطاقة ائتمان" },
  ];

  function onSubmit(formData: FormData) {
    setError(null);
    // Carry the finished assessment so the account is created *with* it.
    if (answersToken) formData.set("answers", answersToken);

    // Registration collects first + last name separately — join them into the
    // single `name` field the server expects.
    if (isRegister) {
      const first = String(formData.get("firstName") ?? "").trim();
      const last = String(formData.get("lastName") ?? "").trim();
      formData.set("name", `${first} ${last}`.replace(/\s+/g, " ").trim());
    }

    // "Someone else" contact — required when protecting another person/family.
    if (beneKind) {
      if (!beneficiaryReady(bene)) {
        setError("أدخل اسم من تحميه (والرقم اختياري) لإكمال إعداد حمايته.");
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
          try {
            if (res.assessmentId)
              window.sessionStorage.setItem("weqaya:aid", res.assessmentId);
          } catch {
            /* sessionStorage unavailable — harmless */
          }
          router.replace(`/activate?a=${res.token}`);
        } else {
          router.push(next ?? "/dashboard");
        }
        router.refresh();
      } else {
        setError(res.error ?? "حدث خطأ ما.");
      }
    });
  }

  // The dominant message on the brand side.
  const hero = fromQuiz
    ? "بقيت خطوة واحدة"
    : isRegister
      ? "أنشئ حسابك المجاني"
      : "مرحبًا بعودتك";

  const heroSub = fromQuiz
    ? "إعدادك جاهز — أنشئ حسابك المجاني لتفعيله خلال ثوانٍ."
    : isRegister
      ? "احفظ حمايتك وتابع حالتها في أي وقت."
      : "سجّل الدخول لمتابعة حماية عائلتك.";

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-2">
      {/* ── Brand side — carries the message ─────────────── */}
      <aside className="relative isolate flex flex-col justify-center overflow-hidden bg-linear-to-bl from-[#015591] to-teal-600 px-6 py-5 text-center text-white sm:px-10 sm:py-10 lg:px-16 lg:text-right">
        <div className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 size-80 rounded-full bg-mint-300/25 blur-3xl" />

        <div className="animate-fade-up relative mx-auto w-full max-w-md lg:mx-0">
          <Link
            href="/"
            aria-label="وقاية — الصفحة الرئيسية"
            className="inline-flex items-center gap-2.5"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-white/95 shadow-soft">
              <LogoMark className="h-5" />
            </span>
            <span className="text-xl font-extrabold tracking-tight text-white">
              وقاية
            </span>
          </Link>

          <h1 className="mt-2.5 text-balance text-2xl font-extrabold leading-[1.15] drop-shadow-sm sm:mt-3 sm:text-5xl sm:leading-[1.1] lg:text-6xl">
            {hero}
          </h1>

          <p className="mx-auto mt-2.5 max-w-md text-sm leading-6 text-mint-50 sm:mt-4 sm:text-lg sm:leading-8 lg:mx-0">
            {heroSub}
          </p>

          {fromQuiz && summary.length > 0 && (
            <div className="mt-5 grid grid-cols-3 gap-2 sm:mt-7 sm:gap-3">
              {summary.map((s) => (
                <div
                  key={s.label}
                  className="rounded-xl bg-white/10 px-2 py-2.5 text-center ring-1 ring-white/15 backdrop-blur-sm sm:rounded-2xl sm:px-3 sm:py-4"
                >
                  <div className="font-latin text-xl font-extrabold leading-none text-white sm:text-3xl">
                    {s.value}
                  </div>
                  <div className="mt-1 text-[10px] leading-tight text-mint-50 sm:mt-1.5 sm:text-xs">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {fromQuiz && (
            <ul className="mt-7 hidden space-y-2.5 lg:mx-0 lg:block lg:max-w-none">
              {perks.map((p) => (
                <li
                  key={p.text}
                  className="flex items-center justify-center gap-2.5 text-sm text-mint-50 sm:text-base lg:justify-end"
                >
                  {p.text}
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-white/15 ring-1 ring-white/20">
                    <p.icon className="size-3.5 text-white" strokeWidth={2.5} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* ── Form side ────────────────────────────────────── */}
      <div className="flex flex-1 flex-col justify-center bg-aurora px-6 py-6 sm:px-10 sm:py-8 lg:px-16">
        <div className="mx-auto w-full max-w-sm">
          {/* {fromQuiz && (
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3 py-1 text-xs font-bold text-mint-700">
              <Clock className="size-3.5" />
              أقل من دقيقة
            </span>
          )} */}
          <h2 className="text-2xl font-extrabold text-brand-800">
            {fromQuiz
              ? "سجّل لتفعيل حمايتك"
              : isRegister
                ? "أنشئ حسابك"
                : "تسجيل الدخول"}
          </h2>
          <p className="mt-1.5 text-sm text-ink-500">
            {fromQuiz
              ? "أنشئ حسابك المجاني وستُفعّل حمايتك مباشرةً."
              : isRegister
                ? "أدخل بياناتك لتفعيل الحماية الخاصة بك."
                : "أدخل بياناتك لمتابعة حمايتك."}
          </p>

          <form action={onSubmit} className="mt-6 space-y-3.5 sm:mt-7 sm:space-y-4">
            {guardian && <p className="font-bold leading-7 text-brand-800">اكتب بياناتك أنت، ولي الأمر، لا بيانات من تحميه.</p>}
            {isRegister && (
              <div className="grid grid-cols-2 gap-3">
                <Input name="firstName" label="الاسم الأول" placeholder="محمد" required />
                <Input name="lastName" label="اسم العائلة" placeholder="أحمد" required />
              </div>
            )}
            <div>
              <PhoneInput name="phone" label={guardian ? "رقم ولي الأمر" : isRegister ? "رقم موبايلك" : "رقم الهاتف"} required />
              {isRegister && (
                <p className="mt-1.5 text-sm leading-6 text-ink-600">
                  يفضَّل أن يكون عليه واتساب. قد نراسلك عليه لو توقفت الحماية، ولا نذكر أي موقع.
                </p>
              )}
            </div>
            <Input
              name="password"
              label={isRegister ? "كلمة مرور جديدة" : "كلمة المرور"}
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
              className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-mint-500 px-6 py-3.5 font-bold text-white shadow-soft transition-all hover:bg-mint-600 hover:shadow-card active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <ShieldCheck className="size-5" />
              )}
              {fromQuiz
                ? "فعّل حمايتي الآن"
                : isRegister
                  ? "إنشاء الحساب"
                  : "تسجيل الدخول"}
            </button>

            {fromQuiz && (
              <p className="flex items-center justify-center gap-1.5 text-center text-xs text-ink-400">
                <Lock className="size-3.5" />
                بياناتك آمنة — التفعيل فوري وبدون بطاقة ائتمان
              </p>
            )}
          </form>

          <p className="mt-5 text-center text-sm text-ink-500">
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
