"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  ShieldCheck,
  Lock,
  Zap,
} from "lucide-react";
import { City } from "@/components/scene/city";
import { Stars } from "@/components/scene/stars";
import { LogoMark } from "@/components/ui/logo";
import { PhoneInput } from "@/components/ui/phone-input";
import { registerUser, loginUser } from "@/lib/auth-actions";
import { decodeAnswers } from "@/lib/answers";
import { HEARD_FROM } from "@/lib/marketing";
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
    { icon: Zap, text: "نرشدك لتركيب الحماية بعد إنشاء الحساب" },
    { icon: ShieldCheck, text: "إعداداتك محفوظة وجاهزة للتطبيق" },
    { icon: Lock, text: "مجاني كله، وبدون بطاقة بنكية" },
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
    ? "اختياراتك محفوظة. أنشئ حسابك لنبدأ التركيب معك."
    : isRegister
      ? "لأولادك، ولك. حساب واحد يتابع حماية بيتك كله."
      : "تابع حمايتك وحماية أهلك من مكان واحد.";

  return (
    <div className="flex min-h-dvh flex-col lg:grid lg:grid-cols-2">
      {/* ── Brand side — carries the message ─────────────── */}
      <aside className="relative isolate flex flex-col overflow-hidden bg-linear-to-b from-brand-950 to-teal-800 px-6 pt-6 text-white sm:px-10 lg:px-14 lg:pt-10 xl:px-20">
        <Stars className="inset-x-0 top-0 h-24 w-full opacity-80 lg:h-36" />
        <Link href="/" aria-label="وقاية، الصفحة الرئيسية" className="relative inline-flex min-h-11 items-center gap-2.5 self-start rounded-xl">
          <LogoMark className="h-10" />
          <span className="text-2xl font-extrabold">وقاية</span>
        </Link>
        <div className="animate-fade-up relative w-full max-w-lg py-6 lg:my-auto lg:py-10">

          <h1 className="text-balance text-3xl font-extrabold leading-snug sm:text-5xl sm:leading-snug lg:text-6xl lg:leading-snug">
            {hero}
          </h1>

          <p className="mt-2 max-w-md text-pretty leading-8 text-brand-100 sm:mt-4 sm:text-lg sm:leading-9">
            {heroSub}
          </p>

          {fromQuiz && summary.length > 0 && (
            <div className="mt-5 flex flex-wrap gap-x-8 gap-y-2">
              {summary.map((s) => (
                <div
                  key={s.label}
                  className="flex items-baseline gap-2"
                >
                  <div className="text-3xl font-extrabold text-mint-200">
                    {s.value.toLocaleString("ar-EG")}
                  </div>
                  <div className="font-bold text-brand-100">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          )}

          {fromQuiz && (
            <ul className="mt-7 hidden space-y-3 lg:block">
              {perks.map((p) => (
                <li
                  key={p.text}
                  className="flex items-center gap-3 text-lg text-brand-50"
                >
                  <p.icon className="size-5 shrink-0 text-mint-200" />
                  {p.text}
                </li>
              ))}
            </ul>
          )}
        </div>
        <City className="-mx-6 h-24 w-[calc(100%+3rem)] max-w-none shrink-0 sm:-mx-10 sm:h-36 sm:w-[calc(100%+5rem)] lg:-mx-14 lg:h-52 lg:w-[calc(100%+7rem)] xl:-mx-20 xl:w-[calc(100%+10rem)]" />
      </aside>

      {/* ── Form side ────────────────────────────────────── */}
      <div className="flex flex-1 flex-col justify-center bg-white px-6 py-8 sm:px-10 sm:py-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          {/* On phones the sky above already says this. */}
          <h2 className="hidden text-3xl font-extrabold text-brand-800 lg:block">
            {fromQuiz
              ? "سجّل لتفعيل حمايتك"
              : isRegister
                ? "أنشئ حسابك"
                : "تسجيل الدخول"}
          </h2>
          <p className="mt-1.5 hidden leading-7 text-ink-600 lg:block">
            {fromQuiz
              ? "أدخل بياناتك، ثم نبدأ التركيب معك خطوة بخطوة."
              : isRegister
                ? "أدخل بياناتك لتبدأ حمايتك."
                : "أدخل بياناتك لمتابعة حمايتك."}
          </p>

          <form action={onSubmit} className="space-y-4 lg:mt-7">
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
              label={isRegister ? "كلمة مرور جديدة (٨ أحرف على الأقل)" : "كلمة المرور"}
              type="password"
              dir="ltr"
              placeholder="••••••••"
              required
            />

            {isRegister && (
              <div>
                <label htmlFor="heardFrom" className="mb-1.5 block text-sm font-bold text-brand-700">
                  كيف عرفت وقاية؟ (اختياري)
                </label>
                <select
                  id="heardFrom"
                  name="heardFrom"
                  defaultValue=""
                  className="min-h-13 w-full rounded-xl border-2 border-border bg-surface-muted px-4 text-brand-800 outline-none transition-colors focus:border-teal-400 focus:bg-white"
                >
                  <option value="">اختر إجابة</option>
                  {Object.entries(HEARD_FROM).map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            )}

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
              className="inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand-500 px-6 text-[1.0625rem] font-bold text-white transition-all hover:bg-brand-600 active:scale-[0.98] disabled:opacity-60"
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
              <p className="flex items-center justify-center gap-1.5 text-center text-sm font-bold text-ink-600">
                <Lock className="size-4" />
                مجاني، وبدون بطاقة بنكية
              </p>
            )}
          </form>

          <p className="mt-5 text-center text-ink-600">
            {isRegister ? "لديك حساب بالفعل؟ " : "ليس لديك حساب؟ "}
            <Link
              href={
                (isRegister ? "/login" : "/register") +
                (answersToken ? `?a=${answersToken}` : "")
              }
              className="inline-flex min-h-11 items-center font-bold text-brand-600 underline underline-offset-4 hover:text-teal-700"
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
