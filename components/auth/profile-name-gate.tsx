"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ShieldCheck, Sparkles, FolderPlus } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { finalizeAssessment } from "@/app/actions";

/**
 * Shown when a person who is ALREADY signed in finishes another quiz that will
 * create a new NextDNS profile. Rather than a fresh account, we simply ask them
 * to name this profile — the name labels it in NextDNS *and* keeps their several
 * profiles apart in the dashboard.
 */
export function ProfileNameGate({
  token,
  defaultName,
}: {
  token: string;
  defaultName: string;
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await finalizeAssessment(token, name.trim());
        if (res.ok && res.token) {
          try {
            if (res.assessmentId)
              window.sessionStorage.setItem("weqaya:aid", res.assessmentId);
          } catch {
            /* harmless */
          }
          router.replace(`/result?a=${res.token}`);
          return;
        }
      } catch {
        /* fall through */
      }
      setError("تعذّر تجهيز الملف. حاول مرة أخرى.");
    });
  }

  return (
    <div className="flex h-dvh flex-col items-center justify-center overflow-hidden bg-aurora px-4 py-5 sm:py-8">
      <div className="w-full max-w-md">
        <div className="mb-5 flex justify-center sm:mb-6">
          <Logo />
        </div>

        <div className="rounded-3xl border border-border bg-white p-6 shadow-card sm:p-8">
          <div className="text-center">
            <div className="relative mx-auto flex size-16 items-center justify-center">
              <span className="absolute inset-0 rounded-2xl bg-mint-300/40 animate-pulse-ring" />
              <span className="relative flex size-16 items-center justify-center rounded-2xl bg-linear-to-br from-mint-400 to-teal-500 text-white shadow-glow">
                <FolderPlus className="size-8" />
              </span>
            </div>
            <span className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-mint-100 px-3.5 py-1 text-xs font-bold text-mint-700">
              <Sparkles className="size-3.5" />
              توصيتك جاهزة
            </span>
            <h1 className="mt-3 text-2xl font-extrabold leading-snug text-brand-800">
              سمِّ <span className="text-gradient">ملف الحماية الجديد</span>
            </h1>
            <p className="mt-2 text-sm leading-6 text-ink-500">
              أعطِ هذا الملف اسمًا يميّزه عن ملفاتك الأخرى — سيظهر باسمه في لوحتك
              وفي حسابك على NextDNS.
            </p>
          </div>

          <form
            action={submit}
            className="mt-6 space-y-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div>
              <label
                htmlFor="profileName"
                className="mb-1 block text-sm font-bold text-brand-700"
              >
                اسم الملف
              </label>
              <input
                id="profileName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                autoFocus
                placeholder={
                  defaultName
                    ? `مثال: ${defaultName}`
                    : "مثال: أجهزة أحمد، غرفة الأطفال"
                }
                className="w-full rounded-xl border-2 border-border bg-surface-muted px-4 py-2.5 text-brand-800 outline-none transition-colors placeholder:text-ink-300 focus:border-teal-400 focus:bg-white"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending || name.trim().length === 0}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-3.5 font-bold text-white shadow-soft transition-all hover:bg-brand-600 hover:shadow-card active:scale-[0.98] disabled:opacity-60"
            >
              {pending ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <ShieldCheck className="size-5" />
              )}
              جهّز الحماية وأظهر التوصية
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
