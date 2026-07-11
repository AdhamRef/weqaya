"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { TriangleAlert, RotateCw, Loader2, Headset } from "lucide-react";
import { finalizeAssessment } from "@/app/actions";

/**
 * Safety net for the activation page: a personal NextDNS profile was required
 * but never created (the API was down). We must not drop the person into setup
 * on a resolver that won't enforce their choices — so we show a calm error and
 * let them retry provisioning. On success we forward to real activation.
 */
export function ProvisionError({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  async function retry() {
    setError(null);
    setRetrying(true);
    try {
      const res = await finalizeAssessment(token);
      if (res.ok && res.token) {
        router.replace(`/activate?a=${res.token}`);
        return;
      }
      setError(
        res.error ?? "لا يزال التفعيل غير متاح. برجاء المحاولة مرة أخرى لاحقًا.",
      );
    } catch {
      setError("لا يزال التفعيل غير متاح. برجاء المحاولة مرة أخرى لاحقًا.");
    } finally {
      setRetrying(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <div className="flex size-20 items-center justify-center rounded-3xl bg-red-50 text-red-500 shadow-soft">
        <TriangleAlert className="size-10" />
      </div>
      <h1 className="mt-7 text-2xl font-extrabold text-brand-800 sm:text-3xl">
        حدث خطأ ما
      </h1>
      <p className="mx-auto mt-3 max-w-sm leading-8 text-ink-500">
        تعذّر تجهيز حمايتك الآن بسبب خطأ مؤقت. لم يكتمل الإعداد، وبياناتك محفوظة —
        برجاء المحاولة مرة أخرى لاحقًا.
      </p>

      {error && (
        <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">
          {error}
        </p>
      )}

      <div className="mt-7 flex flex-col items-center gap-3 sm:flex-row">
        <button
          type="button"
          onClick={retry}
          disabled={retrying}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-500 px-7 py-3.5 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98] disabled:opacity-60"
        >
          {retrying ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <RotateCw className="size-5" />
          )}
          حاول مرة أخرى
        </button>
        <Link
          href={`/help?a=${token}`}
          className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-border bg-white px-6 py-3 font-bold text-brand-700 transition-colors hover:border-brand-200"
        >
          <Headset className="size-5" />
          اطلب المساعدة
        </Link>
      </div>
    </main>
  );
}
