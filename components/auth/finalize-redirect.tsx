"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { finalizeAssessment } from "@/app/actions";

/**
 * Shown when someone finishes the quiz while ALREADY signed in. It provisions
 * their NextDNS profile + links the assessment to their account, then forwards
 * to the result — no form to fill in. Falls back to the raw token if anything
 * goes wrong, so the person always reaches their recommendation.
 */
export function FinalizeRedirect({ token }: { token: string }) {
  const router = useRouter();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    (async () => {
      try {
        const res = await finalizeAssessment(token);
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
        /* fall through to the raw token */
      }
      router.replace(`/result?a=${token}`);
    })();
  }, [token, router]);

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
      <p className="mt-2 text-ink-500">لحظات ونعرض لك توصيتك.</p>
    </main>
  );
}
