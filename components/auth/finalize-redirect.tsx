"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, TriangleAlert, RotateCw, Loader2 } from "lucide-react";
import { finalizeAssessment } from "@/app/actions";

/**
 * Shown when someone finishes the quiz while ALREADY signed in. It provisions
 * their NextDNS profile + links the assessment to their account, then forwards
 * to activation — no form to fill in.
 *
 * If provisioning fails (e.g. the NextDNS API is down) we do NOT push on to
 * activation — protection wouldn't be enforced — but surface a clear error with
 * a retry, so nobody lands in setup with a profile that was never created.
 */
export function FinalizeRedirect({ token }: { token: string }) {
  const router = useRouter();
  const ran = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState(false);

  async function run() {
    setError(null);
    setRetrying(true);
    try {
      const res = await finalizeAssessment(token);
      if (res.ok && res.token) {
        try {
          if (res.assessmentId)
            window.sessionStorage.setItem("weqaya:aid", res.assessmentId);
        } catch {
          /* harmless */
        }
        router.replace(`/activate?a=${res.token}`);
        return;
      }
      setError(
        res.error ?? "تعذّر تجهيز حمايتك الآن. برجاء المحاولة مرة أخرى لاحقًا.",
      );
    } catch {
      setError("تعذّر تجهيز حمايتك الآن. برجاء المحاولة مرة أخرى لاحقًا.");
    } finally {
      setRetrying(false);
    }
  }

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    void run();
    // run is stable for this token; we intentionally run once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (error) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
        <div className="flex size-20 items-center justify-center rounded-3xl bg-red-50 text-red-500 shadow-soft">
          <TriangleAlert className="size-10" />
        </div>
        <h1 className="mt-7 text-2xl font-extrabold text-brand-800">
          حدث خطأ ما
        </h1>
        <p className="mx-auto mt-2 max-w-sm leading-7 text-ink-500">{error}</p>
        <button
          type="button"
          onClick={() => void run()}
          disabled={retrying}
          className="mt-7 inline-flex items-center justify-center gap-2 rounded-full bg-brand-500 px-7 py-3.5 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98] disabled:opacity-60"
        >
          {retrying ? (
            <Loader2 className="size-5 animate-spin" />
          ) : (
            <RotateCw className="size-5" />
          )}
          حاول مرة أخرى
        </button>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <div className="relative flex size-28 items-center justify-center">
        <div className="absolute size-28 rounded-full bg-mint-300/30 animate-pulse-ring" />
        <div className="relative flex size-20 items-center justify-center rounded-3xl bg-white shadow-lift animate-float">
          <ShieldCheck className="size-10 text-teal-500" />
        </div>
      </div>
      <h1 className="mt-8 text-2xl font-extrabold text-brand-800">
        نجهّز حمايتك المخصّصة…
      </h1>
      <p className="mt-2 text-ink-500">لحظات ونبدأ خطوات التفعيل.</p>
    </main>
  );
}
