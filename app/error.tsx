"use client";

import Link from "next/link";
import { RotateCcw, Home } from "lucide-react";
import { LogoMark } from "@/components/ui/logo";

export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <div className="flex size-16 items-center justify-center rounded-3xl bg-white shadow-lift">
        <LogoMark className="h-8" />
      </div>
      <h1 className="mt-8 text-2xl font-extrabold text-brand-800">
        حدث خطأ غير متوقع
      </h1>
      <p className="mt-3 max-w-md text-ink-500">
        نعتذر عن ذلك. لا تقلق — بياناتك بأمان. جرّب إعادة المحاولة، وإن تكرر الأمر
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
