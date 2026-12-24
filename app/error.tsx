"use client";

import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";
import { ShieldFace } from "@/components/ui/shield-face";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <ShieldFace mood="worried" className="h-28 w-auto" />
      <h1 className="mt-8 text-2xl font-extrabold text-brand-800">
        تعثّرنا قليلًا
      </h1>
      <p className="mt-3 max-w-md text-ink-600">
        لم تُفتح الصفحة هذه المرة، والخطأ من عندنا وليس منك. جرّب مرة أخرى، وإن تكرر الأمر
        فنحن هنا لمساعدتك.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-brand-500 px-6 py-3 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98]"
        >
          <RotateCcw className="size-4" />
          إعادة المحاولة
        </button>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 rounded-full border-2 border-brand-200 bg-white px-6 py-3 font-bold text-brand-700 transition-colors hover:border-brand-300"
        >
          <Home className="size-4" />
          الصفحة الرئيسية
        </Link>
      </div>
    </div>
  );
}
