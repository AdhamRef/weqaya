"use client";

import { RotateCcw } from "lucide-react";
import { NightScreen } from "@/components/scene/night-screen";
import { Button, ButtonLink } from "@/components/ui/button";
import { ShieldFace } from "@/components/ui/shield-face";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <NightScreen>
      <ShieldFace mood="worried" className="h-28 w-auto" />
      <h1 className="mt-8 text-3xl font-extrabold leading-snug sm:text-5xl sm:leading-snug">تعثّرنا قليلًا</h1>
      <p className="mt-3 max-w-md text-pretty text-lg leading-9 text-brand-100">لم تُفتح الصفحة هذه المرة، والخطأ من عندنا وليس منك. جرّب مرة أخرى.</p>
      <div className="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
        <Button type="button" onClick={reset} size="lg" variant="mint">
          <RotateCcw className="size-5" />
          حاول مرة أخرى
        </Button>
        <ButtonLink href="/" size="lg" className="border border-white/25 bg-transparent shadow-none hover:bg-white/10">
          الصفحة الرئيسية
        </ButtonLink>
      </div>
    </NightScreen>
  );
}
