import Link from "next/link";
import { ArrowLeft, ShieldQuestion } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-aurora px-4 text-center">
      <div className="flex size-20 items-center justify-center rounded-3xl bg-white shadow-lift">
        <ShieldQuestion className="size-10 text-teal-500" />
      </div>
      <p className="mt-8 font-latin text-5xl font-extrabold text-brand-200">404</p>
      <h1 className="mt-2 text-2xl font-extrabold text-brand-800">
        لم نعثر على هذه الصفحة
      </h1>
      <p className="mt-3 max-w-md text-ink-500">
        ربما انتقلت الصفحة أو لم تعد موجودة. لنعُد بك إلى برّ الأمان.
      </p>
      <div className="mt-8">
        <Link
          href="/"
          className="group inline-flex items-center justify-center gap-2 rounded-full bg-brand-500 px-7 py-3 font-bold text-white shadow-soft transition-all hover:bg-brand-600 active:scale-[0.98]"
        >
          العودة للرئيسية
          <ArrowLeft className="size-5 transition-transform group-hover:-translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
