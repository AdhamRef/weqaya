"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Laptop,
  Loader2,
  Monitor,
  Router,
  Smartphone,
  TabletSmartphone,
  type LucideIcon,
} from "lucide-react";
import { PageHeader, Panel, PhoneText, Pill, btn, field } from "@/components/app-ui/kit";
import { ShieldFace } from "@/components/ui/shield-face";
import { PhoneInput } from "@/components/ui/phone-input";
import { requestGuidedHelp } from "@/app/actions";
import { cn } from "@/lib/utils";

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
  previous,
}: {
  recommendedId?: string;
  devices: string[];
  user?: { name: string; phone: string } | null;
  /** Their last request, shown above the form. */
  previous?: React.ReactNode;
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
      }).catch(() => ({ ok: false, error: "تعذّر الإرسال. تأكد من اتصالك بالإنترنت وحاول مرة أخرى." }));
      if (res.ok) setDone(true);
      else setError(res.error ?? "تعذّر إرسال الطلب. حاول مرة أخرى.");
    });
  }

  if (done) return <Sent signedIn={Boolean(user)} />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="نركّب الحماية معك" desc="اختر أجهزتك والوقت المناسب، ونتواصل معك لنكمل التركيب خطوة بخطوة." />

      {previous && <div className="mb-5">{previous}</div>}

      <form action={onSubmit}>
        <Panel>
          <div className="space-y-7">
            {user ? (
              <p className="leading-7 text-ink-700">
                <span className="font-extrabold text-brand-800">{user.name}</span>، سنتواصل معك على{" "}
                <PhoneText phone={user.phone} className="text-base font-bold text-brand-800" />
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <label htmlFor="name" className="mb-1.5 block text-sm font-bold text-brand-700">
                    الاسم<span className="text-danger"> *</span>
                  </label>
                  <input id="name" name="name" required autoComplete="name" className={cn(field, "min-h-12")} />
                </div>
                <PhoneInput name="phone" label="رقم الهاتف" required className="min-w-0" />
              </div>
            )}

            {askDevices ? (
              <fieldset className="min-w-0">
                <legend className="font-extrabold text-brand-800">
                  أي جهاز تريد حمايته؟
                  <span className="ms-2 text-sm font-normal text-ink-600">يمكنك اختيار أكثر من جهاز</span>
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {DEVICE_OPTIONS.map((d) => (
                    <Choice key={d.value} icon={d.icon} active={selectedDevices.includes(d.value)} onClick={() => toggleDevice(d.value)}>
                      {d.label}
                    </Choice>
                  ))}
                </div>
              </fieldset>
            ) : (
              <div className="min-w-0">
                <p className="font-extrabold text-brand-800">الأجهزة التي سنحميها</p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {devices.map((d) => (
                    <Pill key={d} tone="good" dot={false}>
                      {DEVICE_LABELS[d] ?? d}
                    </Pill>
                  ))}
                </div>
              </div>
            )}

            <fieldset className="min-w-0">
              <legend className="font-extrabold text-brand-800">
                متى نتواصل معك؟
                <span className="ms-2 text-sm font-normal text-ink-600">اختياري</span>
              </legend>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {TIMES.map((t) => (
                  <Choice key={t.value} active={preferredTime === t.value} onClick={() => setPreferredTime(t.value)}>
                    {t.label}
                  </Choice>
                ))}
              </div>
            </fieldset>

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold leading-6 text-red-700">
                {error}
              </p>
            )}

            <div>
              <button type="submit" disabled={pending} className={btn("primary", "min-h-12 w-full text-base sm:w-auto sm:px-10")}>
                {pending && <Loader2 className="size-5 animate-spin" />}
                {pending ? "جارٍ الإرسال" : "أرسل الطلب"}
              </button>
              <p className="mt-3 text-sm leading-6 text-ink-600">نستخدم بياناتك للتواصل معك فقط، ولا نشاركها مع أحد.</p>
            </div>
          </div>
        </Panel>
      </form>

      <p className="mt-5 text-sm text-ink-600">
        عندك سؤال سريع؟{" "}
        <Link href="/#faq" className="inline-flex min-h-11 items-center font-bold text-brand-600 underline underline-offset-4 hover:text-brand-800">
          الأسئلة الشائعة
        </Link>
      </p>
    </div>
  );
}

function Choice({ icon: Icon, active, onClick, children }: { icon?: LucideIcon; active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex min-h-12 min-w-0 items-center gap-2 rounded-xl border px-3 text-start text-sm font-bold transition-colors",
        active ? "border-brand-500! bg-brand-50 text-brand-800 ring-1 ring-brand-500" : "border-ink-300! bg-white text-ink-700 hover:border-brand-300",
      )}
    >
      {Icon && <Icon className="size-4.5 shrink-0 text-ink-500" />}
      <span className="min-w-0 flex-1">{children}</span>
      {active && <Check className="size-4 shrink-0" strokeWidth={3} />}
    </button>
  );
}

function Sent({ signedIn }: { signedIn: boolean }) {
  return (
    <div role="status" className="mx-auto flex max-w-lg flex-col items-center rounded-4xl bg-white px-6 py-12 text-center shadow-card sm:px-10 sm:py-16">
      <ShieldFace mood="wink" className="h-auto w-24" />
      <h1 className="mt-6 text-2xl font-extrabold text-brand-800 sm:text-3xl">وصلنا طلبك</h1>
      <p className="mt-2 leading-7 text-ink-600">سيتواصل معك أحد أفراد فريقنا لإكمال التركيب معك خطوة بخطوة.</p>
      <Link href={signedIn ? "/dashboard" : "/"} className={btn("primary", "mt-7")}>
        {signedIn ? "ارجع إلى حماياتي" : "ارجع إلى الرئيسية"}
        <ArrowLeft className="size-4.5" />
      </Link>
    </div>
  );
}
