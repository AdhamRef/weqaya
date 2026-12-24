"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCw, Loader2 } from "lucide-react";
import { finalizeAssessment } from "@/app/actions";
import { NightScreen } from "@/components/scene/night-screen";
import { Button } from "@/components/ui/button";
import { ShieldFace } from "@/components/ui/shield-face";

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
      <NightScreen>
        <ShieldFace mood="worried" className="h-28 w-auto" />
        <h1 className="mt-8 text-3xl font-extrabold">لم تكتمل الخطوة</h1>
        <p role="alert" className="mt-3 max-w-md text-pretty text-lg leading-9 text-brand-100">{error}</p>
        <Button type="button" onClick={() => void run()} disabled={retrying} size="lg" variant="mint" className="mt-8">
          {retrying ? <Loader2 className="size-5 animate-spin" /> : <RotateCw className="size-5" />}
          حاول مرة أخرى
        </Button>
      </NightScreen>
    );
  }

  return (
    <NightScreen role="status">
      <ShieldFace mood="happy" className="h-28 w-auto animate-float" />
      <h1 className="mt-8 text-3xl font-extrabold">نجهّز حمايتك</h1>
      <p className="mt-2 text-lg text-brand-100">لحظات، ونبدأ خطوات التركيب معك.</p>
    </NightScreen>
  );
}
