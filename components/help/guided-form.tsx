"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Headset,
  Laptop,
  Loader2,
  Monitor,
  Router,
  ShieldCheck,
  Smartphone,
  TabletSmartphone,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { ButtonLink } from "@/components/ui/button";
import { PhoneInput } from "@/components/ui/phone-input";
import { requestGuidedHelp } from "@/app/actions";

const TIMES = [
  { value: "asap", label: "في أقرب وقت" },
  { value: "morning", label: "صباحًا (٩–١٢)" },
  { value: "noon", label: "ظهرًا (١٢–٣)" },
  { value: "afternoon", label: "عصرًا (٣–٦)" },
  { value: "evening", label: "مساءً (٦–٩)" },
  { value: "night", label: "ليلًا (٩–١١)" },
];

const DEVICE_OPTIONS: { value: string; label: string; icon: LucideIcon }[] = [
  { value: "router", label: "الراوتر", icon: Router },
  { value: "windows", label: "ويندوز", icon: Monitor },
  { value: "mac", label: "ماك", icon: Laptop },
  { value: "android", label: "أندرويد", icon: Smartphone },
  { value: "iphone", label: "آيفون / آيباد", icon: TabletSmartphone },
];

const DEVICE_LABELS: Record<string, string> = Object.fromEntries(
  DEVICE_OPTIONS.map((d) => [d.value, d.label]),
);

