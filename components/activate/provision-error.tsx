"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RotateCw, Loader2, Headset } from "lucide-react";
import { btn } from "@/components/app-ui/kit";
import { ShieldFace } from "@/components/dashboard/shield-face";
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
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-12 text-center sm:py-20">
      <ShieldFace mood="worried" className="h-auto w-24" />
      <h1 className="mt-6 text-balance text-2xl font-extrabold text-brand-800 sm:text-3xl">
        تعذّر تجهيز الحماية الآن
      </h1>
      <p className="mx-auto mt-3 max-w-sm leading-7 text-ink-600">
        المشكلة عندنا، وإجاباتك محفوظة. الحماية لا تعمل بعد، فحاول مرة أخرى بعد قليل.
      </p>

      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm font-bold leading-6 text-red-700">
          {error}
        </p>
      )}

      <div className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
        <button
          type="button"
          onClick={retry}
          disabled={retrying}
          className={btn("primary", "min-h-12")}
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
          className={btn("outline", "min-h-12")}
        >
          <Headset className="size-5" />
          اطلب المساعدة
        </Link>
      </div>
    </main>
  );
}
