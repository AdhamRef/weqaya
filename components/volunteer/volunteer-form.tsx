"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { volunteer } from "@/app/volunteer/actions";
import { PageHeader, Panel, PhoneText, btn, field } from "@/components/app-ui/kit";
import { ShieldFace } from "@/components/ui/shield-face";
import { PhoneInput } from "@/components/ui/phone-input";
import { WAY_ICONS } from "@/components/volunteer/way-icons";
import { MAX_NOTE, WAYS } from "@/lib/volunteer-ways";
import { cn } from "@/lib/utils";

export function VolunteerForm({ user, first }: { user: { name: string; phone: string } | null; first?: string }) {
  const [ways, setWays] = useState<string[]>(first ? [first] : []);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent<HTMLFormElement>) {
    // Not a form action: that would clear the fields when sending fails.
    e.preventDefault();
    setError(null);
    if (ways.length === 0 && !note.trim()) {
      setError("اختر كيف تحب أن تساعد، أو اكتبه لنا.");
      return;
    }
    const phone = new FormData(e.currentTarget).get("phone");
    start(async () => {
      const res = await volunteer({ name, phone, ways, note }).catch(() => ({
        ok: false,
        error: "تعذّر الإرسال. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.",
      }));
      if (res.ok) {
        setDone(true);
        window.scrollTo({ top: 0 });
      } else setError(res.error ?? "تعذّر الإرسال. حاول مرة أخرى.");
    });
  }

  if (done) return <Thanks signedIn={Boolean(user)} name={(user?.name ?? name).trim().split(/\s+/)[0]} />;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="تطوّع معنا" desc="اختر ما تحب أن تساعد به، ونتواصل معك لنبدأ. التطوع بدون مقابل مادي، نحتسبه عند الله." />

      <form onSubmit={submit}>
        <Panel>
          <div className="space-y-8">
            <fieldset className="min-w-0">
              <legend className="text-lg font-extrabold text-brand-800">
                كيف تحب أن تساعد؟
                <span className="block text-sm font-normal text-ink-600 sm:ms-2 sm:inline">يمكنك اختيار أكثر من طريقة</span>
              </legend>
              <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                {WAYS.map((w) => {
                  const Icon = WAY_ICONS[w.value];
                  const active = ways.includes(w.value);
                  return (
                    <button
                      key={w.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setWays(active ? ways.filter((x) => x !== w.value) : [...ways, w.value])}
                      className={cn(
                        "flex min-h-18 min-w-0 items-center gap-3.5 rounded-2xl border-2 p-3.5 text-start transition-colors",
                        active ? "border-teal-600 bg-teal-50/60" : "border-border bg-white hover:border-brand-300",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-11 shrink-0 items-center justify-center rounded-xl transition-colors",
                          active ? "bg-teal-600 text-white" : "bg-brand-50 text-brand-500",
                        )}
                      >
                        <Icon className="size-5.5" strokeWidth={1.75} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-extrabold text-brand-800">{w.label}</span>
                        <span className="block text-sm leading-6 text-ink-600">{w.hint}</span>
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "flex size-6 shrink-0 items-center justify-center rounded-lg border-2",
                          active ? "border-teal-600 bg-teal-600 text-white" : "border-ink-300 text-transparent",
                        )}
                      >
                        <Check className="size-4" strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            <div>
              <label htmlFor="note" className="font-extrabold text-brand-800">
                {ways.includes("other") ? (
                  "كيف تحب أن تساعد؟"
                ) : (
                  <>
                    حدّثنا عن نفسك
                    <span className="ms-2 text-sm font-normal text-ink-600">اختياري</span>
                  </>
                )}
              </label>
              <textarea
                id="note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={MAX_NOTE}
                rows={3}
                placeholder={ways.includes("other") ? "اكتب فكرتك، ولو كانت بسيطة" : "خبرتك، أو الوقت المناسب لك"}
                className={cn(field, "mt-2 block py-2.5 leading-7")}
              />
            </div>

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
                  <input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    autoComplete="name"
                    className={cn(field, "min-h-12")}
                  />
                </div>
                <PhoneInput name="phone" label="رقم الهاتف" required className="min-w-0" />
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold leading-6 text-red-700">
                {error}
              </p>
            )}

            <div>
              <button type="submit" disabled={pending} className={btn("primary", "min-h-13 w-full text-base sm:w-auto sm:px-12")}>
                {pending && <Loader2 className="size-5 animate-spin" />}
                {pending ? "جارٍ الإرسال" : "أريد أن أتطوع"}
              </button>
              <p className="mt-3 text-sm leading-6 text-ink-600">نستخدم بياناتك للتواصل معك بخصوص التطوع فقط.</p>
            </div>
          </div>
        </Panel>
      </form>

      <p className="mt-8 text-center text-lg font-extrabold leading-9 text-brand-800">
        ﴿وَتَعَاوَنُوا عَلَى الْبِرِّ وَالتَّقْوَىٰ﴾
        <span className="block text-sm font-bold text-ink-600">سورة المائدة: ٢</span>
      </p>
    </div>
  );
}

function Thanks({ signedIn, name }: { signedIn: boolean; name: string }) {
  return (
    <div role="status" className="mx-auto flex max-w-lg flex-col items-center rounded-4xl bg-white px-6 py-12 text-center shadow-card sm:px-10 sm:py-16">
      <ShieldFace mood="wink" className="h-auto w-24" />
      <h1 className="mt-6 text-2xl font-extrabold text-brand-800 sm:text-3xl">جزاك الله خيرًا يا {name}</h1>
      <p className="mt-2 leading-8 text-ink-600">وصلنا طلبك، وسيتواصل معك فريق وقاية لنبدأ معًا. نسأل الله أن يجعله في ميزان حسناتك.</p>
      <Link href={signedIn ? "/dashboard" : "/"} className={btn("primary", "mt-7")}>
        {signedIn ? "ارجع إلى حماياتي" : "ارجع إلى الرئيسية"}
        <ArrowLeft className="size-4.5" />
      </Link>
    </div>
  );
}