export function GuidedForm({
  recommendedId,
  devices,
  user,
}: {
  recommendedId?: string;
  devices: string[];
  user?: { name: string; phone: string } | null;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [preferredTime, setPreferredTime] = useState("");

  // If the assessment already told us the devices, we just forward them.
  // Otherwise we ask the person to pick them here.
  const askDevices = devices.length === 0;
  const [selectedDevices, setSelectedDevices] = useState<string[]>([]);

  function toggleDevice(value: string) {
    setSelectedDevices((prev) =>
      prev.includes(value)
        ? prev.filter((d) => d !== value)
        : [...prev, value],
    );
  }

  function onSubmit(formData: FormData) {
    setError(null);
    const chosenDevices = askDevices ? selectedDevices : devices;
    if (askDevices && chosenDevices.length === 0) {
      setError("اختر جهازًا واحدًا على الأقل تريد حمايته.");
      return;
    }
    startTransition(async () => {
      const res = await requestGuidedHelp({
        // Signed-in people are identified by their session, not the form.
        name: user?.name ?? String(formData.get("name") ?? ""),
        phone: user?.phone ?? String(formData.get("phone") ?? ""),
        preferredTime,
        devices: chosenDevices,
        recommendedId,
      });
      if (res.ok) setDone(true);
      else setError(res.error ?? "تعذّر إرسال الطلب. حاول مرة أخرى.");
    });
  }

  if (done) return <SuccessScreen />;

  return (
    <div className="min-h-dvh bg-aurora">
      <header className="border-b border-white/40 glass">
        <div className="mx-auto flex h-16 max-w-2xl items-center justify-between px-4 sm:px-6">
          <Logo />
          <Link
            href="/"
            className="rounded-full px-4 py-2 text-sm font-bold text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
          >
            الرئيسية
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-20 pt-6 sm:px-6 sm:pb-24 sm:pt-10">
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-mint-100 px-4 py-1.5 text-sm font-bold text-mint-700">
            <Headset className="size-4" />
            التفعيل الموجّه
          </span>
          <h1 className="mt-3 text-2xl font-extrabold text-brand-800 sm:mt-4 sm:text-4xl">
            دعنا نتولّى الأمر عنك
          </h1>
          <p className="mx-auto mt-2 max-w-md text-base text-ink-500 sm:mt-3 sm:text-lg">
            اترك بياناتك وسيتواصل معك فريقنا ليكمل إعداد الحماية نيابةً عنك — دون
            أي عناء تقني.
          </p>
        </div>

        <form
          action={onSubmit}
          className="mt-6 space-y-5 rounded-3xl border border-border bg-white p-5 shadow-soft sm:mt-8 sm:p-8"
        >
          {user ? (
            <div className="rounded-2xl bg-surface-muted px-4 py-3 text-sm">
              <span className="font-bold text-brand-700">مرحبًا {user.name}</span>
              <span className="text-ink-500">
                {" "}
                — سنتواصل معك على {user.phone}
              </span>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                name="name"
                label="الاسم"
                required
                placeholder="اسمك الكريم"
              />
              <PhoneInput
                name="phone"
                label="رقم الهاتف"
                required
                className="min-w-0"
              />
            </div>
          )}

          {askDevices ? (
            <fieldset className="min-w-0">
              <legend className="mb-1.5 block text-sm font-bold text-brand-700">
                الأجهزة التي تريد حمايتها
                <span className="text-danger"> *</span>
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DEVICE_OPTIONS.map((d) => {
                  const active = selectedDevices.includes(d.value);
                  const Icon = d.icon;
                  return (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => toggleDevice(d.value)}
                      aria-pressed={active}
                      className={
                        "flex min-w-0 items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-all " +
                        (active
                          ? "border-teal-400 bg-teal-50 text-teal-700"
                          : "border-border bg-white text-ink-500 hover:border-brand-200")
                      }
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="truncate">{d.label}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ) : (
            <div className="min-w-0">
              <span className="mb-1.5 block text-sm font-bold text-brand-700">
                الأجهزة التي سنحميها
              </span>
              <div className="flex flex-wrap gap-2">
                {devices.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3 py-1 text-sm font-bold text-mint-700"
                  >
                    <CheckCircle2 className="size-3.5" />
                    {DEVICE_LABELS[d] ?? d}
                  </span>
                ))}
              </div>
            </div>
          )}

          <fieldset className="min-w-0">
            <legend className="mb-1.5 block text-sm font-bold text-brand-700">
              وقت التواصل المفضّل
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TIMES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setPreferredTime(t.value)}
                  aria-pressed={preferredTime === t.value}
                  className={
                    "min-w-0 truncate rounded-xl border-2 px-3 py-2.5 text-sm font-bold transition-all " +
                    (preferredTime === t.value
                      ? "border-teal-400 bg-teal-50 text-teal-700"
                      : "border-border bg-white text-ink-500 hover:border-brand-200")
                  }
                >
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          {error && (
            <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-7 py-3.5 font-bold text-white shadow-soft transition-all hover:bg-brand-600 hover:shadow-card active:scale-[0.98] disabled:opacity-60"
          >
            {pending ? (
              <>
                <Loader2 className="size-5 animate-spin" />
                جارٍ الإرسال…
              </>
            ) : (
              <>
                <ShieldCheck className="size-5" />
                أرسل طلب المساعدة
              </>
            )}
          </button>
          <p className="text-center text-xs text-ink-400">
            بياناتك تُستخدم للتواصل معك فقط. نحترم خصوصيتك ولا نشاركها مع أحد.
          </p>
        </form>
      </main>
    </div>
  );
}

function Field({
  name,
  label,
  required,
  type = "text",
  placeholder,
  dir,
}: {
  name: string;
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  dir?: "ltr" | "rtl";
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="mb-1.5 block text-sm font-bold text-brand-700">
        {label}
        {required && <span className="text-danger"> *</span>}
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

function SuccessScreen() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <div className="flex size-20 items-center justify-center rounded-3xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-lift">
        <CheckCircle2 className="size-10" />
      </div>
      <h1 className="mt-6 text-2xl font-extrabold text-brand-800 sm:mt-8 sm:text-3xl">
        تم استلام طلبك بنجاح
      </h1>
      <p className="mx-auto mt-3 max-w-md text-base text-ink-500 sm:text-lg">
        سيتواصل معك أحد أفراد فريقنا في أقرب وقت لإكمال إعداد الحماية معك خطوة
        بخطوة. أنت في أيدٍ أمينة.
      </p>
      <div className="mt-8">
        <ButtonLink href="/" size="lg" className="group">
          العودة للرئيسية
          <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
        </ButtonLink>
      </div>
    </div>
  );
}
